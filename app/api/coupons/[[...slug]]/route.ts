import { NextResponse } from 'next/server';

// Proxies /api/coupons/* to the Express backend, which owns coupon storage and validation.
function backendUrl() {
  return process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
}

function authHeaders(request: Request) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const authorization = request.headers.get('authorization');
  const cookie = request.headers.get('cookie')?.match(/(?:^|; )auth_token=([^;]+)/)?.[1];
  if (authorization) headers.set('Authorization', authorization);
  else if (cookie) headers.set('Authorization', `Bearer ${decodeURIComponent(cookie)}`);
  return headers;
}

async function proxy(request: Request) {
  try {
    const url = new URL(request.url);
    const subPath = url.pathname.replace(/^\/api\/coupons/, '');
    const hasBody = request.method !== 'GET' && request.method !== 'DELETE';
    const response = await fetch(`${backendUrl()}/coupons${subPath}${url.search}`, {
      method: request.method,
      headers: authHeaders(request),
      body: hasBody ? await request.text() : undefined,
      cache: 'no-store',
    });
    const text = await response.text();
    let data: any = { success: response.ok };
    if (text && text.trim()) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { success: false, error: 'Invalid JSON response from server' };
      }
    }
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ success: false, error: 'Coupon service unavailable' }, { status: 503 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
