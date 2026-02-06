const fs = require('fs').promises;
const path = require('path');

class JSONDatabase {
    constructor(dbPath) {
        this.dbPath = path.resolve(dbPath);
        this.data = null;
    }

    /**
     * Initialize and load the database
     */
    async initialize() {
        try {
            const fileContent = await fs.readFile(this.dbPath, 'utf-8');
            this.data = JSON.parse(fileContent);
            console.log(`✅ JSON Database loaded from: ${this.dbPath}`);
        } catch (error) {
            if (error.code === 'ENOENT') {
                // Create default database structure if file doesn't exist
                this.data = {
                    users: [],
                    notes: [],
                    bookmarks: [],
                    metadata: {
                        version: '1.0.0',
                        createdAt: new Date().toISOString(),
                        lastModified: new Date().toISOString()
                    }
                };
                await this.save();
                console.log(`✅ JSON Database created at: ${this.dbPath}`);
            } else {
                throw error;
            }
        }
    }

    /**
     * Save the current data to the JSON file
     */
    async save() {
        try {
            this.data.metadata.lastModified = new Date().toISOString();
            await fs.writeFile(this.dbPath, JSON.stringify(this.data, null, 2), 'utf-8');
        } catch (error) {
            console.error('Error saving JSON database:', error);
            throw error;
        }
    }

    /**
     * Get all items from a collection
     */
    async find(collection, query = {}) {
        if (!this.data[collection]) {
            throw new Error(`Collection '${collection}' does not exist`);
        }

        let results = this.data[collection];

        // Simple query filtering
        if (Object.keys(query).length > 0) {
            results = results.filter(item => {
                return Object.keys(query).every(key => {
                    if (typeof query[key] === 'object' && query[key].$regex) {
                        const regex = new RegExp(query[key].$regex, query[key].$options || '');
                        return regex.test(item[key]);
                    }
                    return item[key] === query[key];
                });
            });
        }

        return results;
    }

    /**
     * Find one item from a collection
     */
    async findOne(collection, query = {}) {
        const results = await this.find(collection, query);
        return results.length > 0 ? results[0] : null;
    }

    /**
     * Find item by ID
     */
    async findById(collection, id) {
        return await this.findOne(collection, { _id: id });
    }

    /**
     * Insert a new item into a collection
     */
    async insert(collection, data) {
        if (!this.data[collection]) {
            throw new Error(`Collection '${collection}' does not exist`);
        }

        const newItem = {
            _id: this.generateId(),
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.data[collection].push(newItem);
        await this.save();
        return newItem;
    }

    /**
     * Update an item in a collection
     */
    async update(collection, query, updateData) {
        if (!this.data[collection]) {
            throw new Error(`Collection '${collection}' does not exist`);
        }

        const items = await this.find(collection, query);

        if (items.length === 0) {
            return null;
        }

        const item = items[0];
        const index = this.data[collection].findIndex(i => i._id === item._id);

        if (index !== -1) {
            this.data[collection][index] = {
                ...this.data[collection][index],
                ...updateData,
                updatedAt: new Date().toISOString()
            };
            await this.save();
            return this.data[collection][index];
        }

        return null;
    }

    /**
     * Update item by ID
     */
    async updateById(collection, id, updateData) {
        return await this.update(collection, { _id: id }, updateData);
    }

    /**
     * Delete items from a collection
     */
    async delete(collection, query) {
        if (!this.data[collection]) {
            throw new Error(`Collection '${collection}' does not exist`);
        }

        const initialLength = this.data[collection].length;

        this.data[collection] = this.data[collection].filter(item => {
            return !Object.keys(query).every(key => item[key] === query[key]);
        });

        const deletedCount = initialLength - this.data[collection].length;

        if (deletedCount > 0) {
            await this.save();
        }

        return deletedCount;
    }

    /**
     * Delete item by ID
     */
    async deleteById(collection, id) {
        return await this.delete(collection, { _id: id });
    }

    /**
     * Generate a unique ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * Get database statistics
     */
    getStats() {
        return {
            users: this.data.users.length,
            notes: this.data.notes.length,
            bookmarks: this.data.bookmarks.length,
            metadata: this.data.metadata
        };
    }
}

module.exports = JSONDatabase;
