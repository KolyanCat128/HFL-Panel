import AppLayout from '@/Layouts/AppLayout';
import XTerminal from '@/Components/XTerminal';
import type { VirtualMachine } from '@/types';

interface Props {
    vm: VirtualMachine;
}

export default function VMConsole({ vm }: Props) {
    const wsUrl = `ws://${window.location.host}/realtime/vm/${vm?.id}/console`;

    return (
        <AppLayout title={`Console — ${vm?.name ?? 'VM'}`}>
            <div className="flex flex-col h-[calc(100vh-8rem)]">
                <div className="flex items-center gap-3 mb-2">
                    <a href={`/vms/${vm?.id}`} className="text-hfl-text-dim hover:text-hfl-green text-sm">
                        ← Back to VM
                    </a>
                    <span className="text-hfl-text-dim text-sm">|</span>
                    <span className="text-sm font-mono text-hfl-green">{vm?.name}</span>
                    <span className="text-sm text-hfl-text-dim font-mono">{vm?.ip_address}</span>
                </div>
                <div className="flex-1">
                    <XTerminal wsUrl={wsUrl} />
                </div>
            </div>
        </AppLayout>
    );
}
