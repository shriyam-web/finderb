/** Short labels for a stored multi-category value. Drops the " ||| " separator. */
export function categoryTags(stored?: string | null): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const part of (stored || '').split(/\s*\|\|\|\s*/)) {
    const leaf = (part.split('›').pop() || part).trim();
    const key = leaf.toLowerCase();
    if (!leaf || seen.has(key)) continue;
    seen.add(key);
    tags.push(leaf);
  }
  return tags;
}

export function categoryTagLine(stored?: string | null): string {
  return categoryTags(stored).join(' · ');
}
