import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

export interface KindeUser {
    id: string;
    email: string;
    name: string;
    given_name?: string;
    family_name?: string;
    picture?: string;
}

interface AuthContextType {
    user: KindeUser | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    signIn: () => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
    signIn: async () => { },
    signOut: async () => { },
});

const KINDE_DOMAIN = process.env.EXPO_PUBLIC_KINDE_DOMAIN || 'hakikisha.kinde.com';
const KINDE_CLIENT_ID = process.env.EXPO_PUBLIC_KINDE_CLIENT_ID || '989f1dcf50e74162a21b4a49e30fc458';
const USER_STORAGE_KEY = '@mpesa_kinde_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<KindeUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'hakikisha-paynotifier',
        path: 'auth',
    });

    useEffect(() => {
        loadUser();
    }, []);

    const loadUser = async () => {
        try {
            const stored = await AsyncStorage.getItem(USER_STORAGE_KEY);
            if (stored) {
                setUser(JSON.parse(stored));
            }
        } catch (e) {
            console.error('Failed to load user', e);
        } finally {
            setIsLoading(false);
        }
    };

    const signIn = useCallback(async () => {
        try {
            setIsLoading(true);

            // On web preview, use a demo user to bypass Kinde OAuth redirect limitations
            if (Platform.OS === 'web') {
                const demoUser: KindeUser = {
                    id: 'demo_user_mpesa_001',
                    email: 'demo@mpesanotifier.app',
                    name: 'Demo User',
                    given_name: 'Demo',
                    family_name: 'User',
                };
                await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(demoUser));
                setUser(demoUser);
                setIsLoading(false);
                return;
            }

            const authUrl =
                `https://${KINDE_DOMAIN}/oauth2/auth` +
                `?response_type=code` +
                `&client_id=${KINDE_CLIENT_ID}` +
                `&redirect_uri=${encodeURIComponent(redirectUri)}` +
                `&scope=openid%20profile%20email` +
                `&state=${Math.random().toString(36).substring(7)}`;

            const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

            if (result.type === 'success' && result.url) {
                const url = new URL(result.url);
                const code = url.searchParams.get('code');

                if (code) {
                    // Exchange code for tokens
                    const tokenResponse = await fetch(`https://${KINDE_DOMAIN}/oauth2/token`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            grant_type: 'authorization_code',
                            client_id: KINDE_CLIENT_ID,
                            redirect_uri: redirectUri,
                            code,
                        }).toString(),
                    });

                    if (tokenResponse.ok) {
                        const tokens = await tokenResponse.json();

                        // Get user info
                        const userResponse = await fetch(`https://${KINDE_DOMAIN}/oauth2/v2/user_profile`, {
                            headers: { Authorization: `Bearer ${tokens.access_token}` },
                        });

                        if (userResponse.ok) {
                            const userInfo = await userResponse.json();
                            const kindeUser: KindeUser = {
                                id: userInfo.id || userInfo.sub,
                                email: userInfo.email || userInfo.preferred_email,
                                name: userInfo.name || `${userInfo.given_name || ''} ${userInfo.family_name || ''}`.trim(),
                                given_name: userInfo.given_name,
                                family_name: userInfo.family_name,
                                picture: userInfo.picture,
                            };

                            await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(kindeUser));
                            await AsyncStorage.setItem('@mpesa_access_token', tokens.access_token);
                            setUser(kindeUser);
                        }
                    }
                }
            }
        } catch (e) {
            console.error('Sign in error:', e);
        } finally {
            setIsLoading(false);
        }
    }, [redirectUri]);

    const signOut = useCallback(async () => {
        try {
            await AsyncStorage.removeItem(USER_STORAGE_KEY);
            await AsyncStorage.removeItem('@mpesa_access_token');

            // Kinde logout
            const logoutUrl =
                `https://${KINDE_DOMAIN}/logout` +
                `?redirect=${encodeURIComponent(redirectUri)}`;

            if (Platform.OS !== 'web') {
                await WebBrowser.openAuthSessionAsync(logoutUrl, redirectUri);
            }

            setUser(null);
        } catch (e) {
            console.error('Sign out error:', e);
        }
    }, [redirectUri]);

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                signIn,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
