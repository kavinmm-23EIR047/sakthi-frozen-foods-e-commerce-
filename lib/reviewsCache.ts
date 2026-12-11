// Shared in-memory cache for /api/reviews so writes (create/delete) can clear it.
export type ReviewsCacheEntry = { data: string; fetchedAt: number };

let entry: ReviewsCacheEntry | null = null;

export function getReviewsCache() {
  return entry;
}

export function setReviewsCache(data: string) {
  entry = { data, fetchedAt: Date.now() };
}

export function clearReviewsCache() {
  entry = null;
}
