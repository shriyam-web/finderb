export type SavedBlog = {
  id: string;
  slug: string;
  title: string;
  image: string;
  savedAt: string;
};

const STORAGE_KEY = 'finderb-saved-blogs-v1';
export const SAVED_BLOGS_EVENT = 'finderb-saved-blogs';

function readRaw(): SavedBlog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => {
        const row = item as Record<string, unknown>;
        return {
          id: String(row.id || ''),
          slug: String(row.slug || row.id || ''),
          title: String(row.title || 'Saved article'),
          image: String(row.image || ''),
          savedAt: String(row.savedAt || new Date().toISOString()),
        };
      })
      .filter((item) => item.id);
  } catch {
    return [];
  }
}

export function readSavedBlogs(): SavedBlog[] {
  return readRaw();
}

export function isBlogSaved(id: string): boolean {
  return readRaw().some((item) => item.id === id);
}

export function toggleSavedBlog(blog: Omit<SavedBlog, 'savedAt'>): boolean {
  const current = readRaw();
  const exists = current.some((item) => item.id === blog.id);
  const next = exists
    ? current.filter((item) => item.id !== blog.id)
    : [
        {
          ...blog,
          slug: blog.slug || blog.id,
          savedAt: new Date().toISOString(),
        },
        ...current,
      ].slice(0, 100);

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(SAVED_BLOGS_EVENT));
  return !exists;
}
