import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createBusinessUnit, updateBusinessUnit, fetchBusinessUnits } from '../store/businessUnitsSlice';
import { fetchLegalEntities } from '../store/legalEntitiesSlice';
import type { Status } from '../types';

export default function BusinessUnitFormPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const legalEntities = useAppSelector((s) => s.legalEntities.items);
  const businessUnits = useAppSelector((s) => s.businessUnits.items);

  const [name, setName] = useState('');
  const [status, setStatus] = useState<Status>('ACTIVE');
  const [legalEntityId, setLegalEntityId] = useState<number | ''>('');
  const [endDate, setEndDate] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchLegalEntities());
    if (isEdit) {
      dispatch(fetchBusinessUnits()).then(() => {
        const existing = businessUnits.find((b) => b.id === Number(id));
        if (existing) {
          setName(existing.name);
          // Prefill from the raw persisted status, not the effective `status`
          // (which may read INACTIVE solely because the parent legal entity is
          // inactive) — otherwise saving without touching this field would
          // silently flip the unit's own stored status to INACTIVE.
          setStatus(existing.raw_status);
          setLegalEntityId(existing.legal_entity?.id ?? '');
          setEndDate(existing.end_date ?? '');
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
      status,
      legal_entity_id: Number(legalEntityId),
      end_date: endDate || null,
    };
    const res = isEdit
      ? await dispatch(updateBusinessUnit({ id: Number(id), ...payload }))
      : await dispatch(createBusinessUnit(payload));
    setSaving(false);
    if (updateBusinessUnit.fulfilled.match(res) || createBusinessUnit.fulfilled.match(res)) {
      navigate('/business-units');
    } else {
      setErrors(res.payload as Record<string, string>);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{isEdit ? 'Edit Business Unit' : 'New Business Unit'}</h1>
        <button onClick={() => navigate('/business-units')}>Back</button>
      </div>
      <form className="form" onSubmit={submit} noValidate data-cy="business-unit-form">
        <label>
          Name
          <input value={name} data-cy="name" onChange={(e) => setName(e.target.value)} required />
          {errors.name && <span className="field-error" data-cy="err-name">{errors.name}</span>}
        </label>
        <label>
          Legal Entity
          <select value={legalEntityId} data-cy="legal_entity_id" onChange={(e) => setLegalEntityId(Number(e.target.value))} required>
            <option value="">Select…</option>
            {legalEntities.map((le) => (
              <option key={le.id} value={le.id}>{le.name}</option>
            ))}
          </select>
          {errors.legalEntity && <span className="field-error" data-cy="err-legal_entity">{errors.legalEntity}</span>}
        </label>
        <label>
          Status
          <select value={status} data-cy="status" onChange={(e) => setStatus(e.target.value as Status)}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </label>
        <label>
          End Date
          <input type="date" value={endDate} data-cy="end_date" onChange={(e) => setEndDate(e.target.value)} />
          {errors.end_date && <span className="field-error" data-cy="err-end_date">{errors.end_date}</span>}
        </label>
        <div className="form-actions">
          <button type="submit" disabled={saving} data-cy="submit">
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => navigate('/business-units')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}