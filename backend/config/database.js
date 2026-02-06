require('dotenv').config();
const JSONDatabase = require('./jsonDatabase');

let db = null;

/**
 * Initialize database based on DATABASE_TYPE environment variable
 */
async function initializeDatabase() {
    const dbType = process.env.DATABASE_TYPE || 'json';

    try {
        if (dbType === 'json') {
            const dbPath = process.env.JSON_DATABASE_PATH || '../Database.json';
            db = new JSONDatabase(dbPath);
            await db.initialize();
            console.log('📦 Using JSON Database');
        } else if (dbType === 'sqlite') {
            // Keep existing SQLite implementation if needed
            const sqlite3 = require('sqlite3').verbose();
            const dbPath = process.env.DATABASE_PATH || './data/app.db';

            db = new sqlite3.Database(dbPath, (err) => {
                if (err) {
                    console.error('Error opening SQLite database:', err);
                    throw err;
                }
                console.log('📦 Using SQLite Database');
            });
        } else {
            throw new Error(`Unsupported DATABASE_TYPE: ${dbType}`);
        }

        return db;
    } catch (error) {
        console.error('Database initialization error:', error);
        throw error;
    }
}

/**
 * Get the database instance
 */
function getDatabase() {
    if (!db) {
        throw new Error('Database not initialized. Call initializeDatabase() first.');
    }
    return db;
}

module.exports = {
    initializeDatabase,
    getDatabase
};
