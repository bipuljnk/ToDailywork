// Notes Management JavaScript

class NotesManager {
    constructor() {
        this.notes = [];
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.loadNotes();
        this.setupEventListeners();
        this.renderNotes();
        this.updateStatistics();
    }

    // Load notes from localStorage
    loadNotes() {
        try {
            this.notes = JSON.parse(localStorage.getItem('taskhub_notes')) || [];
        } catch (error) {
            console.error('Error loading notes:', error);
            this.notes = [];
        }
    }

    // Save notes to localStorage
    saveNotes() {
        try {
            localStorage.setItem('taskhub_notes', JSON.stringify(this.notes));
        } catch (error) {
            console.error('Error saving notes:', error);
            this.showNotification('Error saving notes', 'error');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Add note button
        document.getElementById('saveNoteBtn').addEventListener('click', () => {
            this.addNote();
        });

        // Search input
        document.getElementById('searchNotes').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.renderNotes();
        });

        // Sort dropdown
        document.getElementById('sortNotes').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.renderNotes();
        });

        // Form submission
        document.getElementById('addNoteForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addNote();
        });

        // Modal events
        const addNoteModal = document.getElementById('addNoteModal');
        addNoteModal.addEventListener('hidden.bs.modal', () => {
            this.resetForm();
        });

        // View note modal events
        const viewNoteModal = document.getElementById('viewNoteModal');
        viewNoteModal.addEventListener('hidden.bs.modal', () => {
            this.resetViewModal();
        });

        // Edit note button
        document.getElementById('editNoteBtn').addEventListener('click', () => {
            this.editCurrentNote();
        });

        // Delete note button
        document.getElementById('deleteNoteBtn').addEventListener('click', () => {
            this.deleteCurrentNote();
        });
    }

    // Add new note
    addNote() {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const category = document.getElementById('noteCategory').value;
        const shared = document.getElementById('noteShared').checked;
        const tags = document.getElementById('noteTags').value.trim();

        if (!title) {
            this.showNotification('Please enter a note title', 'warning');
            return;
        }

        const note = {
            id: this.generateId(),
            title: title,
            content: content,
            category: category,
            shared: shared,
            tags: tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.notes.unshift(note);
        this.saveNotes();
        this.renderNotes();
        this.updateStatistics();
        this.resetForm();

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addNoteModal'));
        modal.hide();

        this.showNotification('Note created successfully!', 'success');
    }

    // View note
    viewNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (note) {
            // Store current note ID
            document.getElementById('viewNoteModal').dataset.noteId = id;

            // Populate view modal
            document.getElementById('viewNoteTitleText').textContent = note.title;
            document.getElementById('viewNoteContent').innerHTML = this.formatContent(note.content);
            document.getElementById('viewNoteCategory').textContent = note.category.charAt(0).toUpperCase() + note.category.slice(1);
            document.getElementById('viewNoteCreated').textContent = this.formatDateTime(note.createdAt);
            document.getElementById('viewNoteUpdated').textContent = this.formatDateTime(note.updatedAt);

            // Show tags if any
            const tagsContainer = document.getElementById('viewNoteTagsContainer');
            const tagsElement = document.getElementById('viewNoteTags');
            if (note.tags.length > 0) {
                tagsElement.innerHTML = note.tags.map(tag => `<span class="tag">${this.sanitizeHtml(tag)}</span>`).join('');
                tagsContainer.style.display = 'block';
            } else {
                tagsContainer.style.display = 'none';
            }

            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('viewNoteModal'));
            modal.show();
        }
    }

    // Edit note
    editNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (note) {
            // Populate form
            document.getElementById('noteTitle').value = note.title;
            document.getElementById('noteContent').value = note.content;
            document.getElementById('noteCategory').value = note.category;
            document.getElementById('noteShared').checked = note.shared;
            document.getElementById('noteTags').value = note.tags.join(', ');

            // Change modal title and button
            document.querySelector('#addNoteModal .modal-title').innerHTML = '<i class="bi bi-pencil me-2"></i>Edit Note';
            document.getElementById('saveNoteBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Update Note';

            // Store note ID for update
            document.getElementById('saveNoteBtn').dataset.noteId = id;

            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('addNoteModal'));
            modal.show();
        }
    }

    // Edit current note from view modal
    editCurrentNote() {
        const noteId = document.getElementById('viewNoteModal').dataset.noteId;
        if (noteId) {
            // Close view modal
            const viewModal = bootstrap.Modal.getInstance(document.getElementById('viewNoteModal'));
            viewModal.hide();

            // Open edit modal
            setTimeout(() => {
                this.editNote(noteId);
            }, 300);
        }
    }

    // Update existing note
    updateNote(id) {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const category = document.getElementById('noteCategory').value;
        const shared = document.getElementById('noteShared').checked;
        const tags = document.getElementById('noteTags').value.trim();

        if (!title) {
            this.showNotification('Please enter a note title', 'warning');
            return;
        }

        const noteIndex = this.notes.findIndex(n => n.id === id);
        if (noteIndex !== -1) {
            this.notes[noteIndex] = {
                ...this.notes[noteIndex],
                title: title,
                content: content,
                category: category,
                shared: shared,
                tags: tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
                updatedAt: new Date().toISOString()
            };

            this.saveNotes();
            this.renderNotes();
            this.updateStatistics();
            this.resetForm();

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('addNoteModal'));
            modal.hide();

            this.showNotification('Note updated successfully!', 'success');
        }
    }

    // Delete note
    deleteNote(id) {
        if (confirm('Are you sure you want to delete this note?')) {
            this.notes = this.notes.filter(n => n.id !== id);
            this.saveNotes();
            this.renderNotes();
            this.updateStatistics();
            this.showNotification('Note deleted successfully!', 'success');
        }
    }

    // Delete current note from view modal
    deleteCurrentNote() {
        const noteId = document.getElementById('viewNoteModal').dataset.noteId;
        if (noteId) {
            // Close view modal
            const viewModal = bootstrap.Modal.getInstance(document.getElementById('viewNoteModal'));
            viewModal.hide();

            // Delete note
            setTimeout(() => {
                this.deleteNote(noteId);
            }, 300);
        }
    }

    // Render notes based on current filter, sort, and search
    renderNotes() {
        const notesList = document.getElementById('notesList');
        const emptyState = document.getElementById('emptyState');

        let filteredNotes = this.notes;

        // Apply search filter
        if (this.searchQuery) {
            const searchText = this.searchQuery.toLowerCase();
            filteredNotes = filteredNotes.filter(note => {
                return note.title.toLowerCase().includes(searchText) ||
                       note.content.toLowerCase().includes(searchText) ||
                       note.tags.some(tag => tag.toLowerCase().includes(searchText)) ||
                       note.category.toLowerCase().includes(searchText);
            });
        }

        // Apply sorting
        filteredNotes.sort((a, b) => {
            switch (this.currentSort) {
                case 'oldest':
                    return new Date(a.createdAt) - new Date(b.createdAt);
                case 'title':
                    return a.title.localeCompare(b.title);
                case 'updated':
                    return new Date(b.updatedAt) - new Date(a.updatedAt);
                case 'newest':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });

        if (filteredNotes.length === 0) {
            notesList.innerHTML = '';
            emptyState.style.display = 'block';
            
            if (this.searchQuery) {
                emptyState.innerHTML = `
                    <i class="bi bi-search text-muted fs-1 mb-3"></i>
                    <h4 class="text-muted">No notes found</h4>
                    <p class="text-muted">Try adjusting your search terms.</p>
                `;
            }
            return;
        }

        emptyState.style.display = 'none';
        notesList.innerHTML = filteredNotes.map(note => this.createNoteCard(note)).join('');
    }

    // Create note card HTML
    createNoteCard(note) {
        const categoryColor = this.getCategoryColor(note.category);
        const categoryIcon = this.getCategoryIcon(note.category);
        const preview = this.truncateText(note.content, 150);

        return `
            <div class="col-lg-6 col-xl-4 mb-3">
                <div class="card note-card h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title mb-0">
                                ${this.sanitizeHtml(note.title)}
                            </h6>
                            <div class="dropdown">
                                <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                                    <i class="bi bi-three-dots-vertical"></i>
                                </button>
                                <ul class="dropdown-menu">
                                    <li><a class="dropdown-item" href="#" onclick="notesManager.viewNote('${note.id}')">
                                        <i class="bi bi-eye me-2"></i>View
                                    </a></li>
                                    <li><a class="dropdown-item" href="#" onclick="notesManager.editNote('${note.id}')">
                                        <i class="bi bi-pencil me-2"></i>Edit
                                    </a></li>
                                    <li><hr class="dropdown-divider"></li>
                                    <li><a class="dropdown-item text-danger" href="#" onclick="notesManager.deleteNote('${note.id}')">
                                        <i class="bi bi-trash me-2"></i>Delete
                                    </a></li>
                                </ul>
                            </div>
                        </div>
                        
                        <div class="note-preview mb-3">
                            <p class="card-text text-muted small">${this.sanitizeHtml(preview)}</p>
                        </div>
                        
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge bg-${categoryColor}">
                                <i class="bi bi-${categoryIcon} me-1"></i>
                                ${note.category.charAt(0).toUpperCase() + note.category.slice(1)}
                            </span>
                            ${note.shared ? '<span class="badge bg-success"><i class="bi bi-share me-1"></i>Shared</span>' : ''}
                        </div>
                        
                        ${note.tags.length > 0 ? `
                            <div class="mb-3">
                                ${note.tags.map(tag => `<span class="tag">${this.sanitizeHtml(tag)}</span>`).join('')}
                            </div>
                        ` : ''}
                        
                        <div class="d-flex justify-content-between align-items-center">
                            <small class="text-muted">
                                <i class="bi bi-clock me-1"></i>
                                ${this.getTimeAgo(note.updatedAt)}
                            </small>
                            
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-info" 
                                        onclick="notesManager.viewNote('${note.id}')"
                                        title="View note">
                                    <i class="bi bi-eye"></i>
                                </button>
                                <button class="btn btn-warning" 
                                        onclick="notesManager.editNote('${note.id}')"
                                        title="Edit note">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-danger" 
                                        onclick="notesManager.deleteNote('${note.id}')"
                                        title="Delete note">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Update statistics
    updateStatistics() {
        const totalNotes = this.notes.length;
        const sharedNotes = this.notes.filter(note => note.shared).length;
        const recentNotes = this.notes.filter(note => {
            const noteDate = new Date(note.createdAt);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return noteDate >= weekAgo;
        }).length;

        document.getElementById('totalNotes').textContent = totalNotes;
        document.getElementById('sharedNotes').textContent = sharedNotes;
        document.getElementById('recentNotes').textContent = recentNotes;
    }

    // Get category color
    getCategoryColor(category) {
        const colors = {
            'personal': 'primary',
            'work': 'info',
            'ideas': 'warning',
            'meetings': 'success',
            'other': 'secondary'
        };
        return colors[category] || 'secondary';
    }

    // Get category icon
    getCategoryIcon(category) {
        const icons = {
            'personal': 'person',
            'work': 'briefcase',
            'ideas': 'lightbulb',
            'meetings': 'people',
            'other': 'file-text'
        };
        return icons[category] || 'file-text';
    }

    // Reset form
    resetForm() {
        document.getElementById('addNoteForm').reset();
        document.querySelector('#addNoteModal .modal-title').innerHTML = '<i class="bi bi-plus-circle me-2"></i>Add New Note';
        document.getElementById('saveNoteBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Note';
        delete document.getElementById('saveNoteBtn').dataset.noteId;
    }

    // Reset view modal
    resetViewModal() {
        delete document.getElementById('viewNoteModal').dataset.noteId;
    }

    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = 'top: 80px; right: 20px; z-index: 9999; min-width: 300px;';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    // Utility functions
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    getTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 60) {
            return 'Just now';
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else {
            const days = Math.floor(diffInSeconds / 86400);
            return `${days} day${days > 1 ? 's' : ''} ago`;
        }
    }

    formatDateTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    sanitizeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) return text;
        return text.substr(0, maxLength) + '...';
    }

    formatContent(content) {
        // Convert line breaks to <br> tags
        return content.replace(/\n/g, '<br>');
    }

    // Export notes
    exportNotes() {
        try {
            const data = {
                notes: this.notes,
                exportDate: new Date().toISOString()
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `notes-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showNotification('Notes exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting notes:', error);
            this.showNotification('Error exporting notes', 'error');
        }
    }

    // Import notes
    importNotes(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.notes && Array.isArray(data.notes)) {
                    this.notes = data.notes;
                    this.saveNotes();
                    this.renderNotes();
                    this.updateStatistics();
                    this.showNotification('Notes imported successfully!', 'success');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                console.error('Error importing notes:', error);
                this.showNotification('Error importing notes. Please check the file format.', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Clear all notes
    clearAllNotes() {
        if (confirm('Are you sure you want to clear all notes? This action cannot be undone.')) {
            this.notes = [];
            this.saveNotes();
            this.renderNotes();
            this.updateStatistics();
            this.showNotification('All notes cleared successfully!', 'success');
        }
    }

    // Auto-save functionality
    setupAutoSave() {
        const contentTextarea = document.getElementById('noteContent');
        if (contentTextarea) {
            let autoSaveTimer;
            contentTextarea.addEventListener('input', () => {
                clearTimeout(autoSaveTimer);
                autoSaveTimer = setTimeout(() => {
                    // Auto-save draft functionality could be implemented here
                    console.log('Auto-save triggered');
                }, 2000);
            });
        }
    }
}

// Initialize notes manager when DOM is loaded
let notesManager;
document.addEventListener('DOMContentLoaded', () => {
    notesManager = new NotesManager();
});

// Add keyboard shortcuts for notes page
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + N for new note
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        const modal = new bootstrap.Modal(document.getElementById('addNoteModal'));
        modal.show();
    }
    
    // Ctrl/Cmd + F for search
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        document.getElementById('searchNotes').focus();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        const modals = document.querySelectorAll('.modal.show');
        modals.forEach(modal => {
            const modalInstance = bootstrap.Modal.getInstance(modal);
            if (modalInstance) {
                modalInstance.hide();
            }
        });
    }
});

// Add rich text editor functionality
document.addEventListener('DOMContentLoaded', () => {
    const contentTextarea = document.getElementById('noteContent');
    if (contentTextarea) {
        // Add placeholder text
        contentTextarea.placeholder = 'Write your note here...\n\nYou can use:\n- Bullet points\n- Numbered lists\n- Basic formatting';
        
        // Add auto-resize functionality
        contentTextarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 300) + 'px';
        });
    }
});
