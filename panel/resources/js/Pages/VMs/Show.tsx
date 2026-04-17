import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import MetricChart from '@/Components/MetricChart';
import { t } from '@/i18n';
import type { VirtualMachine } from '@/types';

interface Props {
    vm: VirtualMachine;
}

export default function VMShow({ vm }: Props) {
    if (!vm) return <AppLayout title="VM"><div className="text-hfl-text-dim">VM not found</div></AppLayout>;

    return (
        <AppLayout title={vm.name}>
            <div className="space-y-4">
                {/* Header */}
                <div className="hfl-card flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-hfl-green">{vm.name}</h2>
                        <div className="text-sm text-hfl-text-dim font-mono mt-1">{vm.id}</div>
                    </div>
                    <div className="flex items-center gap-3">
                        <StatusBadge status={vm.status} size="md" />
                        <div className="flex gap-2">
                            {vm.status === 'STOPPED' && (
                                <button onClick={() => router.post(`/vms/${vm.id}/start`)} className="hfl-btn-primary">
                                    {t('common.start')}
                                </button>
                            )}
                            {vm.status === 'RUNNING' && (
                                <>
                                    <button onClick={() => router.post(`/vms/${vm.id}/restart`)} className="hfl-btn-secondary">
                                        {t('common.restart')}
                                    </button>
                                    <button onClick={() => router.post(`/vms/${vm.id}/stop`)} className="hfl-btn-danger">
                                        {t('common.stop')}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="hfl-card">
                        <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">Configuration</h3>
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.cpus')}</dt>
                                <dd className="font-mono">{vm.cpus} cores</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.memory')}</dt>
                                <dd className="font-mono">
                                    {vm.memory_mb >= 1024 ? `${(vm.memory_mb / 1024).toFixed(1)} GB` : `${vm.memory_mb} MB`}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.disk')}</dt>
                                <dd className="font-mono">{vm.disk_gb} GB</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.os')}</dt>
                                <dd className="font-mono">{vm.os_template}</dd>
                            </div>
                        </dl>
                    </div>

                    <div className="hfl-card">
                        <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">Network</h3>
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.ip')}</dt>
                                <dd className="font-mono text-hfl-green">{vm.ip_address || '—'}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('vm.node')}</dt>
                                <dd className="font-mono">{vm.node_name}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">Created</dt>
                                <dd className="font-mono">{new Date(vm.created_at).toLocaleString()}</dd>
                            </div>
                        </dl>
                    </div>
                </div>

                {/* Actions */}
                <div className="hfl-card">
                    <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">Actions</h3>
                    <div className="flex flex-wrap gap-2">
                        <a href={`/vms/${vm.id}/console`} className="hfl-btn-secondary">
                            {t('vm.console')}
                        </a>
                        <button
                            onClick={() => {
                                const name = prompt('Snapshot name:');
                                if (name) router.post(`/vms/${vm.id}/snapshot`, { name });
                            }}
                            className="hfl-btn-secondary"
                        >
                            {t('vm.snapshot')}
                        </button>
                        <button
                            onClick={() => {
                                if (confirm(t('common.confirm'))) router.delete(`/vms/${vm.id}`);
                            }}
                            className="hfl-btn-danger"
                        >
                            {t('common.delete')}
                        </button>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
