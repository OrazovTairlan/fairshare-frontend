import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { authApi, groupsApi } from '../../api/index';
import { useAuth } from '../../context/AuthContext';
import { Card, Button, Spinner } from '../../components/ui';

export function SettingsPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [notifEnabled, setNotifEnabled] = useState(
        user?.notifications_enabled ?? true
    );

    useEffect(() => {
        if (user?.notifications_enabled !== undefined) {
            setNotifEnabled(user.notifications_enabled);
        }
    }, [user?.notifications_enabled]);

    const updateMutation = useMutation({
        mutationFn: (val: boolean) => authApi.updateMe({ notifications_enabled: val }),
        onSuccess: (updated) => {
            setNotifEnabled(updated.notifications_enabled ?? true);
            toast.success(
                updated.notifications_enabled
                    ? 'Email notifications enabled'
                    : 'Email notifications disabled'
            );
        },
        onError: () => toast.error('Failed to update settings'),
    });

    const deleteMutation = useMutation({
        mutationFn: authApi.deleteMe,
        onSuccess: async () => {
            toast.success('Account deleted');
            await logout();
            navigate('/login');
        },
        onError: () => toast.error('Failed to delete account'),
    });

    const handleToggle = () => {
        const next = !notifEnabled;
        setNotifEnabled(next); // optimistic
        updateMutation.mutate(next);
    };

    const handleDeleteAccount = () => {
        if (
            confirm(
                'Are you sure you want to delete your account? This cannot be undone.\n\n' +
                'All your data will be removed permanently.'
            )
        ) {
            deleteMutation.mutate();
        }
    };

    return (
        <div className="space-y-5">
            <h1 className="text-xl font-bold text-gray-900">Settings</h1>

            {/* Account info */}
            <Card className="p-4 space-y-3">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">
                    Account
                </p>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-base">
                        {user?.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-gray-800">{user?.name}</p>
                        <p className="text-xs text-gray-400">{user?.email}</p>
                    </div>
                </div>
            </Card>

            {/* Notification toggle — US-07 */}
            <Card className="p-4">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-3">
                    Notifications
                </p>
                <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">Email notifications</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            Receive an email when someone adds an expense or records a payment in your groups.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleToggle}
                        disabled={updateMutation.isPending}
                        className={`relative flex-shrink-0 w-12 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 ${
                            notifEnabled ? 'bg-brand-500' : 'bg-gray-300'
                        }`}
                        aria-checked={notifEnabled}
                        role="switch"
                    >
                        {updateMutation.isPending ? (
                            <span className="absolute inset-0 flex items-center justify-center">
                <Spinner className="w-3 h-3 text-white" />
              </span>
                        ) : (
                            <span
                                className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                                    notifEnabled ? 'translate-x-7' : 'translate-x-1'
                                }`}
                            />
                        )}
                    </button>
                </div>
            </Card>

            {/* Password reset note */}
            <Card className="p-4">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-3">
                    Security
                </p>
                <p className="text-sm text-gray-500">
                    Password reset via email is planned for the next release. To change your
                    password, contact support.
                </p>
            </Card>

            {/* Danger zone — GDPR Art. 17 */}
            <Card className="p-4 border-red-100">
                <p className="text-xs text-red-400 uppercase tracking-wide font-semibold mb-3">
                    Danger zone
                </p>
                <p className="text-sm text-gray-500 mb-3">
                    Permanently delete your account and all associated data. This action
                    cannot be undone. Your expenses will be removed and group members will
                    see "Deleted User" for your previous activity.
                </p>
                <Button
                    variant="danger"
                    size="sm"
                    loading={deleteMutation.isPending}
                    onClick={handleDeleteAccount}
                >
                    Delete my account
                </Button>
            </Card>
        </div>
    );
}

export function InviteAcceptPage() {
    const { token } = useParams<{ token: string }>();
    const { user } = useAuth();
    const navigate = useNavigate();

    const acceptMutation = useMutation({
        mutationFn: () => groupsApi.acceptInvite(token!),
        onSuccess: () => {
            toast.success('You joined the group!');
            navigate('/groups');
        },
        onError: () => toast.error('This invitation is invalid or has expired'),
    });

    if (!user) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
                <div className="text-center space-y-4 max-w-sm w-full">
                    <div className="text-4xl">👥</div>
                    <h1 className="text-xl font-bold text-gray-900">You've been invited!</h1>
                    <p className="text-sm text-gray-500">Sign in or create an account to accept.</p>
                    <Link to="/register">
                        <Button className="w-full">Create account</Button>
                    </Link>
                    <Link to="/login">
                        <Button variant="secondary" className="w-full mt-2">Sign in</Button>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="text-center space-y-4 max-w-sm w-full">
                <div className="text-4xl">👥</div>
                <h1 className="text-xl font-bold text-gray-900">Group invitation</h1>
                <p className="text-sm text-gray-500">Click below to accept and join the group.</p>
                <Button
                    onClick={() => acceptMutation.mutate()}
                    loading={acceptMutation.isPending}
                    className="w-full"
                >
                    Accept invitation
                </Button>
            </div>
        </div>
    );
}