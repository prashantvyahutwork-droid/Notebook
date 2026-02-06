const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { getDB } = require('../config/db');
const { protect } = require('../middleware/auth');
const cheerio = require('cheerio');

// Apply auth middleware to all routes
router.use(protect);

// Helper function to fetch title from URL
const fetchTitleFromUrl = async (url) => {
    try {
        // Ensure URL has protocol
        let fetchUrl = url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            fetchUrl = 'https://' + url;
        }

        const response = await fetch(fetchUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) return null;

        const html = await response.text();
        const $ = cheerio.load(html);

        // Try different title sources
        let title = $('title').text().trim();
        if (!title) {
            title = $('meta[property="og:title"]').attr('content');
        }
        if (!title) {
            title = $('meta[name="title"]').attr('content');
        }

        return title ? title.substring(0, 200) : null;
    } catch (error) {
        console.log('Could not fetch title:', error.message);
        return null;
    }
};

// @desc    Get all bookmarks for user
// @route   GET /api/bookmarks
// @access  Private
router.get('/', async (req, res, next) => {
    try {
        const { q, tags, favorite } = req.query;
        const db = getDB();

        // Get all bookmarks for the user
        let bookmarks = await db.find('bookmarks', { userId: req.user._id });

        // Search by text
        if (q) {
            const searchRegex = new RegExp(q, 'i');
            bookmarks = bookmarks.filter(bookmark =>
                searchRegex.test(bookmark.title) ||
                searchRegex.test(bookmark.description) ||
                searchRegex.test(bookmark.url)
            );
        }

        // Filter by tags
        if (tags) {
            const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
            bookmarks = bookmarks.filter(bookmark =>
                bookmark.tags && bookmark.tags.some(tag => tagArray.includes(tag.toLowerCase()))
            );
        }

        // Filter by favorite
        if (favorite === 'true') {
            bookmarks = bookmarks.filter(bookmark => bookmark.isFavorite === true);
        }

        // Sort by createdAt descending
        bookmarks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.status(200).json({
            success: true,
            count: bookmarks.length,
            data: bookmarks
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Get single bookmark
// @route   GET /api/bookmarks/:id
// @access  Private
router.get('/:id', async (req, res, next) => {
    try {
        const db = getDB();
        const bookmark = await db.findById('bookmarks', req.params.id);

        if (!bookmark || bookmark.userId !== req.user._id) {
            return res.status(404).json({
                success: false,
                message: 'Bookmark not found'
            });
        }

        res.status(200).json({
            success: true,
            data: bookmark
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Create bookmark
// @route   POST /api/bookmarks
// @access  Private
router.post(
    '/',
    [
        body('url')
            .trim()
            .notEmpty()
            .withMessage('URL is required')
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

            let { title, url, description, tags, isFavorite } = req.body;
            const db = getDB();

            // Auto-fetch title if not provided
            if (!title || title.trim() === '') {
                const fetchedTitle = await fetchTitleFromUrl(url);
                title = fetchedTitle || url;
            }

            const bookmark = await db.insert('bookmarks', {
                title,
                url,
                description: description || '',
                tags: tags || [],
                isFavorite: isFavorite || false,
                userId: req.user._id
            });

            res.status(201).json({
                success: true,
                data: bookmark
            });
        } catch (error) {
            next(error);
        }
    }
);

// @desc    Update bookmark
// @route   PUT /api/bookmarks/:id
// @access  Private
router.put(
    '/:id',
    [
        body('url')
            .optional()
            .trim()
            .notEmpty()
            .withMessage('URL cannot be empty')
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
            let bookmark = await db.findById('bookmarks', req.params.id);

            if (!bookmark || bookmark.userId !== req.user._id) {
                return res.status(404).json({
                    success: false,
                    message: 'Bookmark not found'
                });
            }

            const { title, url, description, tags, isFavorite } = req.body;

            const updateData = {
                title: title !== undefined ? title : bookmark.title,
                url: url !== undefined ? url : bookmark.url,
                description: description !== undefined ? description : bookmark.description,
                tags: tags !== undefined ? tags : bookmark.tags,
                isFavorite: isFavorite !== undefined ? isFavorite : bookmark.isFavorite
            };

            bookmark = await db.updateById('bookmarks', req.params.id, updateData);

            res.status(200).json({
                success: true,
                data: bookmark
            });
        } catch (error) {
            next(error);
        }
    }
);

// @desc    Delete bookmark
// @route   DELETE /api/bookmarks/:id
// @access  Private
router.delete('/:id', async (req, res, next) => {
    try {
        const db = getDB();
        const bookmark = await db.findById('bookmarks', req.params.id);

        if (!bookmark || bookmark.userId !== req.user._id) {
            return res.status(404).json({
                success: false,
                message: 'Bookmark not found'
            });
        }

        await db.deleteById('bookmarks', req.params.id);

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (error) {
        next(error);
    }
});

// @desc    Export all bookmarks as JSON
// @route   GET /api/bookmarks/export/json
// @access  Private
router.get('/export/json', async (req, res, next) => {
    try {
        const db = getDB();
        const bookmarks = await db.find('bookmarks', { userId: req.user._id });

        // Sort by createdAt descending
        bookmarks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        // Remove userId field for export
        const exportBookmarks = bookmarks.map(({ userId, ...bookmark }) => bookmark);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=bookmarks-export.json');

        res.status(200).json({
            exportedAt: new Date().toISOString(),
            count: exportBookmarks.length,
            bookmarks: exportBookmarks
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
