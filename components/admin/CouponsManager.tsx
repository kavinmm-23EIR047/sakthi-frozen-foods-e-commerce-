'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Edit, Loader2, Plus, Search, Square, TicketPercent, Trash2, Wand2, X } from 'lucide-react';
import { fetchApi } from '@/lib/apiConfig';
import { invalidateCouponCache } from '@/lib/coupons';
import type { ProductType } from '@/lib/types';
import RewardSettingsManager from './RewardSettingsManager';

type AdminCoupon = {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  appliesTo: 'all' | 'selected';
  productIds: string[];
  minOrderAmount: number;
  maxDiscount: number;
  isActive: boolean;
  isPublic: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  ownerIds: string[];
};

type FormState = {
  code: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: string;
  maxDiscount: string;
  minOrderAmount: string;
  appliesTo: 'all' | 'selected';
  productIds: string[];
  isActive: boolean;
  isPublic: boolean;
  startsAt: string;
  expiresAt: string;
  ownerIds: string[];
  customerSpecific: boolean;
};

type CustomerOption = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  totalOrders: number;
  totalSpent: number;
};

const EMPTY_FORM: FormState = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '',
  maxDiscount: '',
  minOrderAmount: '',
  appliesTo: 'all',
  productIds: [],
  isActive: true,
  isPublic: true,
  startsAt: '',
  expiresAt: '',
  ownerIds: [],
  customerSpecific: false,
};

const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');

function couponStatus(c: AdminCoupon) {
  const now = Date.now();
  if (!c.isActive) return { label: 'Paused', cls: 'bg-stone-100 text-stone-600 border-stone-200' };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { label: 'Expired', cls: 'bg-red-50 text-red-700 border-red-200' };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: 'Scheduled', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'Live', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
}

export default function CouponsManager({ products }: { products: ProductType[] }) {
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [customerQuery, setCustomerQuery] = useState('');

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    const res = await fetchApi<AdminCoupon[]>('/coupons');
    if (res.success && Array.isArray(res.data)) {
      setCoupons(res.data);
      setError('');
    } else {
      setError(res.error || 'Could not load coupons');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  useEffect(() => {
    void fetchApi<CustomerOption[]>('/users').then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setCustomers(res.data.filter((customer) => customer.role !== 'Admin'));
      }
    });
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setProductQuery('');
    setCustomerQuery('');
    setCustomerQuery('');
    setModalOpen(true);
  };

  const openEdit = (c: AdminCoupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '',
      minOrderAmount: c.minOrderAmount ? String(c.minOrderAmount) : '',
      appliesTo: c.appliesTo,
      productIds: c.productIds,
      isActive: c.isActive,
      isPublic: c.isPublic,
      startsAt: toDateInput(c.startsAt),
      expiresAt: toDateInput(c.expiresAt),
      ownerIds: c.ownerIds || [],
      customerSpecific: (c.ownerIds || []).length > 0,
    });
    setFormError('');
    setProductQuery('');
    setModalOpen(true);
  };

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const list = q
      ? products.filter((p) => `${p.name} ${p.category} ${p.weight} ${p.code}`.toLowerCase().includes(q))
      : products;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [products, productQuery]);

  const allFilteredSelected = filteredProducts.length > 0 && filteredProducts.every((p) => form.productIds.includes(p.id));

  const toggleProduct = (id: string) =>
    setForm((f) => ({ ...f, productIds: f.productIds.includes(id) ? f.productIds.filter((x) => x !== id) : [...f.productIds, id] }));

  const toggleAllFiltered = () =>
    setForm((f) => {
      const ids = filteredProducts.map((p) => p.id);
      return allFilteredSelected
        ? { ...f, productIds: f.productIds.filter((id) => !ids.includes(id)) }
        : { ...f, productIds: Array.from(new Set([...f.productIds, ...ids])) };
    });

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const suffix = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const value = Number(form.discountValue) || 10;
    setForm((f) => ({ ...f, code: `SAKTHI${Math.round(value)}${suffix}` }));
  };

  // Live preview on a sample ₹500 item
  const preview = useMemo(() => {
    const value = Number(form.discountValue) || 0;
    if (value <= 0) return null;
    const sample = 500;
    let d = form.discountType === 'percentage' ? (sample * value) / 100 : value;
    const cap = Number(form.maxDiscount) || 0;
    if (form.discountType === 'percentage' && cap > 0) d = Math.min(d, cap);
    d = Math.round(Math.min(d, sample));
    return { sample, discount: d, final: sample - d };
  }, [form.discountType, form.discountValue, form.maxDiscount]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const value = Number(form.discountValue);
    if (!form.code.trim()) return setFormError('Enter a coupon code');
    if (!Number.isFinite(value) || value <= 0) return setFormError('Enter a discount value greater than 0');
    if (form.discountType === 'percentage' && value > 90) return setFormError('Percentage cannot exceed 90%');
    if (form.appliesTo === 'selected' && form.productIds.length === 0) return setFormError('Select at least one product');
    if (form.customerSpecific && form.ownerIds.length === 0) return setFormError('Select at least one customer');

    setSaving(true);
    const payload = {
      ...form,
      ownerIds: form.customerSpecific ? form.ownerIds : [],
      code: form.code.trim().toUpperCase(),
      discountValue: value,
      maxDiscount: Number(form.maxDiscount) || 0,
      minOrderAmount: Number(form.minOrderAmount) || 0,
      startsAt: form.startsAt ? new Date(`${form.startsAt}T00:00:00`).toISOString() : null,
      expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null,
    };
    const res = await fetchApi<AdminCoupon>(editingId ? `/coupons/${editingId}` : '/coupons', {
      method: editingId ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.success) return setFormError(res.error || 'Could not save coupon');
    invalidateCouponCache();
    setModalOpen(false);
    void loadCoupons();
  };

  const handleToggleActive = async (c: AdminCoupon) => {
    setCoupons((list) => list.map((x) => (x.id === c.id ? { ...x, isActive: !x.isActive } : x)));
    const res = await fetchApi(`/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ ...c, isActive: !c.isActive }) });
    if (!res.success) {
      alert(res.error || 'Could not update coupon');
      void loadCoupons();
    }
    invalidateCouponCache();
  };

  const handleDelete = async (c: AdminCoupon) => {
    if (!confirm(`Delete coupon ${c.code}? Customers will no longer be able to use it.`)) return;
    const res = await fetchApi(`/coupons/${c.id}`, { method: 'DELETE' });
    if (!res.success) return alert(res.error || 'Could not delete coupon');
    invalidateCouponCache();
    setCoupons((list) => list.filter((x) => x.id !== c.id));
  };

  const inputCls =
    'w-full rounded-xl border border-[#4F534C]/25 bg-white px-3 py-2.5 text-sm font-semibold text-[#1E201D] outline-none focus:ring-2 focus:ring-[#656B4F]';
  const labelCls = 'mb-1 block text-xs font-bold text-[#1E201D]';

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-poppins text-xl font-bold text-[#1E201D]">Coupons & Offers</h2>
          <p className="mt-0.5 text-xs text-[#61665D]">Create codes for all products or specific ones. Live public coupons appear on product cards.</p>
        </div>
        <button
          onClick={openCreate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#656B4F] px-5 py-2.5 text-xs font-bold text-white shadow transition-all hover:bg-[#50563D] sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Create Coupon
        </button>
      </div>

      <RewardSettingsManager />
      <h3 className="text-base font-black text-[#1E201D]">General coupons</h3>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p>}

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-2xl border border-[#4F534C]/15 bg-white" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#4F534C]/25 bg-white p-10 text-center">
          <TicketPercent className="mx-auto mb-2 h-10 w-10 text-[#656B4F]/40" />
          <p className="text-sm font-bold text-[#1E201D]">No coupons yet</p>
          <p className="mt-1 text-xs text-[#61665D]">Create your first coupon to offer a percentage or flat discount.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {coupons.map((c) => {
            const status = couponStatus(c);
            const selectedNames = c.productIds.map((id) => productMap.get(id)?.name).filter(Boolean) as string[];
            return (
              <article key={c.id} className="flex flex-col rounded-2xl border border-[#4F534C]/15 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded-lg border border-dashed border-[#E06A26]/60 bg-[#FFF6EF] px-2 py-1 font-mono text-sm font-black tracking-wider text-[#E06A26]">
                      {c.code}
                    </span>
                    <p className="mt-2 text-lg font-black text-[#1E201D]">
                      {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                      {c.discountType === 'percentage' && c.maxDiscount > 0 && (
                        <span className="ml-1 text-xs font-bold text-[#61665D]">up to ₹{c.maxDiscount}</span>
                      )}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black uppercase ${status.cls}`}>{status.label}</span>
                </div>

                {c.description && <p className="mt-1 line-clamp-2 text-xs text-[#61665D]">{c.description}</p>}

                <dl className="mb-3 mt-3 space-y-1 text-[11px] font-semibold text-[#52574E]">
                  <div className="flex justify-between gap-2">
                    <dt>Applies to</dt>
                    <dd className="truncate text-right font-bold text-[#1E201D]" title={selectedNames.join(', ')}>
                      {c.appliesTo === 'all' ? 'All products' : `${c.productIds.length} selected product${c.productIds.length === 1 ? '' : 's'}`}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Min order</dt>
                    <dd className="font-bold text-[#1E201D]">{c.minOrderAmount > 0 ? `₹${c.minOrderAmount}` : 'None'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Valid</dt>
                    <dd className="font-bold text-[#1E201D]">
                      {c.startsAt ? new Date(c.startsAt).toLocaleDateString('en-IN') : 'Now'} → {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'No expiry'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Shown on product cards</dt>
                    <dd className="font-bold text-[#1E201D]">{c.isPublic ? 'Yes' : 'No (code only)'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Customer access</dt>
                    <dd className="font-bold text-[#1E201D]">{c.ownerIds?.length ? `${c.ownerIds.length} selected account${c.ownerIds.length === 1 ? '' : 's'}` : 'All signed-in or guest users'}</dd>
                  </div>
                </dl>

                {c.appliesTo === 'selected' && selectedNames.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedNames.slice(0, 4).map((name, i) => (
                      <span key={`${name}-${i}`} className="max-w-[140px] truncate rounded-md bg-[#EAF0E5] px-1.5 py-0.5 text-[10px] font-bold text-[#50563D]">{name}</span>
                    ))}
                    {selectedNames.length > 4 && <span className="rounded-md bg-[#EAF0E5] px-1.5 py-0.5 text-[10px] font-bold text-[#50563D]">+{selectedNames.length - 4} more</span>}
                  </div>
                )}

                <div className="mt-auto flex items-center gap-2 border-t border-[#4F534C]/10 pt-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#52574E]">
                    <input type="checkbox" checked={c.isActive} onChange={() => handleToggleActive(c)} className="h-4 w-4 accent-[#656B4F]" />
                    Active
                  </label>
                  <div className="ml-auto flex gap-1">
                    <button onClick={() => openEdit(c)} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50" aria-label={`Edit ${c.code}`}>
                      <Edit className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(c)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${c.code}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={() => !saving && setModalOpen(false)}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[#4F534C]/15 px-5 py-4">
              <h3 className="flex items-center gap-2 text-base font-black text-[#1E201D]">
                <TicketPercent className="h-5 w-5 text-[#E06A26]" />
                {editingId ? 'Edit Coupon' : 'Create Coupon'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-[#61665D] hover:bg-stone-100" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Coupon code *</label>
                  <div className="flex gap-2">
                    <input
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
                      maxLength={30}
                      placeholder="e.g. FROZEN10"
                      className={`${inputCls} font-mono tracking-wider`}
                    />
                    <button type="button" onClick={generateCode} className="shrink-0 rounded-xl border border-[#656B4F]/30 px-3 text-[#50563D] hover:bg-[#EAF0E5]" title="Generate code">
                      <Wand2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Short description</label>
                  <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} placeholder="e.g. Weekend special" className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Discount type *</label>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EAF0E5] p-1">
                  {(['percentage', 'flat'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, discountType: t })}
                      className={`rounded-lg py-2 text-xs font-black transition-colors ${form.discountType === t ? 'bg-[#656B4F] text-white shadow-sm' : 'text-[#50563D] hover:bg-white/70'}`}
                    >
                      {t === 'percentage' ? 'Percentage (%)' : 'Flat amount (₹)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>{form.discountType === 'percentage' ? 'Discount % *' : 'Discount ₹ *'}</label>
                  <input type="number" min={0} max={form.discountType === 'percentage' ? 90 : undefined} step={form.discountType === 'percentage' ? 0.5 : 1} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} placeholder={form.discountType === 'percentage' ? '10' : '50'} className={inputCls} />
                </div>
                {form.discountType === 'percentage' && (
                  <div>
                    <label className={labelCls}>Max discount ₹</label>
                    <input type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} placeholder="No cap" className={inputCls} />
                  </div>
                )}
                <div>
                  <label className={labelCls}>Min order ₹</label>
                  <input type="number" min={0} value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} placeholder="None" className={inputCls} />
                </div>
              </div>

              {preview && (
                <p className="rounded-xl bg-[#FFF6EF] px-3 py-2 text-xs font-semibold text-[#7A3410]">
                  Example: on a ₹{preview.sample} cart the customer saves <strong>₹{preview.discount}</strong> and pays <strong>₹{preview.final}</strong> for items (rounded to the nearest rupee).
                </p>
              )}

              <div>
                <label className={labelCls}>Applies to *</label>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EAF0E5] p-1">
                  {(['all', 'selected'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, appliesTo: t })}
                      className={`rounded-lg py-2 text-xs font-black transition-colors ${form.appliesTo === t ? 'bg-[#656B4F] text-white shadow-sm' : 'text-[#50563D] hover:bg-white/70'}`}
                    >
                      {t === 'all' ? 'All products' : 'Selected products'}
                    </button>
                  ))}
                </div>
              </div>

              {form.appliesTo === 'selected' && (
                <div className="rounded-2xl border border-[#4F534C]/15">
                  <div className="flex flex-wrap items-center gap-2 border-b border-[#4F534C]/10 p-2.5">
                    <div className="relative min-w-0 flex-1">
                      <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61665D]" />
                      <input value={productQuery} onChange={(e) => setProductQuery(e.target.value)} placeholder="Search products" className="w-full rounded-lg border border-[#4F534C]/20 py-2 pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-[#656B4F]" />
                    </div>
                    <button type="button" onClick={toggleAllFiltered} className="flex items-center gap-1.5 rounded-lg border border-[#656B4F]/30 px-2.5 py-2 text-xs font-bold text-[#50563D] hover:bg-[#EAF0E5]">
                      {allFilteredSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                      {allFilteredSelected ? 'Unselect all' : 'Select all'}
                    </button>
                    <span className="w-full text-[11px] font-bold text-[#656B4F] sm:w-auto">{form.productIds.length} selected</span>
                  </div>
                  <ul className="max-h-60 divide-y divide-[#4F534C]/10 overflow-y-auto">
                    {filteredProducts.map((p) => {
                      const checked = form.productIds.includes(p.id);
                      return (
                        <li key={p.id}>
                          <label className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-xs ${checked ? 'bg-[#F4F8F0]' : 'hover:bg-stone-50'}`}>
                            <input type="checkbox" checked={checked} onChange={() => toggleProduct(p.id)} className="h-4 w-4 shrink-0 accent-[#656B4F]" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-bold text-[#1E201D]">{p.name}</span>
                              <span className="text-[10px] text-[#61665D]">{p.weight} · {p.category}</span>
                            </span>
                            <span className="shrink-0 font-black text-[#50563D]">₹{p.price}</span>
                          </label>
                        </li>
                      );
                    })}
                    {filteredProducts.length === 0 && <li className="p-4 text-center text-xs text-[#61665D]">No products match.</li>}
                  </ul>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Starts on</label>
                  <input type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Expires on</label>
                  <input type="date" value={form.expiresAt} min={form.startsAt || undefined} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className={inputCls} />
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1E201D]">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 accent-[#656B4F]" />
                  Active
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1E201D]">
                  <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} className="h-4 w-4 accent-[#656B4F]" />
                  Show &quot;coupon available&quot; on product cards
                </label>
              </div>

              <div className="rounded-2xl border border-[#4F534C]/15 p-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-[#1E201D]">
                  <input
                    type="checkbox"
                    checked={form.customerSpecific}
                    onChange={(e) => setForm({ ...form, customerSpecific: e.target.checked, ownerIds: e.target.checked ? form.ownerIds : [] })}
                    className="h-4 w-4 accent-[#656B4F]"
                  />
                  Assign this coupon to selected customers only
                </label>
                {form.customerSpecific && (
                  <div className="mt-3">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61665D]" />
                      <input
                        value={customerQuery}
                        onChange={(e) => setCustomerQuery(e.target.value)}
                        placeholder="Search customers by name, email or phone"
                        className="w-full rounded-lg border border-[#4F534C]/20 py-2 pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-[#656B4F]"
                      />
                    </div>
                    <div className="mt-2 max-h-44 divide-y divide-[#4F534C]/10 overflow-y-auto rounded-xl border border-[#4F534C]/10">
                      {customers
                        .filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(customerQuery.trim().toLowerCase()))
                        .map((customer) => {
                          const checked = form.ownerIds.includes(customer.id);
                          return (
                            <label key={customer.id} className={`flex cursor-pointer items-start gap-3 px-2 py-2 text-xs sm:items-center sm:px-3 ${checked ? 'bg-[#F4F8F0]' : 'hover:bg-stone-50'}`}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => setForm({
                                  ...form,
                                  ownerIds: e.target.checked
                                    ? [...form.ownerIds, customer.id]
                                    : form.ownerIds.filter((id) => id !== customer.id),
                                })}
                                className="h-4 w-4 shrink-0 accent-[#656B4F]"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-bold text-[#1E201D]">{customer.name}</span>
                                <span className="block truncate text-[10px] text-[#61665D]">{customer.email} · {customer.phone}</span>
                              </span>
                              <span className="max-w-[88px] shrink-0 text-right text-[9px] font-bold leading-tight text-[#50563D] sm:max-w-none sm:text-[10px]">
                                {customer.totalOrders} orders<br />₹{customer.totalSpent.toLocaleString('en-IN')} spent
                              </span>
                            </label>
                          );
                        })}
                    </div>
                    <p className="mt-2 text-[10px] font-semibold text-[#61665D]">
                      {form.ownerIds.length} customer{form.ownerIds.length === 1 ? '' : 's'} selected
                    </p>
                  </div>
                )}
              </div>

              {formError && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">{formError}</p>}
            </div>

            <div className="flex gap-2 border-t border-[#4F534C]/15 px-3 py-3 sm:px-5">
              <button type="button" onClick={() => setModalOpen(false)} className="flex-1 rounded-xl border border-stone-300 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 sm:flex-none sm:px-5">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#656B4F] py-2.5 text-sm font-black text-white hover:bg-[#50563D] disabled:opacity-60 sm:ml-auto sm:flex-none sm:px-6">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? 'Save Changes' : 'Create Coupon'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
