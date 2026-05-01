export interface User {
    id: string;
    email: string;
    name: string;
    avatar_url?: string | null;
    notifications_enabled?: boolean;
}

export interface Group {
    id: string;
    name: string;
    description?: string | null;
    currency: string;
    created_by: string;
    role?: 'admin' | 'member';
    created_at: string;
    my_balance?: number; // from getUserGroups enriched response
}

export interface GroupMember {
    id: string;
    name: string;
    email: string;
    avatar_url?: string | null;
    role: 'admin' | 'member';
    joined_at: string;
}

export interface GroupDetail extends Group {
    members: GroupMember[];
}

export interface ExpenseSplitDetail {
    user_id: string;
    name: string;
    email: string;
    avatar_url?: string | null;
    amount: string;
}

export interface Expense {
    id: string;
    group_id: string;
    title: string;
    amount: string;
    currency: string;
    category: string;
    description?: string | null;
    expense_date: string;
    created_at: string;
    payer_id: string;
    payer_name: string;
    payer_avatar?: string | null;
    splits?: ExpenseSplitDetail[];
}

export interface MemberBalance {
    user_id: string;
    name: string;
    email: string;
    avatar_url?: string | null;
    balance: number;
}

export interface SuggestedPayment {
    from: string;
    to: string;
    amount: number;
    fromUser: { id: string; name: string; email: string };
    toUser: { id: string; name: string; email: string };
}

export interface GroupBalances {
    members: MemberBalance[];
    suggestedPayments: SuggestedPayment[];
    totalOwed: number;
    totalOwing: number;
}

export interface Settlement {
    id: string;
    amount: string;
    note?: string | null;
    created_at: string;
    from_user_id: string;
    from_user_name: string;
    to_user_id: string;
    to_user_name: string;
}

export interface ActivityEntry {
    id: string;
    action: string;
    entity_type?: string | null;
    entity_id?: string | null;
    metadata?: Record<string, unknown> | null;
    created_at: string;
    user_id?: string | null;
    user_name?: string | null;
    avatar_url?: string | null;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    totalPages: number;
}

export interface CreateExpenseInput {
    title: string;
    amount: number;
    category: string;
    description?: string;
    expense_date: string;
    paid_by?: string;
    split: {
        type: 'equal' | 'exact' | 'percentage';
        participants?: string[];
        splits?: Array<{ userId: string; amount?: number; percentage?: number }>;
    };
}

export interface CreateSettlementInput {
    to: string;
    amount: number;
    note?: string;
}