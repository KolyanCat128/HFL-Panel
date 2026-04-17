import { create } from 'zustand';
import type { User } from './types';

interface SidebarState {
    collapsed: boolean;
    activeSection: string;
    toggleCollapsed: () => void;
    setActiveSection: (section: string) => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
    collapsed: false,
    activeSection: 'dashboard',
    toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
    setActiveSection: (section) => set({ activeSection: section }),
}));

interface ThemeState {
    language: 'en' | 'ru';
    setLanguage: (lang: 'en' | 'ru') => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
    language: 'en',
    setLanguage: (language) => set({ language }),
}));

interface NotificationState {
    notifications: Array<{ id: string; type: string; message: string; time: string }>;
    unreadCount: number;
    addNotification: (n: { type: string; message: string }) => void;
    markAllRead: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
    notifications: [],
    unreadCount: 0,
    addNotification: (n) =>
        set((s) => ({
            notifications: [
                { id: crypto.randomUUID(), ...n, time: new Date().toISOString() },
                ...s.notifications,
            ].slice(0, 100),
            unreadCount: s.unreadCount + 1,
        })),
    markAllRead: () => set({ unreadCount: 0 }),
}));
