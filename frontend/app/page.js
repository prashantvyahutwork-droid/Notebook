'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authAPI } from '../lib/api';

export default function HomePage() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            let response;
            if (isLogin) {
                response = await authAPI.login({
                    email: formData.email,
                    password: formData.password,
                });
            } else {
                response = await authAPI.register(formData);
            }

            const { token, ...user } = response.data.data;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            window.location.href = '/notes';
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="min-h-[calc(100vh-4rem)]">
            {/* Hero Section */}
            <div className="relative overflow-hidden">
                {/* Background decoration */}
                <div className="absolute inset-0 -z-10">
                    <div className="absolute top-0 -left-4 w-72 h-72 bg-primary-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" />
                    <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-2000" />
                    <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-4000" />
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
                    <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                        {/* Left - Hero Content */}
                        <div className="text-center lg:text-left">
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white leading-tight">
                                Organize Your
                                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-purple-500">
                                    Ideas & Links
                                </span>
                            </h1>
                            <p className="mt-6 text-lg text-gray-600 dark:text-gray-400 max-w-xl mx-auto lg:mx-0">
                                A beautiful, modern way to manage your notes and bookmarks.
                                Keep everything organized with tags, search instantly, and access from anywhere.
                            </p>

                            {/* Features */}
                            <div className="mt-10 grid sm:grid-cols-2 gap-4 max-w-lg mx-auto lg:mx-0">
                                {[
                                    { icon: '📝', title: 'Rich Notes', desc: 'Create and organize notes' },
                                    { icon: '🔖', title: 'Bookmarks', desc: 'Save links with auto-titles' },
                                    { icon: '🔍', title: 'Fast Search', desc: 'Find anything instantly' },
                                    { icon: '🏷️', title: 'Tags', desc: 'Organize with tags' },
                                ].map((feature, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/50 dark:bg-dark-100/50 backdrop-blur border border-gray-200/50 dark:border-gray-700/50">
                                        <span className="text-2xl">{feature.icon}</span>
                                        <div>
                                            <div className="font-medium text-gray-900 dark:text-white text-sm">{feature.title}</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{feature.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right - Auth Form */}
                        <div className="w-full max-w-md mx-auto lg:mx-0">
                            <div className="card p-8">
                                {/* Toggle */}
                                <div className="flex rounded-lg bg-gray-100 dark:bg-dark-200 p-1 mb-6">
                                    <button
                                        onClick={() => setIsLogin(true)}
                                        className={`flex-1 py-2 text-sm font-medium rounded-md transition-all duration-200 ${isLogin
                                                ? 'bg-white dark:bg-dark-100 text-gray-900 dark:text-white shadow-sm'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                                            }`}
                                    >
                                        Sign In
                                    </button>
                                    <button
                                        onClick={() => setIsLogin(false)}
                                        className={`flex-1 py-2 text-sm font-medium rounded-md transition-all duration-200 ${!isLogin
                                                ? 'bg-white dark:bg-dark-100 text-gray-900 dark:text-white shadow-sm'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                                            }`}
                                    >
                                        Sign Up
                                    </button>
                                </div>

                                {/* Error */}
                                {error && (
                                    <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
                                        {error}
                                    </div>
                                )}

                                {/* Form */}
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {!isLogin && (
                                        <div>
                                            <label htmlFor="username" className="label">Username</label>
                                            <input
                                                type="text"
                                                id="username"
                                                name="username"
                                                value={formData.username}
                                                onChange={handleChange}
                                                className="input"
                                                placeholder="johndoe"
                                                required={!isLogin}
                                            />
                                        </div>
                                    )}
                                    <div>
                                        <label htmlFor="email" className="label">Email</label>
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className="input"
                                            placeholder="you@example.com"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="password" className="label">Password</label>
                                        <input
                                            type="password"
                                            id="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            className="input"
                                            placeholder="••••••••"
                                            required
                                            minLength={6}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {loading ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                </svg>
                                                Processing...
                                            </span>
                                        ) : (
                                            isLogin ? 'Sign In' : 'Create Account'
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
