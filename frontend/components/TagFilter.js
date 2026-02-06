'use client';

export default function TagFilter({ tags, selectedTags, onTagToggle, onClearAll }) {
    if (!tags || tags.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">Filter by tags:</span>
            {tags.map((tag) => (
                <button
                    key={tag}
                    onClick={() => onTagToggle(tag)}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${selectedTags.includes(tag)
                            ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-dark-100 dark:text-gray-400 dark:hover:bg-dark-200'
                        }`}
                >
                    {tag}
                </button>
            ))}
            {selectedTags.length > 0 && (
                <button
                    onClick={onClearAll}
                    className="px-3 py-1 text-sm text-red-500 hover:text-red-600 font-medium"
                >
                    Clear all
                </button>
            )}
        </div>
    );
}
