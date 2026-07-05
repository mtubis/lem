import type { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="layout">
      <header className="app-header">
        <h1>Legal Entities Management</h1>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}