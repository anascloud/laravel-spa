import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const docPages = pgTable(
  "doc_pages",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    section: text("section").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    position: integer("position").notNull().default(0),
    badge: text("badge"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("doc_pages_slug_idx").on(table.slug)],
);

export const changelogEntries = pgTable(
  "changelog_entries",
  {
    id: serial("id").primaryKey(),
    version: text("version").notNull(),
    releasedOn: text("released_on").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    position: integer("position").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("changelog_version_idx").on(table.version)],
);

export const subscribers = pgTable(
  "subscribers",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    source: text("source").notNull().default("landing"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("subscribers_email_idx").on(table.email)],
);

export type DocPage = typeof docPages.$inferSelect;
export type ChangelogEntry = typeof changelogEntries.$inferSelect;
