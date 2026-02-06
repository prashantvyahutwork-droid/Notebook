require('dotenv').config();
const JSONDatabase = require('./jsonDatabase');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

let db = null;
let dbType = null;

/**
 * Initialize database based on DATABASE_TYPE environment variable
 */
const connectDB = async () => {
  dbType = process.env.DATABASE_TYPE || 'json';

  try {
    if (dbType === 'json') {
      // Initialize JSON Database
      const dbPath = process.env.JSON_DATABASE_PATH || '../Database.json';
      const resolvedPath = path.resolve(__dirname, dbPath);

      db = new JSONDatabase(resolvedPath);
      await db.initialize();

      console.log('✅ JSON Database Connected');
      console.log(`📁 Database Path: ${resolvedPath}`);

    } else if (dbType === 'sqlite') {
      // Initialize SQLite Database
      const dbPath = path.resolve(__dirname, process.env.DATABASE_PATH || '../data/app.db');

      // Ensure data directory exists
      const dataDir = path.dirname(dbPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      // Create SQLite connection
      db = await new Promise((resolve, reject) => {
        const sqliteDb = new sqlite3.Database(dbPath, (err) => {
          if (err) {
            reject(err);
          } else {
            console.log('✅ SQLite Database Connected');
            console.log(`📁 Database Path: ${dbPath}`);
            resolve(sqliteDb);
          }
        });
      });

      // Enable foreign keys
      db.run('PRAGMA foreign_keys = ON');

      // Create tables
      await new Promise((resolve, reject) => {
        db.serialize(() => {
          // Users table
          db.run(`
            CREATE TABLE IF NOT EXISTS users (
              id TEXT PRIMARY KEY,
              username TEXT UNIQUE NOT NULL,
              email TEXT UNIQUE NOT NULL,
              password TEXT NOT NULL,
              createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
              updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
            )
          `);

          // Notes table
          db.run(`
            CREATE TABLE IF NOT EXISTS notes (
              id TEXT PRIMARY KEY,
              userId TEXT NOT NULL,
              title TEXT NOT NULL,
              content TEXT,
              tags TEXT,
              isFavorite BOOLEAN DEFAULT 0,
              createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
              updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            )
          `);

          // Bookmarks table
          db.run(`
            CREATE TABLE IF NOT EXISTS bookmarks (
              id TEXT PRIMARY KEY,
              userId TEXT NOT NULL,
              title TEXT NOT NULL,
              url TEXT NOT NULL,
              description TEXT,
              tags TEXT,
              favicon TEXT,
              createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
              updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            )
          `, (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });

    } else {
      throw new Error(`Unsupported DATABASE_TYPE: ${dbType}. Use 'json' or 'sqlite'`);
    }

    return db;
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
    process.exit(1);
  }
};

/**
 * Get the database instance
 */
const getDB = () => {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
};

/**
 * Get the database type
 */
const getDBType = () => {
  return dbType;
};

/**
 * Disconnect database
 */
const disconnectDB = async () => {
  if (!db) return;

  try {
    if (dbType === 'sqlite') {
      return new Promise((resolve, reject) => {
        db.close((err) => {
          if (err) reject(err);
          else {
            console.log('SQLite Database Disconnected');
            resolve();
          }
        });
      });
    } else if (dbType === 'json') {
      // JSON database auto-saves, just clear reference
      console.log('JSON Database Disconnected');
      db = null;
    }
  } catch (error) {
    console.error('Error disconnecting database:', error);
  }
};

module.exports = {
  db: getDB, // Export as function for lazy access
  connectDB,
  disconnectDB,
  getDB,
  getDBType
};
