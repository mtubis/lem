import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';
import type { BusinessUnit, Status } from '../types';

interface BusinessUnitState {
  items: BusinessUnit[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: BusinessUnitState = {
  items: [],
  status: 'idle',
  error: null,
};

export const fetchBusinessUnits = createAsyncThunk<BusinessUnit[], number | undefined, { rejectValue: string }>(
  'businessUnits/fetchAll',
  async (legalEntityId, { rejectWithValue }) => {
    try {
      const url = legalEntityId ? `/api/business-units?legalEntity=${legalEntityId}` : '/api/business-units';
      const res = await api.get<BusinessUnit[]>(url);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Failed to load');
    }
  },
);

export const createBusinessUnit = createAsyncThunk<BusinessUnit, { name: string; status: Status; legal_entity_id: number; end_date: string | null }, { rejectValue: Record<string, string> }>(
  'businessUnits/create',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post<BusinessUnit>('/api/business-units', payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Create failed' });
    }
  },
);

export const updateBusinessUnit = createAsyncThunk<BusinessUnit, { id: number; name: string; status: Status; legal_entity_id: number; end_date: string | null }, { rejectValue: Record<string, string> }>(
  'businessUnits/update',
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const res = await api.put<BusinessUnit>(`/api/business-units/${id}`, payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Update failed' });
    }
  },
);

export const deleteBusinessUnit = createAsyncThunk<number, number, { rejectValue: string }>(
  'businessUnits/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/api/business-units/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Delete failed');
    }
  },
);

const businessUnitSlice = createSlice({
  name: 'businessUnits',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBusinessUnits.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchBusinessUnits.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchBusinessUnits.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Failed';
      })
      .addCase(createBusinessUnit.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateBusinessUnit.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteBusinessUnit.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i.id !== action.payload);
      });
  },
});

export default businessUnitSlice.reducer;