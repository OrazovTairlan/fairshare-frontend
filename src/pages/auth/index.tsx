import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { authApi } from '../../api/index';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/ui';

// ─── Login ────────────────────────────────────────────────────────────────────
const loginSchema = z.object({
    email:    z.string().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required'),
});
type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
    const { login } = useAuth();
    const navigate   = useNavigate();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

    const onSubmit = async (data: LoginForm) => {
        try {
            const { user } = await authApi.login(data);
            login(user);
            navigate('/groups');
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 429) {
                    toast.error('Too many attempts. Please wait 15 minutes.');
                } else {
                    setError('password', { message: 'Invalid email or password' });
                }
            } else {
                toast.error('Something went wrong. Is the backend running?');
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-brand-700">FairShare</h1>
                    <p className="text-gray-500 mt-1 text-sm">Shared expense tracker</p>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-5">Sign in</h2>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                        <Input
                            label="Email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            error={errors.email?.message}
                            {...register('email')}
                        />
                        <Input
                            label="Password"
                            type="password"
                            autoComplete="current-password"
                            placeholder="••••••••"
                            error={errors.password?.message}
                            {...register('password')}
                        />
                        <Button type="submit" loading={isSubmitting} className="w-full mt-1">
                            Sign in
                        </Button>
                    </form>
                    <p className="text-center text-sm text-gray-500 mt-4">
                        No account?{' '}
                        <Link to="/register" className="text-brand-600 hover:underline font-medium">
                            Create one
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

// ─── Register ─────────────────────────────────────────────────────────────────
const registerSchema = z.object({
    name:     z.string().min(2, 'Name must be at least 2 characters'),
    email:    z.string().email('Enter a valid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
});
type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
    const { login } = useAuth();
    const navigate   = useNavigate();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

    const onSubmit = async (data: RegisterForm) => {
        try {
            const { user } = await authApi.register(data);
            login(user);
            toast.success(`Welcome, ${user.name}!`);
            navigate('/groups');
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.code === 'EMAIL_TAKEN') {
                    setError('email', { message: 'This email is already registered' });
                } else {
                    toast.error(err.message);
                }
            } else {
                toast.error('Something went wrong. Is the backend running?');
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-brand-700">FairShare</h1>
                    <p className="text-gray-500 mt-1 text-sm">Shared expense tracker</p>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-5">Create account</h2>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                        <Input
                            label="Your name"
                            type="text"
                            autoComplete="name"
                            placeholder="Tairlan"
                            error={errors.name?.message}
                            {...register('name')}
                        />
                        <Input
                            label="Email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            error={errors.email?.message}
                            {...register('email')}
                        />
                        <Input
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Min. 8 characters"
                            error={errors.password?.message}
                            {...register('password')}
                        />
                        <Button type="submit" loading={isSubmitting} className="w-full mt-1">
                            Create account
                        </Button>
                    </form>
                    <p className="text-center text-sm text-gray-500 mt-4">
                        Already have an account?{' '}
                        <Link to="/login" className="text-brand-600 hover:underline font-medium">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}