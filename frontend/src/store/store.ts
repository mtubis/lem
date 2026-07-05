import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import legalEntitiesReducer from './legalEntitiesSlice';
import businessUnitsReducer from './businessUnitsSlice';
import servicesReducer from './servicesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    legalEntities: legalEntitiesReducer,
    businessUnits: businessUnitsReducer,
    services: servicesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;