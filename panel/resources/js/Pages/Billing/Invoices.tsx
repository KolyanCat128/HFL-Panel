import AppLayout from '@/Layouts/AppLayout';
import { t } from '@/i18n';
import type { Invoice, Pagination } from '@/types';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import Paginator from '@/Components/Paginator';

interface Props {
    invoices: Pagination<Invoice>;
    filter: string;
}

export default function Invoices({ invoices, filter }: Props) {
    const columns = [
        { key: 'number', header: 'Invoice #', render: (i: Invoice) => (
            <span className="font-mono text-sm text-hfl-green">{i.number}</span>
        )},
        { key: 'amount', header: 'Amount', render: (i: Invoice) => (
            <span className="font-mono">${i.amount.toFixed(2)}</span>
        )},
        { key: 'tax', header: 'Tax', render: (i: Invoice) => (
            <span className="font-mono text-hfl-text-dim">${(i.tax ?? 0).toFixed(2)}</span>
        )},
        { key: 'total', header: 'Total', render: (i: Invoice) => (
            <span className="font-mono font-bold">${((i.amount) + (i.tax ?? 0)).toFixed(2)}</span>
        )},
        { key: 'status', header: 'Status', render: (i: Invoice) => (
            <StatusBadge status={i.status} />
        )},
        { key: 'due_date', header: 'Due Date', render: (i: Invoice) => {
            const due = new Date(i.due_date);
            const overdue = i.status === 'unpaid' && due < new Date();
            return <span className={`text-sm ${overdue ? 'text-red-500 font-bold' : ''}`}>
                {due.toLocaleDateString()}
            </span>;
        }},
        { key: 'paid_at', header: 'Paid', render: (i: Invoice) => (
            <span className="text-sm text-hfl-text-dim">
                {i.paid_at ? new Date(i.paid_at).toLocaleDateString() : '—'}
            </span>
        )},
        { key: 'actions', header: '', render: (i: Invoice) => (
            <div className="flex gap-2 justify-end">
                <a href={`/billing/invoices/${i.id}`} className="text-hfl-green hover:underline text-sm">View</a>
                {i.status === 'unpaid' && (
                    <a href={`/billing/invoices/${i.id}/pay`} className="hfl-btn-primary text-xs px-2 py-0.5">Pay</a>
                )}
                <a href={`/billing/invoices/${i.id}/pdf`} className="text-hfl-text-dim hover:text-hfl-text text-sm">PDF</a>
            </div>
        )},
    ];

    const filters = ['all', 'paid', 'unpaid', 'overdue', 'refunded', 'cancelled'];

    return (
        <AppLayout title="Invoices">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                        {filters.map(f => (
                            <a
                                key={f}
                                href={`/billing/invoices?filter=${f}`}
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                    (filter || 'all') === f
                                        ? 'bg-hfl-green text-black'
                                        : 'bg-hfl-dark-lighter text-hfl-text-dim hover:text-hfl-text'
                                }`}
                            >
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </a>
                        ))}
                    </div>
                </div>

                <div className="hfl-card p-0 overflow-hidden">
                    <DataTable columns={columns} data={invoices.data} keyField="id" />
                </div>

                <Paginator pagination={invoices} />
            </div>
        </AppLayout>
    );
}
