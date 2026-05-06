import React, { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { groupsApi, expensesApi, settlementsApi } from '../../api/index';
import { ApiError } from '../../api/client';
import type {
    GroupMember,
    SuggestedPayment,
    Expense,
    Settlement,
    ActivityEntry,
    CreateExpenseInput,
} from '../../api/types';
import { useAuth } from '../../context/AuthContext';
import { Tabs } from '../../components/layout/index';
import {
    Button, Card, Modal, Input, Select,
    Badge, Avatar, EmptyState, PageSpinner,
} from '../../components/ui';
import {
    formatMoney, balanceColor, shortDate, categoryEmoji,
    categoryLabel, timeAgo, actionLabel, cx,
    generateIdempotencyKey, CATEGORIES,
} from '../../utils';

const TABS = [
    { id: 'balances',    label: 'Balances'    },
    { id: 'expenses',    label: 'Expenses'    },
    { id: 'settlements', label: 'Settlements' },
    { id: 'activity',   label: 'Activity'    },
];

export function GroupPage() {
    const { id }   = useParams<{ id: string }>();
    const { user } = useAuth();
    const [tab, setTab]                   = useState('balances');
    const [showInvite, setShowInvite]     = useState(false);
    const [showAddExpense, setShowAdd]    = useState(false);
    const [quickSettle, setQuickSettle]   = useState<SuggestedPayment | null>(null);

    const { data: group, isLoading } = useQuery({
        queryKey: ['group', id],
        queryFn:  () => groupsApi.get(id!),
        enabled:  !!id,
    });

    if (isLoading) return <PageSpinner />;
    if (!group)    return <p className="text-center py-12 text-gray-500">Group not found</p>;

    const isAdmin = group.members.find((m) => m.id === user?.id)?.role === 'admin';

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">{group.name}</h1>
                    {group.description && (
                        <p className="text-sm text-gray-400 mt-0.5">{group.description}</p>
                    )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                    {isAdmin && (
                        <Button variant="secondary" size="sm" onClick={() => setShowInvite(true)}>
                            + Invite
                        </Button>
                    )}
                    <Button size="sm" onClick={() => setShowAdd(true)}>+ Expense</Button>
                </div>
            </div>

            {/* Members row */}
            <div className="flex items-center gap-1.5 flex-wrap">
                {group.members.map((m) => (
                    <div key={m.id} title={m.name}>
                        <Avatar name={m.name} url={m.avatar_url} size="sm" />
                    </div>
                ))}
                <span className="text-sm text-gray-400 ml-1">
          {group.members.length} members · {group.currency}
        </span>
            </div>

            {/* Tabs */}
            <Tabs tabs={TABS} active={tab} onChange={setTab} />

            {tab === 'balances' && (
                <BalancesTab
                    groupId={id!}
                    currency={group.currency}
                    userId={user?.id ?? ''}
                    onSettle={setQuickSettle}
                />
            )}
            {tab === 'expenses' && (
                <ExpensesTab
                    groupId={id!}
                    currency={group.currency}
                    members={group.members}
                    userId={user?.id ?? ''}
                />
            )}
            {tab === 'settlements' && (
                <SettlementsTab groupId={id!} currency={group.currency} userId={user?.id ?? ''} />
            )}
            {tab === 'activity' && <ActivityTab groupId={id!} />}

            <InviteModal
                open={showInvite}
                onClose={() => setShowInvite(false)}
                groupId={id!}
            />
            <AddExpenseModal
                open={showAddExpense}
                onClose={() => setShowAdd(false)}
                groupId={id!}
                members={group.members}
                currency={group.currency}
                userId={user?.id ?? ''}
            />
            {quickSettle && (
                <QuickSettleModal
                    open
                    onClose={() => setQuickSettle(null)}
                    groupId={id!}
                    suggestion={quickSettle}
                    currency={group.currency}
                />
            )}
        </div>
    );
}

// ─── BALANCES TAB ─────────────────────────────────────────────────────────────
function BalancesTab({
                         groupId, currency, userId, onSettle,
                     }: {
    groupId: string; currency: string;
    userId: string; onSettle: (s: SuggestedPayment) => void;
}) {
    const { data, isLoading } = useQuery({
        queryKey:        ['balances', groupId],
        queryFn:         () => groupsApi.balances(groupId),
        refetchInterval: 30_000,
    });

    if (isLoading) return <PageSpinner />;
    if (!data)     return null;

    const mine = data.members.find((m) => m.user_id === userId);

    return (
        <div className="space-y-5">
            {mine && (
                <Card className="p-4">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Your balance</p>
                    <p className={cx('text-2xl font-bold', balanceColor(mine.balance))}>
                        {mine.balance >= 0 ? '+' : ''}{formatMoney(mine.balance, currency)}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                        {mine.balance > 0.01  && `You are owed ${formatMoney(mine.balance, currency)}`}
                        {mine.balance < -0.01 && `You owe ${formatMoney(Math.abs(mine.balance), currency)}`}
                        {Math.abs(mine.balance) <= 0.01 && "You're all settled up"}
                    </p>
                </Card>
            )}

            <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">All members</p>
                <Card>
                    {data.members.map((m, i) => (
                        <div
                            key={m.user_id}
                            className={cx('flex items-center justify-between p-3 gap-3', i > 0 && 'border-t border-gray-50')}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar name={m.name} url={m.avatar_url} size="sm" />
                                <span className="text-sm text-gray-700 font-medium truncate">{m.name}</span>
                                {m.user_id === userId && <Badge color="blue">you</Badge>}
                            </div>
                            <span className={cx('text-sm font-semibold flex-shrink-0', balanceColor(m.balance))}>
                {m.balance >= 0 ? '+' : ''}{formatMoney(m.balance, currency)}
              </span>
                        </div>
                    ))}
                </Card>
            </div>

            {data.suggestedPayments.length > 0 && (
                <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                        Suggested payments
                    </p>
                    <div className="space-y-2">
                        {data.suggestedPayments.map((s, i) => (
                            <Card key={i} className="p-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm text-gray-700">
                                        <span className="font-medium">{s.from === userId ? 'You' : s.fromUser.name}</span>
                                        <span className="text-gray-400"> → </span>
                                        <span className="font-medium">{s.to === userId ? 'you' : s.toUser.name}</span>
                                    </p>
                                    <p className="text-base font-bold text-gray-900">{formatMoney(s.amount, currency)}</p>
                                </div>
                                {s.from === userId && (
                                    <Button size="sm" onClick={() => onSettle(s)}>Quick Settle</Button>
                                )}
                            </Card>
                        ))}
                    </div>
                </div>
            )}

            {data.suggestedPayments.length === 0 &&
                data.members.every((m) => Math.abs(m.balance) <= 0.01) && (
                    <EmptyState icon="🎉" title="All settled up!" description="No outstanding debts." />
                )}
        </div>
    );
}

// ─── EXPENSES TAB ─────────────────────────────────────────────────────────────
function ExpensesTab({
                         groupId, currency, members, userId,
                     }: {
    groupId: string; currency: string;
    members: GroupMember[]; userId: string;
}) {
    const [page, setPage]       = useState(1);
    const [showAdd, setShowAdd] = useState(false);
    const { data, isLoading }   = useQuery({
        queryKey: ['expenses', groupId, page],
        queryFn:  () => expensesApi.list(groupId, page),
    });

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button size="sm" onClick={() => setShowAdd(true)}>+ Add expense</Button>
            </div>

            {isLoading && <PageSpinner />}

            {!isLoading && data?.data.length === 0 && (
                <EmptyState icon="💸" title="No expenses yet" description="Add the first one!" />
            )}

            <div className="space-y-2">
                {data?.data.map((expense) => (
                    <ExpenseRow
                        key={expense.id}
                        expense={expense}
                        currency={currency}
                        userId={userId}
                        groupId={groupId}
                    />
                ))}
            </div>

            {data && data.totalPages > 1 && (
                <div className="flex justify-center gap-2 pt-2">
                    <Button variant="ghost" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                        ← Prev
                    </Button>
                    <span className="text-sm text-gray-400 self-center">{page} / {data.totalPages}</span>
                    <Button variant="ghost" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                        Next →
                    </Button>
                </div>
            )}

            <AddExpenseModal
                open={showAdd}
                onClose={() => setShowAdd(false)}
                groupId={groupId}
                members={members}
                currency={currency}
                userId={userId}
            />
        </div>
    );
}

function ExpenseRow({
                        expense, currency, userId, groupId,
                    }: {
    expense: Expense; currency: string;
    userId: string; groupId: string;
}) {
    const qc = useQueryClient();
    const [showDetail, setShowDetail] = useState(false);
    const isPayer = expense.payer_id === userId;

    const deleteMutation = useMutation({
        mutationFn: () => expensesApi.delete(groupId, expense.id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['expenses', groupId] });
            qc.invalidateQueries({ queryKey: ['balances', groupId] });
            qc.invalidateQueries({ queryKey: ['total-balance'] });
            toast.success('Expense deleted');
            setShowDetail(false);
        },
        onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Delete failed'),
    });

    return (
        <>
            <Card
                className="p-3 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setShowDetail(true)}
            >
                <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center text-lg flex-shrink-0">
                    {categoryEmoji(expense.category)}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{expense.title}</p>
                    <p className="text-xs text-gray-400">
                        {expense.payer_name} · {shortDate(expense.expense_date)}
                    </p>
                </div>
                <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-sm text-gray-900">
                        {formatMoney(parseFloat(expense.amount), currency)}
                    </p>
                    {isPayer && <p className="text-xs text-green-600">you paid</p>}
                </div>
            </Card>

            <Modal open={showDetail} onClose={() => setShowDetail(false)} title={expense.title}>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <p className="text-gray-400">Amount</p>
                            <p className="font-semibold">{formatMoney(parseFloat(expense.amount), currency)}</p>
                        </div>
                        <div>
                            <p className="text-gray-400">Paid by</p>
                            <p className="font-semibold">{expense.payer_name}</p>
                        </div>
                        <div>
                            <p className="text-gray-400">Date</p>
                            <p className="font-semibold">{shortDate(expense.expense_date)}</p>
                        </div>
                        <div>
                            <p className="text-gray-400">Category</p>
                            <p className="font-semibold">{categoryLabel(expense.category)}</p>
                        </div>
                    </div>
                    {expense.description && <p className="text-sm text-gray-500">{expense.description}</p>}
                    {isPayer && (
                        <Button
                            variant="danger" size="sm" className="w-full"
                            loading={deleteMutation.isPending}
                            onClick={() => { if (confirm('Delete this expense?')) deleteMutation.mutate(); }}
                        >
                            Delete expense
                        </Button>
                    )}
                </div>
            </Modal>
        </>
    );
}

// ─── SETTLEMENTS TAB ──────────────────────────────────────────────────────────
function SettlementsTab({ groupId, currency, userId }: {
    groupId: string; currency: string; userId: string;
}) {
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({
        queryKey: ['settlements', groupId],
        queryFn:  () => settlementsApi.list(groupId),
    });

    const deleteMutation = useMutation({
        mutationFn: (settlementId: string) => settlementsApi.delete(groupId, settlementId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['settlements', groupId] });
            qc.invalidateQueries({ queryKey: ['balances', groupId] });
            qc.invalidateQueries({ queryKey: ['total-balance'] });
            toast.success('Settlement deleted');
        },
        onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Delete failed'),
    });

    if (isLoading) return <PageSpinner />;

    return (
        <div className="space-y-2">
            {data?.data.length === 0 && (
                <EmptyState icon="🤝" title="No settlements" description="Settle debts from the Balances tab." />
            )}
            {data?.data.map((s) => (
                <Card key={s.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-sm text-gray-700">
                            <span className="font-medium">{s.from_user_id === userId ? 'You' : s.from_user_name}</span>
                            <span className="text-gray-400"> paid </span>
                            <span className="font-medium">{s.to_user_id === userId ? 'you' : s.to_user_name}</span>
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            {timeAgo(s.created_at)}{s.note && ` · "${s.note}"`}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <p className="font-semibold text-green-600">{formatMoney(parseFloat(s.amount), currency)}</p>
                        {s.from_user_id === userId && (
                            <button
                                onClick={() => { if (confirm('Delete this settlement?')) deleteMutation.mutate(s.id); }}
                                className="text-gray-300 hover:text-red-400 text-sm"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </Card>
            ))}
        </div>
    );
}

// ─── ACTIVITY TAB (US-06) — date filter + amounts ─────────────────────────────
function ActivityTab({ groupId }: { groupId: string }) {
    const [page, setPage]   = useState(1);
    const [from, setFrom]   = useState('');
    const [to, setTo]       = useState('');
    const [applied, setApplied] = useState({ from: '', to: '' });

    const { data, isLoading } = useQuery({
        queryKey: ['activity', groupId, page, applied.from, applied.to],
        queryFn:  () =>
            groupsApi.activity(groupId, page, 20, applied.from || undefined, applied.to || undefined),
    });

    const applyFilter = () => { setPage(1); setApplied({ from, to }); };
    const clearFilter = () => { setFrom(''); setTo(''); setPage(1); setApplied({ from: '', to: '' }); };

    return (
        <div className="space-y-4">
            {/* Date range filter */}
            <Card className="p-3">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
                    Filter by date
                </p>
                <div className="flex gap-2 flex-wrap items-end">
                    <div className="flex-1 min-w-[120px]">
                        <label className="text-xs text-gray-500 block mb-1">From</label>
                        <input
                            type="date"
                            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm
                         focus:outline-none focus:ring-2 focus:ring-brand-500"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                        />
                    </div>
                    <div className="flex-1 min-w-[120px]">
                        <label className="text-xs text-gray-500 block mb-1">To</label>
                        <input
                            type="date"
                            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm
                         focus:outline-none focus:ring-2 focus:ring-brand-500"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-1">
                        <Button size="sm" variant="secondary" onClick={applyFilter}>Apply</Button>
                        {(applied.from || applied.to) && (
                            <Button size="sm" variant="ghost" onClick={clearFilter}>Clear</Button>
                        )}
                    </div>
                </div>
            </Card>

            {isLoading && <PageSpinner />}

            {!isLoading && data?.data.length === 0 && (
                <EmptyState icon="📋" title="No activity" description="No entries match your filter." />
            )}

            <div className="space-y-3">
                {data?.data.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-3">
                        <Avatar name={entry.user_name ?? '?'} size="sm" />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-700">
                                <span className="font-medium">{entry.user_name ?? 'Someone'}</span>
                                {' '}{actionLabel(entry.action, entry.metadata)}
                                {entry.metadata?.amount && (
                                    <span className="text-gray-500">
                    {' '}·{' '}
                                        <span className="font-medium text-gray-700">
                      {formatMoney(Number(entry.metadata.amount))}
                    </span>
                  </span>
                                )}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">{timeAgo(entry.created_at)}</p>
                        </div>
                    </div>
                ))}
            </div>

            {data && data.totalPages > 1 && (
                <div className="flex justify-center gap-2 pt-2">
                    <Button variant="ghost" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                        ← Prev
                    </Button>
                    <span className="text-sm text-gray-400 self-center">{page} / {data.totalPages}</span>
                    <Button variant="ghost" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                        Next →
                    </Button>
                </div>
            )}
        </div>
    );
}

// ─── ADD EXPENSE MODAL (US-03) ────────────────────────────────────────────────
type SplitType = 'equal' | 'exact' | 'percentage';

interface ExpenseFormData {
    title: string;
    amount: number;
    category: string;
    description: string;
    paid_by: string;
}

// Captured outside mutation to be available in onSuccess
interface CapturedSubmit {
    payerId: string;
    splits: Array<{ userId: string; amount: number }>;
    totalAmount: number;
}

function AddExpenseModal({
                             open, onClose, groupId, members, currency, userId,
                         }: {
    open: boolean; onClose: () => void;
    groupId: string; members: GroupMember[];
    currency: string; userId: string;
}) {
    const qc = useQueryClient();

    const {
        register, handleSubmit, watch, reset,
        formState: { errors, isSubmitting },
    } = useForm<ExpenseFormData>({
        defaultValues: { category: 'other', paid_by: userId },
    });

    const [splitType,    setSplitType]    = useState<SplitType>('equal');
    const [participants, setParticipants] = useState<string[]>(members.map((m) => m.id));
    const [exactAmounts, setExactAmounts] = useState<Record<string, number>>(
        Object.fromEntries(members.map((m) => [m.id, 0]))
    );
    const [percentages, setPercentages] = useState<Record<string, number>>(
        Object.fromEntries(
            members.map((m) => [m.id, parseFloat((100 / members.length).toFixed(2))])
        )
    );

    // Ref to pass submit data into onSuccess (avoids stale closure)
    const capturedRef = useRef<CapturedSubmit>({
        payerId: userId,
        splits: [],
        totalAmount: 0,
    });

    const watchedAmount = watch('amount') ?? 0;
    const perPerson =
        watchedAmount > 0 && participants.length > 0
            ? formatMoney(watchedAmount / participants.length, currency)
            : null;

    const handleClose = () => {
        reset();
        setSplitType('equal');
        setParticipants(members.map((m) => m.id));
        setExactAmounts(Object.fromEntries(members.map((m) => [m.id, 0])));
        setPercentages(
            Object.fromEntries(members.map((m) => [m.id, parseFloat((100 / members.length).toFixed(2))]))
        );
        onClose();
    };

    const createMutation = useMutation({
        mutationFn: (formData: ExpenseFormData) => {
            const total = Number(formData.amount);
            const payerId = formData.paid_by || userId;
            let split: CreateExpenseInput['split'];
            let computedSplits: Array<{ userId: string; amount: number }> = [];

            if (splitType === 'equal') {
                const base = Math.floor((total / participants.length) * 100) / 100;
                const remainder = Math.round((total - base * participants.length) * 100) / 100;
                computedSplits = participants.map((uid, i) => ({
                    userId: uid,
                    amount: i === 0 ? Math.round((base + remainder) * 100) / 100 : base,
                }));
                split = { type: 'equal', participants };
            } else if (splitType === 'exact') {
                computedSplits = participants.map((uid) => ({
                    userId: uid,
                    amount: exactAmounts[uid] ?? 0,
                }));
                split = {
                    type: 'exact',
                    splits: computedSplits,
                };
            } else {
                computedSplits = participants.map((uid) => ({
                    userId: uid,
                    amount:
                        Math.round((total * (percentages[uid] ?? 0)) / 100 * 100) / 100,
                }));
                split = {
                    type: 'percentage',
                    splits: participants.map((uid) => ({ userId: uid, percentage: percentages[uid] ?? 0 })),
                };
            }

            // Capture for onSuccess (avoids stale closure problem)
            capturedRef.current = { payerId, splits: computedSplits, totalAmount: total };

            return expensesApi.create(
                groupId,
                {
                    title:        formData.title,
                    amount:       total,
                    category:     formData.category,
                    description:  formData.description || undefined,
                    expense_date: new Date().toISOString().split('T')[0],
                    paid_by:      payerId,
                    split,
                },
                generateIdempotencyKey()
            );
        },
        onSuccess: (expense) => {
            qc.invalidateQueries({ queryKey: ['expenses', groupId] });
            qc.invalidateQueries({ queryKey: ['balances', groupId] });
            qc.invalidateQueries({ queryKey: ['total-balance'] });

            // US-03: confirmation summary — "You paid ₸9,600. Aisha owes ₸3,200, Bekzat owes ₸3,200"
            const { payerId, splits, totalAmount } = capturedRef.current;
            const payerName =
                payerId === userId
                    ? 'You'
                    : members.find((m) => m.id === payerId)?.name ?? 'Payer';

            const owedLines = splits
                .filter((s) => s.userId !== payerId && s.amount > 0.01)
                .slice(0, 3)
                .map((s) => {
                    const name =
                        s.userId === userId
                            ? 'you'
                            : members.find((m) => m.id === s.userId)?.name ?? 'Member';
                    return `${name} owes ${formatMoney(s.amount, currency)}`;
                });

            const summary =
                owedLines.length > 0
                    ? `${payerName} paid ${formatMoney(totalAmount, currency)}. ${owedLines.join(', ')}.`
                    : `${payerName} paid ${formatMoney(totalAmount, currency)}.`;

            toast.success(summary, { duration: 5000 });
            handleClose();
        },
        onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'Failed to add expense'),
    });

    return (
        <Modal open={open} onClose={handleClose} title="Add expense" maxWidth="max-w-md">
            <form
                onSubmit={handleSubmit((d) => createMutation.mutate(d))}
                className="space-y-4"
                noValidate
            >
                <Input
                    label="Title"
                    placeholder="Groceries, taxi, dinner..."
                    error={errors.title?.message}
                    {...register('title', { required: 'Title is required' })}
                />

                <div className="grid grid-cols-2 gap-3">
                    <Input
                        label={`Amount (${currency})`}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        error={errors.amount?.message}
                        {...register('amount', {
                            required: 'Amount is required',
                            min: { value: 0.01, message: 'Must be greater than 0' },
                            valueAsNumber: true,
                        })}
                    />
                    <Select
                        label="Category"
                        options={CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
                        {...register('category')}
                    />
                </div>

                <Select
                    label="Paid by"
                    options={members.map((m) => ({
                        value: m.id,
                        label: m.id === userId ? `${m.name} (you)` : m.name,
                    }))}
                    {...register('paid_by')}
                />

                {/* Split type selector */}
                <div>
                    <p className="text-sm font-medium text-gray-700 mb-1.5">Split type</p>
                    <div className="flex gap-2">
                        {(['equal', 'exact', 'percentage'] as SplitType[]).map((t) => (
                            <button
                                key={t}
                                type="button"
                                className={cx(
                                    'flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors',
                                    splitType === t
                                        ? 'bg-brand-500 text-white border-brand-500'
                                        : 'border-gray-200 text-gray-600 hover:border-brand-300'
                                )}
                                onClick={() => setSplitType(t)}
                            >
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Equal split */}
                {splitType === 'equal' && (
                    <div>
                        <p className="text-sm font-medium text-gray-700 mb-1.5">
                            Participants
                            {perPerson && (
                                <span className="text-gray-400 font-normal"> ({perPerson} each)</span>
                            )}
                        </p>
                        <div className="space-y-2">
                            {members.map((m) => (
                                <label key={m.id} className="flex items-center gap-2.5 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={participants.includes(m.id)}
                                        onChange={(e) => {
                                            setParticipants((prev) =>
                                                e.target.checked
                                                    ? [...prev, m.id]
                                                    : prev.filter((id) => id !== m.id)
                                            );
                                        }}
                                        className="rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                                    />
                                    <Avatar name={m.name} url={m.avatar_url} size="sm" />
                                    <span className="text-sm text-gray-700">
                    {m.name}
                                        {m.id === userId && <span className="text-gray-400"> (you)</span>}
                  </span>
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                {/* Exact amounts */}
                {splitType === 'exact' && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Exact amounts</p>
                        {members.map((m) => (
                            <div key={m.id} className="flex items-center gap-2">
                                <Avatar name={m.name} url={m.avatar_url} size="sm" />
                                <span className="text-sm text-gray-700 flex-1 truncate">{m.name}</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="w-24 rounded-lg border border-gray-300 px-2 py-1 text-sm text-right"
                                    placeholder="0"
                                    value={exactAmounts[m.id] ?? 0}
                                    onChange={(e) =>
                                        setExactAmounts((prev) => ({
                                            ...prev,
                                            [m.id]: parseFloat(e.target.value) || 0,
                                        }))
                                    }
                                />
                            </div>
                        ))}
                    </div>
                )}

                {/* Percentages */}
                {splitType === 'percentage' && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Percentages (must sum to 100%)</p>
                        {members.map((m) => (
                            <div key={m.id} className="flex items-center gap-2">
                                <Avatar name={m.name} url={m.avatar_url} size="sm" />
                                <span className="text-sm text-gray-700 flex-1 truncate">{m.name}</span>
                                <div className="flex items-center gap-1">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-sm text-right"
                                        value={percentages[m.id] ?? 0}
                                        onChange={(e) =>
                                            setPercentages((prev) => ({
                                                ...prev,
                                                [m.id]: parseFloat(e.target.value) || 0,
                                            }))
                                        }
                                    />
                                    <span className="text-sm text-gray-400">%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex gap-3 pt-1">
                    <Button type="button" variant="secondary" className="flex-1" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        loading={isSubmitting || createMutation.isPending}
                        className="flex-1"
                    >
                        Add expense
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

// ─── QUICK SETTLE MODAL (US-05) ───────────────────────────────────────────────
function QuickSettleModal({
                              open, onClose, groupId, suggestion, currency,
                          }: {
    open: boolean; onClose: () => void;
    groupId: string; suggestion: SuggestedPayment; currency: string;
}) {
    const qc = useQueryClient();
    const { register, handleSubmit, formState: { isSubmitting } } = useForm({
        defaultValues: { amount: suggestion.amount, note: '' },
    });

    const settleMutation = useMutation({
        mutationFn: (data: { amount: number; note: string }) =>
            settlementsApi.create(groupId, {
                to:     suggestion.to,
                amount: Number(data.amount),
                note:   data.note || undefined,
            }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['settlements', groupId] });
            qc.invalidateQueries({ queryKey: ['balances', groupId] });
            qc.invalidateQueries({ queryKey: ['total-balance'] });
            toast.success('Settlement recorded!');
            onClose();
        },
        onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'Failed to record settlement'),
    });

    return (
        <Modal open={open} onClose={onClose} title="Record payment">
            <form onSubmit={handleSubmit((d) => settleMutation.mutate(d))} className="space-y-4">
                <div className="bg-brand-50 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-500">You pay</p>
                    <p className="text-2xl font-bold text-brand-700">
                        {formatMoney(suggestion.amount, currency)}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        to <strong>{suggestion.toUser.name}</strong>
                    </p>
                </div>
                <Input
                    label={`Amount (${currency})`}
                    type="number"
                    step="0.01"
                    min="0.01"
                    {...register('amount', { valueAsNumber: true })}
                />
                <Input
                    label="Note (optional)"
                    placeholder="via Kaspi..."
                    {...register('note')}
                />
                <div className="flex gap-3">
                    <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        loading={isSubmitting || settleMutation.isPending}
                        className="flex-1"
                    >
                        Confirm
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

// ─── INVITE MODAL (US-02) ─────────────────────────────────────────────────────
function InviteModal({
                         open, onClose, groupId,
                     }: {
    open: boolean; onClose: () => void; groupId: string;
}) {
    const {
        register, handleSubmit, reset,
        formState: { isSubmitting },
    } = useForm<{ email: string }>();

    const inviteMutation = useMutation({
        mutationFn: ({ email }: { email: string }) => groupsApi.invite(groupId, email),
        onSuccess: () => {
            toast.success('Invitation sent!');
            reset();
            onClose();
        },
        onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'Failed to send invite'),
    });

    return (
        <Modal open={open} onClose={() => { onClose(); reset(); }} title="Invite member">
            <form
                onSubmit={handleSubmit((d) => inviteMutation.mutate(d))}
                className="space-y-4"
                noValidate
            >
                <Input
                    label="Email address"
                    type="email"
                    placeholder="friend@example.com"
                    {...register('email', { required: 'Enter an email' })}
                />
                <p className="text-xs text-gray-400">
                    They'll receive an email with a link to join the group.
                </p>
                <div className="flex gap-3">
                    <Button type="button" variant="secondary" className="flex-1"
                            onClick={() => { onClose(); reset(); }}>
                        Cancel
                    </Button>
                    <Button type="submit" loading={isSubmitting || inviteMutation.isPending} className="flex-1">
                        Send invite
                    </Button>
                </div>
            </form>
        </Modal>
    );
}