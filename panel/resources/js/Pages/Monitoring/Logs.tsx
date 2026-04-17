import { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { Pagination } from '@/types';

interface LogEntry {
    id: string;
    timestamp: string;
    level: 'debug' | 'info' | 'warn' | 'error' | 'fatal';
    source: string;
    message: string;
    metadata?: Record<string, string>;
}

interface Props {
    logs: Pagination<LogEntry>;
    filters: {
        level?: string;
        source?: string;
        query?: string;
        from?: string;
        to?: string;
    };
    sources: string[];
}

export default function MonitoringLogs({ logs, filters, sources }: Props) {
    const [f, setF] = useState(filters);
    const [live, setLive] = useState(false);
    const logsEndRef = useRef<HTMLDivElement>(null);

    const levelColors: Record<string, string> = {
        debug: 'text-gray-500',
        info: 'text-blue-400',
        warn: 'text-yellow-400',
        error: 'text-red-400',
        fatal: 'text-red-600 font-bold',
    };

    useEffect(() => {
        if (!live) return;
        const interval = setInterval(() => {
            router.reload({ only: ['logs'], preserveState: true });
        }, 3000);
        return () => clearInterval(interval);
    }, [live]);

    useEffect(() => {
        if (live && logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [logs, live]);

    const applyFilters = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/monitoring/logs', f, { preserveState: true });
    };

    return (
        <AppLayout title="Logs">
            <div className="space-y-4">
                {/* Filters */}
                <form onSubmit={applyFilters} className="hfl-card flex gap-3 items-end flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                        <label className="text-xs text-hfl-text-dim">Search</label>
                        <input className="hfl-input w-full" placeholder="Search logs..." value={f.query ?? ''}
                            onChange={e => setF({ ...f, query: e.target.value || undefined })} />
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">Level</label>
                        <select className="hfl-select" value={f.level ?? ''}
                            onChange={e => setF({ ...f, level: e.target.value || undefined })}>
                            <option value="">All</option>
                            {['debug', 'info', 'warn', 'error', 'fatal'].map(l =>
                                <option key={l} value={l}>{l.toUpperCase()}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">Source</label>
                        <select className="hfl-select" value={f.source ?? ''}
                            onChange={e => setF({ ...f, source: e.target.value || undefined })}>
                            <option value="">All</option>
                            {sources.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">From</label>
                        <input className="hfl-input" type="datetime-local" value={f.from ?? ''}
                            onChange={e => setF({ ...f, from: e.target.value || undefined })} />
                    </div>
                    <div>
                        <label className="text-xs text-hfl-text-dim">To</label>
                        <input className="hfl-input" type="datetime-local" value={f.to ?? ''}
                            onChange={e => setF({ ...f, to: e.target.value || undefined })} />
                    </div>
                    <button type="submit" className="hfl-btn-primary text-sm">Filter</button>
                    <button
                        type="button"
                        onClick={() => setLive(!live)}
                        className={`px-3 py-1.5 rounded text-sm transition-colors ${
                            live ? 'bg-hfl-green text-black font-bold animate-pulse' : 'bg-hfl-dark-lighter text-hfl-text-dim'
                        }`}
                    >
                        {live ? '● LIVE' : '○ Live'}
                    </button>
                </form>

                {/* Log viewer */}
                <div className="hfl-card p-0 overflow-hidden">
                    <div className="px-4 py-2 border-b border-hfl-border flex justify-between items-center">
                        <span className="text-sm font-medium">
                            {logs.total} entries
                        </span>
                        <span className="text-xs text-hfl-text-dim font-mono">
                            ClickHouse · HQL
                        </span>
                    </div>
                    <div className="max-h-[600px] overflow-y-auto font-mono text-xs">
                        {logs.data.map(log => (
                            <div key={log.id} className="px-4 py-1.5 hover:bg-hfl-dark-lighter/50 border-b border-hfl-border/30 flex gap-3">
                                <span className="text-hfl-text-dim w-40 shrink-0">
                                    {new Date(log.timestamp).toLocaleString()}
                                </span>
                                <span className={`w-12 shrink-0 ${levelColors[log.level] ?? ''}`}>
                                    {log.level.toUpperCase().padEnd(5)}
                                </span>
                                <span className="text-cyan-400 w-24 shrink-0 truncate">
                                    {log.source}
                                </span>
                                <span className="text-hfl-text break-all">
                                    {log.message}
                                </span>
                            </div>
                        ))}
                        <div ref={logsEndRef} />
                    </div>
                </div>

                {!live && (
                    <div className="flex justify-center">
                        {logs.current_page < logs.last_page && (
                            <a
                                href={`/monitoring/logs?page=${logs.current_page + 1}&${new URLSearchParams(f as Record<string, string>).toString()}`}
                                className="hfl-btn-secondary text-sm"
                            >
                                Load more
                            </a>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
