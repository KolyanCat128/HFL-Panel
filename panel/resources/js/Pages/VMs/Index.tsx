import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import Paginator from '@/Components/Paginator';
import { t } from '@/i18n';
import type { VirtualMachine, Pagination } from '@/types';

interface Props {
    vms: VirtualMachine[];
    pagination: Pagination;
    filters: Record<string, string>;
}

export default function VMsIndex({ vms, pagination, filters }: Props) {
    const columns = [
        { key: 'name', header: t('common.name'), render: (vm: VirtualMachine) => (
            <Link href={`/vms/${vm.id}`} className="text-hfl-green hover:underline font-medium">
                {vm.name}
            </Link>
        )},
        { key: 'status', header: t('common.status'), render: (vm: VirtualMachine) => (
            <StatusBadge status={vm.status} />
        )},
        { key: 'cpus', header: t('vm.cpus'), render: (vm: VirtualMachine) => (
            <span className="font-mono">{vm.cpus}</span>
        )},
        { key: 'memory_mb', header: t('vm.memory'), render: (vm: VirtualMachine) => (
            <span className="font-mono">{vm.memory_mb >= 1024 ? `${(vm.memory_mb / 1024).toFixed(1)} GB` : `${vm.memory_mb} MB`}</span>
        )},
        { key: 'disk_gb', header: t('vm.disk'), render: (vm: VirtualMachine) => (
            <span className="font-mono">{vm.disk_gb} GB</span>
        )},
        { key: 'ip_address', header: t('vm.ip'), render: (vm: VirtualMachine) => (
            <span className="font-mono text-sm">{vm.ip_address || '—'}</span>
        )},
        { key: 'node_name', header: t('vm.node') },
        { key: 'actions', header: t('common.actions'), render: (vm: VirtualMachine) => (
            <div className="flex gap-2">
                {vm.status === 'STOPPED' && (
                    <button onClick={() => router.post(`/vms/${vm.id}/start`)} className="text-hfl-green text-sm hover:underline">
                        {t('common.start')}
                    </button>
                )}
                {vm.status === 'RUNNING' && (
                    <button onClick={() => router.post(`/vms/${vm.id}/stop`)} className="text-hfl-red text-sm hover:underline">
                        {t('common.stop')}
                    </button>
                )}
                <Link href={`/vms/${vm.id}/console`} className="text-hfl-blue text-sm hover:underline">
                    {t('vm.console')}
                </Link>
            </div>
        )},
    ];

    return (
        <AppLayout title={t('vm.title')}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder={t('common.search')}
                        className="hfl-input w-64"
                        defaultValue={filters.search}
                        onChange={(e) => {
                            router.get('/vms', { ...filters, search: e.target.value }, { preserveState: true });
                        }}
                    />
                    <select
                        className="hfl-select w-40"
                        value={filters.status || ''}
                        onChange={(e) => router.get('/vms', { ...filters, status: e.target.value }, { preserveState: true })}
                    >
                        <option value="">All statuses</option>
                        <option value="RUNNING">Running</option>
                        <option value="STOPPED">Stopped</option>
                        <option value="ERROR">Error</option>
                    </select>
                </div>
                <Link href="/vms/create" className="hfl-btn-primary">
                    + {t('vm.createNew')}
                </Link>
            </div>

            <div className="hfl-card p-0 overflow-hidden">
                <DataTable
                    columns={columns}
                    data={vms}
                    keyField="id"
                    onRowClick={(vm) => router.visit(`/vms/${vm.id}`)}
                />
            </div>

            {pagination && <Paginator pagination={pagination} baseUrl="/vms" />}
        </AppLayout>
    );
}
