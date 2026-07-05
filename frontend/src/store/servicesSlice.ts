import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';
import type { Service, ServiceName, Status } from '../types';

interface ServiceState {
  items: Service[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ServiceState = {
  items: [],
  status: 'idle',
  error: null,
};

export const fetchServices = createAsyncThunk<Service[], number | undefined, { rejectValue: string }>(
  'services/fetchAll',
  async (businessUnitId, { rejectWithValue }) => {
    try {
      const url = businessUnitId ? `/api/services?businessUnit=${businessUnitId}` : '/api/services';
      const res = await api.get<Service[]>(url);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Failed to load');
    }
  },
);

export const createService = createAsyncThunk<Service, { name: ServiceName; start_date: string; end_date: string | null; status: Status; business_unit_id: number }, { rejectValue: Record<string, string> }>(
  'services/create',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await api.post<Service>('/api/services', payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Create failed' });
    }
  },
);

export const updateService = createAsyncThunk<Service, { id: number; name: ServiceName; start_date: string; end_date: string | null; status: Status; business_unit_id: number }, { rejectValue: Record<string, string> }>(
  'services/update',
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const res = await api.put<Service>(`/api/services/${id}`, payload);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.errors ?? { form: 'Update failed' });
    }
  },
);

export const deleteService = createAsyncThunk<number, number, { rejectValue: string }>(
  'services/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/api/services/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error ?? 'Delete failed');
    }
  },
);

const serviceSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchServices.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Failed';
      })
      .addCase(createService.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateService.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i.id === action.payload.id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteService.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i.id !== action.payload);
      });
  },
});

export default serviceSlice.reducer;