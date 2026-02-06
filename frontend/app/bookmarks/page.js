'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { bookmarksAPI } from '../../lib/api';
import BookmarkCard from '../../components/BookmarkCard';
import SearchBar from '../../components/SearchBar';
import TagFilter from '../../components/TagFilter';
import Modal from '../../components/Modal';

export default function BookmarksPage() {
    const router = useRouter();
    const [bookmarks, setBookmarks] = useState([]);
    const [allTags, setAllTags] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingBookmark, setEditingBookmark] = useState(null);
    const [deletingBookmark, setDeletingBookmark] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        url: '',
        description: '',
        tags: '',
    });
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Check auth
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/');
        }
    }, [router]);

    // Fetch bookmarks
    const fetchBookmarks = useCallback(async () => {
        try {
            setLoading(true);
            const params = {};
            if (searchQuery) params.q = searchQuery;
            if (selectedTags.length > 0) params.tags = selectedTags.join(',');

            const response = await bookmarksAPI.getAll(params);
            setBookmarks(response.data.data);

            // Extract all unique tags
            const tags = new Set();
            response.data.data.forEach(bookmark => {
                bookmark.tags?.forEach(tag => tags.add(tag));
            });
            setAllTags([...tags].sort());
        } catch (err) {
            if (err.response?.status === 401) {
                router.push('/');
            } else {
                setError('Failed to load bookmarks');
            }
        } finally {
            setLoading(false);
        }
    }, [searchQuery, selectedTags, router]);

    useEffect(() => {
        fetchBookmarks();
    }, [fetchBookmarks]);

    // Handle search
    const handleSearch = useCallback((query) => {
        setSearchQuery(query);
    }, []);

    // Handle tag toggle
    const handleTagToggle = (tag) => {
        setSelectedTags(prev =>
            prev.includes(tag)
                ? prev.filter(t => t !== tag)
                : [...prev, tag]
        );
    };

    // Handle favorite toggle
    const handleToggleFavorite = async (bookmark) => {
        try {
            await bookmarksAPI.update(bookmark._id, { isFavorite: !bookmark.isFavorite });
            setBookmarks(prev =>
                prev.map(b =>
                    b._id === bookmark._id ? { ...b, isFavorite: !b.isFavorite } : b
                )
            );
        } catch (err) {
            setError('Failed to update bookmark');
        }
    };

    // Open create modal
    const handleCreate = () => {
        setEditingBookmark(null);
        setFormData({ title: '', url: '', description: '', tags: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    // Open edit modal
    const handleEdit = (bookmark) => {
        setEditingBookmark(bookmark);
        setFormData({
            title: bookmark.title || '',
            url: bookmark.url,
            description: bookmark.description || '',
            tags: bookmark.tags?.join(', ') || '',
        });
        setFormError('');
        setIsModalOpen(true);
    };

    // Open delete confirmation
    const handleDeleteClick = (bookmark) => {
        setDeletingBookmark(bookmark);
        setIsDeleteModalOpen(true);
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setSubmitting(true);

        try {
            const data = {
                title: formData.title || undefined, // Leave empty to auto-fetch
                url: formData.url,
                description: formData.description,
                tags: formData.tags
                    ? formData.tags.split(',').map(t => t.trim()).filter(t => t)
                    : [],
            };

            if (editingBookmark) {
                await bookmarksAPI.update(editingBookmark._id, data);
            } else {
                await bookmarksAPI.create(data);
            }

            setIsModalOpen(false);
            fetchBookmarks();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Failed to save bookmark');
        } finally {
            setSubmitting(false);
        }
    };

    // Confirm delete
    const handleDelete = async () => {
        try {
            await bookmarksAPI.delete(deletingBookmark._id);
            setIsDeleteModalOpen(false);
            setDeletingBookmark(null);
            fetchBookmarks();
        } catch (err) {
            setError('Failed to delete bookmark');
        }
    };

    // Export bookmarks
    const handleExport = async () => {
        try {
            const response = await bookmarksAPI.export();
            const blob = new Blob([JSON.stringify(response.data, null, 2)], {
                type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'bookmarks-export.json';
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError('Failed to export bookmarks');
        }
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        🔖 My Bookmarks
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        {bookmarks.length} {bookmarks.length === 1 ? 'bookmark' : 'bookmarks'}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleExport} className="btn-secondary text-sm">
                        Export JSON
                    </button>
                    <button onClick={handleCreate} className="btn-primary">
                        + New Bookmark
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="mb-6 space-y-4">
                <div className="max-w-md">
                    <SearchBar onSearch={handleSearch} placeholder="Search bookmarks..." />
                </div>
                <TagFilter
                    tags={allTags}
                    selectedTags={selectedTags}
                    onTagToggle={handleTagToggle}
                    onClearAll={() => setSelectedTags([])}
                />
            </div>

            {/* Error */}
            {error && (
                <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400">
                    {error}
                    <button
                        onClick={() => setError('')}
                        className="ml-2 underline hover:no-underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* Loading */}
            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
                </div>
            ) : bookmarks.length === 0 ? (
                /* Empty state */
                <div className="text-center py-20">
                    <div className="text-6xl mb-4">🔖</div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        No bookmarks yet
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        Save your first bookmark to get started
                    </p>
                    <button onClick={handleCreate} className="btn-primary">
                        + Add Bookmark
                    </button>
                </div>
            ) : (
                /* Bookmarks grid */
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {bookmarks.map((bookmark) => (
                        <BookmarkCard
                            key={bookmark._id}
                            bookmark={bookmark}
                            onEdit={handleEdit}
                            onDelete={handleDeleteClick}
                            onToggleFavorite={handleToggleFavorite}
                        />
                    ))}
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingBookmark ? 'Edit Bookmark' : 'Add Bookmark'}
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    {formError && (
                        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                            {formError}
                        </div>
                    )}
                    <div>
                        <label htmlFor="url" className="label">URL *</label>
                        <input
                            type="url"
                            id="url"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            className="input"
                            placeholder="https://example.com"
                            required
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Leave title empty to auto-fetch from the URL
                        </p>
                    </div>
                    <div>
                        <label htmlFor="title" className="label">Title (optional)</label>
                        <input
                            type="text"
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="input"
                            placeholder="Page title (auto-fetched if empty)"
                        />
                    </div>
                    <div>
                        <label htmlFor="description" className="label">Description</label>
                        <textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="input min-h-[80px] resize-y"
                            placeholder="Add a note about this bookmark..."
                            rows={3}
                        />
                    </div>
                    <div>
                        <label htmlFor="tags" className="label">Tags (comma-separated)</label>
                        <input
                            type="text"
                            id="tags"
                            value={formData.tags}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            className="input"
                            placeholder="dev, tutorials, reference"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            className="btn-secondary"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="btn-primary disabled:opacity-50"
                        >
                            {submitting ? 'Saving...' : (editingBookmark ? 'Update' : 'Add')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                title="Delete Bookmark"
                size="sm"
            >
                <div className="text-center py-4">
                    <div className="text-5xl mb-4">🗑️</div>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Are you sure you want to delete "<span className="font-medium text-gray-900 dark:text-white">{deletingBookmark?.title || deletingBookmark?.url}</span>"? This action cannot be undone.
                    </p>
                    <div className="flex justify-center gap-3">
                        <button
                            onClick={() => setIsDeleteModalOpen(false)}
                            className="btn-secondary"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleDelete}
                            className="btn-danger"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
