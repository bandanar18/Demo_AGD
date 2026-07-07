import { useRef } from 'react';
import type { DocSpec } from '../doc-requirements';

export interface FileEntry {
  spec: DocSpec;
  file: File | null;
}

interface Props {
  entries: FileEntry[];
  onChange: (entries: FileEntry[]) => void;
}

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';

export function DocUploader({ entries, onChange }: Props) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const setFile = (type: string, file: File | null) => {
    onChange(entries.map((e) => (e.spec.type === type ? { ...e, file } : e)));
  };

  const handleDrop = (type: string, ev: React.DragEvent) => {
    ev.preventDefault();
    const file = ev.dataTransfer.files[0] ?? null;
    if (file) setFile(type, file);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="doc-upload-list">
      {entries.map(({ spec, file }) => (
        <div
          key={spec.type}
          className={`doc-upload-row${file ? ' doc-upload-row--done' : ''}`}
        >
          {/* Left: label + badge */}
          <div className="doc-upload-meta">
            <span className={`doc-badge-req ${spec.required ? 'doc-badge-req--yes' : 'doc-badge-req--opt'}`}>
              {spec.required ? 'Req.' : 'Opc.'}
            </span>
            <span className="doc-upload-label">{spec.label}</span>
          </div>

          {/* Right: file area */}
          {file ? (
            <div className="doc-upload-file">
              <span className="doc-upload-filename">
                {file.type === 'application/pdf'
                  ? '📄'
                  : '🖼️'}{' '}
                {file.name}
              </span>
              <span className="doc-upload-size">{formatSize(file.size)}</span>
              <button
                type="button"
                className="doc-upload-remove"
                aria-label="Quitar archivo"
                onClick={() => setFile(spec.type, null)}
              >
                ✕
              </button>
            </div>
          ) : (
            <div
              className="doc-dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(spec.type, e)}
              onClick={() => inputRefs.current[spec.type]?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRefs.current[spec.type]?.click(); }}
              aria-label={`Subir ${spec.label}`}
            >
              <span className="doc-dropzone-icon">⬆</span>
              <span className="doc-dropzone-text">
                Arrastra el archivo o <strong>haz clic</strong>
              </span>
              <span className="doc-dropzone-hint">PDF, JPG o PNG · máx 10 MB</span>
            </div>
          )}

          <input
            ref={(el) => { inputRefs.current[spec.type] = el; }}
            type="file"
            accept={ACCEPT}
            style={{ display: 'none' }}
            onChange={(e) => setFile(spec.type, e.target.files?.[0] ?? null)}
            aria-hidden="true"
          />
        </div>
      ))}
    </div>
  );
}
