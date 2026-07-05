import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchBusinessUnits, deleteBusinessUnit } from '../store/businessUnitsSlice';
import { fetchLegalEntities } from '../store/legalEntitiesSlice';
import { useNavigate } from 'react-router-dom';
import ResourceTable, { type Column } from '../components/ResourceTable';
import StatusBadge from '../components/StatusBadge';
import type { BusinessUnit } from '../types';

export default function BusinessUnitsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, status } = useAppSelector((s) => s.businessUnits);
  const { user } = useAppSelector((s) => s.auth);

  const isAdmin = user?.roles.includes('ROLE_ADMIN') ?? false;
  const isEditor = user?.roles.includes('ROLE_EDITOR') ?? false;
  const canWrite = isAdmin || isEditor;

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchLegalEntities());
    dispatch(fetchBusinessUnits());
  }, [dispatch]);

  const columns: Column<BusinessUnit>[] = [
    { key: 'id', header: 'ID', render: (r) => r.id },
    { key: 'name', header: 'Name', render: (r) => r.name },
    { key: 'legal_entity', header: 'Legal Entity', render: (r) => r.legal_entity?.name ?? '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'end_date', header: 'End Date', render: (r) => r.end_date ?? '—' },
  ];

  const confirmDelete = async () => {
    if (deletingId === null) return;
    await dispatch(deleteBusinessUnit(deletingId));
    setDeletingId(null);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Business Units</h1>
        {canWrite && (
          <button onClick={() => navigate('/business-units/new')} data-cy="add-btn">+ New Business Unit</button>
        )}
      </div>

      {status === 'loading' && <p data-cy="loading">Loading…</p>}

      <ResourceTable
        rows={items}
        columns={columns}
        canEdit={canWrite}
        canDelete={isAdmin}
        onEdit={(r) => navigate(`/business-units/${r.id}/edit`)}
        onDelete={(r) => setDeletingId(r.id)}
      />

      {deletingId !== null && (
        <div className="modal-overlay" data-cy="confirm-modal">
          <div className="modal">
            <p>Delete business unit #{deletingId}?</p>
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