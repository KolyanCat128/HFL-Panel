import AppLayout from '@/Layouts/AppLayout';
import XTerminal from '@/Components/XTerminal';
import type { GameServer } from '@/types';

interface Props {
    server: GameServer;
}

export default function GameServerConsole({ server }: Props) {
    const wsUrl = `ws://${window.location.host}/realtime/game-server/${server?.id}/console`;

    return (
        <AppLayout title={`Console — ${server?.name ?? 'Server'}`}>
            <div className="flex flex-col h-[calc(100vh-8rem)]">
                <div className="flex items-center gap-3 mb-2">
                    <a href={`/game-servers/${server?.id}`} className="text-hfl-text-dim hover:text-hfl-green text-sm">
                        ← Back
                    </a>
                    <span className="text-hfl-text-dim text-sm">|</span>
                    <span className="text-sm font-mono text-hfl-green">{server?.name}</span>
                    <span className="text-sm text-hfl-text-dim font-mono">{server?.game?.toUpperCase()}</span>
                </div>
                <div className="flex-1">
                    <XTerminal wsUrl={wsUrl} />
                </div>
            </div>
        </AppLayout>
    );
}
