const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const express = require('express');

// Models
const User = require('../models/User');
const Note = require('../models/Note');
const Bookmark = require('../models/Bookmark');

// Routes
const authRoutes = require('../routes/auth');
const notesRoutes = require('../routes/notes');
const bookmarksRoutes = require('../routes/bookmarks');
const errorHandler = require('../middleware/errorHandler');

let mongoServer;
let app;
let authToken;
let testUser;

// Setup Express app for testing
const setupApp = () => {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api/notes', notesRoutes);
    app.use('/api/bookmarks', bookmarksRoutes);
    app.use(errorHandler);
    return app;
};

// Connect to in-memory database before tests
beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Set JWT secret for tests
    process.env.JWT_SECRET = 'test-secret-key';
    process.env.JWT_EXPIRES_IN = '1h';

    app = setupApp();
});

// Clear database between tests
afterEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany();
    }
});

// Disconnect and stop server after all tests
afterAll(async () => {
    await mongoose.connection.close();
    await mongoServer.stop();
});

// Helper function to create a user and get token
const createUserAndLogin = async () => {
    const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
    };

    const registerRes = await request(app)
        .post('/api/auth/register')
        .send(userData);

    return {
        token: registerRes.body.data.token,
        user: registerRes.body.data
    };
};

// ==================== AUTH TESTS ====================
describe('Auth API', () => {
    describe('POST /api/auth/register', () => {
        it('should register a new user', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    username: 'testuser',
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toHaveProperty('token');
            expect(res.body.data.username).toBe('testuser');
            expect(res.body.data.email).toBe('test@example.com');
        });

        it('should not register with existing email', async () => {
            await request(app)
                .post('/api/auth/register')
                .send({
                    username: 'user1',
                    email: 'test@example.com',
                    password: 'password123'
                });

            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    username: 'user2',
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should validate required fields', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'test@example.com'
                });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });

    describe('POST /api/auth/login', () => {
        beforeEach(async () => {
            await request(app)
                .post('/api/auth/register')
                .send({
                    username: 'testuser',
                    email: 'test@example.com',
                    password: 'password123'
                });
        });

        it('should login with valid credentials', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toHaveProperty('token');
        });

        it('should not login with wrong password', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'wrongpassword'
                });

            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });
});

// ==================== NOTES TESTS ====================
describe('Notes API', () => {
    let token;

    beforeEach(async () => {
        const auth = await createUserAndLogin();
        token = auth.token;
    });

    describe('POST /api/notes', () => {
        it('should create a new note', async () => {
            const res = await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    title: 'Test Note',
                    content: 'This is test content',
                    tags: ['test', 'demo']
                });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.title).toBe('Test Note');
            expect(res.body.data.tags).toContain('test');
        });

        it('should require title', async () => {
            const res = await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    content: 'Content without title'
                });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should require authentication', async () => {
            const res = await request(app)
                .post('/api/notes')
                .send({
                    title: 'Test Note'
                });

            expect(res.status).toBe(401);
        });
    });

    describe('GET /api/notes', () => {
        beforeEach(async () => {
            await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Note 1', tags: ['work'] });

            await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Note 2', tags: ['personal'] });
        });

        it('should get all notes', async () => {
            const res = await request(app)
                .get('/api/notes')
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toHaveLength(2);
        });

        it('should filter by search query', async () => {
            const res = await request(app)
                .get('/api/notes?q=Note 1')
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toHaveLength(1);
            expect(res.body.data[0].title).toBe('Note 1');
        });

        it('should filter by tags', async () => {
            const res = await request(app)
                .get('/api/notes?tags=work')
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toHaveLength(1);
        });
    });

    describe('PUT /api/notes/:id', () => {
        let noteId;

        beforeEach(async () => {
            const createRes = await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Original Title' });

            noteId = createRes.body.data._id;
        });

        it('should update a note', async () => {
            const res = await request(app)
                .put(`/api/notes/${noteId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Updated Title' });

            expect(res.status).toBe(200);
            expect(res.body.data.title).toBe('Updated Title');
        });

        it('should toggle favorite', async () => {
            const res = await request(app)
                .put(`/api/notes/${noteId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ isFavorite: true });

            expect(res.status).toBe(200);
            expect(res.body.data.isFavorite).toBe(true);
        });
    });

    describe('DELETE /api/notes/:id', () => {
        it('should delete a note', async () => {
            const createRes = await request(app)
                .post('/api/notes')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'To Delete' });

            const noteId = createRes.body.data._id;

            const res = await request(app)
                .delete(`/api/notes/${noteId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);

            // Verify it's deleted
            const getRes = await request(app)
                .get(`/api/notes/${noteId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(getRes.status).toBe(404);
        });
    });
});

// ==================== BOOKMARKS TESTS ====================
describe('Bookmarks API', () => {
    let token;

    beforeEach(async () => {
        const auth = await createUserAndLogin();
        token = auth.token;
    });

    describe('POST /api/bookmarks', () => {
        it('should create a new bookmark', async () => {
            const res = await request(app)
                .post('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    title: 'Google',
                    url: 'https://google.com',
                    tags: ['search']
                });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.url).toBe('https://google.com');
        });

        it('should require URL', async () => {
            const res = await request(app)
                .post('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    title: 'No URL'
                });

            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/bookmarks', () => {
        beforeEach(async () => {
            await request(app)
                .post('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Site 1', url: 'https://site1.com', tags: ['dev'] });

            await request(app)
                .post('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'Site 2', url: 'https://site2.com', tags: ['news'] });
        });

        it('should get all bookmarks', async () => {
            const res = await request(app)
                .get('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toHaveLength(2);
        });

        it('should filter by tags', async () => {
            const res = await request(app)
                .get('/api/bookmarks?tags=dev')
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.data).toHaveLength(1);
        });
    });

    describe('DELETE /api/bookmarks/:id', () => {
        it('should delete a bookmark', async () => {
            const createRes = await request(app)
                .post('/api/bookmarks')
                .set('Authorization', `Bearer ${token}`)
                .send({ title: 'To Delete', url: 'https://delete.com' });

            const bookmarkId = createRes.body.data._id;

            const res = await request(app)
                .delete(`/api/bookmarks/${bookmarkId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });
    });
});

console.log('All tests loaded successfully!');
