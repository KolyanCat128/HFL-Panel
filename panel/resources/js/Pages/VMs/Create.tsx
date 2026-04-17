import { useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { t } from '@/i18n';

interface Props {
    nodes: Array<{ id: string; name: string; status: string }>;
}

export default function VMCreate({ nodes }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        node_id: '',
        os_template: 'ubuntu-24.04',
        cpus: 2,
        memory_mb: 2048,
        disk_gb: 20,
        network_mode: 'bridge',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/vms');
    };

    return (
        <AppLayout title={t('vm.createNew')}>
            <div className="max-w-2xl">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">{t('common.name')}</label>
                        <input
                            type="text"
                            className="hfl-input"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                        />
                        {errors.name && <p className="text-hfl-red text-xs mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">{t('vm.node')}</label>
                        <select
                            className="hfl-select"
                            value={data.node_id}
                            onChange={(e) => setData('node_id', e.target.value)}
                        >
                            <option value="">Select node...</option>
                            {nodes?.map((n) => (
                                <option key={n.id} value={n.id}>
                                    {n.name} ({n.status})
                                </option>
                            ))}
                        </select>
                        {errors.node_id && <p className="text-hfl-red text-xs mt-1">{errors.node_id}</p>}
                    </div>

                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">{t('vm.os')}</label>
                        <select
                            className="hfl-select"
                            value={data.os_template}
                            onChange={(e) => setData('os_template', e.target.value)}
                        >
                            <option value="ubuntu-24.04">Ubuntu 24.04 LTS</option>
                            <option value="ubuntu-22.04">Ubuntu 22.04 LTS</option>
                            <option value="debian-12">Debian 12</option>
                            <option value="centos-9">CentOS Stream 9</option>
                            <option value="rocky-9">Rocky Linux 9</option>
                            <option value="alma-9">AlmaLinux 9</option>
                            <option value="fedora-40">Fedora 40</option>
                            <option value="windows-2022">Windows Server 2022</option>
                            <option value="windows-11">Windows 11</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm text-hfl-text-dim mb-1">{t('vm.cpus')}</label>
                            <input
                                type="number"
                                className="hfl-input"
                                min={1}
                                max={128}
                                value={data.cpus}
                                onChange={(e) => setData('cpus', parseInt(e.target.value) || 1)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-hfl-text-dim mb-1">Memory (MB)</label>
                            <select
                                className="hfl-select"
                                value={data.memory_mb}
                                onChange={(e) => setData('memory_mb', parseInt(e.target.value))}
                            >
                                {[512, 1024, 2048, 4096, 8192, 16384, 32768, 65536].map((m) => (
                                    <option key={m} value={m}>
                                        {m >= 1024 ? `${m / 1024} GB` : `${m} MB`}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm text-hfl-text-dim mb-1">Disk (GB)</label>
                            <input
                                type="number"
                                className="hfl-input"
                                min={1}
                                max={10240}
                                value={data.disk_gb}
                                onChange={(e) => setData('disk_gb', parseInt(e.target.value) || 10)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">Network</label>
                        <select
                            className="hfl-select"
                            value={data.network_mode}
                            onChange={(e) => setData('network_mode', e.target.value)}
                        >
                            <option value="bridge">Bridge</option>
                            <option value="nat">NAT</option>
                            <option value="none">None</option>
                        </select>
                    </div>

                    <div className="flex gap-2 pt-4">
                        <button type="submit" disabled={processing} className="hfl-btn-primary">
                            {processing ? t('common.loading') : t('common.create')}
                        </button>
                        <a href="/vms" className="hfl-btn-secondary">{t('common.cancel')}</a>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
