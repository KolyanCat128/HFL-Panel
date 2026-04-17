import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import Paginator from '@/Components/Paginator';
import { t } from '@/i18n';
import type { GameServer, Pagination } from '@/types';

interface Props {
    servers: GameServer[];
    pagination: Pagination;
    filters: Record<string, string>;
}

export default function GameServersIndex({ servers, pagination, filters }: Props) {
    const columns = [
        { key: 'name', header: t('common.name'), render: (s: GameServer) => (
            <Link href={`/game-servers/${s.id}`} className="text-hfl-green hover:underline font-medium">
                {s.name}
            </Link>
        )},
        { key: 'game', header: t('gameServer.game'), render: (s: GameServer) => (
            <span className="uppercase text-xs font-mono">{s.game}</span>
        )},
        { key: 'status', header: t('common.status'), render: (s: GameServer) => (
            <StatusBadge status={s.status} />
        )},
        { key: 'players', header: t('gameServer.players'), render: (s: GameServer) => (
            <span className="font-mono">{s.players_online}/{s.slots}</span>
        )},
        { key: 'map', header: t('gameServer.map'), render: (s: GameServer) => (
            <span className="text-sm">{s.map || '—'}</span>
        )},
        { key: 'address', header: 'Address', render: (s: GameServer) => (
            <span className="font-mono text-sm">{s.ip}:{s.port}</span>
        )},
        { key: 'actions', header: t('common.actions'), render: (s: GameServer) => (
            <div className="flex gap-2">
                {s.status === 'STOPPED' && (
                    <button onClick={() => router.post(`/game-servers/${s.id}/start`)} className="text-hfl-green text-sm hover:underline">
                        {t('common.start')}
                    </button>
                )}
                {s.status === 'RUNNING' && (
                    <>
                        <button onClick={() => router.post(`/game-servers/${s.id}/restart`)} className="text-hfl-yellow text-sm hover:underline">
                            {t('common.restart')}
                        </button>
                        <button onClick={() => router.post(`/game-servers/${s.id}/stop`)} className="text-hfl-red text-sm hover:underline">
                            {t('common.stop')}
                        </button>
                    </>
                )}
                <Link href={`/game-servers/${s.id}/console`} className="text-hfl-blue text-sm hover:underline">
                    {t('gameServer.console')}
                </Link>
            </div>
        )},
    ];

    return (
        <AppLayout title={t('gameServer.title')}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder={t('common.search')}
                        className="hfl-input w-64"
                        defaultValue={filters.search}
                        onChange={(e) => {
                            router.get('/game-servers', { ...filters, search: e.target.value }, { preserveState: true });
                        }}
                    />
                    <select
                        className="hfl-select w-40"
                        value={filters.game || ''}
                        onChange={(e) => router.get('/game-servers', { ...filters, game: e.target.value }, { preserveState: true })}
                    >
                        <option value="">All games</option>
                        <option value="cs2">CS2</option>
                        <option value="minecraft">Minecraft</option>
                        <option value="rust">Rust</option>
                        <option value="valheim">Valheim</option>
                        <option value="ark">ARK</option>
                    </select>
                </div>
                <Link href="/game-servers/create" className="hfl-btn-primary">
                    + {t('gameServer.createNew')}
                </Link>
            </div>

            <div className="hfl-card p-0 overflow-hidden">
                <DataTable columns={columns} data={servers} keyField="id" />
            </div>

            {pagination && <Paginator pagination={pagination} baseUrl="/game-servers" />}
        </AppLayout>
    );
}
