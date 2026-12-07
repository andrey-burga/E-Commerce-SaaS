'use client';

import { formatCurrency } from '@/lib/api';
import { PaymentMethod, ShippingZone } from '@/types/store';

interface CheckoutShippingFieldsProps {
  fullName: string;
  setFullName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  department: string;
  departments: string[];
  onDepartmentChange: (dept: string) => void;
  zoneId: string;
  setZoneId: (id: string) => void;
  citiesForDepartment: ShippingZone[];
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  activePaymentMethods: PaymentMethod[];
}

export function CheckoutShippingFields(props: CheckoutShippingFieldsProps) {
  return (
    <div className="space-y-6 rounded-lg border border-zinc-200 bg-white p-6 lg:col-span-7">
      <h2 className="font-display text-lg font-semibold text-zinc-900">Datos de envío</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-zinc-700">Nombre completo</label>
          <input
            type="text"
            required
            minLength={2}
            value={props.fullName}
            onChange={(e) => props.setFullName(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Correo electrónico</label>
          <input
            type="email"
            required
            value={props.email}
            onChange={(e) => props.setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Teléfono</label>
          <input
            type="tel"
            required
            minLength={5}
            value={props.phone}
            onChange={(e) => props.setPhone(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Dirección de entrega</label>
          <input
            type="text"
            required
            minLength={5}
            value={props.address}
            onChange={(e) => props.setAddress(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Departamento</label>
          <select
            required
            value={props.department}
            onChange={(e) => props.onDepartmentChange(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
          >
            {props.departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Ciudad</label>
          <select
            required
            value={props.zoneId}
            onChange={(e) => props.setZoneId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
          >
            {props.citiesForDepartment.map((z) => (
              <option key={z.id} value={z.id}>
                {z.city} ({formatCurrency(z.cost)} · {z.estimatedDays})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700">Notas adicionales (opcional)</label>
        <textarea
          rows={2}
          maxLength={500}
          value={props.notes}
          onChange={(e) => props.setNotes(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div className="border-t border-zinc-100 pt-5 space-y-3">
        <h3 className="font-display text-base font-semibold text-zinc-900">Método de pago</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {props.activePaymentMethods.map((method) => (
            <label
              key={method}
              className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 text-sm font-medium ${
                props.paymentMethod === method
                  ? 'border-accent bg-zinc-50 text-zinc-900'
                  : 'border-zinc-200 text-zinc-600'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                checked={props.paymentMethod === method}
                onChange={() => props.setPaymentMethod(method)}
              />
              <span>{method === 'MERCADOPAGO' ? 'Mercado Pago' : 'Transferencia Bancaria'}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
