import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import { t } from '@/i18n';
import type { GameServer } from '@/types';

interface Props {
    server: GameServer;
}

export default function GameServerShow({ server }: Props) {
    const [rconCmd, setRconCmd] = useState('');
    const [rconLog, setRconLog] = useState<string[]>([]);

    if (!server) return <AppLayout title="Server"><div className="text-hfl-text-dim">Not found</div></AppLayout>;

    const sendRcon = () => {
        if (!rconCmd.trim()) return;
        router.post(`/game-servers/${server.id}/rcon`, { command: rconCmd }, {
            preserveState: true,
            onSuccess: () => {
                setRconLog((prev) => [...prev, `> ${rconCmd}`]);
                setRconCmd('');
            },
        });
    };

    return (
        <AppLayout title={server.name}>
            <div className="space-y-4">
                {/* Header */}
                <div className="hfl-card flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-hfl-green">{server.name}</h2>
                        <div className="text-sm text-hfl-text-dim font-mono mt-1">
                            {server.game.toUpperCase()} • {server.ip}:{server.port}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <StatusBadge status={server.status} size="md" />
                        <div className="flex gap-2">
                            {server.status === 'STOPPED' && (
                                <button onClick={() => router.post(`/game-servers/${server.id}/start`)} className="hfl-btn-primary">
                                    {t('common.start')}
                                </button>
                            )}
                            {server.status === 'RUNNING' && (
                                <>
                                    <button onClick={() => router.post(`/game-servers/${server.id}/restart`)} className="hfl-btn-secondary">
                                        {t('common.restart')}
                                    </button>
                                    <button onClick={() => router.post(`/game-servers/${server.id}/stop`)} className="hfl-btn-danger">
                                        {t('common.stop')}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {/* Info */}
                    <div className="hfl-card">
                        <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">Details</h3>
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('gameServer.game')}</dt>
                                <dd className="font-mono uppercase">{server.game}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('gameServer.players')}</dt>
                                <dd className="font-mono">{server.players_online}/{server.slots}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">{t('gameServer.map')}</dt>
                                <dd className="font-mono">{server.map}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-hfl-text-dim">Version</dt>
                                <dd className="font-mono">{server.version}</dd>
                            </div>
                        </dl>
                    </div>

                    {/* RCON */}
                    <div className="hfl-card">
                        <h3 className="text-sm text-hfl-text-dim mb-3 uppercase tracking-wider">RCON Console</h3>
                        <div className="bg-hfl-dark rounded p-3 font-mono text-xs h-32 overflow-y-auto mb-2 border border-hfl-border">
                            {rconLog.length === 0 && (
                                <span className="text-hfl-text-dim">Type a command below...</span>
                            )}
                            {rconLog.map((line, i) => (
                                <div key={i} className="text-hfl-green">{line}</div>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                className="hfl-input font-mono text-sm flex-1"
                                value={rconCmd}
                                onChange={(e) => setRconCmd(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && sendRcon()}
                                placeholder="rcon command..."
                            />
                            <button onClick={sendRcon} className="hfl-btn-primary text-sm">
                                Send
                            </button>
                        </div>
                    </div>
                </div>

                {/* Danger zone */}
                <div className="hfl-card border-red-800/30">
                    <h3 className="text-sm text-hfl-red mb-3">Danger Zone</h3>
                    <button
                        onClick={() => {
                            if (confirm(t('common.confirm'))) router.delete(`/game-servers/${server.id}`);
                        }}
                        className="hfl-btn-danger"
                    >
                        {t('common.delete')} Server
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
