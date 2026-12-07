import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-2xl font-bold text-zinc-900">Página no encontrada</h1>
      <p className="mt-2 text-sm text-zinc-600">
        El recurso que buscas no existe o fue movido.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-primary px-5 py-2.5 text-xs font-semibold text-white"
      >
        Volver a la tienda
      </Link>
    </div>
  );
}
