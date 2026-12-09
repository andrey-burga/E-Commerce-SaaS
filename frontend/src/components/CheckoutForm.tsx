'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { apiFetch } from '@/lib/api';
import { getStoreBasePath, useStoreHref } from '@/lib/store-url';
import { saveOrderAccessToken } from '@/lib/orderTokens';
import { DiscountType, PaymentMethod, ShippingZone } from '@/types/store';
import { CheckoutShippingFields } from './CheckoutShippingFields';
import { AppliedCouponInfo, CheckoutSummary } from './CheckoutSummary';

interface CreateOrderResponse {
  order: { id: string; orderNumber: number };
  orderAccessToken: string;
}

interface ValidateCouponResponse {
  code: string;
  discountType: DiscountType;
  value: number;
  discountAmount: number;
}

export function CheckoutForm() {
  const router = useRouter();
  const { config } = useStore();
  const { items, subtotal, clearCart } = useCart();
  const homeHref = useStoreHref('/');

  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [department, setDepartment] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TRANSFER');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  useEffect(() => {
    if (config.activePaymentMethods.length > 0) {
      setPaymentMethod(config.activePaymentMethods[0]);
    }
  }, [config.activePaymentMethods]);

  useEffect(() => {
    apiFetch<ShippingZone[]>('/api/shipping/zones')
      .then((data) => {
        setZones(data);
        if (data.length > 0) {
          setDepartment(data[0].department);
          setZoneId(data[0].id);
        }
      })
      .catch(() => setZones([]));
  }, []);

  const departments = useMemo(() => Array.from(new Set(zones.map((z) => z.department))), [zones]);
  const citiesForDepartment = useMemo(
    () => zones.filter((z) => z.department === department),
    [zones, department]
  );
  const selectedZone = useMemo(() => zones.find((z) => z.id === zoneId) ?? null, [zones, zoneId]);

  function handleDepartmentChange(nextDept: string) {
    setDepartment(nextDept);
    const firstCity = zones.find((z) => z.department === nextDept);
    setZoneId(firstCity?.id ?? '');
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    setCouponError(null);
    try {
      const res = await apiFetch<ValidateCouponResponse>('/api/orders/validate-coupon', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      });
      setAppliedCoupon(res);
      setCouponInput(res.code);
    } catch (err: unknown) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Cupón no válido');
    } finally {
      setValidatingCoupon(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0 || !selectedZone) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await apiFetch<CreateOrderResponse>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            ...(item.selectedOptions ? { selectedOptions: item.selectedOptions } : {}),
          })),
          shippingZoneId: selectedZone.id,
          paymentMethod,
          ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
          guestInfo: {
            fullName,
            email,
            phone,
            address,
            city: `${selectedZone.city}, ${selectedZone.department}`,
            ...(notes.trim() ? { notes: notes.trim() } : {}),
          },
        }),
      });

      saveOrderAccessToken(response.order.id, response.orderAccessToken);
      clearCart();
      const basePath = getStoreBasePath();
      const targetPath = basePath
        ? `${basePath}/pedido/${response.order.id}`
        : `/pedido/${response.order.id}`;
      router.push(targetPath);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar tu orden');
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-zinc-200 bg-white p-10 text-center">
        <p className="text-sm text-zinc-600">No tienes productos en tu bolsa para finalizar compra.</p>
        <Link
          href={homeHref}
          className="mt-4 inline-block rounded-md bg-primary px-5 py-2.5 text-xs font-semibold text-white"
        >
          Explorar catálogo
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid items-start gap-8 lg:grid-cols-12">
      <CheckoutShippingFields
        fullName={fullName}
        setFullName={setFullName}
        email={email}
        setEmail={setEmail}
        phone={phone}
        setPhone={setPhone}
        address={address}
        setAddress={setAddress}
        notes={notes}
        setNotes={setNotes}
        department={department}
        departments={departments}
        onDepartmentChange={handleDepartmentChange}
        zoneId={zoneId}
        setZoneId={setZoneId}
        citiesForDepartment={citiesForDepartment}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        activePaymentMethods={config.activePaymentMethods}
      />

      <CheckoutSummary
        items={items}
        subtotal={subtotal}
        selectedZone={selectedZone}
        submitting={submitting}
        error={error}
        couponInput={couponInput}
        onCouponInputChange={setCouponInput}
        appliedCoupon={appliedCoupon}
        couponError={couponError}
        validatingCoupon={validatingCoupon}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
      />
    </form>
  );
}
