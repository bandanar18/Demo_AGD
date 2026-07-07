import { useRef, useState } from 'react';
import { catalogApi } from '../catalog.api';
import { assetUrl } from '@/lib/api/client';

interface Props {
  images: string[];
  onChange: (next: string[]) => void;
  max?: number;
}

export function ServiceImagesField({ images, onChange, max = 6 }: Props) {
  const inputRef   = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError]         = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    const slots = max - images.length;
    if (slots <= 0) { setError(`Máximo ${max} fotos.`); return; }
    const toUpload = Array.from(files).slice(0, slots);
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of toUpload) {
        const { url } = await catalogApi.uploadServiceImage(file);
        uploaded.push(url);
      }
      onChange([...images, ...uploaded]);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'No se pudo subir la imagen.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt  = (i: number) => onChange(images.filter((_, idx) => idx !== i));
  const makeCover = (i: number) => {
    if (i === 0) return;
    const next = [...images];
    const [moved] = next.splice(i, 1);
    next.unshift(moved);
    onChange(next);
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
        {images.map((img, i) => (
          <div key={img + i} style={{ position: 'relative', aspectRatio: '4/3', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--dp-border)', background: 'var(--dp-surface)' }}>
            <img src={assetUrl(img)} alt={`Foto ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {i === 0 && (
              <span style={{ position: 'absolute', top: 6, left: 6, fontSize: 10, fontWeight: 800, letterSpacing: 0.4, padding: '2px 8px', borderRadius: 999, background: 'var(--dp-navy)', color: '#fff', textTransform: 'uppercase' }}>
                Portada
              </span>
            )}
            <div style={{ position: 'absolute', top: 6, right: 6, display: 'flex', gap: 4 }}>
              {i !== 0 && (
                <button type="button" title="Hacer portada" onClick={() => makeCover(i)}
                  style={{ width: 24, height: 24, borderRadius: 6, border: 'none', cursor: 'pointer', background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 13, display: 'grid', placeItems: 'center' }}>★</button>
              )}
              <button type="button" title="Eliminar" onClick={() => removeAt(i)}
                style={{ width: 24, height: 24, borderRadius: 6, border: 'none', cursor: 'pointer', background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 13, display: 'grid', placeItems: 'center' }}>✕</button>
            </div>
          </div>
        ))}

        {images.length < max && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, aspectRatio: '4/3', borderRadius: 10, cursor: 'pointer', border: '1px dashed var(--dp-border)', background: 'var(--dp-surface)', color: 'var(--dp-muted)' }}>
            {uploading ? (
              <span style={{ fontSize: 12, fontWeight: 600 }}>Subiendo…</span>
            ) : (
              <>
                <span style={{ fontSize: 26, fontWeight: 300, lineHeight: 1 }}>＋</span>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Añadir foto</span>
              </>
            )}
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple style={{ display: 'none' }} onChange={(e) => handleFiles(e.target.files)} />

      <p style={{ fontSize: 12, color: 'var(--dp-muted)', margin: '10px 0 0' }}>
        {images.length}/{max} fotos · JPG, PNG, WEBP o GIF (máx. 5 MB c/u). La primera es la portada.
      </p>
      {error && <p style={{ fontSize: 12, color: 'var(--dp-error)', margin: '6px 0 0' }}>{error}</p>}
    </div>
  );
}
