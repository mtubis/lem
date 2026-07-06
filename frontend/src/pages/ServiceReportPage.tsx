import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchServices } from '../store/servicesSlice';
import { fetchBusinessUnits } from '../store/businessUnitsSlice';
import ResourceTable, { type Column } from '../components/ResourceTable';
import StatusBadge from '../components/StatusBadge';
import type { Service, Status } from '../types';

interface ServiceReportRow extends Service {
  business_unit_name: string;
  legal_entity_id: number | null;
  legal_entity_name: string;
}

export default function ServiceReportPage() {
  const dispatch = useAppDispatch();
  const { items: services, status: servicesStatus } = useAppSelector((s) => s.services);
  const { items: businessUnits } = useAppSelector((s) => s.businessUnits);

  const [businessUnitFilter, setBusinessUnitFilter] = useState<number | ''>('');
  const [legalEntityFilter, setLegalEntityFilter] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState<Status | ''>('');

  // Fetch unconditionally on mount — the user may land here directly without
  // having visited the Services/Business Units list pages first (same reasoning
  // as the Dashboard fix in Task 4).
  useEffect(() => {
    dispatch(fetchServices());
    dispatch(fetchBusinessUnits());
  }, [dispatch]);

  const businessUnitById = useMemo(() => {
    const map = new Map<number, (typeof businessUnits)[number]>();
    businessUnits.forEach((bu) => map.set(bu.id, bu));
    return map;
  }, [businessUnits]);

  // Legal entities aren't fetched as their own slice here — each business unit
  // already embeds its parent legal entity's {id, name}, which is enough both
  // to display the column and to build the legal-entity filter's options.
  const legalEntityOptions = useMemo(() => {
    const map = new Map<number, string>();
    businessUnits.forEach((bu) => {
      if (bu.legal_entity) {
        map.set(bu.legal_entity.id, bu.legal_entity.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [businessUnits]);

  const rows: ServiceReportRow[] = useMemo(() => {
    return services.map((svc) => {
      const bu = svc.business_unit ? businessUnitById.get(svc.business_unit.id) : undefined;
      return {
        ...svc,
        business_unit_name: bu?.name ?? svc.business_unit?.name ?? '—',
        legal_entity_id: bu?.legal_entity?.id ?? null,
        legal_entity_name: bu?.legal_entity?.name ?? '—',
      };
    });
  }, [services, businessUnitById]);

  const filteredRows = rows.filter((r) => {
    if (businessUnitFilter !== '' && r.business_unit?.id !== businessUnitFilter) return false;
    if (legalEntityFilter !== '' && r.legal_entity_id !== legalEntityFilter) return false;
    if (statusFilter !== '' && r.status !== statusFilter) return false;
    return true;
  });

  const columns: Column<ServiceReportRow>[] = [
    { key: 'name', header: 'Service', render: (r) => r.name },
    { key: 'start_date', header: 'Start Date', render: (r) => r.start_date },
    { key: 'end_date', header: 'End Date', render: (r) => r.end_date ?? '—' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'business_unit', header: 'Business Unit', render: (r) => r.business_unit_name },
    { key: 'legal_entity', header: 'Legal Entity', render: (r) => r.legal_entity_name },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Service Report</h1>
      </div>

      <div className="filters">
        <label>
          Business Unit
          <select
            data-cy="filter-business-unit"
            value={businessUnitFilter}
            onChange={(e) => setBusinessUnitFilter(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">All</option>
            {businessUnits.map((bu) => (
              <option key={bu.id} value={bu.id}>{bu.name}</option>
            ))}
          </select>
        </label>
        <label>
          Legal Entity
          <select
            data-cy="filter-legal-entity"
            value={legalEntityFilter}
            onChange={(e) => setLegalEntityFilter(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">All</option>
            {legalEntityOptions.map((le) => (
              <option key={le.id} value={le.id}>{le.name}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            data-cy="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as Status | '')}
          >
            <option value="">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>
      </div>

      {servicesStatus === 'loading' && <p data-cy="loading">Loading…</p>}

      <ResourceTable
        rows={filteredRows}
        columns={columns}
        canEdit={false}
        canDelete={false}
        onEdit={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
}
