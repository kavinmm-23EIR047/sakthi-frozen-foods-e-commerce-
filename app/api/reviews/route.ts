import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Review from '@/models/Review';
import { clearReviewsCache, getReviewsCache, setReviewsCache } from '@/lib/reviewsCache';

const AUTHENTIC_GOOGLE_REVIEWS = [
  {
    _id: '6abd3b5d5ba05dd78c577cbf',
    authorName: 'vasanthan',
    location: 'Dindukkal',
    rating: 5,
    comment: 'Recently brought some frozen food which is good especially those vegan foods. The quality and pricing of the products are good. They are doing bulk orders also for marriage function and more.',
    avatar: '',
    dateText: '8 months ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc0',
    authorName: 'DHARSHAN S',
    location: 'Nilgiris',
    rating: 5,
    comment: 'I recently visited a place near Kavundapalayam. The products were really good—veg fish, veg chicken, and veg mutton. The taste was exactly like non-veg. Everyone should definitely visit this place and explore it.',
    avatar: '',
    dateText: '8 months ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc1',
    authorName: 'Kiruthika Ganesan',
    location: 'Coimbatore',
    rating: 5,
    comment: 'I tried food at mock meat,It was an amazing experience that I first time tried a very different food amazed by its taste. I love this new concept they tried in food. I think even a crazy non-veg lovers also fell in love with this taste.',
    avatar: '',
    dateText: '2 years ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc2',
    authorName: 'Sathish Kumar',
    location: 'Coimbatore',
    rating: 5,
    comment: 'Food quality is very good. French fries and samosa must try. Cheap and best service very affordable',
    avatar: '',
    dateText: 'a year ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc3',
    authorName: 'sathyapushpavanam sathyapushpavanam',
    location: 'Coimbatore',
    rating: 5,
    comment: 'Very friendly shop, lot of mock meat and frozen foods, taste and quality is soo good very useful shop for veg food shops and catering people',
    avatar: '',
    dateText: 'a year ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc4',
    authorName: 'Tarun Teja',
    location: 'Vijayawada',
    rating: 5,
    comment: 'Best place to buy Vegan products in Coimbatore and Frozen snacks also available at excellent prices along with good quality',
    avatar: '',
    dateText: 'a year ago',
    isGoogleReview: true,
  },
  {
    _id: '6abd3b5d5ba05dd78c577cc5',
    authorName: 'Pushpa Valli',
    location: 'Coimbatore',
    rating: 5,
    comment: 'Very nice product. Excellent taste and fresh also. Very easy to cook',
    avatar: '',
    dateText: 'a year ago',
    isGoogleReview: true,
  },
];

// Reviews are owned by the Express backend (Redis-cached there). This route serves them fast:
// fresh in-memory copy → instant; stale copy → instant + background refresh; nothing → backend
// (short timeout) → direct DB → built-in list. The storefront never waits on a slow link.
const FRESH_MS = 2 * 60 * 1000;
const BACKEND_TIMEOUT_MS = 4000;

let refreshing: Promise<string | null> | null = null;

function backendUrl() {
  return process.env.BACKEND_API_URL || 'http://localhost:5000/api';
}

function jsonResponse(payload: string, cacheState: string) {
  return new NextResponse(payload, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
      'X-Cache': cacheState,
    },
  });
}

function sortReviews(list: any[]) {
  return [...list].sort((a, b) => {
    const rating = (Number(b.rating) || 0) - (Number(a.rating) || 0);
    if (rating !== 0) return rating;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}

async function loadReviews(): Promise<string | null> {
  // 1. Express backend
  try {
    const res = await fetch(`${backendUrl()}/reviews`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (res.ok) {
      const body = await res.json();
      if (body?.success && Array.isArray(body.data) && body.data.length > 0) {
        const data = sortReviews(body.data);
        return JSON.stringify({ success: true, count: data.length, data });
      }
    }
  } catch (error: any) {
    console.warn('Reviews: backend unavailable, reading database directly:', error?.message);
  }

  // 2. Direct database read (same MongoDB)
  try {
    const db = await connectToDatabase();
    if (db) {
      const reviews = await Review.find().sort({ rating: -1, createdAt: -1 }).lean();
      if (reviews && reviews.length > 0) {
        return JSON.stringify({ success: true, count: reviews.length, data: reviews });
      }
    }
  } catch (error: any) {
    console.warn('Reviews: database read failed:', error?.message);
  }
  return null;
}

function refreshReviews() {
  if (!refreshing) {
    refreshing = loadReviews()
      .then((payload) => {
        if (payload) setReviewsCache(payload);
        return payload;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function GET() {
  const cached = getReviewsCache();
  if (cached) {
    if (Date.now() - cached.fetchedAt < FRESH_MS) return jsonResponse(cached.data, 'HIT');
    void refreshReviews();
    return jsonResponse(cached.data, 'STALE');
  }

  const payload = await refreshReviews();
  if (payload) return jsonResponse(payload, 'MISS');
  return NextResponse.json({ success: true, count: AUTHENTIC_GOOGLE_REVIEWS.length, data: AUTHENTIC_GOOGLE_REVIEWS });
}

export async function POST(request: Request) {
  const raw = await request.text();
  // Prefer the backend so its Redis cache is invalidated too.
  try {
    const res = await fetch(`${backendUrl()}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: raw,
      cache: 'no-store',
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS * 2),
    });
    const data = await res.json().catch(() => ({ success: res.ok }));
    if (res.ok) {
      clearReviewsCache();
      return NextResponse.json(data, { status: res.status });
    }
  } catch {
    // fall through to direct DB write
  }

  try {
    const body = JSON.parse(raw || '{}');
    const db = await connectToDatabase();
    if (db) {
      const review = await Review.create({
        authorName: body.authorName || 'Google User',
        location: body.location || 'India',
        rating: Number(body.rating) || 5,
        comment: body.comment,
        avatar: body.avatar || '',
        dateText: body.dateText || 'Just now',
        isGoogleReview: true,
      });
      clearReviewsCache();
      return NextResponse.json({ success: true, data: review }, { status: 201 });
    }
    return NextResponse.json({ success: false, error: 'Database not connected' }, { status: 503 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
