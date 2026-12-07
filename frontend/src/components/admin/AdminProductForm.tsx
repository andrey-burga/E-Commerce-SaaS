'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AdminCategory, AdminProduct } from '@/types/admin';
import { AdminProductImagePicker } from './AdminProductImagePicker';

interface AdminProductFormProps {
  categories: AdminCategory[];
  editingProduct: AdminProduct | null;
  onCancel: () => void;
  onSaved: () => void;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminProductForm({
  categories,
  editingProduct,
  onCancel,
  onSaved,
}: AdminProductFormProps) {
  const { authFetch } = useAuth();
  const [name, setName] = useState(editingProduct?.name ?? '');
  const [slug, setSlug] = useState(editingProduct?.slug ?? '');
  const [description, setDescription] = useState(editingProduct?.description ?? '');
  const [price, setPrice] = useState(editingProduct ? String(editingProduct.price) : '');
  const [compareAtPrice, setCompareAtPrice] = useState(
    editingProduct?.compareAtPrice ? String(editingProduct.compareAtPrice) : ''
  );
  const [stock, setStock] = useState(editingProduct ? String(editingProduct.stock) : '10');
  const [categoryId, setCategoryId] = useState(
    editingProduct?.categoryId ?? categories[0]?.id ?? ''
  );
  const [isActive, setIsActive] = useState(editingProduct?.isActive ?? true);
  const [images, setImages] = useState<string[]>(editingProduct?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || toSlug(name),
        description: description.trim(),
        price: Number(price),
        compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice) : null,
        stock: Number(stock),
        categoryId,
        isActive,
        images,
      };

      if (editingProduct) {
        await authFetch(`/api/catalog/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await authFetch('/api/catalog/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error guardando producto');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-zinc-900">
          {editingProduct ? 'Editar producto' : 'Nuevo producto'}
        </h2>
        <button type="button" onClick={onCancel} className="text-xs font-medium text-zinc-500">
          Cancelar
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-zinc-700">Nombre</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingProduct) setSlug(toSlug(e.target.value));
            }}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Slug URL</label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(toSlug(e.target.value))}
            className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Categoría</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-xs font-medium text-zinc-700">Precio</label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 font-mono text-xs focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Precio antes</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={compareAtPrice}
              onChange={(e) => setCompareAtPrice(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 font-mono text-xs focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Stock</label>
            <input
              type="number"
              required
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 font-mono text-xs focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700">Descripción</label>
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <AdminProductImagePicker
        images={images}
        uploading={uploading}
        onUploadingChange={setUploading}
        onImagesChange={setImages}
        onError={setError}
      />

      <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700">
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        <span>Producto activo y visible en tienda</span>
      </label>

      {error && <p className="rounded border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={saving || uploading}
        className="rounded-md bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Guardando...' : 'Guardar producto'}
      </button>
    </form>
  );
}
