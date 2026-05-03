import { format, formatDistanceToNow } from 'date-fns';

export function formatMoney(amount: number | string, currency = 'KZT'): string {
    const n = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(n)) return '—';
    const formatted = n.toLocaleString('ru-RU', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
    const symbol = currency === 'KZT' ? '₸' : currency;
    return `${symbol}${formatted}`;
}

export function balanceColor(balance: number): string {
    if (balance > 0.01)  return 'text-green-600';
    if (balance < -0.01) return 'text-red-500';
    return 'text-gray-400';
}

export function timeAgo(date: string): string {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function shortDate(date: string): string {
    return format(new Date(date), 'dd MMM');
}

export function cx(...classes: (string | undefined | false | null)[]): string {
    return classes.filter(Boolean).join(' ');
}

export const CATEGORIES = [
    { value: 'food',          label: '🍕 Food' },
    { value: 'transport',     label: '🚌 Transport' },
    { value: 'accommodation', label: '🏠 Accommodation' },
    { value: 'utilities',     label: '💡 Utilities' },
    { value: 'entertainment', label: '🎉 Entertainment' },
    { value: 'other',         label: '📦 Other' },
] as const;

export function categoryEmoji(value: string): string {
    return CATEGORIES.find((c) => c.value === value)?.label.split(' ')[0] ?? '📦';
}

export function categoryLabel(value: string): string {
    return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function actionLabel(action: string, meta?: Record<string, unknown> | null): string {
    switch (action) {
        case 'expense.created':    return `added expense "${meta?.title ?? ''}"`;
        case 'expense.updated':    return `updated expense "${meta?.title ?? ''}"`;
        case 'expense.deleted':    return `deleted expense "${meta?.title ?? ''}"`;
        case 'settlement.created': return `recorded a payment`;
        case 'member.joined':      return `joined the group`;
        case 'group.created':      return `created the group`;
        default: return action.replace('.', ' ');
    }
}

export function generateIdempotencyKey(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function initials(name: string): string {
    return name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
}