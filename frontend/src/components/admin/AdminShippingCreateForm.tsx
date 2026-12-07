'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

interface AdminShippingCreateFormProps {
  onCreated: () => void;
  onError: (msg: string | null) => void;
}

export function AdminShippingCreateForm({ onCreated, onError }: AdminShippingCreateFormProps) {
  const { authFetch } = useAuth();
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState('');
  const [cost, setCost] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    onError(null);
    try {
      await authFetch('/api/shipping/zones', {
        method: 'POST',
        body: JSON.stringify({
          department: department.trim(),
          city: city.trim(),
          cost: Number(cost),
          estimatedDays: estimatedDays.trim(),
          isActive: true,
        }),
      });
      setDepartment('');
      setCity('');
      setCost('');
      setEstimatedDays('');
      onCreated();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'No se pudo crear la zona');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleCreate}
      className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-5 sm:grid-cols-5 sm:items-end"
    >
      <div>
        <label className="block text-xs font-medium text-zinc-700">Departamento</label>
        <input
          type="text"
          required
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-zinc-700">Ciudad</label>
        <input
          type="text"
          required
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-zinc-700">Costo envío</label>
        <input
          type="number"
          required
          min="0"
          step="0.01"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-zinc-700">Días estimados</label>
        <input
          type="text"
          required
          placeholder="2-4 días hábiles"
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        Agregar zona
      </button>
    </form>
  );
}
