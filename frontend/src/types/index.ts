export type Status = 'ACTIVE' | 'INACTIVE';

export type ServiceName = 'Streaming' | 'Odds' | 'Data' | 'Markets';

export interface User {
  id: number;
  email: string;
  roles: string[];
}

export interface LegalEntity {
  id: number;
  name: string;
  status: Status;
}

export interface LegalEntityRef {
  id: number;
  name: string;
}

export interface BusinessUnit {
  id: number;
  name: string;
  status: Status;
  end_date: string | null;
  legal_entity: LegalEntityRef;
}

export interface Service {
  id: number;
  name: ServiceName;
  start_date: string;
  end_date: string | null;
  status: Status;
  business_unit: LegalEntityRef;
}

export interface ApiError {
  errors?: Record<string, string>;
  error?: string;
}