import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchServices, deleteService } from '../store/servicesSlice';
import { fetchBusinessUnits } from '../store/businessUnitsSlice';
import { useNavigate } from 'react-router-dom';
import ResourceTable, { type Column } from '../components/ResourceTable';
import StatusBadge from '../components/StatusBadge';
import type { Service } from '../types';

export default function ServicesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, status } = useAppSelector((s) => s.services);
  const { user } = useAppSelector((s) => s.auth);

  const isAdmin = user?.roles.includes('ROLE_ADMIN') ?? false;
  const isEditor = user?.roles.includes('ROLE_EDITOR') ?? false;
  const canWrite = isAdmin || isEditor;

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchBusinessUnits());
    dispatch(fetchServices());
  }, [dispatch]);

  const columns: Column<Service>[] = [
    { key: 'id', header: 'ID', render: (r) => r.id },
    { key: 'name', header: 'Name', render: (r) => r.name },
    { key: 'business_unit', header: 'Business Unit', render: (r) => r.business_unit?.name ?? '—' },
    { key: 'start_date', header: 'Start Date', render: (r) => r.start_date },
    { key: 'end_date', header: 'End Date', render: (r) => r.end_date ?? '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const confirmDelete = async () => {
    if (deletingId === null) return;
    await dispatch(deleteService(deletingId));
    setDeletingId(null);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Services</h1>
        {canWrite && (
          <button onClick={() => navigate('/services/new')} data-cy="add-btn">+ New Service</button>
        )}
      </div>

      {status === 'loading' && <p data-cy="loading">Loading…</p>}

      <ResourceTable
        rows={items}
        columns={columns}
        canEdit={canWrite}
        canDelete={isAdmin}
        onEdit={(r) => navigate(`/services/${r.id}/edit`)}
        onDelete={(r) => setDeletingId(r.id)}
      />

      {deletingId !== null && (
        <div className="modal-overlay" data-cy="confirm-modal">
          <div className="modal">
            <p>Delete service #{deletingId}?</p>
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