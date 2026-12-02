import { promises as fs } from "node:fs";
import path from "node:path";

export type ContentFile = {
  slug: string;
  meta: Record<string, string>;
  body: string;
};

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);

  if (!match) {
    return { meta: {}, body: raw.trim() };
  }

  const meta: Record<string, string> = {};

  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
    if (key) meta[key] = value;
  }

  return { meta, body: raw.slice(match[0].length).trim() };
}

export async function readContentDirectory(directory: string): Promise<ContentFile[]> {
  const absolute = path.join(process.cwd(), "content", directory);
  let files: string[] = [];

  try {
    files = (await fs.readdir(absolute)).filter((file) => file.endsWith(".md"));
  } catch {
    return [];
  }

  const entries = await Promise.all(
    files.map(async (file) => {
      const raw = await fs.readFile(path.join(absolute, file), "utf8");
      const { meta, body } = parseFrontmatter(raw);

      return {
        slug: file.replace(/\.md$/, ""),
        meta,
        body,
      } satisfies ContentFile;
    }),
  );

  return entries.sort(
    (a, b) => Number(a.meta.order ?? 999) - Number(b.meta.order ?? 999),
  );
}
