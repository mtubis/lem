import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch } from '../store/hooks';
import { createLegalEntity, updateLegalEntity } from '../store/legalEntitiesSlice';
import type { Status } from '../types';

export default function LegalEntityFormPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [status, setStatus] = useState<Status>('ACTIVE');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      // Fetch existing via store; minimal: re-GET list and find.
    }
  }, [isEdit]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const res = isEdit
      ? await dispatch(updateLegalEntity({ id: Number(id), name, status }))
      : await dispatch(createLegalEntity({ name, status }));
    setSaving(false);
    if (updateLegalEntity.fulfilled.match(res) || createLegalEntity.fulfilled.match(res)) {
      navigate('/legal-entities');
    } else {
      setErrors(res.payload as Record<string, string>);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{isEdit ? 'Edit Legal Entity' : 'New Legal Entity'}</h1>
        <button onClick={() => navigate('/legal-entities')}>Back</button>
      </div>
      <form className="form" onSubmit={submit} noValidate data-cy="legal-entity-form">
        <label>
          Name
          <input value={name} data-cy="name" onChange={(e) => setName(e.target.value)} required />
          {errors.name && <span className="field-error" data-cy="err-name">{errors.name}</span>}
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
          <button type="button" onClick={() => navigate('/legal-entities')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}