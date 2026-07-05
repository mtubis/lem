import type { Status } from '../types';

export default function StatusBadge({ status }: { status: Status }) {
  const cls = status === 'ACTIVE' ? 'badge active' : 'badge inactive';
  return <span className={cls}>{status}</span>;
}