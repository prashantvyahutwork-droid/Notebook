const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { getDB } = require('../config/db');
const { protect } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);

// @desc    Get all notes for user
// @route   GET /api/notes
// @access  Private
router.get('/', async (req, res, next) => {
    try {
        const { q, tags, favorite } = req.query;
        const db = getDB();

        // Get all notes for the user
        let notes = await db.find('notes', { userId: req.user._id });

        // Search by text
        if (q) {
            const searchRegex = new RegExp(q, 'i');
            notes = notes.filter(note =>
                searchRegex.test(note.title) || searchRegex.test(note.content)
            );
        }

        // Filter by tags
        if (tags) {
            const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
            notes = notes.filter(note =>
                note.tags && note.tags.some(tag => tagArray.includes(tag.toLowerCase()))
            );
        }

        // Filter by favorite
        if (favorite === 'true') {
            notes = notes.filter(note => note.isFavorite === true);
        }

        // Sort by createdAt descending
        notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.status(200).json({
            success: true,
            count: notes.length,
            data: notes
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Get single note
// @route   GET /api/notes/:id
// @access  Private
router.get('/:id', async (req, res, next) => {
    try {
        const db = getDB();
        const note = await db.findById('notes', req.params.id);

        if (!note || note.userId !== req.user._id) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        res.status(200).json({
            success: true,
            data: note
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Create note
// @route   POST /api/notes
// @access  Private
router.post(
    '/',
    [
        body('title')
            .trim()
            .notEmpty()
            .withMessage('Title is required')
            .isLength({ max: 200 })
            .withMessage('Title cannot exceed 200 characters')
    ],
    async (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: errors.array()[0].msg
                });
            }

            const { title, content, tags, isFavorite } = req.body;
            const db = getDB();

            const note = await db.insert('notes', {
                title,
                content: content || '',
                tags: tags || [],
                isFavorite: isFavorite || false,
                userId: req.user._id
            });

            res.status(201).json({
                success: true,
                data: note
            });
        } catch (error) {
            next(error);
        }
    }
);

// @desc    Update note
// @route   PUT /api/notes/:id
// @access  Private
router.put(
    '/:id',
    [
        body('title')
            .optional()
            .trim()
            .notEmpty()
            .withMessage('Title cannot be empty')
            .isLength({ max: 200 })
            .withMessage('Title cannot exceed 200 characters')
    ],
    async (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: errors.array()[0].msg
                });
            }

            const db = getDB();
            let note = await db.findById('notes', req.params.id);

            if (!note || note.userId !== req.user._id) {
                return res.status(404).json({
                    success: false,
                    message: 'Note not found'
                });
            }

            const { title, content, tags, isFavorite } = req.body;

            const updateData = {
                title: title !== undefined ? title : note.title,
                content: content !== undefined ? content : note.content,
                tags: tags !== undefined ? tags : note.tags,
                isFavorite: isFavorite !== undefined ? isFavorite : note.isFavorite
            };

            note = await db.updateById('notes', req.params.id, updateData);

            res.status(200).json({
                success: true,
                data: note
            });
        } catch (error) {
            next(error);
        }
    }
);

// @desc    Delete note
// @route   DELETE /api/notes/:id
// @access  Private
router.delete('/:id', async (req, res, next) => {
    try {
        const db = getDB();
        const note = await db.findById('notes', req.params.id);

        if (!note || note.userId !== req.user._id) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        await db.deleteById('notes', req.params.id);

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Export all notes as JSON
// @route   GET /api/notes/export/json
// @access  Private
router.get('/export/json', async (req, res, next) => {
    try {
        const db = getDB();
        const notes = await db.find('notes', { userId: req.user._id });

        // Sort by createdAt descending
        notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        // Remove userId field for export
        const exportNotes = notes.map(({ userId, ...note }) => note);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=notes-export.json');

        res.status(200).json({
            exportedAt: new Date().toISOString(),
            count: exportNotes.length,
            notes: exportNotes
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
