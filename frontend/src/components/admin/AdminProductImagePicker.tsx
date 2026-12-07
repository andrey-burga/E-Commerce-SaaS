'use client';

import { Upload, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { sanitizeHttpUrl } from '@/lib/api';

interface AdminProductImagePickerProps {
  images: string[];
  uploading: boolean;
  onUploadingChange: (busy: boolean) => void;
  onImagesChange: React.Dispatch<React.SetStateAction<string[]>>;
  onError: (msg: string | null) => void;
}

export function AdminProductImagePicker({
  images,
  uploading,
  onUploadingChange,
  onImagesChange,
  onError,
}: AdminProductImagePickerProps) {
  const { authFetch } = useAuth();

  async function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    onUploadingChange(true);
    onError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files).slice(0, 10 - images.length)) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await authFetch<{ url: string }>('/api/upload/admin?folder=products', {
          method: 'POST',
          body: formData,
        });
        const safe = sanitizeHttpUrl(res.url);
        if (safe) uploadedUrls.push(safe);
      }
      onImagesChange((prev) => [...prev, ...uploadedUrls].slice(0, 10));
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Error subiendo imágenes');
    } finally {
      onUploadingChange(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-zinc-700">
          Imágenes del producto ({images.length}/10)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{uploading ? 'Subiendo...' : 'Subir imágenes'}</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading || images.length >= 10}
            onChange={handleFilesChange}
            className="hidden"
          />
        </label>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative aspect-[4/3] overflow-hidden rounded border border-zinc-200 bg-zinc-50"
            >
              <img
                src={url}
                alt={`Vista previa ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onImagesChange((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Quitar imagen"
                className="absolute right-1 top-1 rounded bg-black/70 p-1 text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
