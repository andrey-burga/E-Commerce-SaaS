'use client';

import { Search } from 'lucide-react';
import { OrderStatus, PaymentStatus } from '@/types/store';

const PAYMENT_FILTERS: Array<{ value: '' | PaymentStatus; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'PROOF_UPLOADED', label: 'Por verificar' },
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'APPROVED', label: 'Aprobado' },
  { value: 'REJECTED', label: 'Rechazado' },
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: 'Nuevo',
  PROCESSING: 'En preparación',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

interface AdminOrdersFilterBarProps {
  paymentStatus: '' | PaymentStatus;
  onPaymentStatusChange: (status: '' | PaymentStatus) => void;
  orderStatus: '' | OrderStatus;
  onOrderStatusChange: (status: '' | OrderStatus) => void;
  search: string;
  onSearchChange: (search: string) => void;
}

export function AdminOrdersFilterBar(props: AdminOrdersFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-1 rounded-md bg-zinc-100 p-1">
        {PAYMENT_FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            onClick={() => props.onPaymentStatusChange(filter.value)}
            className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              props.paymentStatus === filter.value
                ? filter.value === 'PROOF_UPLOADED'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white text-zinc-900 shadow-sm'
                : filter.value === 'PROOF_UPLOADED'
                  ? 'text-amber-700 hover:bg-amber-100'
                  : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={props.search}
            onChange={(e) => props.onSearchChange(e.target.value)}
            placeholder="# pedido, correo o guía..."
            className="rounded-md border border-zinc-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-accent focus:outline-none"
          />
        </div>

        <select
          value={props.orderStatus}
          onChange={(e) => props.onOrderStatusChange(e.target.value as '' | OrderStatus)}
          aria-label="Filtrar por estado de envío"
          className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-accent focus:outline-none"
        >
          <option value="">Todos los envíos</option>
          {Object.entries(ORDER_STATUS_LABEL).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
