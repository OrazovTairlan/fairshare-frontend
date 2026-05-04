import React from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Avatar, PageSpinner } from '../ui';
import { cx } from '../../utils';

export function Layout({ children }: { children: React.ReactNode }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
                <div className="max-w-screen-md mx-auto px-4 h-14 flex items-center justify-between">
                    <Link to="/groups" className="text-lg font-bold text-brand-700">
                        FairShare
                    </Link>
                    {user && (
                        <div className="flex items-center gap-3">
                            <Link to="/settings" className="flex items-center gap-2 hover:opacity-80">
                                <Avatar name={user.name} url={user.avatar_url} size="sm" />
                                <span className="hidden sm:block text-sm font-medium text-gray-700 max-w-[120px] truncate">
                  {user.name}
                </span>
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="text-sm text-gray-400 hover:text-gray-600"
                            >
                                Log out
                            </button>
                        </div>
                    )}
                </div>
            </nav>
            <main className="flex-1 max-w-screen-md mx-auto w-full px-4 py-6">{children}</main>
        </div>
    );
}

export function PrivateRoute({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    if (loading) return <PageSpinner />;
    if (!user)   return <Navigate to="/login" replace />;
    return <>{children}</>;
}

export function Tabs({
                         tabs,
                         active,
                         onChange,
                     }: {
    tabs: Array<{ id: string; label: string }>;
    active: string;
    onChange: (id: string) => void;
}) {
    return (
        <div className="flex border-b border-gray-200 overflow-x-auto -mx-4 px-4">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => onChange(tab.id)}
                    className={cx(
                        'px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                        active === tab.id
                            ? 'border-brand-500 text-brand-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    )}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}