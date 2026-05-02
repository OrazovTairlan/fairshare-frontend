import { api } from './client';
import type {
    User, Group, GroupDetail, GroupBalances,
    Expense, Settlement, ActivityEntry, PaginatedResponse,
    CreateExpenseInput, CreateSettlementInput,
} from './types';

export const authApi = {
    register: (data: { email: string; name: string; password: string }) =>
        api.post<{ user: User }>('/auth/register', data),

    login: (data: { email: string; password: string }) =>
        api.post<{ user: User }>('/auth/login', data),

    logout: () => api.post<void>('/auth/logout'),

    me: () => api.get<User>('/auth/me'),

    updateMe: (data: { name?: string; notifications_enabled?: boolean }) =>
        api.patch<User>('/auth/me', data),

    deleteMe: () => api.delete<void>('/auth/me'),
};

export const groupsApi = {
    list: () => api.get<Group[]>('/groups'),

    totalBalance: () => api.get<{ total: number }>('/groups/me/total-balance'),

    create: (data: { name: string; description?: string; currency: string }) =>
        api.post<Group>('/groups', data),

    get: (id: string) => api.get<GroupDetail>(`/groups/${id}`),

    update: (id: string, data: Partial<{ name: string; description: string; currency: string }>) =>
        api.patch<Group>(`/groups/${id}`, data),

    archive: (id: string) => api.delete(`/groups/${id}`),

    invite: (id: string, email: string) =>
        api.post<{ token: string; email: string }>(`/groups/${id}/invite`, { email }),

    acceptInvite: (token: string) =>
        api.post<void>(`/groups/invite/${token}/accept`),

    removeMember: (groupId: string, userId: string) =>
        api.delete(`/groups/${groupId}/members/${userId}`),

    balances: (id: string) => api.get<GroupBalances>(`/groups/${id}/balances`),

    activity: (id: string, page = 1, limit = 20, from?: string, to?: string) => {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        return api.get<PaginatedResponse<ActivityEntry>>(`/groups/${id}/activity?${params}`);
    },
};

export const expensesApi = {
    list: (groupId: string, page = 1) =>
        api.get<PaginatedResponse<Expense>>(
            `/groups/${groupId}/expenses?page=${page}&limit=20`
        ),

    get: (groupId: string, expenseId: string) =>
        api.get<Expense>(`/groups/${groupId}/expenses/${expenseId}`),

    create: (groupId: string, data: CreateExpenseInput, idempotencyKey?: string) =>
        api.post<Expense>(
            `/groups/${groupId}/expenses`,
            data,
            idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
        ),

    update: (groupId: string, expenseId: string, data: Partial<CreateExpenseInput>) =>
        api.patch<Expense>(`/groups/${groupId}/expenses/${expenseId}`, data),

    delete: (groupId: string, expenseId: string) =>
        api.delete(`/groups/${groupId}/expenses/${expenseId}`),
};

export const settlementsApi = {
    list: (groupId: string, page = 1) =>
        api.get<PaginatedResponse<Settlement>>(
            `/groups/${groupId}/settlements?page=${page}&limit=20`
        ),

    create: (groupId: string, data: CreateSettlementInput) =>
        api.post<Settlement>(`/groups/${groupId}/settlements`, data),

    delete: (groupId: string, settlementId: string) =>
        api.delete(`/groups/${groupId}/settlements/${settlementId}`),
};