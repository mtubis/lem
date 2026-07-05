import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchLegalEntities, deleteLegalEntity } from '../store/legalEntitiesSlice';
import { useNavigate } from 'react-router-dom';
import ResourceTable, { type Column } from '../components/ResourceTable';
import StatusBadge from '../components/StatusBadge';
import type { LegalEntity } from '../types';

export default function LegalEntitiesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, status } = useAppSelector((s) => s.legalEntities);
  const { user } = useAppSelector((s) => s.auth);

  const isAdmin = user?.roles.includes('ROLE_ADMIN') ?? false;
  const isEditor = user?.roles.includes('ROLE_EDITOR') ?? false;
  const canWrite = isAdmin || isEditor;

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchLegalEntities());
  }, [dispatch]);

  const columns: Column<LegalEntity>[] = [
    { key: 'id', header: 'ID', render: (r) => r.id },
    { key: 'name', header: 'Name', render: (r) => r.name },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const confirmDelete = async () => {
    if (deletingId === null) return;
    await dispatch(deleteLegalEntity(deletingId));
    setDeletingId(null);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Legal Entities</h1>
        {canWrite && (
          <button onClick={() => navigate('/legal-entities/new')} data-cy="add-btn">+ New Legal Entity</button>
        )}
      </div>

      {status === 'loading' && <p data-cy="loading">Loading…</p>}
      {status === 'failed' && <p className="error">Failed to load legal entities.</p>}

      <ResourceTable
        rows={items}
        columns={columns}
        canEdit={canWrite}
        canDelete={isAdmin}
        onEdit={(r) => navigate(`/legal-entities/${r.id}/edit`)}
        onDelete={(r) => setDeletingId(r.id)}
      />

      {deletingId !== null && (
        <div className="modal-overlay" data-cy="confirm-modal">
          <div className="modal">
            <p>Delete legal entity #{deletingId}?</p>
            <div className="modal-actions">
              <button onClick={confirmDelete} data-cy="confirm-delete" className="danger">Confirm</button>
              <button onClick={() => setDeletingId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}