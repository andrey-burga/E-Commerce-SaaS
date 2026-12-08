import { CheckoutForm } from '@/components/CheckoutForm';
import { StoreShell } from '@/components/store/StoreShell';

export default function CheckoutPage() {
  return (
    <StoreShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="mb-8 font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
          Finalizar compra
        </h1>
        <CheckoutForm />
      </div>
    </StoreShell>
  );
}
