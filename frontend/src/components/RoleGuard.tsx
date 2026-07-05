import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import type { ReactNode } from 'react';

export default function RoleGuard({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { user } = useAppSelector((s) => s.auth);
  if (!user) return <Navigate to="/login" replace />;
  const has = user.roles.some((r) => roles.includes(r));
  if (!has) {
    return (
      <div className="forbidden">
        <h2>403 — Forbidden</h2>
        <p>You do not have permission to perform this action.</p>
      </div>
    );
  }
  return <>{children}</>;
}