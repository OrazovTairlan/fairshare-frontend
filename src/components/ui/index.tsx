import React from 'react';
import { cx, initials } from '../../utils';

// ─── Button ───────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
    loading?: boolean;
}

export function Button({
                           variant = 'primary', size = 'md', loading, children, className, disabled, ...props
                       }: ButtonProps) {
    const base =
        'inline-flex items-center justify-center font-medium rounded-lg transition-colors ' +
        'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 ' +
        'disabled:opacity-50 disabled:cursor-not-allowed';
    const variants = {
        primary:   'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700',
        secondary: 'bg-brand-50 text-brand-700 border border-brand-100 hover:bg-brand-100',
        danger:    'bg-red-500 text-white hover:bg-red-600',
        ghost:     'text-gray-600 hover:bg-gray-100',
    };
    const sizes = {
        sm: 'px-3 py-1.5 text-sm gap-1.5',
        md: 'px-4 py-2 text-sm gap-2',
    };

    return (
        <button
            className={cx(base, variants[variant], sizes[size], className)}
            disabled={disabled || loading}
            {...props}
        >
            {loading && <Spinner className="w-4 h-4" />}
            {children}
        </button>
    );
}

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, className, id, ...props }, ref) => {
        const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
        return (
            <div className="flex flex-col gap-1">
                {label && (
                    <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
                        {label}
                    </label>
                )}
                <input
                    id={inputId}
                    ref={ref}
                    className={cx(
                        'w-full rounded-lg border px-3 py-2 text-sm transition-colors',
                        'focus:outline-none focus:ring-2 focus:ring-brand-500',
                        error ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white',
                        className
                    )}
                    {...props}
                />
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>
        );
    }
);
Input.displayName = 'Input';

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    options: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ label, error, options, className, id, ...props }, ref) => {
        const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
        return (
            <div className="flex flex-col gap-1">
                {label && (
                    <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
                        {label}
                    </label>
                )}
                <select
                    id={inputId}
                    ref={ref}
                    className={cx(
                        'w-full rounded-lg border px-3 py-2 text-sm bg-white',
                        'focus:outline-none focus:ring-2 focus:ring-brand-500',
                        error ? 'border-red-400' : 'border-gray-300',
                        className
                    )}
                    {...props}
                >
                    {options.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </select>
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>
        );
    }
);
Select.displayName = 'Select';

// ─── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    maxWidth?: string;
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }: ModalProps) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className={cx('relative w-full bg-white rounded-2xl shadow-xl overflow-hidden', maxWidth)}>
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-900">{title}</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 text-xl leading-none w-7 h-7 flex items-center justify-center"
                    >
                        ×
                    </button>
                </div>
                <div className="px-5 py-4 max-h-[80vh] overflow-y-auto">{children}</div>
            </div>
        </div>
    );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ className = 'w-5 h-5' }: { className?: string }) {
    return (
        <svg className={cx('animate-spin text-current', className)} viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
        </svg>
    );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
export function Badge({
                          children,
                          color = 'blue',
                      }: {
    children: React.ReactNode;
    color?: 'blue' | 'green' | 'red' | 'gray';
}) {
    const colors = {
        blue:  'bg-brand-50 text-brand-700',
        green: 'bg-green-50 text-green-700',
        red:   'bg-red-50 text-red-600',
        gray:  'bg-gray-100 text-gray-600',
    };
    return (
        <span className={cx('inline-block px-2 py-0.5 rounded-full text-xs font-medium', colors[color])}>
      {children}
    </span>
    );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
export function Avatar({
                           name,
                           url,
                           size = 'md',
                       }: {
    name: string;
    url?: string | null;
    size?: 'sm' | 'md' | 'lg';
}) {
    const sizes = { sm: 'w-7 h-7 text-xs', md: 'w-9 h-9 text-sm', lg: 'w-12 h-12 text-base' };
    if (url) {
        return (
            <img
                src={url}
                alt={name}
                className={cx('rounded-full object-cover flex-shrink-0', sizes[size])}
            />
        );
    }
    return (
        <div
            className={cx(
                'rounded-full bg-brand-100 text-brand-700 font-semibold',
                'flex items-center justify-center flex-shrink-0',
                sizes[size]
            )}
        >
            {initials(name)}
        </div>
    );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({
                         children,
                         className,
                     }: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cx('bg-white rounded-2xl border border-gray-100 shadow-sm', className)}>
            {children}
        </div>
    );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({
                               icon,
                               title,
                               description,
                               action,
                           }: {
    icon: string;
    title: string;
    description?: string;
    action?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
            <div className="text-4xl">{icon}</div>
            <div>
                <p className="font-medium text-gray-700">{title}</p>
                {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
            </div>
            {action}
        </div>
    );
}

// ─── PageSpinner ──────────────────────────────────────────────────────────────
export function PageSpinner() {
    return (
        <div className="flex items-center justify-center h-48">
            <Spinner className="w-8 h-8 text-brand-500" />
        </div>
    );
}