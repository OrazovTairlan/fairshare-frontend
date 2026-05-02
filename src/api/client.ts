const BASE_URL = '/api/v1';

export class ApiError extends Error {
    constructor(
        public status: number,
        public code: string,
        message: string,
        public field?: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

// Called when a request fails with 401 even after refresh attempt
// AuthContext sets this so it can clear the user state
let _onAuthFailure: (() => void) | null = null;
export function setAuthFailureHandler(fn: () => void) {
    _onAuthFailure = fn;
}

let isRefreshing = false;
let queue: Array<{ resolve: () => void; reject: (e: unknown) => void }> = [];

function flushQueue(err: unknown) {
    queue.forEach((p) => (err ? p.reject(err) : p.resolve()));
    queue = [];
}

async function tryRefresh(): Promise<boolean> {
    try {
        const res = await fetch(`${BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
        });
        return res.ok;
    } catch {
        return false;
    }
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
    const { headers: extraHeaders, ...rest } = init;

    const res = await fetch(`${BASE_URL}${path}`, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(extraHeaders as Record<string, string>) },
        ...rest,
    });

    if (res.status === 401 && retry) {
        if (isRefreshing) {
            return new Promise<T>((resolve, reject) => {
                queue.push({
                    resolve: () => request<T>(path, init, false).then(resolve).catch(reject),
                    reject,
                });
            });
        }

        isRefreshing = true;
        const ok = await tryRefresh();
        isRefreshing = false;

        if (ok) {
            flushQueue(null);
            return request<T>(path, init, false);
        }

        const err = new ApiError(401, 'UNAUTHORIZED', 'Session expired');
        flushQueue(err);
        // Notify AuthContext — no window.location redirect here
        _onAuthFailure?.();
        throw err;
    }

    if (!res.ok) {
        let body: { error?: { code: string; message: string; field?: string } } = {};
        try { body = await res.json(); } catch { /* ignore */ }
        throw new ApiError(
            res.status,
            body.error?.code ?? 'UNKNOWN_ERROR',
            body.error?.message ?? `HTTP ${res.status}`,
            body.error?.field
        );
    }

    if (res.status === 204) return undefined as unknown as T;
    return res.json() as Promise<T>;
}

export const api = {
    get:    <T>(path: string, init?: RequestInit) => request<T>(path, { method: 'GET', ...init }),
    post:   <T>(path: string, body?: unknown, init?: RequestInit) => request<T>(path, { method: 'POST',   body: JSON.stringify(body), ...init }),
    patch:  <T>(path: string, body?: unknown, init?: RequestInit) => request<T>(path, { method: 'PATCH',  body: JSON.stringify(body), ...init }),
    delete: <T = void>(path: string, init?: RequestInit) => request<T>(path, { method: 'DELETE', ...init }),
};