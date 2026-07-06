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
  /** Effective status: ACTIVE only if this unit is ACTIVE and its legal entity is ACTIVE. */
  status: Status;
  /** Raw, persisted status flag — independent of the parent legal entity's status. */
  raw_status: Status;
  end_date: string | null;
  legal_entity: LegalEntityRef;
}

export interface Service {
  id: number;
  name: ServiceName;
  start_date: string;
  end_date: string | null;
  /** Effective status: ACTIVE only if this service, its BU, and today's date all qualify. */
  status: Status;
  /** Raw, persisted status flag — independent of the business unit/date dependencies. */
  raw_status: Status;
  business_unit: LegalEntityRef;
}

export interface ApiError {
  errors?: Record<string, string>;
  error?: string;
}