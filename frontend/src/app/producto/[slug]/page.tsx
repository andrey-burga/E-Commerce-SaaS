import { ProductDetailView } from '@/components/ProductDetailView';
import { StoreShell } from '@/components/store/StoreShell';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <StoreShell>
      <ProductDetailView slug={slug} />
    </StoreShell>
  );
}
