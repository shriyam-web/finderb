import { NextRequest, NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import Parser from 'rss-parser';
import type { Item } from 'rss-parser';
import {
  extractAllImagesFromRssItem,
  pickBestNewsImage,
} from '@/lib/newsImage';
import {
  cleanNewsSnippet,
  publisherLabel,
  stripNewsChrome,
  getCategoryLabel,
  getCategoryMeta,
  getFeedUrlsForCategory,
  getGoogleNewsUrl,
  getLocalFeedUrls,
  getLocalGoogleNewsUrl,
  normalizeCategorySlug,
  normalizeNewsLanguage,
  scoreLocalArticleRelevance,
  usesGoogleNewsPrimary,
  type LocalNewsLocation,
  type NewsCategorySlug,
  type NewsLanguage,
} from '@/lib/newsFeeds';
import { decodeHtmlEntities } from '@/lib/stripHtml';

/** List responses cached 15 min — no HTML scrape on the list path. */
export const revalidate = 900;

const NEWS_LIST_REVALIDATE_SECONDS = 900;

/** Allow FinderB mobile (Expo web / native fetch) to read homepage news. */
const NEWS_CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
  'Cache-Control':
    'public, s-maxage=900, stale-while-revalidate=300, max-age=60',
} as const;

function newsJson(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, {
    status: init?.status ?? 200,
    headers: NEWS_CORS_HEADERS,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400',
    },
  });
}

const parser = new Parser({
  customFields: {
    item: [
      ['media:content', 'media:content'],
      ['media:thumbnail', 'media:thumbnail'],
      ['media:group', 'media:group'],
      ['content:encoded', 'content:encoded'],
      ['itunes:image', 'itunes:image'],
    ],
  },
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'application/rss+xml, application/xml, text/xml',
  },
});

const FEED_TIMEOUT_MS = 8000;
const FEED_FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/rss+xml, application/xml, text/xml, */*',
};

/** Publishers that block or poorly support in-app reading. */
function isBlockedNewsSource(link?: string | null, source?: string | null): boolean {
  const hay = `${link || ''} ${source || ''}`.toLowerCase();
  return (
    hay.includes('amarujala.com') ||
    hay.includes('amar ujala') ||
    hay.includes('अमर उजाला')
  );
}

async function parseFeed(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: FEED_FETCH_HEADERS,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Status code ${res.status}`);
    }
    const xml = await res.text();
    if (!xml.trim()) {
      throw new Error('Empty feed body');
    }
    return parser.parseString(xml);
  } finally {
    clearTimeout(timer);
  }
}

function normalizeTitle(title?: string): string {
  return (title || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function itemTimestamp(item: Item): number {
  const parsed = item.pubDate ? Date.parse(item.pubDate) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

const LOCAL_NEWS_MAX_AGE_DAYS = 60;

function isRecentNewsItem(item: Item, maxAgeDays: number): boolean {
  const ts = itemTimestamp(item);
  if (!ts) return true;
  return Date.now() - ts <= maxAgeDays * 24 * 60 * 60 * 1000;
}

async function fetchAllFeedItems(
  feedUrls: string[]
): Promise<{ items: Item[]; feedTitle: string }> {
  const results = await Promise.allSettled(feedUrls.map((url) => parseFeed(url)));
  const merged: Item[] = [];
  const seen = new Set<string>();
  let feedTitle = '';

  results.forEach((result, index) => {
    if (result.status !== 'fulfilled') {
      console.error(`News feed failed: ${feedUrls[index]}`, result.reason);
      return;
    }

    const feed = result.value;
    if (!feed.items?.length) return;
    if (!feedTitle) feedTitle = feed.title || '';

    for (const item of feed.items) {
      const key = normalizeTitle(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  });

  return { items: merged, feedTitle };
}

function compareLocalItems(
  a: Item,
  b: Item,
  city: string | null,
  state: string | null
): number {
  const dateDiff = itemTimestamp(b) - itemTimestamp(a);
  const relevanceDiff =
    scoreLocalArticleRelevance(b, city, state) - scoreLocalArticleRelevance(a, city, state);

  // Prefer city match only when articles are similarly recent (within 7 days).
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  if (Math.abs(dateDiff) <= sevenDaysMs && relevanceDiff !== 0) {
    return relevanceDiff;
  }

  if (dateDiff !== 0) return dateDiff;
  return relevanceDiff;
}

function prepareLocalItems(
  items: Item[],
  city: string | null,
  state: string | null,
  limit: number
): Item[] {
  const fresh = items.filter((item) => isRecentNewsItem(item, LOCAL_NEWS_MAX_AGE_DAYS));

  fresh.sort((a, b) => compareLocalItems(a, b, city, state));

  return fresh.slice(0, limit);
}

/** Fill items from feeds in priority order — avoids mixing national BBC into every category. */
async function fetchCategoryItems(
  feedUrls: string[],
  limit: number
): Promise<{ items: Item[]; feedTitle: string }> {
  const merged: Item[] = [];
  const seen = new Set<string>();
  let feedTitle = '';

  for (const url of feedUrls) {
    if (merged.length >= limit) break;

    try {
      const feed = await parseFeed(url);
      if (!feed.items?.length) continue;
      if (!feedTitle) feedTitle = feed.title || '';

      for (const item of feed.items) {
        if (merged.length >= limit) break;
        const key = normalizeTitle(item.title);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
    } catch (error) {
      console.error(`News feed failed: ${url}`, error);
    }
  }

  return { items: merged, feedTitle };
}

async function appendGoogleNewsItems(
  merged: Item[],
  googleUrl: string,
  limit: number,
  alreadyCount: number
) {
  const remaining = Math.max(0, limit - alreadyCount);
  if (remaining <= 0) return '';

  try {
    const googleFeed = await parseFeed(googleUrl);
    const seen = new Set(merged.map((item) => normalizeTitle(item.title)));
    const maxGoogle = alreadyCount === 0 ? limit : remaining;
    let googleAdded = 0;

    for (const item of googleFeed.items ?? []) {
      if (googleAdded >= maxGoogle) break;
      if (!isRecentNewsItem(item, LOCAL_NEWS_MAX_AGE_DAYS)) continue;
      const key = normalizeTitle(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
      googleAdded++;
    }

    return googleFeed.title || '';
  } catch (error) {
    console.error('Local Google News failed', error);
    return '';
  }
}

async function fetchCategoryFeed(
  slug: NewsCategorySlug,
  lang: NewsLanguage,
  localLocation: LocalNewsLocation | undefined,
  limit: number
) {
  const hasLocalLocation = Boolean(localLocation?.city || localLocation?.state);

  if (slug === 'local') {
    const publisherUrls = hasLocalLocation
      ? getLocalFeedUrls(localLocation!, lang)
      : getFeedUrlsForCategory('local', lang);
    const googleUrl = hasLocalLocation
      ? getLocalGoogleNewsUrl(localLocation!, lang)
      : getGoogleNewsUrl('local', lang);
    const city = localLocation?.city ?? null;
    const state = localLocation?.state ?? null;

    const { items: merged, feedTitle: publisherTitle } = await fetchAllFeedItems(publisherUrls);
    let feedTitle = publisherTitle;
    const preparedCount = prepareLocalItems(merged, city, state, limit).length;

    if (preparedCount < limit) {
      const googleTitle = await appendGoogleNewsItems(merged, googleUrl, limit, preparedCount);
      if (!feedTitle) feedTitle = googleTitle;
    }

    return { items: prepareLocalItems(merged, city, state, limit), feedTitle };
  }

  if (usesGoogleNewsPrimary(slug, lang)) {
    try {
      const googleFeed = await parseFeed(getGoogleNewsUrl(slug, lang));
      const items = (googleFeed.items ?? []).slice(0, limit);
      return { items, feedTitle: googleFeed.title || '' };
    } catch (error) {
      console.error(`Google News primary failed (${lang}/${slug})`, error);
    }
  }

  const publisherUrls = getFeedUrlsForCategory(slug, lang);
  const { items, feedTitle: publisherFeedTitle } = await fetchCategoryItems(
    publisherUrls,
    limit
  );
  let feedTitle = publisherFeedTitle;

  if (items.length === 0) {
    try {
      const googleFeed = await parseFeed(getGoogleNewsUrl(slug, lang));
      const seen = new Set<string>();
      for (const item of googleFeed.items ?? []) {
        if (items.length >= limit) break;
        const key = normalizeTitle(item.title);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        items.push(item);
      }
      if (!feedTitle) feedTitle = googleFeed.title || '';
    } catch (error) {
      console.error(`Google News fallback failed (${lang}/${slug})`, error);
    }
  }

  const preparedItems = items
    .slice(0, limit)
    .sort((a, b) => itemTimestamp(b) - itemTimestamp(a));

  return { items: preparedItems.slice(0, limit), feedTitle };
}

/** RSS / media fields only — never scrape publisher HTML on the list path. */
function imageFromRssItem(rawItem: Record<string, unknown>): string | null {
  return pickBestNewsImage(extractAllImagesFromRssItem(rawItem));
}

type NewsListPayload = {
  success: true;
  articles: Array<{
    id: string;
    title: string;
    link: string | undefined;
    excerpt: string;
    date: string;
    category: string;
    categorySlug: NewsCategorySlug;
    source: string;
    image: string | null;
    imageFromFeed: boolean;
  }>;
  lang: NewsLanguage;
  category: ReturnType<typeof getCategoryMeta> & { label: string };
  location: { city: string | null; state: string | null } | null;
};

function storySource(item: Item, feedTitle: string, fallback: string): string {
  const creator = String(
    (item as { creator?: string }).creator || (item as { author?: string }).author || '',
  ).trim();
  if (creator && creator.length <= 42 && !/latest news|news updates|\|/i.test(creator)) {
    return creator;
  }
  return publisherLabel(item.link, feedTitle) || fallback;
}

async function buildNewsListPayload(
  slug: NewsCategorySlug,
  lang: NewsLanguage,
  city: string | null,
  state: string | null,
  limit: number
): Promise<NewsListPayload> {
  const localLocation: LocalNewsLocation = { city, state };
  const meta = getCategoryMeta(slug);
  const dateLocale = lang === 'en' ? 'en-IN' : 'hi-IN';
  const defaultTitle = lang === 'en' ? 'News' : 'समाचार';
  const defaultDate = lang === 'en' ? 'Recently' : 'हाल ही में';
  const defaultSource = lang === 'en' ? 'News' : 'समाचार';

  const { items, feedTitle } = await fetchCategoryFeed(
    slug,
    lang,
    slug === 'local' ? localLocation : undefined,
    limit
  );

  if (!items.length) {
    return {
      success: true,
      articles: [],
      lang,
      category: { ...meta, label: getCategoryLabel(meta, lang) },
      location: slug === 'local' && (city || state) ? { city, state } : null,
    };
  }

  const articles = items
    .map((item, index) => {
    const rawItem = item as unknown as Record<string, unknown>;
    const image = imageFromRssItem(rawItem);
    const snippet = cleanNewsSnippet(
      item.contentSnippet ||
        item.content ||
        (item as Record<string, unknown>)['content:encoded'],
      item.title
    );

    return {
      id: String(item.guid || item.link || `${lang}-${slug}-${index}`),
      title: stripNewsChrome(decodeHtmlEntities(item.title || defaultTitle)),
      link: item.link,
      excerpt: snippet,
      date: item.pubDate
        ? new Date(item.pubDate).toLocaleDateString(dateLocale, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : defaultDate,
      category: getCategoryLabel(meta, lang),
      categorySlug: slug,
      source: storySource(item, feedTitle, defaultSource),
      image: image || null,
      imageFromFeed: Boolean(image),
    };
  })
    .filter((article) => !isBlockedNewsSource(article.link, article.source));

  return {
    success: true,
    articles,
    lang,
    category: { ...meta, label: getCategoryLabel(meta, lang) },
    location: slug === 'local' && (city || state) ? { city, state } : null,
  };
}

function getCachedNewsList(
  slug: NewsCategorySlug,
  lang: NewsLanguage,
  city: string | null,
  state: string | null,
  limit: number
) {
  return unstable_cache(
    async () => buildNewsListPayload(slug, lang, city, state, limit),
    [
      'news-list-v6-chrome',
      slug,
      lang,
      city || '',
      state || '',
      String(limit),
    ],
    { revalidate: NEWS_LIST_REVALIDATE_SECONDS }
  )();
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = normalizeCategorySlug(searchParams.get('category'));
  const lang = normalizeNewsLanguage(searchParams.get('lang'));
  const city = searchParams.get('city')?.trim() || null;
  const state = searchParams.get('state')?.trim() || null;
  const limit = Math.min(Number(searchParams.get('limit') || 12), 24);
  const meta = getCategoryMeta(slug);
  const emptyPayload: NewsListPayload = {
    success: true,
    articles: [],
    lang,
    category: { ...meta, label: getCategoryLabel(meta, lang) },
    location: slug === 'local' && (city || state) ? { city, state } : null,
  };

  try {
    const payload = await getCachedNewsList(slug, lang, city, state, limit);

    return newsJson({
      success: true,
      articles: payload.articles,
      lang: payload.lang,
      category: payload.category,
      location: payload.location,
    });
  } catch (error) {
    console.error('RSS Fetch Error:', error);
    return newsJson(emptyPayload);
  }
}
