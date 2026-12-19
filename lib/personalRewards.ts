'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { fetchApi } from './apiConfig';
import type { CouponType } from './coupons';

export type PersonalReward = CouponType & {
  status: 'available' | 'pending' | 'used' | 'expired';
  sourceOrderId: string;
  readAt: string | null;
  createdAt: string;
};

const EVENT = 'sakthi-personal-reward-change';
let cache: { userId: string; data: PersonalReward | null; at: number } | null = null;
let pending: { userId: string; promise: Promise<PersonalReward | null> } | null = null;
let revision = 0;

function loadReward(userId: string): Promise<PersonalReward | null> {
  if (cache?.userId === userId && Date.now() - cache.at < 15000) return Promise.resolve(cache.data);
  if (pending?.userId === userId) return pending.promise;
  const currentRevision = revision;
  const promise = fetchApi<PersonalReward | null>('/coupons/mine').then((res) => {
    if (currentRevision !== revision) return loadReward(userId);
    if (!res.success) return cache?.userId === userId ? cache.data : null;
    const data = res.data || null;
    cache = { userId, data, at: Date.now() };
    return data;
  }).finally(() => {
    if (pending?.promise === promise) pending = null;
  });
  pending = { userId, promise };
  return promise;
}

export function invalidatePersonalReward() {
  revision += 1;
  cache = null;
  pending = null;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

export function usePersonalReward() {
  const { user } = useAuth();
  const userId = user?._id;
  const [state, setState] = useState<{ userId?: string; data: PersonalReward | null }>({ data: null });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const refresh = () => {
      void loadReward(userId).then((data) => { if (active) setState({ userId, data }); });
    };
    const sync = () => {
      if (cache?.userId === userId) setState({ userId, data: cache.data });
      else refresh();
    };
    refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    window.addEventListener(EVENT, sync);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(EVENT, sync);
    };
  }, [userId]);

  const markRead = useCallback(async () => {
    if (!userId) return false;
    const res = await fetchApi('/coupons/mine/read', { method: 'POST' });
    if (res.success && cache?.userId === userId && cache.data) {
      cache = { ...cache, data: { ...cache.data, readAt: new Date().toISOString() } };
      window.dispatchEvent(new Event(EVENT));
    }
    return res.success;
  }, [userId]);

  return { reward: state.userId === userId ? state.data : null, markRead };
}
