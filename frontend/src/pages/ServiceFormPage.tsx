import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createService, updateService, fetchServices } from '../store/servicesSlice';
import { fetchBusinessUnits } from '../store/businessUnitsSlice';
import type { ServiceName, Status } from '../types';

const SERVICE_NAMES: ServiceName[] = ['Streaming', 'Odds', 'Data', 'Markets'];

export default function ServiceFormPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const businessUnits = useAppSelector((s) => s.businessUnits.items);
  const services = useAppSelector((s) => s.services.items);

  const [name, setName] = useState<ServiceName>('Streaming');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<Status>('ACTIVE');
  const [businessUnitId, setBusinessUnitId] = useState<number | ''>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchBusinessUnits());
    if (isEdit) {
      dispatch(fetchServices()).then(() => {
        const existing = services.find((s) => s.id === Number(id));
        if (existing) {
          setName(existing.name);
          setStartDate(existing.start_date);
          setEndDate(existing.end_date ?? '');
          // Prefill from the raw persisted status, not the effective `status`
          // (which may read INACTIVE solely because the BU is inactive or the
          // validity period has lapsed) — otherwise saving without touching
          // this field would silently flip the service's own stored status.
          setStatus(existing.raw_status);
          setBusinessUnitId(existing.business_unit?.id ?? '');
        }
      });
    }
  }, [dispatch, isEdit, id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const payload = {
      name,
      start_date: startDate,
      end_date: endDate || null,
      status,
      business_unit_id: Number(businessUnitId),
    };
    const res = isEdit
      ? await dispatch(updateService({ id: Number(id), ...payload }))
      : await dispatch(createService(payload));
    setSaving(false);
    if (updateService.fulfilled.match(res) || createService.fulfilled.match(res)) {
      navigate('/services');
    } else {
      setErrors(res.payload as Record<string, string>);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{isEdit ? 'Edit Service' : 'New Service'}</h1>
        <button onClick={() => navigate('/services')}>Back</button>
      </div>
      <form className="form" onSubmit={submit} noValidate data-cy="service-form">
        <label>
          Name
          <select value={name} data-cy="name" onChange={(e) => setName(e.target.value as ServiceName)}>
            {SERVICE_NAMES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Business Unit
          <select value={businessUnitId} data-cy="business_unit_id" onChange={(e) => setBusinessUnitId(Number(e.target.value))} required>
            <option value="">Select…</option>
            {businessUnits.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          {errors.businessUnit && <span className="field-error" data-cy="err-business_unit">{errors.businessUnit}</span>}
        </label>
        <label>
          Start Date
          <input type="date" value={startDate} data-cy="start_date" onChange={(e) => setStartDate(e.target.value)} required />
          {errors.start_date && <span className="field-error" data-cy="err-start_date">{errors.start_date}</span>}
        </label>
        <label>
          End Date
          <input type="date" value={endDate} data-cy="end_date" onChange={(e) => setEndDate(e.target.value)} />
          {errors.end_date && <span className="field-error" data-cy="err-end_date">{errors.end_date}</span>}
        </label>
        <label>
          Status
          <select value={status} data-cy="status" onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>
        <div className="form-actions">
          <button type="submit" disabled={saving} data-cy="submit">
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => navigate('/services')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}