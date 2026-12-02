import { sql } from "drizzle-orm";
import { db } from "@/db";
import { readContentDirectory } from "@/db/content";
import {
  changelogEntries,
  docPages,
  subscribers,
  type ChangelogEntry,
  type DocPage,
} from "@/db/schema";

export const SECTIONS = ["Getting started", "Guides", "Reference"] as const;

type SeedState = { promise: Promise<void> | null };

const globalForSeed = globalThis as typeof globalThis & {
  __laravelSpaSeed?: SeedState;
};

const state: SeedState = (globalForSeed.__laravelSpaSeed ??= { promise: null });

async function migrate(): Promise<void> {
  await db.execute(sql`
    create table if not exists "doc_pages" (
      "id" serial primary key,
      "slug" text not null,
      "section" text not null,
      "title" text not null,
      "summary" text not null default '',
      "body" text not null default '',
      "position" integer not null default 0,
      "badge" text,
      "updated_at" timestamptz not null default now()
    )
  `);
  await db.execute(
    sql`create unique index if not exists "doc_pages_slug_idx" on "doc_pages" ("slug")`,
  );

  await db.execute(sql`
    create table if not exists "changelog_entries" (
      "id" serial primary key,
      "version" text not null,
      "released_on" text not null,
      "title" text not null,
      "body" text not null default '',
      "position" integer not null default 0,
      "updated_at" timestamptz not null default now()
    )
  `);
  await db.execute(
    sql`create unique index if not exists "changelog_version_idx" on "changelog_entries" ("version")`,
  );

  await db.execute(sql`
    create table if not exists "subscribers" (
      "id" serial primary key,
      "email" text not null,
      "source" text not null default 'landing',
      "created_at" timestamptz not null default now()
    )
  `);
  await db.execute(
    sql`create unique index if not exists "subscribers_email_idx" on "subscribers" ("email")`,
  );
}

async function syncContent(): Promise<void> {
  const docs = await readContentDirectory("docs");

  for (const doc of docs) {
    const values = {
      slug: doc.slug,
      section: doc.meta.section ?? "Reference",
      title: doc.meta.title ?? doc.slug,
      summary: doc.meta.summary ?? "",
      body: doc.body,
      position: Number(doc.meta.order ?? 999),
      badge: doc.meta.badge ?? null,
      updatedAt: new Date(),
    };

    await db
      .insert(docPages)
      .values(values)
      .onConflictDoUpdate({
        target: docPages.slug,
        set: {
          section: values.section,
          title: values.title,
          summary: values.summary,
          body: values.body,
          position: values.position,
          badge: values.badge,
          updatedAt: values.updatedAt,
        },
      });
  }

  const entries = await readContentDirectory("changelog");

  for (const entry of entries) {
    const values = {
      version: entry.meta.version ?? entry.slug,
      releasedOn: entry.meta.released ?? "",
      title: entry.meta.title ?? `v${entry.meta.version ?? entry.slug}`,
      body: entry.body,
      position: Number(entry.meta.order ?? 999),
      updatedAt: new Date(),
    };

    await db
      .insert(changelogEntries)
      .values(values)
      .onConflictDoUpdate({
        target: changelogEntries.version,
        set: {
          releasedOn: values.releasedOn,
          title: values.title,
          body: values.body,
          position: values.position,
          updatedAt: values.updatedAt,
        },
      });
  }
}

export function ensureContent(): Promise<void> {
  if (!state.promise) {
    state.promise = (async () => {
      await migrate();
      await syncContent();
    })().catch((error) => {
      state.promise = null;
      throw error;
    });
  }

  return state.promise;
}

export async function listDocs(): Promise<DocPage[]> {
  await ensureContent();

  return db.select().from(docPages).orderBy(docPages.position);
}

export async function getDoc(slug: string): Promise<DocPage | null> {
  await ensureContent();

  const rows = await db
    .select()
    .from(docPages)
    .where(sql`${docPages.slug} = ${slug}`)
    .limit(1);

  return rows[0] ?? null;
}

export async function listChangelog(): Promise<ChangelogEntry[]> {
  await ensureContent();

  return db
    .select()
    .from(changelogEntries)
    .orderBy(sql`${changelogEntries.position} asc`);
}

export async function searchDocs(query: string): Promise<DocPage[]> {
  await ensureContent();

  const term = `%${query.replace(/[%_]/g, "")}%`;

  return db
    .select()
    .from(docPages)
    .where(
      sql`${docPages.title} ilike ${term} or ${docPages.summary} ilike ${term} or ${docPages.body} ilike ${term}`,
    )
    .orderBy(docPages.position)
    .limit(12);
}

export async function countSubscribers(): Promise<number> {
  await ensureContent();

  const result = await db.execute<{ count: string }>(
    sql`select count(*)::text as count from "subscribers"`,
  );

  return Number(result.rows[0]?.count ?? 0);
}

export type SubscribeResult = "created" | "duplicate" | "invalid";

export async function subscribe(
  email: string,
  source = "landing",
): Promise<SubscribeResult> {
  await ensureContent();

  const normalized = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    return "invalid";
  }

  const inserted = await db
    .insert(subscribers)
    .values({ email: normalized, source })
    .onConflictDoNothing({ target: subscribers.email })
    .returning({ id: subscribers.id });

  return inserted.length > 0 ? "created" : "duplicate";
}

export function groupBySection(docs: DocPage[]) {
  return SECTIONS.map((section) => ({
    section,
    docs: docs.filter((doc) => doc.section === section),
  })).filter((group) => group.docs.length > 0);
}
