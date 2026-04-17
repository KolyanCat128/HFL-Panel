import { useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import Paginator from '@/Components/Paginator';
import type { Pagination } from '@/types';
import { router } from '@inertiajs/react';

interface AuditEntry {
    id: number;
    user_name: string;
    user_email: string;
    action: string;
    entity_type: string;
    entity_id: string;
    description: string;
    ip_address: string;
    user_agent: string;
    changes?: Record<string, { old: string; new: string }>;
    created_at: string;
}

interface Props {
    entries: Pagination<AuditEntry>;
    filters: {
        action?: string;
        entity_type?: string;
        user?: string;
        from?: string;
        to?: string;
    };
}

export default function AuditLog({ entries, filters }: Props) {
    const [expanded, setExpanded] = useState<number | null>(null);
    const [f, setF] = useState(filters);

    const applyFilters = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/settings/audit', f, { preserveState: true });
    };

    const actionColors: Record<string, string> = {
        create: 'text-green-400',
        update: 'text-blue-400',
        delete: 'text-red-400',
        login: 'text-hfl-green',
        logout: 'text-hfl-text-dim',
        start: 'text-green-400',
        stop: 'text-yellow-400',
        suspend: 'text-orange-400',
    };

    return (
        <AppLayout title="Audit Log">
            <div className="space-y-4">
                {/* Filters */}
                <form onSubmit={applyFilters} className="hfl-card flex gap-3 items-end flex-wrap">
                    <div>
                        <label className="text-xs text-hfl-text-dim">Action</label>
                        <select className="hfl-select" value={f.action ?? ''}
                            onChange={e => setF({ ...f, action: e.target.value || undefined })}>
                            <option value="">All</option>
                            {['create', 'update', 'delete', 'login', 'logout', 'start', 'stop', 'suspend', 'reboot'].map(a =>
                                <option key={a} value={a}>{a}</option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">Entity</label>
                        <select className="hfl-select" value={f.entity_type ?? ''}
                            onChange={e => setF({ ...f, entity_type: e.target.value || undefined })}>
                            <option value="">All</option>
                            {['user', 'vm', 'game_server', 'firewall', 'invoice', 'plan', 'node'].map(t =>
                                <option key={t} value={t}>{t}</option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">User</label>
                        <input className="hfl-input" placeholder="Email or name" value={f.user ?? ''}
                            onChange={e => setF({ ...f, user: e.target.value || undefined })} />
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">From</label>
                        <input className="hfl-input" type="date" value={f.from ?? ''}
                            onChange={e => setF({ ...f, from: e.target.value || undefined })} />
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">To</label>
                        <input className="hfl-input" type="date" value={f.to ?? ''}
                            onChange={e => setF({ ...f, to: e.target.value || undefined })} />
                    </div>
                    <button type="submit" className="hfl-btn-primary text-sm">Filter</button>
                </form>

                {/* Log entries */}
                <div className="hfl-card p-0 overflow-hidden">
                    <div className="divide-y divide-hfl-border">
                        {entries.data.map(entry => (
                            <div key={entry.id}>
                                <div
                                    className="px-4 py-3 flex items-center gap-4 cursor-pointer hover:bg-hfl-dark-lighter transition-colors"
                                    onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                                >
                                    <span className="text-xs text-hfl-text-dim font-mono w-40 shrink-0">
                                        {new Date(entry.created_at).toLocaleString()}
                                    </span>
                                    <span className={`text-xs font-mono w-16 ${actionColors[entry.action] ?? 'text-hfl-text-dim'}`}>
                                        {entry.action.toUpperCase()}
                                    </span>
                                    <span className="text-xs bg-hfl-dark-lighter px-2 py-0.5 rounded font-mono w-24 text-center">
                                        {entry.entity_type}
                                    </span>
                                    <span className="text-sm text-hfl-text flex-1">{entry.description}</span>
                                    <span className="text-xs text-hfl-text-dim">{entry.user_name}</span>
                                    <span className="text-xs font-mono text-hfl-text-dim">{entry.ip_address}</span>
                                    <span className="text-hfl-text-dim text-xs">{expanded === entry.id ? '▼' : '▶'}</span>
                                </div>
                                {expanded === entry.id && (
                                    <div className="px-4 pb-3 bg-hfl-dark-lighter/50">
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            <div>
                                                <span className="text-hfl-text-dim">User: </span>
                                                <span className="font-mono">{entry.user_email}</span>
                                            </div>
                                            <div>
                                                <span className="text-hfl-text-dim">Entity ID: </span>
                                                <span className="font-mono">{entry.entity_id}</span>
                                            </div>
                                            <div className="col-span-2">
                                                <span className="text-hfl-text-dim">User Agent: </span>
                                                <span className="text-xs break-all">{entry.user_agent}</span>
                                            </div>
                                        </div>
                                        {entry.changes && Object.keys(entry.changes).length > 0 && (
                                            <div className="mt-2">
                                                <span className="text-xs text-hfl-text-dim">Changes:</span>
                                                <div className="mt-1 space-y-1">
                                                    {Object.entries(entry.changes).map(([field, diff]) => (
                                                        <div key={field} className="flex gap-2 text-xs font-mono">
                                                            <span className="text-hfl-text-dim w-32">{field}</span>
                                                            <span className="text-red-400 line-through">{diff.old}</span>
                                                            <span className="text-hfl-text-dim">→</span>
                                                            <span className="text-green-400">{diff.new}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <Paginator pagination={entries} />
            </div>
        </AppLayout>
    );
}
