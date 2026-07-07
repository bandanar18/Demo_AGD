import { useState } from 'react';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '@/features/catalog/catalog.hooks';
import type { ServiceCategory } from '@/features/catalog/catalog.api';

type EditForm = { name: string; description: string; sortOrder: string };
const EMPTY_FORM: EditForm = { name: '', description: '', sortOrder: '0' };

function extractError(err: any): string {
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string') return msg;
  if (Array.isArray(msg)) return msg[0];
  return 'Error inesperado.';
}

export function AdminCategoriesPage() {
  const { data: categories = [], isLoading } = useCategories();

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<EditForm>(EMPTY_FORM);
  const [createError, setCreateError] = useState('');

  const [editingId, setEditingId]   = useState<string | null>(null);
  const [editForm, setEditForm]     = useState<EditForm>(EMPTY_FORM);
  const [editError, setEditError]   = useState('');

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const startEdit = (cat: ServiceCategory) => {
    setEditingId(cat.id);
    setEditForm({ name: cat.name, description: cat.description ?? '', sortOrder: String(cat.sortOrder ?? 0) });
    setEditError('');
  };

  const cancelEdit = () => { setEditingId(null); setEditError(''); };

  const handleCreate = async () => {
    setCreateError('');
    if (!createForm.name.trim()) return setCreateError('El nombre es requerido.');
    try {
      await createMutation.mutateAsync({
        name: createForm.name.trim(),
        description: createForm.description.trim() || undefined,
        sortOrder: parseInt(createForm.sortOrder) || 0,
      });
      setCreateForm(EMPTY_FORM);
      setShowCreate(false);
    } catch (err: any) {
      setCreateError(extractError(err));
    }
  };

  const handleUpdate = async (id: string) => {
    setEditError('');
    if (!editForm.name.trim()) return setEditError('El nombre es requerido.');
    try {
      await updateMutation.mutateAsync({
        id,
        data: {
          name: editForm.name.trim(),
          description: editForm.description.trim() || undefined,
          sortOrder: parseInt(editForm.sortOrder) || 0,
        },
      });
      setEditingId(null);
    } catch (err: any) {
      setEditError(extractError(err));
    }
  };

  const handleDelete = async (id: string) => {
    setDeleteError('');
    try {
      await deleteMutation.mutateAsync(id);
      setDeletingId(null);
    } catch (err: any) {
      setDeleteError(extractError(err));
      setDeletingId(null);
    }
  };

  return (
    <div className="dp-page">
      <div className="dp-header">
        <div className="dp-header-left">
          <span className="dp-overline">Administración · Catálogo</span>
          <h1 className="dp-title">Categorías de Servicios</h1>
          <p className="dp-sub">Define las categorías que clasifican los servicios del marketplace. Solo administradores pueden gestionarlas.</p>
          <div className="dp-divider" />
        </div>
        <div className="dp-header-right">
          {!showCreate && (
            <button className="dp-btn dp-btn--orange" onClick={() => { setShowCreate(true); setCreateForm(EMPTY_FORM); setCreateError(''); }} type="button">
              <span className="material-symbols-outlined">add</span>
              Nueva categoría
            </button>
          )}
        </div>
      </div>

      {/* ── Formulario de creación ─────────────────────────────────────────── */}
      {showCreate && (
        <div className="dp-card" style={{ marginBottom: 24, border: '2px solid var(--dp-orange)' }}>
          <p className="dp-overline" style={{ marginBottom: 16 }}>Nueva Categoría</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 16, alignItems: 'flex-end' }}>
            <div className="dp-form-group" style={{ marginBottom: 0 }}>
              <label className="dp-label">Nombre *</label>
              <input
                className="dp-input"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ej. Agenciamiento Aduanal"
                autoFocus
              />
            </div>
            <div className="dp-form-group" style={{ marginBottom: 0 }}>
              <label className="dp-label">Descripción</label>
              <input
                className="dp-input"
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Descripción breve opcional"
              />
            </div>
            <div className="dp-form-group" style={{ marginBottom: 0, flex: '0 0 90px' }}>
              <label className="dp-label">Orden</label>
              <input
                type="number"
                className="dp-input"
                value={createForm.sortOrder}
                onChange={(e) => setCreateForm((f) => ({ ...f, sortOrder: e.target.value }))}
                min={0}
                style={{ width: 90 }}
              />
            </div>
          </div>
          {createError && (
            <div className="dp-alert dp-alert--error" style={{ marginTop: 12 }}>
              <span className="material-symbols-outlined">error</span><span>{createError}</span>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button className="dp-btn dp-btn--orange" onClick={handleCreate} disabled={createMutation.isPending} type="button">
              {createMutation.isPending ? 'Guardando…' : 'Guardar categoría'}
            </button>
            <button className="dp-btn dp-btn--ghost" onClick={() => setShowCreate(false)} type="button">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* ── Error global de eliminación ───────────────────────────────────── */}
      {deleteError && (
        <div className="dp-alert dp-alert--error" style={{ marginBottom: 16 }}>
          <span className="material-symbols-outlined">error</span><span>{deleteError}</span>
        </div>
      )}

      {/* ── Tabla de categorías ────────────────────────────────────────────── */}
      <div className="dp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div className="dp-loading" style={{ padding: 40 }}>
            <div className="dp-loading-spinner" /><p>Cargando categorías…</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="dp-empty" style={{ padding: 48 }}>
            <span className="material-symbols-outlined">category</span>
            <h3>Sin categorías</h3>
            <p>Crea la primera categoría para empezar a clasificar los servicios.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--dp-border)', background: 'var(--dp-surface)' }}>
                {['Orden', 'Nombre', 'Slug', 'Descripción', 'Acciones'].map((h) => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--dp-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id} style={{ borderBottom: '1px solid var(--dp-border)' }}>
                  {editingId === cat.id ? (
                    // ── Fila en modo edición ───────────────────────────────
                    <td colSpan={5} style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'flex-end', marginBottom: editError ? 8 : 0 }}>
                        <div className="dp-form-group" style={{ marginBottom: 0 }}>
                          <label className="dp-label">Nombre *</label>
                          <input
                            className="dp-input"
                            value={editForm.name}
                            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                            autoFocus
                          />
                        </div>
                        <div className="dp-form-group" style={{ marginBottom: 0 }}>
                          <label className="dp-label">Descripción</label>
                          <input
                            className="dp-input"
                            value={editForm.description}
                            onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                          />
                        </div>
                        <div className="dp-form-group" style={{ marginBottom: 0 }}>
                          <label className="dp-label">Orden</label>
                          <input
                            type="number"
                            className="dp-input"
                            value={editForm.sortOrder}
                            onChange={(e) => setEditForm((f) => ({ ...f, sortOrder: e.target.value }))}
                            min={0}
                            style={{ width: 80 }}
                          />
                        </div>
                      </div>
                      {editError && (
                        <div className="dp-alert dp-alert--error" style={{ marginBottom: 10 }}>
                          <span className="material-symbols-outlined">error</span><span>{editError}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="dp-btn dp-btn--primary dp-btn--sm" onClick={() => handleUpdate(cat.id)} disabled={updateMutation.isPending} type="button">
                          {updateMutation.isPending ? 'Guardando…' : 'Guardar'}
                        </button>
                        <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={cancelEdit} type="button">Cancelar</button>
                      </div>
                    </td>
                  ) : deletingId === cat.id ? (
                    // ── Fila en modo confirmación de eliminación ───────────
                    <td colSpan={5} style={{ padding: '12px 16px', background: '#fff5f5' }}>
                      <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, color: 'var(--dp-error)' }}>
                        ¿Eliminar la categoría <strong>"{cat.name}"</strong>? Esta acción la desactiva del marketplace.
                      </p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="dp-btn dp-btn--sm" style={{ background: 'var(--dp-error)', color: '#fff', border: 'none' }}
                          onClick={() => handleDelete(cat.id)} disabled={deleteMutation.isPending} type="button">
                          {deleteMutation.isPending ? 'Eliminando…' : 'Sí, eliminar'}
                        </button>
                        <button className="dp-btn dp-btn--ghost dp-btn--sm" onClick={() => setDeletingId(null)} type="button">Cancelar</button>
                      </div>
                    </td>
                  ) : (
                    // ── Fila normal ────────────────────────────────────────
                    <>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--dp-muted)', width: 60, textAlign: 'center' }}>
                        {cat.sortOrder ?? 0}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <code style={{ fontSize: 12, color: 'var(--dp-orange)', background: 'var(--dp-surface)', padding: '2px 6px', borderRadius: 4 }}>
                          {cat.slug}
                        </code>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--dp-muted)', maxWidth: 280 }}>
                        <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {cat.description ?? <em>Sin descripción</em>}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="dp-btn dp-btn--ghost dp-btn--sm"
                            onClick={() => startEdit(cat)}
                            type="button"
                            title="Editar"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                            Editar
                          </button>
                          <button
                            className="dp-btn dp-btn--sm"
                            style={{ background: 'transparent', border: '1px solid var(--dp-error)', color: 'var(--dp-error)' }}
                            onClick={() => { setDeletingId(cat.id); setDeleteError(''); }}
                            type="button"
                            title="Eliminar"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p style={{ marginTop: 16, fontSize: 12, color: 'var(--dp-muted)' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle' }}>info</span>
        {' '}No se puede eliminar una categoría que tenga servicios activos asociados.
      </p>
    </div>
  );
}
