import { OrderTrackingView } from '@/components/OrderTrackingView';
import { StoreShell } from '@/components/store/StoreShell';

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StoreShell>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <OrderTrackingView orderId={id} />
      </div>
    </StoreShell>
  );
}
