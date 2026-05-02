import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '../api/types';
import { authApi } from '../api/index';
import { setAuthFailureHandler } from '../api/client';

interface AuthContextValue {
    user: User | null;
    loading: boolean;
    login: (user: User) => void;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser]       = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const clearUser = useCallback(() => {
        setUser(null);
        setLoading(false);
    }, []);

    useEffect(() => {
        // Register callback so API client can clear auth state on 401
        setAuthFailureHandler(clearUser);

        authApi
            .me()
            .then((u) => setUser(u))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, [clearUser]);

    const login = useCallback((u: User) => setUser(u), []);

    const logout = useCallback(async () => {
        try { await authApi.logout(); } catch { /* ignore */ }
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}