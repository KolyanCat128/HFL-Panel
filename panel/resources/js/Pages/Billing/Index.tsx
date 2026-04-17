import AppLayout from '@/Layouts/AppLayout';
import { t } from '@/i18n';
import type { BillingPlan, Invoice } from '@/types';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';

interface Props {
    summary: {
        balance: number;
        currency: string;
        current_plan?: BillingPlan;
        recent_invoices?: Invoice[];
    };
}

export default function BillingIndex({ summary }: Props) {
    const invoiceColumns = [
        { key: 'number', header: '#', render: (i: Invoice) => (
            <span className="font-mono text-sm">{i.number}</span>
        )},
        { key: 'amount', header: 'Amount', render: (i: Invoice) => (
            <span className="font-mono text-hfl-green">${i.amount.toFixed(2)}</span>
        )},
        { key: 'status', header: 'Status', render: (i: Invoice) => (
            <StatusBadge status={i.status} />
        )},
        { key: 'due_date', header: 'Due Date', render: (i: Invoice) => (
            <span className="text-sm">{new Date(i.due_date).toLocaleDateString()}</span>
        )},
        { key: 'created_at', header: 'Created', render: (i: Invoice) => (
            <span className="text-sm text-hfl-text-dim">{new Date(i.created_at).toLocaleDateString()}</span>
        )},
    ];

    return (
        <AppLayout title={t('nav.billing')}>
            <div className="space-y-4">
                {/* Balance & Plan */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="hfl-card">
                        <div className="text-sm text-hfl-text-dim mb-1">Balance</div>
                        <div className="text-3xl font-bold font-mono text-hfl-green">
                            ${(summary?.balance ?? 0).toFixed(2)}
                        </div>
                        <div className="text-xs text-hfl-text-dim mt-1">{summary?.currency ?? 'USD'}</div>
                    </div>
                    <div className="hfl-card">
                        <div className="text-sm text-hfl-text-dim mb-1">Current Plan</div>
                        <div className="text-xl font-bold text-hfl-text">
                            {summary?.current_plan?.name ?? 'No plan'}
                        </div>
                        {summary?.current_plan && (
                            <div className="text-sm text-hfl-green font-mono mt-1">
                                ${summary.current_plan.price}/{summary.current_plan.billing_period}
                            </div>
                        )}
                        <div className="mt-3">
                            <a href="/billing/plans" className="hfl-btn-secondary text-sm">Change Plan</a>
                        </div>
                    </div>
                </div>

                {/* Invoices */}
                <div className="hfl-card p-0 overflow-hidden">
                    <div className="px-4 py-3 border-b border-hfl-border flex justify-between">
                        <h3 className="text-sm font-medium">Recent Invoices</h3>
                        <a href="/billing/invoices" className="text-hfl-green text-sm hover:underline">View all →</a>
                    </div>
                    <DataTable columns={invoiceColumns} data={summary?.recent_invoices ?? []} keyField="id" />
                </div>
            </div>
        </AppLayout>
    );
}
