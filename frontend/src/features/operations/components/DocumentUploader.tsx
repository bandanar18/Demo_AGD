import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { operationsKeys } from '../operations.hooks';

interface Props {
  operationId: string;
  docId: string;
  documentType: string;
  currentStatus: string;
  attachmentName?: string;
}

export function DocumentUploader({ operationId, docId, documentType, currentStatus, attachmentName }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const uploadMut = useMutation({
    mutationFn: async ({ file }: { file: File }) => {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post(`/operations/${operationId}/documents/${docId}`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: operationsKeys.detail(operationId) }),
  });
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file: File) => {
    if (!file) return;
    await uploadMut.mutateAsync({ file });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  };

  if (currentStatus === 'approved') {
    return (
      <div style={{ border: '1px solid rgba(34,197,94,0.4)', padding: 12, borderRadius: 8, background: 'rgba(34,197,94,0.06)', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--dp-success)' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span>
        <span>{documentType} aprobado</span>
        {attachmentName && <span style={{ fontSize: 11, color: 'var(--dp-muted)', marginLeft: 4 }}>{attachmentName}</span>}
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
      onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
      onDrop={onDrop}
      onClick={() => fileInputRef.current?.click()}
      style={{
        border: `1px dashed ${dragActive ? 'var(--dp-navy)' : 'var(--dp-border)'}`,
        padding: 14, borderRadius: 8, textAlign: 'center', cursor: 'pointer',
        background: dragActive ? 'rgba(0,35,111,0.04)' : 'var(--dp-surface)',
        transition: 'all 0.2s ease', marginBottom: 8,
      }}
    >
      <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={(e) => e.target.files && handleFile(e.target.files[0])} accept=".pdf,.jpg,.jpeg,.png" />

      {uploadMut.isPending ? (
        <div style={{ fontSize: 13, color: 'var(--dp-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <div className="dp-loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
          Subiendo…
        </div>
      ) : attachmentName ? (
        <div style={{ fontSize: 13, color: 'var(--dp-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>description</span>
          <span>{attachmentName} <span style={{ opacity: 0.7 }}>(Haz clic para reemplazar)</span></span>
          <span className={`dp-badge ${currentStatus === 'under_review' ? 'dp-badge--warning' : 'dp-badge--neutral'}`} style={{ marginTop: 2 }}>{currentStatus.replace('_', ' ')}</span>
        </div>
      ) : (
        <div style={{ fontSize: 13, color: 'var(--dp-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>upload_file</span>
          Haz clic o arrastra <strong>{documentType}</strong> aquí
        </div>
      )}
    </div>
  );
}
