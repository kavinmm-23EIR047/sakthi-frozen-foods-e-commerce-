import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Review from '@/models/Review';
import { clearReviewsCache } from '@/lib/reviewsCache';

import { requireAdmin } from '@/lib/auth';

function backendUrl() {
  return process.env.BACKEND_API_URL || 'http://localhost:5000/api';
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const authError = await requireAdmin();
    if (authError) return NextResponse.json({ success: false, error: authError.error }, { status: authError.status });

    // Delete through the backend first so its review cache is cleared as well.
    const authorization = request.headers.get('authorization');
    const cookieToken = request.headers.get('cookie')?.match(/(?:^|; )auth_token=([^;]+)/)?.[1];
    const bearer = authorization || (cookieToken ? `Bearer ${decodeURIComponent(cookieToken)}` : '');
    if (bearer) {
      try {
        const res = await fetch(`${backendUrl()}/reviews/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: bearer },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          clearReviewsCache();
          return NextResponse.json({ success: true, message: 'Review deleted successfully' });
        }
      } catch {
        // fall back to direct DB delete
      }
    }

    const db = await connectToDatabase();
    if (!db) return NextResponse.json({ success: false, error: 'MongoDB is not connected.' }, { status: 503 });
    const deleted = await Review.findByIdAndDelete(id);
    clearReviewsCache();
    if (!deleted) return NextResponse.json({ success: false, error: 'Review not found' }, { status: 404 });
    return NextResponse.json({ success: true, message: 'Review deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
