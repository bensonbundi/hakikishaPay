import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppSettings, NotificationRecipient } from '@/types';
import { blink } from '@/lib/blink';
import { useAuth } from './AuthContext';
import { seedDemoData } from '@/lib/seed';

interface AppContextType {
    settings: AppSettings | null;
    recipients: NotificationRecipient[];
    isServerMode: boolean;
    isLoading: boolean;
    updateMode: (mode: 'server' | 'client') => Promise<void>;
    loadSettings: () => Promise<void>;
    addRecipient: (phone: string, name?: string) => Promise<void>;
    removeRecipient: (id: string) => Promise<void>;
    toggleRecipient: (id: string, isActive: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextType>({
    settings: null,
    recipients: [],
    isServerMode: false,
    isLoading: true,
    updateMode: async () => { },
    loadSettings: async () => { },
    addRecipient: async () => { },
    removeRecipient: async () => { },
    toggleRecipient: async () => { },
});

export function AppProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [settings, setSettings] = useState<AppSettings | null>(null);
    const [recipients, setRecipients] = useState<NotificationRecipient[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (user) {
            loadSettings();
            loadRecipients();
            // Seed demo data for first-time users
            seedDemoData(user.id).catch(() => { });
        }
    }, [user]);

    const loadSettings = useCallback(async () => {
        if (!user) return;
        try {
            const existing = await blink.db.appSettings.list({
                where: { userId: user.id },
                limit: 1,
            });

            if (existing.length > 0) {
                setSettings(existing[0] as unknown as AppSettings);
            } else {
                // Create default settings
                const newSettings = await blink.db.appSettings.create({
                    id: `settings_${user.id}`,
                    userId: user.id,
                    mode: 'client',
                    kindeUserId: user.id,
                    kindeEmail: user.email,
                    kindeName: user.name,
                    notifyViaSms: 1,
                    notifyViaPush: 1,
                    updatedAt: new Date().toISOString(),
                });
                setSettings(newSettings as unknown as AppSettings);
            }
        } catch (e) {
            console.error('Load settings error:', e);
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    const loadRecipients = useCallback(async () => {
        if (!user) return;
        try {
            const list = await blink.db.notificationRecipients.list({
                where: { userId: user.id },
                orderBy: { createdAt: 'asc' },
            });
            setRecipients(list as unknown as NotificationRecipient[]);
        } catch (e) {
            console.error('Load recipients error:', e);
        }
    }, [user]);

    const updateMode = useCallback(
        async (mode: 'server' | 'client') => {
            if (!user || !settings) return;
            try {
                const updated = await blink.db.appSettings.update(settings.id, {
                    mode,
                    updatedAt: new Date().toISOString(),
                });
                setSettings(updated as unknown as AppSettings);
            } catch (e) {
                console.error('Update mode error:', e);
            }
        },
        [user, settings]
    );

    const addRecipient = useCallback(
        async (phoneNumber: string, name?: string) => {
            if (!user) return;
            try {
                const newRec = await blink.db.notificationRecipients.create({
                    id: `rec_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                    userId: user.id,
                    phoneNumber,
                    name: name || '',
                    isActive: 1,
                });
                setRecipients((prev) => [...prev, newRec as unknown as NotificationRecipient]);
            } catch (e) {
                console.error('Add recipient error:', e);
            }
        },
        [user]
    );

    const removeRecipient = useCallback(async (id: string) => {
        try {
            await blink.db.notificationRecipients.delete(id);
            setRecipients((prev) => prev.filter((r) => r.id !== id));
        } catch (e) {
            console.error('Remove recipient error:', e);
        }
    }, []);

    const toggleRecipient = useCallback(async (id: string, isActive: boolean) => {
        try {
            await blink.db.notificationRecipients.update(id, { isActive: isActive ? 1 : 0 });
            setRecipients((prev) => prev.map((r) => (r.id === id ? { ...r, isActive: isActive ? 1 : 0 } : r)));
        } catch (e) {
            console.error('Toggle recipient error:', e);
        }
    }, []);

    return (
        <AppContext.Provider
            value={{
                settings,
                recipients,
                isServerMode: settings?.mode === 'server',
                isLoading,
                updateMode,
                loadSettings,
                addRecipient,
                removeRecipient,
                toggleRecipient,
            }}
        >
            {children}
        </AppContext.Provider>
    );
}

export const useAppContext = () => useContext(AppContext);
