import { OrderTrackingView } from '@/components/OrderTrackingView';

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <OrderTrackingView orderId={id} />
    </div>
  );
}
