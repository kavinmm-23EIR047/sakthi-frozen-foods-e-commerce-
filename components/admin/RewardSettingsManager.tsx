'use client';

import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { fetchApi } from '@/lib/apiConfig';

type Settings = {
  enabled: boolean;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxDiscount: number;
  firstOrderMinAmount: number;
  minOrderAmount: number;
  validityDays: number;
};

export default function RewardSettingsManager() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchApi<Settings>('/coupons/reward-settings').then((res) => {
      if (!active) return;
      if (res.success && res.data) setSettings(res.data);
      else setMessage(res.error || 'Could not load reward settings');
    });
    return () => { active = false; };
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage('');
    const res = await fetchApi<Settings>('/coupons/reward-settings', { method: 'PUT', body: JSON.stringify(settings) });
    setSaving(false);
    setMessage(res.success ? 'Reward settings saved.' : res.error || 'Could not save reward settings');
  };

  const input = 'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-[#1E201D]';
  return (
    <section className="rounded-2xl border border-[#656B4F]/25 bg-[#F4F8F0] p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-black text-[#1E201D]"><Gift className="h-5 w-5 text-[#656B4F]" /> First order reward</h3>
      <p className="mt-1 text-xs font-semibold text-[#52574E]">Automatically email a unique coupon after a qualifying first paid order. Set either minimum to 0 for no limit.</p>
      {settings && (
        <form onSubmit={save} className="mt-4 space-y-3">
          <label className="flex items-center gap-2 text-sm font-bold text-[#1E201D]">
            <input type="checkbox" checked={settings.enabled} onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })} className="accent-[#656B4F]" /> Enable first order rewards
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-bold">Discount type
              <select className={input} value={settings.discountType} onChange={(e) => setSettings({ ...settings, discountType: e.target.value as Settings['discountType'] })}>
                <option value="percentage">Percentage (%)</option><option value="flat">Flat amount (₹)</option>
              </select>
            </label>
            <label className="text-xs font-bold">Discount value
              <input required type="number" min="1" max={settings.discountType === 'percentage' ? 90 : undefined} step="0.01" className={input} value={settings.discountValue} onChange={(e) => setSettings({ ...settings, discountValue: Number(e.target.value) })} />
            </label>
            {settings.discountType === 'percentage' && <label className="text-xs font-bold">Maximum discount ₹ (0 for no cap)
              <input required type="number" min="0" step="0.01" className={input} value={settings.maxDiscount} onChange={(e) => setSettings({ ...settings, maxDiscount: Number(e.target.value) })} />
            </label>}
            <label className="text-xs font-bold">Minimum first order ₹ (0 for any amount)
              <input required type="number" min="0" step="1" className={input} value={settings.firstOrderMinAmount} onChange={(e) => setSettings({ ...settings, firstOrderMinAmount: Number(e.target.value) })} />
            </label>
            <label className="text-xs font-bold">Minimum second-order coupon purchase ₹ (0 for any amount)
              <input required type="number" min="0" step="1" className={input} value={settings.minOrderAmount} onChange={(e) => setSettings({ ...settings, minOrderAmount: Number(e.target.value) })} />
            </label>
            <label className="text-xs font-bold">Valid for days
              <input required type="number" min="1" max="365" step="1" className={input} value={settings.validityDays} onChange={(e) => setSettings({ ...settings, validityDays: Number(e.target.value) })} />
            </label>
          </div>
          <button type="submit" disabled={saving} className="rounded-lg bg-[#50563D] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save reward settings'}</button>
        </form>
      )}
      {message && <p role="status" className="mt-2 text-xs font-bold text-[#50563D]">{message}</p>}
    </section>
  );
}
