import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchBusinessUnits } from '../store/businessUnitsSlice';
import { fetchLegalEntities } from '../store/legalEntitiesSlice';
import { fetchServices } from '../store/servicesSlice';
import ResourceTable, { type Column } from '../components/ResourceTable';
import StatusBadge from '../components/StatusBadge';
import type { BusinessUnit, Service, ServiceName, Status } from '../types';

interface BusinessUnitReportRow extends BusinessUnit {
  legal_entity_name: string;
  legal_entity_status: Status | null;
  services: Service[];
  services_summary: string;
}

export default function BusinessUnitsReportPage() {
  const dispatch = useAppDispatch();

  const { items: businessUnits, status: businessUnitsStatus } = useAppSelector((s) => s.businessUnits);
  const { items: legalEntities } = useAppSelector((s) => s.legalEntities);
  const { items: services } = useAppSelector((s) => s.services);

  const [legalEntityFilter, setLegalEntityFilter] = useState<number | ''>('');
  const [legalEntityStatusFilter, setLegalEntityStatusFilter] = useState<Status | ''>('');
  const [businessUnitFilter, setBusinessUnitFilter] = useState<number | ''>('');
  const [businessUnitStatusFilter, setBusinessUnitStatusFilter] = useState<Status | ''>('');
  const [serviceNameFilter, setServiceNameFilter] = useState<ServiceName | ''>('');
  const [serviceStatusFilter, setServiceStatusFilter] = useState<Status | ''>('');

  useEffect(() => {
    dispatch(fetchBusinessUnits());
    dispatch(fetchLegalEntities());
    dispatch(fetchServices());
  }, [dispatch]);

  const legalEntityById = useMemo(() => {
    const map = new Map<number, (typeof legalEntities)[number]>();
    legalEntities.forEach((le) => map.set(le.id, le));
    return map;
  }, [legalEntities]);

  const servicesByBusinessUnitId = useMemo(() => {
    const map = new Map<number, Service[]>();

    services.forEach((service) => {
      if (!service.business_unit) {
        return;
      }

      const current = map.get(service.business_unit.id) ?? [];
      current.push(service);
      map.set(service.business_unit.id, current);
    });

    return map;
  }, [services]);

  const serviceNameOptions = useMemo(() => {
    return Array.from(new Set(services.map((service) => service.name))).sort();
  }, [services]);

  const rows: BusinessUnitReportRow[] = useMemo(() => {
    return businessUnits.map((businessUnit) => {
      const legalEntity = legalEntityById.get(businessUnit.legal_entity.id);
      const businessUnitServices = servicesByBusinessUnitId.get(businessUnit.id) ?? [];

      return {
        ...businessUnit,
        legal_entity_name: legalEntity?.name ?? businessUnit.legal_entity.name ?? '—',
        legal_entity_status: legalEntity?.status ?? null,
        services: businessUnitServices,
        services_summary:
          businessUnitServices.length > 0
            ? businessUnitServices.map((service) => `${service.name} (${service.status})`).join(', ')
            : '—',
      };
    });
  }, [businessUnits, legalEntityById, servicesByBusinessUnitId]);

  const filteredRows = rows.filter((row) => {
    if (legalEntityFilter !== '' && row.legal_entity.id !== legalEntityFilter) {
      return false;
    }

    if (legalEntityStatusFilter !== '' && row.legal_entity_status !== legalEntityStatusFilter) {
      return false;
    }

    if (businessUnitFilter !== '' && row.id !== businessUnitFilter) {
      return false;
    }

    if (businessUnitStatusFilter !== '' && row.status !== businessUnitStatusFilter) {
      return false;
    }

    if (serviceNameFilter !== '' || serviceStatusFilter !== '') {
      const hasMatchingService = row.services.some((service) => {
        if (serviceNameFilter !== '' && service.name !== serviceNameFilter) {
          return false;
        }

        if (serviceStatusFilter !== '' && service.status !== serviceStatusFilter) {
          return false;
        }

        return true;
      });

      if (!hasMatchingService) {
        return false;
      }
    }

    return true;
  });

  const columns: Column<BusinessUnitReportRow>[] = [
    { key: 'name', header: 'Business Unit', render: (row) => row.name },
    { key: 'status', header: 'Business Unit Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'end_date', header: 'End Date', render: (row) => row.end_date ?? '—' },
    { key: 'legal_entity', header: 'Legal Entity', render: (row) => row.legal_entity_name },
    {
      key: 'legal_entity_status',
      header: 'Legal Entity Status',
      render: (row) => (row.legal_entity_status ? <StatusBadge status={row.legal_entity_status} /> : '—'),
    },
    { key: 'services', header: 'Services', render: (row) => row.services_summary },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Business Unit Report</h1>
      </div>

      <div className="filters">
        <label>
          Legal Entity
          <select
            data-cy="filter-legal-entity"
            value={legalEntityFilter}
            onChange={(e) => setLegalEntityFilter(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">All</option>
            {legalEntities.map((legalEntity) => (
              <option key={legalEntity.id} value={legalEntity.id}>
                {legalEntity.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Legal Entity Status
          <select
            data-cy="filter-legal-entity-status"
            value={legalEntityStatusFilter}
            onChange={(e) => setLegalEntityStatusFilter(e.target.value as Status | '')}
          >
            <option value="">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>

        <label>
          Business Unit
          <select
            data-cy="filter-business-unit"
            value={businessUnitFilter}
            onChange={(e) => setBusinessUnitFilter(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">All</option>
            {businessUnits.map((businessUnit) => (
              <option key={businessUnit.id} value={businessUnit.id}>
                {businessUnit.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Business Unit Status
          <select
            data-cy="filter-business-unit-status"
            value={businessUnitStatusFilter}
            onChange={(e) => setBusinessUnitStatusFilter(e.target.value as Status | '')}
          >
            <option value="">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>

        <label>
          Service Name
          <select
            data-cy="filter-service-name"
            value={serviceNameFilter}
            onChange={(e) => setServiceNameFilter(e.target.value as ServiceName | '')}
          >
            <option value="">All</option>
            {serviceNameOptions.map((serviceName) => (
              <option key={serviceName} value={serviceName}>
                {serviceName}
              </option>
            ))}
          </select>
        </label>

        <label>
          Service Status
          <select
            data-cy="filter-service-status"
            value={serviceStatusFilter}
            onChange={(e) => setServiceStatusFilter(e.target.value as Status | '')}
          >
            <option value="">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>
      </div>

      {businessUnitsStatus === 'loading' && <p data-cy="loading">Loading…</p>}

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