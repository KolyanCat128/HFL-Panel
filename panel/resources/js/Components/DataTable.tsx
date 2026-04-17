import { useRef, useCallback } from 'react';

interface Column<T> {
    key: string;
    header: string;
    render?: (item: T) => React.ReactNode;
    sortable?: boolean;
    width?: string;
}

interface Props<T> {
    columns: Column<T>[];
    data: T[];
    keyField: string;
    onRowClick?: (item: T) => void;
    loading?: boolean;
    emptyText?: string;
}

export default function DataTable<T extends Record<string, any>>({
    columns,
    data,
    keyField,
    onRowClick,
    loading,
    emptyText = 'No data',
}: Props<T>) {
    if (loading) {
        return (
            <div className="flex items-center justify-center h-40">
                <div className="text-hfl-green animate-pulse font-mono">Loading...</div>
            </div>
        );
    }

    if (!data.length) {
        return (
            <div className="flex items-center justify-center h-40 text-hfl-text-dim">
                {emptyText}
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="hfl-table">
                <thead>
                    <tr>
                        {columns.map((col) => (
                            <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map((item) => (
                        <tr
                            key={item[keyField]}
                            onClick={() => onRowClick?.(item)}
                            className={onRowClick ? 'cursor-pointer' : ''}
                        >
                            {columns.map((col) => (
                                <td key={col.key}>
                                    {col.render ? col.render(item) : String(item[col.key] ?? '')}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
