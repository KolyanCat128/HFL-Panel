import { router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import { t } from '@/i18n';
import type { FirewallPolicy, FirewallRule } from '@/types';

interface Props {
    policies: FirewallPolicy[];
}

export default function FirewallIndex({ policies }: Props) {
    const { data, setData, post, processing, reset } = useForm({
        name: '',
        description: '',
        default_action: 'DROP',
    });

    const columns = [
        { key: 'name', header: t('common.name'), render: (p: FirewallPolicy) => (
            <span className="text-hfl-green font-medium">{p.name}</span>
        )},
        { key: 'default_action', header: 'Default', render: (p: FirewallPolicy) => (
            <span className={`font-mono text-xs ${
                p.default_action === 'DROP' ? 'text-hfl-red' :
                p.default_action === 'ACCEPT' ? 'text-hfl-green' : 'text-hfl-yellow'
            }`}>
                {p.default_action}
            </span>
        )},
        { key: 'rules_count', header: 'Rules', render: (p: FirewallPolicy) => (
            <span className="font-mono">{p.rules_count}</span>
        )},
        { key: 'enabled', header: t('common.status'), render: (p: FirewallPolicy) => (
            <StatusBadge status={p.enabled ? 'ACTIVE' : 'STOPPED'} />
        )},
        { key: 'actions', header: t('common.actions'), render: (p: FirewallPolicy) => (
            <a href={`/firewall/rules?policy_id=${p.id}`} className="text-hfl-blue text-sm hover:underline">
                Rules →
            </a>
        )},
    ];

    return (
        <AppLayout title={t('nav.firewall')}>
            <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                    <div className="hfl-card p-0 overflow-hidden">
                        <DataTable columns={columns} data={policies} keyField="id" />
                    </div>
                </div>

                <div className="hfl-card">
                    <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">New Policy</h3>
                    <form onSubmit={(e) => { e.preventDefault(); post('/firewall/policies', { onSuccess: () => reset() }); }} className="space-y-3">
                        <input
                            type="text"
                            className="hfl-input"
                            placeholder="Policy name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                        />
                        <textarea
                            className="hfl-input"
                            placeholder="Description"
                            rows={2}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                        />
                        <select
                            className="hfl-select"
                            value={data.default_action}
                            onChange={(e) => setData('default_action', e.target.value)}
                        >
                            <option value="DROP">DROP (Block all)</option>
                            <option value="ACCEPT">ACCEPT (Allow all)</option>
                            <option value="REJECT">REJECT</option>
                        </select>
                        <button type="submit" disabled={processing} className="hfl-btn-primary w-full">
                            {t('common.create')}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
