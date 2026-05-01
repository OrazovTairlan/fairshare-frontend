import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { Layout, PrivateRoute } from './components/layout/index';
import { LoginPage, RegisterPage } from './pages/auth/index';
import { GroupsPage } from './pages/groups/GroupsPage';
import { GroupPage }  from './pages/groups/GroupPage';
import { SettingsPage, InviteAcceptPage } from './pages/settings/index';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: true,
        },
    },
});

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login"    element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/invite/:token" element={<InviteAcceptPage />} />

                        <Route path="/groups" element={
                            <PrivateRoute><Layout><GroupsPage /></Layout></PrivateRoute>
                        } />
                        <Route path="/groups/:id" element={
                            <PrivateRoute><Layout><GroupPage /></Layout></PrivateRoute>
                        } />
                        <Route path="/settings" element={
                            <PrivateRoute><Layout><SettingsPage /></Layout></PrivateRoute>
                        } />

                        <Route path="/"   element={<Navigate to="/groups" replace />} />
                        <Route path="*"   element={<Navigate to="/groups" replace />} />
                    </Routes>
                </BrowserRouter>

                <Toaster
                    position="top-center"
                    toastOptions={{
                        duration: 3500,
                        style: { borderRadius: '12px', fontSize: '14px' },
                    }}
                />
            </AuthProvider>
        </QueryClientProvider>
    );
}