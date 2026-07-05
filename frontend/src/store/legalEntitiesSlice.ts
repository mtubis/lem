import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';
import type { LegalEntity, Status } from '../types';

interface LegalEntityState {
  items: LegalEntity[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: LegalEntityState = {
  items: [],
  status: 'idle',
  error: null,
};

export const fetchLegalEntities = createAsyncThunk<LegalEntity[], void, { rejectValue: string }>(
  'legalEntities/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get<LegalEntity[]>('/api/legal-entities');
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Failed to load');
    }
  },
);

export const createLegalEntity = createAsyncThunk<LegalEntity, { name: string; status: Status }, { rejectValue: Record<string, string> }>(
  'legalEntities/create',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post<LegalEntity>('/api/legal-entities', payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Create failed' });
    }
  },
);

export const updateLegalEntity = createAsyncThunk<LegalEntity, { id: number; name: string; status: Status }, { rejectValue: Record<string, string> }>(
  'legalEntities/update',
  async ({ id, name, status }, { rejectWithValue }) => {
    try {
      const res = await api.put<LegalEntity>(`/api/legal-entities/${id}`, { name, status });
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Update failed' });
    }
  },
);

export const deleteLegalEntity = createAsyncThunk<number, number, { rejectValue: string }>(
  'legalEntities/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/api/legal-entities/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Delete failed');
    }
  },
);

const legalEntitySlice = createSlice({
  name: 'legalEntities',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchLegalEntities.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchLegalEntities.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchLegalEntities.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Failed';
      })
      .addCase(createLegalEntity.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateLegalEntity.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteLegalEntity.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i.id !== action.payload);
      });
  },
});

export default legalEntitySlice.reducer;