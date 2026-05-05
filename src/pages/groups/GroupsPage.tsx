// fairshare-frontend/src/pages/groups/GroupsPage.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { groupsApi } from '../../api/index';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { Group } from '../../api/types';
import {
    Button, Card, Modal, Input, Select,
    EmptyState, PageSpinner,
} from '../../components/ui';
import { formatMoney, balanceColor, cx } from '../../utils';

const createSchema = z.object({
    name:        z.string().min(1, 'Name is required').max(60, 'Max 60 characters'),
    description: z.string().max(500).optional(),
    currency:    z.string().default('KZT'),
});
type CreateForm = z.infer<typeof createSchema>;

export function GroupsPage() {
    const qc       = useQueryClient();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [showCreate, setShowCreate] = useState(false);

    const { data: groups = [], isLoading: groupsLoading } = useQuery({
        queryKey: ['groups'],
        queryFn:  groupsApi.list,
    });

    // US-04: cross-group total balance
    const { data: totalData } = useQuery({
        queryKey: ['total-balance'],
        queryFn:  groupsApi.totalBalance,
        enabled:  groups.length > 0,
    });

    const {
        register, handleSubmit, reset,
        formState: { errors, isSubmitting },
    } = useForm<CreateForm>({
        resolver:      zodResolver(createSchema),
        defaultValues: { currency: 'KZT' },
    });

    const createMutation = useMutation({
        mutationFn: groupsApi.create,
        onSuccess: (group) => {
            qc.invalidateQueries({ queryKey: ['groups'] });
            toast.success('Group created!');
            reset();
            setShowCreate(false);
            navigate(`/groups/${group.id}`);
        },
        onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'Failed to create group'),
    });

    if (groupsLoading) return <PageSpinner />;

    const total = totalData?.total ?? 0;

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-gray-900">Your groups</h1>
                <Button onClick={() => setShowCreate(true)}>+ New group</Button>
            </div>

            {/* US-04: Overall balance banner */}
            {groups.length > 0 && totalData !== undefined && Math.abs(total) > 0.01 && (
                <Card className="p-4 flex items-center justify-between bg-gradient-to-r from-brand-50 to-white">
                    <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">
                            Overall balance
                        </p>
                        <p className={cx('text-xl font-bold mt-0.5', balanceColor(total))}>
                            {total >= 0 ? '+' : ''}{formatMoney(total)}
                        </p>
                    </div>
                    <div className="text-2xl">
                        {total > 0 ? '💰' : '💸'}
                    </div>
                </Card>
            )}

            {groups.length === 0 ? (
                <EmptyState
                    icon="👥"
                    title="No groups yet"
                    description="Create a group to start tracking shared expenses."
                    action={
                        <Button onClick={() => setShowCreate(true)}>Create your first group</Button>
                    }
                />
            ) : (
                <div className="grid gap-3">
                    {groups.map((g) => (
                        <GroupCard key={g.id} group={g} userId={user?.id ?? ''} />
                    ))}
                </div>
            )}

            <Modal
                open={showCreate}
                onClose={() => { setShowCreate(false); reset(); }}
                title="New group"
            >
                <form
                    onSubmit={handleSubmit((d) => createMutation.mutate(d))}
                    className="flex flex-col gap-4"
                >
                    <Input
                        label="Group name"
                        placeholder="Apartment 12B"
                        error={errors.name?.message}
                        {...register('name')}
                    />
                    <Input
                        label="Description (optional)"
                        placeholder="Shared rent & groceries"
                        {...register('description')}
                    />
                    <Select
                        label="Currency"
                        options={[
                            { value: 'KZT', label: '₸ Kazakhstani Tenge (KZT)' },
                            { value: 'USD', label: '$ US Dollar (USD)' },
                            { value: 'EUR', label: '€ Euro (EUR)' },
                            { value: 'RUB', label: '₽ Russian Ruble (RUB)' },
                        ]}
                        {...register('currency')}
                    />
                    <div className="flex gap-3 pt-1">
                        <Button
                            type="button" variant="secondary" className="flex-1"
                            onClick={() => { setShowCreate(false); reset(); }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            loading={isSubmitting || createMutation.isPending}
                            className="flex-1"
                        >
                            Create
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

function GroupCard({ group, userId }: { group: Group; userId: string }) {
    const balance = group.my_balance ?? 0;
    const hasBalance = Math.abs(balance) > 0.01;

    return (
        <Link to={`/groups/${group.id}`}>
            <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 truncate">{group.name}</p>
                        {group.description && (
                            <p className="text-sm text-gray-400 truncate mt-0.5">{group.description}</p>
                        )}
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className="text-xs bg-brand-50 text-brand-600 px-2 py-0.5 rounded-full font-medium">
              {group.currency}
            </span>
                        {/* US-02: current balance in member list */}
                        {hasBalance && (
                            <span className={cx('text-xs font-semibold', balanceColor(balance))}>
                {balance > 0 ? '+' : ''}{formatMoney(balance, group.currency)}
              </span>
                        )}
                        {!hasBalance && (
                            <span className="text-xs text-gray-300">settled</span>
                        )}
                    </div>
                </div>
            </Card>
        </Link>
    );
}