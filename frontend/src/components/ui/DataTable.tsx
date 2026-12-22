import type { ReactNode } from 'react';
import { ArrowUpDown } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  sortKey?: string;
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  activeRowKey?: string;
  highlightRow?: (row: T) => boolean;
  emptyText?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onSort,
  onRowClick,
  activeRowKey,
  highlightRow,
  emptyText = 'No rows match the current filter.',
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#24322B] bg-[#111915]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#24322B] bg-[#18231D] text-[13px] font-medium text-[#8E9B93]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2F6F3]"
                    >
                      <span>{col.label}</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#24322B]/80 text-[14px]">
            {rows.map((row) => {
              const id = rowKey(row);
              const isSelected = activeRowKey === id;
              const isHighlighted = highlightRow?.(row) ?? false;
              return (
                <tr
                  key={id}
                  onClick={() => onRowClick?.(row)}
                  className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${
                    isHighlighted
                      ? 'bg-[#E05A47]/10 hover:bg-[#E05A47]/15'
                      : isSelected
                        ? 'bg-[#1F2D25]'
                        : 'hover:bg-[#18231D]'
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-10 text-center text-[14px] text-[#8E9B93]"
                >
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
