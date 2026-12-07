'use client';

import { useState } from 'react';
import { Upload } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiFetch } from '@/lib/api';

interface TransferProofUploaderProps {
  orderId: string;
  orderAccessToken: string | null;
  onSuccess: () => void;
}

export function TransferProofUploader({
  orderId,
  orderAccessToken,
  onSuccess,
}: TransferProofUploaderProps) {
  const { config } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploaded = await apiFetch<{ url: string }>('/api/upload/proof', {
        method: 'POST',
        body: formData,
      });

      await apiFetch(`/api/orders/${orderId}/proof`, {
        method: 'POST',
        headers: orderAccessToken ? { 'x-order-token': orderAccessToken } : {},
        body: JSON.stringify({
          paymentProofUrl: uploaded.url,
          ...(orderAccessToken ? { orderAccessToken } : {}),
        }),
      });

      setFile(null);
      onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el comprobante');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5 rounded-lg border border-zinc-200 bg-white p-6">
      <div>
        <h3 className="font-display text-base font-semibold text-zinc-900">
          Datos para transferencia bancaria
        </h3>
        {config.bankDetails ? (
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Banco</dt>
              <dd className="font-medium text-zinc-900">{config.bankDetails.bankName}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Tipo de cuenta</dt>
              <dd className="font-medium text-zinc-900">{config.bankDetails.accountType}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Número de cuenta</dt>
              <dd className="font-mono font-medium tabular-nums text-zinc-900">
                {config.bankDetails.accountNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Titular / Documento</dt>
              <dd className="font-medium text-zinc-900">
                {config.bankDetails.holderName} · {config.bankDetails.documentId}
              </dd>
            </div>
            {config.bankDetails.instructions && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-zinc-500">Instrucciones</dt>
                <dd className="text-zinc-700">{config.bankDetails.instructions}</dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="mt-2 text-xs text-zinc-500">
            Solicita los datos bancarios de la tienda para realizar tu transferencia.
          </p>
        )}
      </div>

      <form onSubmit={handleUpload} className="space-y-3 border-t border-zinc-100 pt-4">
        <label className="block text-xs font-medium text-zinc-700">
          Adjuntar comprobante (JPG, PNG o WEBP, máx. 5MB)
        </label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-zinc-600 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-zinc-800 hover:file:bg-zinc-200"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={!file || uploading}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{uploading ? 'Subiendo comprobante...' : 'Enviar comprobante'}</span>
        </button>
      </form>
    </div>
  );
}
