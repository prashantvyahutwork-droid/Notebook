const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
            default: ''
        },
        url: {
            type: String,
            required: [true, 'URL is required'],
            trim: true,
            validate: {
                validator: function (v) {
                    return /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(v);
                },
                message: 'Please enter a valid URL'
            }
        },
        description: {
            type: String,
            trim: true,
            maxlength: [500, 'Description cannot exceed 500 characters'],
            default: ''
        },
        tags: [{
            type: String,
            trim: true,
            lowercase: true
        }],
        isFavorite: {
            type: Boolean,
            default: false
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Index for search functionality
bookmarkSchema.index({ title: 'text', description: 'text', url: 'text' });
bookmarkSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
