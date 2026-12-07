import { AdminShippingManager } from '@/components/admin/AdminShippingManager';

export default function AdminShippingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">Zonas de envío</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Configura tarifas y tiempos de entrega por departamento y ciudad.
        </p>
      </div>
      <AdminShippingManager />
    </div>
  );
}
