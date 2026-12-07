import { AdminOrdersTable } from '@/components/admin/AdminOrdersTable';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">Gestión de pedidos</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Verifica comprobantes de transferencia y actualiza estados de despacho.
        </p>
      </div>
      <AdminOrdersTable />
    </div>
  );
}
