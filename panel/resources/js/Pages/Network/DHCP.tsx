import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

interface DhcpPool {
    id: number;
    name: string;
    subnet: string;
    range_start: string;
    range_end: string;
    gateway: string;
    dns_servers: string[];
    lease_time: number;
    used: number;
    total: number;
    enabled: boolean;
}

interface DhcpLease {
    id: number;
    ip: string;
    mac: string;
    hostname: string;
    pool_name: string;
    expires_at: string;
    type: 'dynamic' | 'static';
}

interface Props {
    pools: DhcpPool[];
    leases: DhcpLease[];
}

export default function DHCP({ pools, leases }: Props) {
    const [tab, setTab] = useState<'pools' | 'leases'>('pools');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        name: '', subnet: '', range_start: '', range_end: '',
        gateway: '', dns_servers: '8.8.8.8,8.8.4.4', lease_time: 86400,
    });

    const createPool = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/network/dhcp', {
            ...form,
            dns_servers: form.dns_servers.split(',').map(s => s.trim()),
        });
        setShowForm(false);
    };

    const togglePool = (id: number, enabled: boolean) => {
        router.patch(`/network/dhcp/${id}`, { enabled: !enabled });
    };

    return (
        <AppLayout title="DHCP Management">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                        {(['pools', 'leases'] as const).map(t => (
                            <button
                                key={t}
                                onClick={() => setTab(t)}
                                className={`px-4 py-1.5 rounded text-sm transition-colors ${
                                    tab === t ? 'bg-hfl-green text-black font-bold' : 'bg-hfl-dark-lighter text-hfl-text-dim'
                                }`}
                            >
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                            </button>
                        ))}
                    </div>
                    {tab === 'pools' && (
                        <button className="hfl-btn-primary text-sm" onClick={() => setShowForm(!showForm)}>
                            + New Pool
                        </button>
                    )}
                </div>

                {tab === 'pools' && (
                    <>
                        {showForm && (
                            <form onSubmit={createPool} className="hfl-card grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Pool Name</label>
                                    <input className="hfl-input w-full" value={form.name}
                                        onChange={e => setForm({ ...form, name: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Subnet (CIDR)</label>
                                    <input className="hfl-input w-full" placeholder="10.0.0.0/24" value={form.subnet}
                                        onChange={e => setForm({ ...form, subnet: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Range Start</label>
                                    <input className="hfl-input w-full" placeholder="10.0.0.100" value={form.range_start}
                                        onChange={e => setForm({ ...form, range_start: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Range End</label>
                                    <input className="hfl-input w-full" placeholder="10.0.0.200" value={form.range_end}
                                        onChange={e => setForm({ ...form, range_end: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Gateway</label>
                                    <input className="hfl-input w-full" placeholder="10.0.0.1" value={form.gateway}
                                        onChange={e => setForm({ ...form, gateway: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">DNS Servers</label>
                                    <input className="hfl-input w-full" value={form.dns_servers}
                                        onChange={e => setForm({ ...form, dns_servers: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Lease Time (seconds)</label>
                                    <input className="hfl-input w-full" type="number" value={form.lease_time}
                                        onChange={e => setForm({ ...form, lease_time: parseInt(e.target.value) })} />
                                </div>
                                <div className="flex items-end">
                                    <button type="submit" className="hfl-btn-primary text-sm w-full py-2">Create Pool</button>
                                </div>
                            </form>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            {pools.map(pool => (
                                <div key={pool.id} className="hfl-card">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-hfl-text">{pool.name}</h3>
                                            <div className="font-mono text-sm text-hfl-green mt-0.5">{pool.subnet}</div>
                                        </div>
                                        <button
                                            onClick={() => togglePool(pool.id, pool.enabled)}
                                            className={`px-2 py-0.5 rounded text-xs ${
                                                pool.enabled ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'
                                            }`}
                                        >
                                            {pool.enabled ? 'Active' : 'Disabled'}
                                        </button>
                                    </div>
                                    <div className="mt-3 space-y-1 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-hfl-text-dim">Range</span>
                                            <span className="font-mono">{pool.range_start} — {pool.range_end}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-hfl-text-dim">Gateway</span>
                                            <span className="font-mono">{pool.gateway}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-hfl-text-dim">DNS</span>
                                            <span className="font-mono text-xs">{pool.dns_servers.join(', ')}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-hfl-text-dim">Lease</span>
                                            <span className="font-mono">{pool.lease_time}s</span>
                                        </div>
                                    </div>
                                    <div className="mt-3">
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="text-hfl-text-dim">Usage</span>
                                            <span className="font-mono">{pool.used}/{pool.total}</span>
                                        </div>
                                        <div className="h-1.5 bg-hfl-dark-lighter rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-hfl-green rounded-full transition-all"
                                                style={{ width: `${(pool.used / pool.total) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {tab === 'leases' && (
                    <div className="hfl-card p-0 overflow-hidden">
                        <table className="hfl-table w-full">
                            <thead>
                                <tr>
                                    <th>IP Address</th>
                                    <th>MAC</th>
                                    <th>Hostname</th>
                                    <th>Pool</th>
                                    <th>Type</th>
                                    <th>Expires</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leases.map(lease => (
                                    <tr key={lease.id}>
                                        <td className="font-mono text-hfl-green">{lease.ip}</td>
                                        <td className="font-mono text-sm">{lease.mac}</td>
                                        <td className="text-sm">{lease.hostname || '—'}</td>
                                        <td className="text-sm">{lease.pool_name}</td>
                                        <td>
                                            <span className={`text-xs px-2 py-0.5 rounded ${
                                                lease.type === 'static' ? 'bg-blue-900/50 text-blue-400' : 'bg-hfl-dark-lighter text-hfl-text-dim'
                                            }`}>
                                                {lease.type}
                                            </span>
                                        </td>
                                        <td className="text-sm text-hfl-text-dim">
                                            {new Date(lease.expires_at).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
