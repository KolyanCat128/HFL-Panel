import { Link, usePage } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';
import { useSidebarStore } from '@/stores';
import { t } from '@/i18n';
import type { PageProps } from '@/types';

interface Props {
    children: ReactNode;
    title?: string;
}

const navItems = [
    { key: 'dashboard', href: '/', icon: '⬡', label: 'nav.dashboard' },
    { key: 'vms', href: '/vms', icon: '▣', label: 'nav.vms' },
    { key: 'game-servers', href: '/game-servers', icon: '▶', label: 'nav.gameServers' },
    { key: 'firewall', href: '/firewall', icon: '◈', label: 'nav.firewall' },
    { key: 'monitoring', href: '/monitoring', icon: '◉', label: 'nav.monitoring' },
    { key: 'network', href: '/network', icon: '◎', label: 'nav.network' },
    { key: 'billing', href: '/billing', icon: '◇', label: 'nav.billing' },
    { key: 'users', href: '/users', icon: '◆', label: 'nav.users' },
    { key: 'builder', href: '/builder', icon: '⬢', label: 'nav.builder' },
    { key: 'plugins', href: '/plugins', icon: '⚙', label: 'nav.plugins' },
    { key: 'settings', href: '/settings', icon: '☰', label: 'nav.settings' },
];

export default function AppLayout({ children, title }: Props) {
    const { collapsed, toggleCollapsed } = useSidebarStore();
    const { auth, flash } = usePage<PageProps>().props;
    const [treeOpen, setTreeOpen] = useState<Record<string, boolean>>({});

    const currentPath = window.location.pathname;

    return (
        <div className="flex h-screen overflow-hidden bg-hfl-dark">
            {/* Sidebar — VMware-style tree navigation */}
            <aside
                className={`flex flex-col border-r border-hfl-border bg-hfl-dark-2 transition-all duration-300 ${
                    collapsed ? 'w-14' : 'w-60'
                }`}
            >
                {/* Logo */}
                <div className="flex items-center h-14 px-3 border-b border-hfl-border">
                    <span className="text-hfl-green font-mono font-bold text-lg hfl-glow-text">
                        {collapsed ? 'H' : 'HFL Panel'}
                    </span>
                    <button
                        onClick={toggleCollapsed}
                        className="ml-auto text-hfl-text-dim hover:text-hfl-green transition-colors"
                    >
                        {collapsed ? '→' : '←'}
                    </button>
                </div>

                {/* Navigation tree */}
                <nav className="flex-1 overflow-y-auto py-2">
                    {navItems.map((item) => {
                        const isActive =
                            item.href === '/'
                                ? currentPath === '/'
                                : currentPath.startsWith(item.href);

                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`flex items-center px-3 py-2 mx-1 rounded text-sm transition-all ${
                                    isActive
                                        ? 'bg-hfl-green/10 text-hfl-green border-l-2 border-hfl-green'
                                        : 'text-hfl-text-dim hover:text-hfl-text hover:bg-hfl-dark-4'
                                }`}
                            >
                                <span className="w-6 text-center shrink-0">{item.icon}</span>
                                {!collapsed && (
                                    <span className="ml-2 truncate">{t(item.label)}</span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* User info */}
                {!collapsed && auth?.user && (
                    <div className="border-t border-hfl-border p-3">
                        <div className="text-sm text-hfl-text truncate">{auth.user.username}</div>
                        <div className="text-xs text-hfl-text-dim">{auth.user.role}</div>
                    </div>
                )}
            </aside>

            {/* Main content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Top bar */}
                <header className="h-14 border-b border-hfl-border flex items-center px-4 bg-hfl-dark-2">
                    <h1 className="text-lg font-medium text-hfl-text">{title}</h1>
                    <div className="ml-auto flex items-center gap-4">
                        <span className="text-xs text-hfl-text-dim font-mono">
                            v0.1.0-alpha
                        </span>
                    </div>
                </header>

                {/* Flash messages */}
                {flash?.success && (
                    <div className="mx-4 mt-2 px-4 py-2 bg-hfl-green/10 border border-hfl-green/30 rounded text-hfl-green text-sm">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="mx-4 mt-2 px-4 py-2 bg-red-900/20 border border-red-800/30 rounded text-hfl-red text-sm">
                        {flash.error}
                    </div>
                )}

                {/* Page content */}
                <main className="flex-1 overflow-y-auto p-4">{children}</main>
            </div>
        </div>
    );
}
