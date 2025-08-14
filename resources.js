// Resources Management JavaScript

class ResourceManager {
    constructor() {
        this.resources = [];
        this.currentFilter = 'allCategories';
        this.init();
    }

    init() {
        this.loadResources();
        this.setupEventListeners();
        this.renderResources();
        this.updateStatistics();
    }

    // Load resources from localStorage
    loadResources() {
        try {
            this.resources = JSON.parse(localStorage.getItem('taskhub_resources')) || [];
        } catch (error) {
            console.error('Error loading resources:', error);
            this.resources = [];
        }
    }

    // Save resources to localStorage
    saveResources() {
        try {
            localStorage.setItem('taskhub_resources', JSON.stringify(this.resources));
        } catch (error) {
            console.error('Error saving resources:', error);
            this.showNotification('Error saving resources', 'error');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Add resource button
        document.getElementById('saveResourceBtn').addEventListener('click', () => {
            this.addResource();
        });

        // Category filter buttons
        document.querySelectorAll('input[name="categoryFilter"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.currentFilter = e.target.id;
                this.renderResources();
            });
        });

        // Form submission
        document.getElementById('addResourceForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addResource();
        });

        // Modal events
        const addResourceModal = document.getElementById('addResourceModal');
        addResourceModal.addEventListener('hidden.bs.modal', () => {
            this.resetForm();
        });
    }

    // Add new resource
    addResource() {
        const title = document.getElementById('resourceTitle').value.trim();
        const description = document.getElementById('resourceDescription').value.trim();
        const url = document.getElementById('resourceUrl').value.trim();
        const contact = document.getElementById('resourceContact').value.trim();
        const category = document.getElementById('resourceCategory').value;
        const tags = document.getElementById('resourceTags').value.trim();

        if (!title) {
            this.showNotification('Please enter a resource title', 'warning');
            return;
        }

        if (!category) {
            this.showNotification('Please select a category', 'warning');
            return;
        }

        // Validate URL if provided
        if (url && !this.validateUrl(url)) {
            this.showNotification('Please enter a valid URL', 'warning');
            return;
        }

        const resource = {
            id: this.generateId(),
            title: title,
            description: description,
            url: url,
            contact: contact,
            category: category,
            tags: tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.resources.unshift(resource);
        this.saveResources();
        this.renderResources();
        this.updateStatistics();
        this.resetForm();

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addResourceModal'));
        modal.hide();

        this.showNotification('Resource added successfully!', 'success');
    }

    // Delete resource
    deleteResource(id) {
        if (confirm('Are you sure you want to delete this resource?')) {
            this.resources = this.resources.filter(r => r.id !== id);
            this.saveResources();
            this.renderResources();
            this.updateStatistics();
            this.showNotification('Resource deleted successfully!', 'success');
        }
    }

    // Edit resource
    editResource(id) {
        const resource = this.resources.find(r => r.id === id);
        if (resource) {
            // Populate form
            document.getElementById('resourceTitle').value = resource.title;
            document.getElementById('resourceDescription').value = resource.description;
            document.getElementById('resourceUrl').value = resource.url;
            document.getElementById('resourceContact').value = resource.contact;
            document.getElementById('resourceCategory').value = resource.category;
            document.getElementById('resourceTags').value = resource.tags.join(', ');

            // Change modal title and button
            document.querySelector('#addResourceModal .modal-title').innerHTML = '<i class="bi bi-pencil me-2"></i>Edit Resource';
            document.getElementById('saveResourceBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Update Resource';

            // Store resource ID for update
            document.getElementById('saveResourceBtn').dataset.resourceId = id;

            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('addResourceModal'));
            modal.show();
        }
    }

    // Update existing resource
    updateResource(id) {
        const title = document.getElementById('resourceTitle').value.trim();
        const description = document.getElementById('resourceDescription').value.trim();
        const url = document.getElementById('resourceUrl').value.trim();
        const contact = document.getElementById('resourceContact').value.trim();
        const category = document.getElementById('resourceCategory').value;
        const tags = document.getElementById('resourceTags').value.trim();

        if (!title) {
            this.showNotification('Please enter a resource title', 'warning');
            return;
        }

        if (!category) {
            this.showNotification('Please select a category', 'warning');
            return;
        }

        // Validate URL if provided
        if (url && !this.validateUrl(url)) {
            this.showNotification('Please enter a valid URL', 'warning');
            return;
        }

        const resourceIndex = this.resources.findIndex(r => r.id === id);
        if (resourceIndex !== -1) {
            this.resources[resourceIndex] = {
                ...this.resources[resourceIndex],
                title: title,
                description: description,
                url: url,
                contact: contact,
                category: category,
                tags: tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
                updatedAt: new Date().toISOString()
            };

            this.saveResources();
            this.renderResources();
            this.updateStatistics();
            this.resetForm();

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('addResourceModal'));
            modal.hide();

            this.showNotification('Resource updated successfully!', 'success');
        }
    }

    // Render resources based on current filter
    renderResources() {
        const resourcesList = document.getElementById('resourcesList');
        const emptyState = document.getElementById('emptyState');

        let filteredResources = this.resources;

        // Apply filter
        switch (this.currentFilter) {
            case 'work':
                filteredResources = this.resources.filter(resource => resource.category === 'work');
                break;
            case 'personal':
                filteredResources = this.resources.filter(resource => resource.category === 'personal');
                break;
            case 'emergency':
                filteredResources = this.resources.filter(resource => resource.category === 'emergency');
                break;
            default:
                filteredResources = this.resources;
        }

        if (filteredResources.length === 0) {
            resourcesList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        resourcesList.innerHTML = filteredResources.map(resource => this.createResourceCard(resource)).join('');
    }

    // Create resource card HTML
    createResourceCard(resource) {
        const categoryColor = this.getCategoryColor(resource.category);
        const categoryIcon = this.getCategoryIcon(resource.category);

        return `
            <div class="col-lg-6 col-xl-4 mb-3">
                <div class="card resource-card h-100">
                    <div class="card-body position-relative">
                        <span class="resource-category ${resource.category}">
                            <i class="bi bi-${categoryIcon} me-1"></i>
                            ${resource.category.charAt(0).toUpperCase() + resource.category.slice(1)}
                        </span>
                        
                        <h6 class="card-title mb-2">
                            ${this.sanitizeHtml(resource.title)}
                        </h6>
                        
                        ${resource.description ? `<p class="card-text text-muted small mb-3">${this.sanitizeHtml(resource.description)}</p>` : ''}
                        
                        <div class="resource-links mb-3">
                            ${resource.url ? `
                                <div class="mb-2">
                                    <a href="${resource.url}" target="_blank" class="btn btn-sm btn-outline-primary">
                                        <i class="bi bi-link-45deg me-1"></i>Visit Link
                                    </a>
                                </div>
                            ` : ''}
                            
                            ${resource.contact ? `
                                <div class="mb-2">
                                    <small class="text-muted">
                                        <i class="bi bi-person me-1"></i>
                                        ${this.sanitizeHtml(resource.contact)}
                                    </small>
                                </div>
                            ` : ''}
                        </div>
                        
                        ${resource.tags.length > 0 ? `
                            <div class="mb-3">
                                ${resource.tags.map(tag => `<span class="tag">${this.sanitizeHtml(tag)}</span>`).join('')}
                            </div>
                        ` : ''}
                        
                        <div class="d-flex justify-content-between align-items-center">
                            <small class="text-muted">
                                <i class="bi bi-clock me-1"></i>
                                ${this.getTimeAgo(resource.createdAt)}
                            </small>
                            
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-warning" 
                                        onclick="resourceManager.editResource('${resource.id}')"
                                        title="Edit resource">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-danger" 
                                        onclick="resourceManager.deleteResource('${resource.id}')"
                                        title="Delete resource">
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
        const totalResources = this.resources.length;
        const workResources = this.resources.filter(resource => resource.category === 'work').length;
        const personalResources = this.resources.filter(resource => resource.category === 'personal').length;
        const emergencyResources = this.resources.filter(resource => resource.category === 'emergency').length;

        document.getElementById('totalResources').textContent = totalResources;
        document.getElementById('workResources').textContent = workResources;
        document.getElementById('personalResources').textContent = personalResources;
        document.getElementById('emergencyResources').textContent = emergencyResources;
    }

    // Get category color
    getCategoryColor(category) {
        const colors = {
            'work': 'info',
            'personal': 'success',
            'emergency': 'danger'
        };
        return colors[category] || 'secondary';
    }

    // Get category icon
    getCategoryIcon(category) {
        const icons = {
            'work': 'briefcase',
            'personal': 'person',
            'emergency': 'exclamation-triangle'
        };
        return icons[category] || 'link';
    }

    // Reset form
    resetForm() {
        document.getElementById('addResourceForm').reset();
        document.querySelector('#addResourceModal .modal-title').innerHTML = '<i class="bi bi-plus-circle me-2"></i>Add New Resource';
        document.getElementById('saveResourceBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Resource';
        delete document.getElementById('saveResourceBtn').dataset.resourceId;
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

    sanitizeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    validateUrl(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    // Export resources
    exportResources() {
        try {
            const data = {
                resources: this.resources,
                exportDate: new Date().toISOString()
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `resources-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showNotification('Resources exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting resources:', error);
            this.showNotification('Error exporting resources', 'error');
        }
    }

    // Import resources
    importResources(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.resources && Array.isArray(data.resources)) {
                    this.resources = data.resources;
                    this.saveResources();
                    this.renderResources();
                    this.updateStatistics();
                    this.showNotification('Resources imported successfully!', 'success');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                console.error('Error importing resources:', error);
                this.showNotification('Error importing resources. Please check the file format.', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Clear all resources
    clearAllResources() {
        if (confirm('Are you sure you want to clear all resources? This action cannot be undone.')) {
            this.resources = [];
            this.saveResources();
            this.renderResources();
            this.updateStatistics();
            this.showNotification('All resources cleared successfully!', 'success');
        }
    }

    // Search resources
    searchResources(query) {
        if (!query) {
            this.renderResources();
            return;
        }

        const filteredResources = this.resources.filter(resource => {
            const searchText = query.toLowerCase();
            return resource.title.toLowerCase().includes(searchText) ||
                   resource.description.toLowerCase().includes(searchText) ||
                   resource.tags.some(tag => tag.toLowerCase().includes(searchText)) ||
                   resource.category.toLowerCase().includes(searchText);
        });

        const resourcesList = document.getElementById('resourcesList');
        const emptyState = document.getElementById('emptyState');

        if (filteredResources.length === 0) {
            resourcesList.innerHTML = '';
            emptyState.style.display = 'block';
            emptyState.innerHTML = `
                <i class="bi bi-search text-muted fs-1 mb-3"></i>
                <h4 class="text-muted">No resources found</h4>
                <p class="text-muted">Try adjusting your search terms.</p>
            `;
            return;
        }

        emptyState.style.display = 'none';
        resourcesList.innerHTML = filteredResources.map(resource => this.createResourceCard(resource)).join('');
    }
}

// Initialize resource manager when DOM is loaded
let resourceManager;
document.addEventListener('DOMContentLoaded', () => {
    resourceManager = new ResourceManager();
});

// Add keyboard shortcuts for resources page
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + N for new resource
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        const modal = new bootstrap.Modal(document.getElementById('addResourceModal'));
        modal.show();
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

// Add search functionality
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'form-control';
    searchInput.placeholder = 'Search resources...';
    searchInput.style.marginBottom = '1rem';
    
    searchInput.addEventListener('input', (e) => {
        resourceManager.searchResources(e.target.value);
    });

    const filterContainer = document.querySelector('.btn-group');
    if (filterContainer) {
        filterContainer.parentNode.insertBefore(searchInput, filterContainer);
    }
});
