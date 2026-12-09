'use client';

import { useMemo, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BUSINESS_PRESETS, normalizeVariantList } from '@/lib/businessPresets';
import { AdminCategory, AdminProduct, AdminStoreConfig } from '@/types/admin';
import { VariantAttribute } from '@/types/store';
import { AdminProductImagePicker } from './AdminProductImagePicker';

interface AdminProductFormProps {
  categories: AdminCategory[];
  editingProduct: AdminProduct | null;
  storeConfig: AdminStoreConfig | null;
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

interface VariantGroupEditor {
  name: string;
  availableOptions: string[];
  selectedOptions: string[];
}

export function AdminProductForm({
  categories,
  editingProduct,
  storeConfig,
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

  const businessPreset = useMemo(
    () =>
      BUSINESS_PRESETS.find((p) => p.id === (storeConfig?.businessType ?? 'general')) ??
      BUSINESS_PRESETS[BUSINESS_PRESETS.length - 1],
    [storeConfig?.businessType]
  );

  // Merge store variantSchema (or vertical preset) with product's existing variants
  const [variantGroups, setVariantGroups] = useState<VariantGroupEditor[]>(() => {
    const storeSchema = normalizeVariantList(storeConfig?.variantSchema);
    const baseSchema = storeSchema.length > 0 ? storeSchema : businessPreset.defaultVariants;
    const productVariants = normalizeVariantList(editingProduct?.variants);

    const groupsMap = new Map<string, VariantGroupEditor>();

    for (const attr of baseSchema) {
      groupsMap.set(attr.name.toLowerCase(), {
        name: attr.name,
        availableOptions: [...attr.options],
        selectedOptions: [],
      });
    }

    for (const pv of productVariants) {
      const key = pv.name.toLowerCase();
      const existing = groupsMap.get(key);
      if (existing) {
        const mergedAvail = Array.from(new Set([...existing.availableOptions, ...pv.options]));
        existing.availableOptions = mergedAvail;
        existing.selectedOptions = [...pv.options];
      } else {
        groupsMap.set(key, {
          name: pv.name,
          availableOptions: [...pv.options],
          selectedOptions: [...pv.options],
        });
      }
    }

    return Array.from(groupsMap.values());
  });

  const [newOptionByGroup, setNewOptionByGroup] = useState<Record<number, string>>({});
  const [newAttributeName, setNewAttributeName] = useState('');

  const [specRows, setSpecRows] = useState<Array<{ key: string; value: string }>>(() => {
    if (editingProduct?.specs && typeof editingProduct.specs === 'object') {
      return Object.entries(editingProduct.specs).map(([key, value]) => ({
        key,
        value: String(value),
      }));
    }
    return [];
  });

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleOption(groupIdx: number, option: string) {
    setVariantGroups((prev) =>
      prev.map((group, idx) => {
        if (idx !== groupIdx) return group;
        const exists = group.selectedOptions.includes(option);
        return {
          ...group,
          selectedOptions: exists
            ? group.selectedOptions.filter((o) => o !== option)
            : [...group.selectedOptions, option],
        };
      })
    );
  }

  function handleAddOptionToGroup(groupIdx: number) {
    const raw = (newOptionByGroup[groupIdx] ?? '').trim();
    if (!raw) return;
    setVariantGroups((prev) =>
      prev.map((group, idx) => {
        if (idx !== groupIdx) return group;
        if (group.availableOptions.includes(raw)) {
          return {
            ...group,
            selectedOptions: group.selectedOptions.includes(raw)
              ? group.selectedOptions
              : [...group.selectedOptions, raw],
          };
        }
        return {
          ...group,
          availableOptions: [...group.availableOptions, raw],
          selectedOptions: [...group.selectedOptions, raw],
        };
      })
    );
    setNewOptionByGroup((prev) => ({ ...prev, [groupIdx]: '' }));
  }

  function handleAddCustomAttribute() {
    const trimmed = newAttributeName.trim();
    if (!trimmed) return;
    const exists = variantGroups.some((g) => g.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setNewAttributeName('');
      return;
    }
    setVariantGroups((prev) => [
      ...prev,
      { name: trimmed, availableOptions: [], selectedOptions: [] },
    ]);
    setNewAttributeName('');
  }

  function handleApplySampleSpecs() {
    setSpecRows((prev) => {
      const existingKeys = new Set(prev.map((r) => r.key.trim().toLowerCase()));
      const additions = businessPreset.sampleSpecs.filter(
        (s) => !existingKeys.has(s.key.toLowerCase())
      );
      return [...prev, ...additions];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const variantsPayload: VariantAttribute[] = variantGroups
        .map((g) => ({
          name: g.name.trim(),
          options: g.selectedOptions.map((o) => o.trim()).filter(Boolean),
        }))
        .filter((g) => g.name.length > 0 && g.options.length > 0);

      const specsRecord: Record<string, string> = {};
      for (const row of specRows) {
        const k = row.key.trim();
        const v = row.value.trim();
        if (k && v) {
          specsRecord[k] = v;
        }
      }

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
        variants: variantsPayload.length > 0 ? variantsPayload : null,
        specs: Object.keys(specsRecord).length > 0 ? specsRecord : null,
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
    <form onSubmit={handleSubmit} className="rounded-lg border border-zinc-200 bg-white p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
        <h2 className="font-display text-lg font-semibold text-zinc-900">
          {editingProduct ? 'Editar producto' : 'Nuevo producto'}
        </h2>
        <button type="button" onClick={onCancel} className="text-xs font-medium text-zinc-500 hover:text-zinc-900">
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

      {/* Dynamic Variants from Store Schema */}
      <div className="space-y-4 border-t border-zinc-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Variantes del producto ({businessPreset.label})
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Marca las opciones disponibles para este producto o agrega variantes personalizadas.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="Ej: Acabado"
              value={newAttributeName}
              onChange={(e) => setNewAttributeName(e.target.value)}
              className="w-32 rounded-md border border-zinc-200 px-2.5 py-1 text-xs focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomAttribute}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atributo</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {variantGroups.map((group, groupIdx) => (
            <div key={group.name} className="rounded-md border border-zinc-200 bg-zinc-50/50 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-900">{group.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                  {group.selectedOptions.length} seleccionadas
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {group.availableOptions.map((opt) => {
                  const checked = group.selectedOptions.includes(opt);
                  return (
                    <label
                      key={opt}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                        checked
                          ? 'border-primary bg-primary text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOption(groupIdx, opt)}
                        className="sr-only"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder={`Agregar opción de ${group.name.toLowerCase()}...`}
                  value={newOptionByGroup[groupIdx] ?? ''}
                  onChange={(e) =>
                    setNewOptionByGroup((prev) => ({ ...prev, [groupIdx]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddOptionToGroup(groupIdx);
                    }
                  }}
                  className="w-56 rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddOptionToGroup(groupIdx)}
                  className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Agregar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technical Specs Key-Value Editor */}
      <div className="space-y-3 border-t border-zinc-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Especificaciones técnicas
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Tabla informativa en la ficha pública (material, procesador, gramaje, garantía, etc.).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApplySampleSpecs}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>Sugerencias del rubro</span>
            </button>
            <button
              type="button"
              onClick={() => setSpecRows((prev) => [...prev, { key: '', value: '' }])}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Agregar fila</span>
            </button>
          </div>
        </div>

        {specRows.length > 0 && (
          <div className="space-y-2">
            {specRows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Atributo (ej: Material)"
                  value={row.key}
                  onChange={(e) =>
                    setSpecRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r))
                    )
                  }
                  className="w-1/3 rounded-md border border-zinc-200 px-3 py-1.5 text-xs focus:border-accent focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Valor (ej: 100% Algodón)"
                  value={row.value}
                  onChange={(e) =>
                    setSpecRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r))
                    )
                  }
                  className="flex-1 rounded-md border border-zinc-200 px-3 py-1.5 text-xs focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSpecRows((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Quitar especificación"
                  className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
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
