import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

export default function ResourceTable<T extends { id: number }>({
  rows,
  columns,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  rows: T[];
  columns: Column<T>[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
}) {
  return (
    <table className="resource-table">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.header}</th>
          ))}
          {(canEdit || canDelete) && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr>
            <td colSpan={columns.length + 1} className="empty">No records found.</td>
          </tr>
        )}
        {rows.map((row) => (
          <tr key={row.id}>
            {columns.map((c) => (
              <td key={c.key} data-cy={`cell-${c.key}`}>{c.render(row)}</td>
            ))}
            {(canEdit || canDelete) && (
              <td className="actions">
                {canEdit && <button onClick={() => onEdit(row)} data-cy={`edit-${row.id}`}>Edit</button>}
                {canDelete && (
                  <button onClick={() => onDelete(row)} data-cy={`delete-${row.id}`} className="danger">
                    Delete
                  </button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}