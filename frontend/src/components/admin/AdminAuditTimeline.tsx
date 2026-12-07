'use client';

import { AdminAuditEntry } from '@/types/admin';

export function AdminAuditTimeline({ logs }: { logs: AdminAuditEntry[] }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6">
      <h2 className="font-display text-base font-semibold text-zinc-900">
        Timeline de trazabilidad
      </h2>

      {logs.length === 0 ? (
        <p className="mt-4 text-xs text-zinc-500">Sin eventos registrados.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {logs.map((entry) => (
            <li
              key={entry.id}
              className="border-b border-zinc-100 pb-4 last:border-b-0 last:pb-0 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-zinc-900">
                  {entry.previousStatus} → {entry.newStatus}
                </span>
                <span className="font-mono tabular-nums text-zinc-500">
                  {new Date(entry.createdAt).toLocaleString('es-CO')}
                </span>
              </div>

              {entry.notes && <p className="text-xs text-zinc-700">{entry.notes}</p>}

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                <span>
                  Responsable:{' '}
                  {entry.changedBy
                    ? `${entry.changedBy.fullName} (${entry.changedBy.role})`
                    : 'Sistema / Comprador'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">IP: {entry.ipAddress ?? 'N/D'}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
