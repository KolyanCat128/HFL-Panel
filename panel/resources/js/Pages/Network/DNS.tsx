import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

interface DnsRecord {
    id: number;
    zone: string;
    name: string;
    type: string;
    value: string;
    ttl: number;
    priority?: number;
}

interface DnsZone {
    id: number;
    name: string;
    type: 'master' | 'slave' | 'forward';
    records_count: number;
    serial: number;
}

interface Props {
    zones: DnsZone[];
    records?: DnsRecord[];
    selected_zone?: number;
}

export default function DNS({ zones, records, selected_zone }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', type: 'A', value: '', ttl: 3600, priority: 0 });

    const recordTypes = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SRV', 'PTR', 'CAA', 'SOA'];

    const addRecord = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selected_zone) return;
        router.post(`/network/dns/${selected_zone}/records`, form);
        setShowForm(false);
        setForm({ name: '', type: 'A', value: '', ttl: 3600, priority: 0 });
    };

    const deleteRecord = (id: number) => {
        if (!selected_zone) return;
        router.delete(`/network/dns/${selected_zone}/records/${id}`);
    };

    return (
        <AppLayout title="DNS Management">
            <div className="grid grid-cols-[240px_1fr] gap-4">
                {/* Zones sidebar */}
                <div className="hfl-card p-0">
                    <div className="px-3 py-2 border-b border-hfl-border flex justify-between items-center">
                        <span className="text-sm font-medium">Zones</span>
                        <button className="text-hfl-green text-sm hover:underline">+ Add</button>
                    </div>
                    <div className="divide-y divide-hfl-border">
                        {zones.map(zone => (
                            <a
                                key={zone.id}
                                href={`/network/dns?zone=${zone.id}`}
                                className={`block px-3 py-2 text-sm transition-colors hover:bg-hfl-dark-lighter ${
                                    selected_zone === zone.id ? 'bg-hfl-dark-lighter border-l-2 border-hfl-green' : ''
                                }`}
                            >
                                <div className="font-mono text-hfl-green">{zone.name}</div>
                                <div className="text-xs text-hfl-text-dim mt-0.5">
                                    {zone.type} · {zone.records_count} records
                                </div>
                            </a>
                        ))}
                    </div>
                </div>

                {/* Records */}
                <div className="space-y-4">
                    {selected_zone ? (
                        <>
                            <div className="flex justify-between items-center">
                                <h3 className="text-sm font-medium">
                                    Records for <span className="text-hfl-green font-mono">
                                        {zones.find(z => z.id === selected_zone)?.name}
                                    </span>
                                </h3>
                                <button onClick={() => setShowForm(!showForm)} className="hfl-btn-primary text-sm">
                                    + Add Record
                                </button>
                            </div>

                            {showForm && (
                                <form onSubmit={addRecord} className="hfl-card grid grid-cols-5 gap-3">
                                    <input
                                        className="hfl-input"
                                        placeholder="Name"
                                        value={form.name}
                                        onChange={e => setForm({ ...form, name: e.target.value })}
                                        required
                                    />
                                    <select
                                        className="hfl-select"
                                        value={form.type}
                                        onChange={e => setForm({ ...form, type: e.target.value })}
                                    >
                                        {recordTypes.map(t => <option key={t}>{t}</option>)}
                                    </select>
                                    <input
                                        className="hfl-input"
                                        placeholder="Value"
                                        value={form.value}
                                        onChange={e => setForm({ ...form, value: e.target.value })}
                                        required
                                    />
                                    <input
                                        className="hfl-input"
                                        type="number"
                                        placeholder="TTL"
                                        value={form.ttl}
                                        onChange={e => setForm({ ...form, ttl: parseInt(e.target.value) })}
                                    />
                                    <button type="submit" className="hfl-btn-primary text-sm">Save</button>
                                </form>
                            )}

                            <div className="hfl-card p-0 overflow-hidden">
                                <table className="hfl-table w-full">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Type</th>
                                            <th>Value</th>
                                            <th>TTL</th>
                                            <th>Priority</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(records ?? []).map(r => (
                                            <tr key={r.id}>
                                                <td className="font-mono text-sm">{r.name}</td>
                                                <td>
                                                    <span className="bg-hfl-dark-lighter px-2 py-0.5 rounded text-xs font-mono text-hfl-green">
                                                        {r.type}
                                                    </span>
                                                </td>
                                                <td className="font-mono text-sm max-w-[300px] truncate">{r.value}</td>
                                                <td className="font-mono text-sm text-hfl-text-dim">{r.ttl}</td>
                                                <td className="font-mono text-sm text-hfl-text-dim">{r.priority ?? '—'}</td>
                                                <td>
                                                    <button
                                                        onClick={() => deleteRecord(r.id)}
                                                        className="text-red-500 text-sm hover:underline"
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <div className="hfl-card text-center py-12">
                            <p className="text-hfl-text-dim">Select a zone from the sidebar to manage DNS records.</p>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
