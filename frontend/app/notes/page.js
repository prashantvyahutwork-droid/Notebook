'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { notesAPI } from '../../lib/api';
import NoteCard from '../../components/NoteCard';
import SearchBar from '../../components/SearchBar';
import TagFilter from '../../components/TagFilter';
import Modal from '../../components/Modal';

export default function NotesPage() {
    const router = useRouter();
    const [notes, setNotes] = useState([]);
    const [allTags, setAllTags] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [editingNote, setEditingNote] = useState(null);
    const [deletingNote, setDeletingNote] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        content: '',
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

    // Fetch notes
    const fetchNotes = useCallback(async () => {
        try {
            setLoading(true);
            const params = {};
            if (searchQuery) params.q = searchQuery;
            if (selectedTags.length > 0) params.tags = selectedTags.join(',');

            const response = await notesAPI.getAll(params);
            setNotes(response.data.data);

            // Extract all unique tags
            const tags = new Set();
            response.data.data.forEach(note => {
                note.tags?.forEach(tag => tags.add(tag));
            });
            setAllTags([...tags].sort());
        } catch (err) {
            if (err.response?.status === 401) {
                router.push('/');
            } else {
                setError('Failed to load notes');
            }
        } finally {
            setLoading(false);
        }
    }, [searchQuery, selectedTags, router]);

    useEffect(() => {
        fetchNotes();
    }, [fetchNotes]);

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
    const handleToggleFavorite = async (note) => {
        try {
            await notesAPI.update(note._id, { isFavorite: !note.isFavorite });
            setNotes(prev =>
                prev.map(n =>
                    n._id === note._id ? { ...n, isFavorite: !n.isFavorite } : n
                )
            );
        } catch (err) {
            setError('Failed to update note');
        }
    };

    // Open create modal
    const handleCreate = () => {
        setEditingNote(null);
        setFormData({ title: '', content: '', tags: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    // Open edit modal
    const handleEdit = (note) => {
        setEditingNote(note);
        setFormData({
            title: note.title,
            content: note.content || '',
            tags: note.tags?.join(', ') || '',
        });
        setFormError('');
        setIsModalOpen(true);
    };

    // Open delete confirmation
    const handleDeleteClick = (note) => {
        setDeletingNote(note);
        setIsDeleteModalOpen(true);
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setSubmitting(true);

        try {
            const data = {
                title: formData.title,
                content: formData.content,
                tags: formData.tags
                    ? formData.tags.split(',').map(t => t.trim()).filter(t => t)
                    : [],
            };

            if (editingNote) {
                await notesAPI.update(editingNote._id, data);
            } else {
                await notesAPI.create(data);
            }

            setIsModalOpen(false);
            fetchNotes();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Failed to save note');
        } finally {
            setSubmitting(false);
        }
    };

    // Confirm delete
    const handleDelete = async () => {
        try {
            await notesAPI.delete(deletingNote._id);
            setIsDeleteModalOpen(false);
            setDeletingNote(null);
            fetchNotes();
        } catch (err) {
            setError('Failed to delete note');
        }
    };

    // Export notes
    const handleExport = async () => {
        try {
            const response = await notesAPI.export();
            const blob = new Blob([JSON.stringify(response.data, null, 2)], {
                type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'notes-export.json';
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError('Failed to export notes');
        }
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        📝 My Notes
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        {notes.length} {notes.length === 1 ? 'note' : 'notes'}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleExport} className="btn-secondary text-sm">
                        Export JSON
                    </button>
                    <button onClick={handleCreate} className="btn-primary">
                        + New Note
                    </button>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="mb-6 space-y-4">
                <div className="max-w-md">
                    <SearchBar onSearch={handleSearch} placeholder="Search notes..." />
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
            ) : notes.length === 0 ? (
                /* Empty state */
                <div className="text-center py-20">
                    <div className="text-6xl mb-4">📝</div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        No notes yet
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        Create your first note to get started
                    </p>
                    <button onClick={handleCreate} className="btn-primary">
                        + Create Note
                    </button>
                </div>
            ) : (
                /* Notes grid */
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {notes.map((note) => (
                        <NoteCard
                            key={note._id}
                            note={note}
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
                title={editingNote ? 'Edit Note' : 'Create Note'}
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    {formError && (
                        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                            {formError}
                        </div>
                    )}
                    <div>
                        <label htmlFor="title" className="label">Title *</label>
                        <input
                            type="text"
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="input"
                            placeholder="Note title"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="content" className="label">Content</label>
                        <textarea
                            id="content"
                            value={formData.content}
                            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                            className="input min-h-[150px] resize-y"
                            placeholder="Write your note here..."
                            rows={5}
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
                            placeholder="work, ideas, important"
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
                            {submitting ? 'Saving...' : (editingNote ? 'Update' : 'Create')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                title="Delete Note"
                size="sm"
            >
                <div className="text-center py-4">
                    <div className="text-5xl mb-4">🗑️</div>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Are you sure you want to delete "<span className="font-medium text-gray-900 dark:text-white">{deletingNote?.title}</span>"? This action cannot be undone.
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
