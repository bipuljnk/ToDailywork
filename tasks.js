// Tasks Management JavaScript

class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.loadTasks();
        this.setupEventListeners();
        this.renderTasks();
        this.updateStatistics();
        this.initNotificationSystem();
    }

    // Load tasks from localStorage
    loadTasks() {
        try {
            this.tasks = JSON.parse(localStorage.getItem('taskhub_tasks')) || [];
        } catch (error) {
            console.error('Error loading tasks:', error);
            this.tasks = [];
        }
    }

    // Save tasks to localStorage
    saveTasks() {
        try {
            localStorage.setItem('taskhub_tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            this.showNotification('Error saving tasks', 'error');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Add/Update task button
        document.getElementById('saveTaskBtn').addEventListener('click', () => {
            const taskId = document.getElementById('saveTaskBtn').dataset.taskId;
            if (taskId) {
                this.updateTask(taskId);
            } else {
                this.addTask();
            }
        });

        // Filter buttons
        document.querySelectorAll('input[name="filter"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.currentFilter = e.target.id;
                this.renderTasks();
            });
        });

        // Form submission
        document.getElementById('addTaskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Modal events
        const addTaskModal = document.getElementById('addTaskModal');
        addTaskModal.addEventListener('hidden.bs.modal', () => {
            this.resetForm();
        });

        // Set default due date to today
        document.getElementById('taskDueDate').valueAsDate = new Date();
    }

    // Add new task
    addTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;
        const dueTime = document.getElementById('taskDueTime').value;
        const priority = document.getElementById('taskPriority').value;
        const notificationEnabled = document.getElementById('taskNotification').checked;

        if (!title) {
            this.showNotification('Please enter a task title', 'warning');
            return;
        }

        // Combine date and time
        let dueDateTime = null;
        if (dueDate && dueTime) {
            dueDateTime = new Date(`${dueDate}T${dueTime}`).toISOString();
        } else if (dueDate) {
            dueDateTime = new Date(`${dueDate}T23:59`).toISOString();
        }

        const task = {
            id: this.generateId(),
            title: title,
            description: description,
            dueDate: dueDate,
            dueTime: dueTime,
            dueDateTime: dueDateTime,
            priority: priority,
            notificationEnabled: notificationEnabled,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStatistics();
        this.resetForm();

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('addTaskModal'));
        modal.hide();

        this.showNotification('Task added successfully!', 'success');

        // Start notification timer if enabled and due date/time is set
        if (notificationEnabled && dueDateTime) {
            this.scheduleNotification(task);
        }
    }

    // Toggle task completion
    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.updatedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            
            const status = task.completed ? 'completed' : 'marked as pending';
            this.showNotification(`Task ${status}!`, 'success');
        }
    }

    // Delete task
    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('Task deleted successfully!', 'success');
        }
    }

    // Edit task
    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            // Populate form
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description;
            document.getElementById('taskDueDate').value = task.dueDate;
            document.getElementById('taskDueTime').value = task.dueTime || '';
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskNotification').checked = task.notificationEnabled !== false;

            // Change modal title and button
            document.querySelector('#addTaskModal .modal-title').innerHTML = '<i class="bi bi-pencil me-2"></i>Edit Task';
            document.getElementById('saveTaskBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Update Task';

            // Store task ID for update
            document.getElementById('saveTaskBtn').dataset.taskId = id;

            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('addTaskModal'));
            modal.show();
        }
    }

    // Update existing task
    updateTask(id) {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;
        const dueTime = document.getElementById('taskDueTime').value;
        const priority = document.getElementById('taskPriority').value;
        const notificationEnabled = document.getElementById('taskNotification').checked;

        if (!title) {
            this.showNotification('Please enter a task title', 'warning');
            return;
        }

        // Combine date and time
        let dueDateTime = null;
        if (dueDate && dueTime) {
            dueDateTime = new Date(`${dueDate}T${dueTime}`).toISOString();
        } else if (dueDate) {
            dueDateTime = new Date(`${dueDate}T23:59`).toISOString();
        }

        const taskIndex = this.tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = {
                ...this.tasks[taskIndex],
                title: title,
                description: description,
                dueDate: dueDate,
                dueTime: dueTime,
                dueDateTime: dueDateTime,
                priority: priority,
                notificationEnabled: notificationEnabled,
                updatedAt: new Date().toISOString()
            };

            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.resetForm();

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('addTaskModal'));
            modal.hide();

            this.showNotification('Task updated successfully!', 'success');

            // Reschedule notification if enabled and due date/time is set
            if (notificationEnabled && dueDateTime) {
                this.scheduleNotification(this.tasks[taskIndex]);
            }
        }
    }

    // Render tasks based on current filter
    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');

        let filteredTasks = this.tasks;

        // Apply filter
        switch (this.currentFilter) {
            case 'pending':
                filteredTasks = this.tasks.filter(task => !task.completed);
                break;
            case 'completed':
                filteredTasks = this.tasks.filter(task => task.completed);
                break;
            case 'overdue':
                filteredTasks = this.tasks.filter(task => this.isOverdue(task) && !task.completed);
                break;
            default:
                filteredTasks = this.tasks;
        }

        if (filteredTasks.length === 0) {
            tasksList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        tasksList.innerHTML = filteredTasks.map(task => this.createTaskCard(task)).join('');
    }

    // Create task card HTML
    createTaskCard(task) {
        const isOverdue = this.isOverdue(task);
        const isCompleted = task.completed;
        const priorityClass = this.getPriorityClass(task.priority);
        const statusClass = isCompleted ? 'completed' : (isOverdue ? 'overdue' : '');
        const priorityColor = this.getPriorityColor(task.priority);

        return `
            <div class="col-lg-6 col-xl-4 mb-3">
                <div class="card task-card ${statusClass} ${priorityClass} h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h6 class="card-title mb-0 ${isCompleted ? 'text-decoration-line-through' : ''}">
                                ${this.sanitizeHtml(task.title)}
                            </h6>
                            <div class="dropdown">
                                <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="dropdown">
                                    <i class="bi bi-three-dots-vertical"></i>
                                </button>
                                <ul class="dropdown-menu">
                                    <li><a class="dropdown-item" href="#" onclick="taskManager.editTask('${task.id}')">
                                        <i class="bi bi-pencil me-2"></i>Edit
                                    </a></li>
                                    <li><a class="dropdown-item" href="#" onclick="taskManager.toggleTask('${task.id}')">
                                        <i class="bi bi-${isCompleted ? 'arrow-clockwise' : 'check-circle'} me-2"></i>
                                        ${isCompleted ? 'Mark Pending' : 'Mark Complete'}
                                    </a></li>
                                    <li><hr class="dropdown-divider"></li>
                                    <li><a class="dropdown-item text-danger" href="#" onclick="taskManager.deleteTask('${task.id}')">
                                        <i class="bi bi-trash me-2"></i>Delete
                                    </a></li>
                                </ul>
                            </div>
                        </div>
                        
                        ${task.description ? `<p class="card-text text-muted small mb-2">${this.sanitizeHtml(task.description)}</p>` : ''}
                        
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="d-flex gap-2">
                                <span class="priority-badge priority-${task.priority}">
                                    ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                                </span>
                                ${isOverdue && !isCompleted ? '<span class="status-badge status-overdue">Overdue</span>' : ''}
                                ${isCompleted ? '<span class="status-badge status-completed">Completed</span>' : ''}
                            </div>
                            
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-${isCompleted ? 'secondary' : 'success'}" 
                                        onclick="taskManager.toggleTask('${task.id}')"
                                        title="${isCompleted ? 'Mark as pending' : 'Mark as complete'}">
                                    <i class="bi bi-${isCompleted ? 'arrow-clockwise' : 'check-circle'}"></i>
                                </button>
                                <button class="btn btn-warning" 
                                        onclick="taskManager.editTask('${task.id}')"
                                        title="Edit task">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-danger" 
                                        onclick="taskManager.deleteTask('${task.id}')"
                                        title="Delete task">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                        
                        ${task.dueDate ? `
                            <div class="mt-2">
                                <small class="text-muted">
                                    <i class="bi bi-calendar me-1"></i>
                                    Due: ${this.formatDate(task.dueDate)}
                                    ${task.dueTime ? ` at ${task.dueTime}` : ''}
                                    ${isOverdue && !isCompleted ? ' <span class="text-danger">(Overdue)</span>' : ''}
                                </small>
                            </div>
                        ` : ''}
                        
                        <div class="mt-2">
                            <small class="text-muted">
                                <i class="bi bi-clock me-1"></i>
                                Created: ${this.getTimeAgo(task.createdAt)}
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Update statistics
    updateStatistics() {
        const totalTasks = this.tasks.length;
        const pendingTasks = this.tasks.filter(task => !task.completed).length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const overdueTasks = this.tasks.filter(task => this.isOverdue(task) && !task.completed).length;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('overdueTasks').textContent = overdueTasks;
    }

    // Check if task is overdue
    isOverdue(task) {
        if (!task.dueDate || task.completed) return false;
        
        if (task.dueDateTime) {
            // If we have a specific date and time, use that
            const dueDateTime = new Date(task.dueDateTime);
            const now = new Date();
            return dueDateTime < now;
        } else {
            // If only date is set, compare dates only
            const dueDate = new Date(task.dueDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return dueDate < today;
        }
    }

    // Get priority class
    getPriorityClass(priority) {
        const classes = {
            'low': 'low-priority',
            'medium': 'medium-priority',
            'high': 'high-priority',
            'urgent': 'urgent-priority'
        };
        return classes[priority] || '';
    }

    // Get priority color
    getPriorityColor(priority) {
        const colors = {
            'low': 'success',
            'medium': 'warning',
            'high': 'danger',
            'urgent': 'danger'
        };
        return colors[priority] || 'secondary';
    }

    // Reset form
    resetForm() {
        document.getElementById('addTaskForm').reset();
        document.getElementById('taskDueDate').valueAsDate = new Date();
        document.getElementById('taskDueTime').value = '';
        document.getElementById('taskNotification').checked = true;
        document.querySelector('#addTaskModal .modal-title').innerHTML = '<i class="bi bi-plus-circle me-2"></i>Add New Task';
        document.getElementById('saveTaskBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Save Task';
        delete document.getElementById('saveTaskBtn').dataset.taskId;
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

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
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

    // Export tasks
    exportTasks() {
        try {
            const data = {
                tasks: this.tasks,
                exportDate: new Date().toISOString()
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `tasks-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showNotification('Tasks exported successfully!', 'success');
        } catch (error) {
            console.error('Error exporting tasks:', error);
            this.showNotification('Error exporting tasks', 'error');
        }
    }

    // Import tasks
    importTasks(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.tasks && Array.isArray(data.tasks)) {
                    this.tasks = data.tasks;
                    this.saveTasks();
                    this.renderTasks();
                    this.updateStatistics();
                    this.showNotification('Tasks imported successfully!', 'success');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                console.error('Error importing tasks:', error);
                this.showNotification('Error importing tasks. Please check the file format.', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Clear completed tasks
    clearCompletedTasks() {
        if (confirm('Are you sure you want to clear all completed tasks?')) {
            this.tasks = this.tasks.filter(task => !task.completed);
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('Completed tasks cleared successfully!', 'success');
        }
    }

    // Clear all tasks
    clearAllTasks() {
        if (confirm('Are you sure you want to clear all tasks? This action cannot be undone.')) {
            this.tasks = [];
            this.saveTasks();
            this.renderTasks();
            this.updateStatistics();
            this.showNotification('All tasks cleared successfully!', 'success');
        }
    }

    // Schedule notification for a task
    scheduleNotification(task) {
        if (!task.dueDateTime || !task.notificationEnabled) {
            return;
        }

        const dueTime = new Date(task.dueDateTime);
        const notificationTime = new Date(dueTime.getTime() - (2 * 60 * 1000)); // 2 minutes before
        const now = new Date();

        // If notification time has already passed, don't schedule
        if (notificationTime <= now) {
            return;
        }

        const timeUntilNotification = notificationTime.getTime() - now.getTime();

        // Clear any existing timer for this task
        if (task.notificationTimer) {
            clearTimeout(task.notificationTimer);
        }

        // Schedule the notification
        task.notificationTimer = setTimeout(() => {
            this.showTaskNotification(task);
        }, timeUntilNotification);

        console.log(`Notification scheduled for task "${task.title}" at ${notificationTime.toLocaleString()}`);
    }

    // Show task notification with voice
    showTaskNotification(task) {
        // Create and show the notification modal
        const modal = new bootstrap.Modal(document.getElementById('notificationModal'));
        
        // Update modal content
        document.getElementById('notificationTaskTitle').textContent = task.title;
        const dueDateTime = new Date(task.dueDateTime);
        document.getElementById('notificationTaskDue').textContent = dueDateTime.toLocaleString();
        
        // Show the modal
        modal.show();

        // Play voice notification if supported
        this.playVoiceNotification(task.title);

        // Request notification permission and show browser notification
        this.showBrowserNotification(task);
    }

    // Play voice notification
    playVoiceNotification(taskTitle) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance();
            utterance.text = `Reminder: Your task "${taskTitle}" is due in 2 minutes!`;
            utterance.rate = 0.9;
            utterance.pitch = 1.1;
            utterance.volume = 0.8;
            
            // Try to use a female voice if available
            const voices = speechSynthesis.getVoices();
            const femaleVoice = voices.find(voice => voice.name.includes('female') || voice.name.includes('Samantha'));
            if (femaleVoice) {
                utterance.voice = femaleVoice;
            }
            
            speechSynthesis.speak(utterance);
        }
    }

    // Show browser notification
    showBrowserNotification(task) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('TaskHub Reminder', {
                body: `Your task "${task.title}" is due in 2 minutes!`,
                icon: '/favicon.ico',
                tag: `task-${task.id}`,
                requireInteraction: true
            });
        } else if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.showBrowserNotification(task);
                }
            });
        }
    }

    // Initialize notification system
    initNotificationSystem() {
        // Request notification permission on page load
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        // Schedule notifications for existing tasks
        this.tasks.forEach(task => {
            if (task.notificationEnabled && task.dueDateTime) {
                this.scheduleNotification(task);
            }
        });
    }
}

// Initialize task manager when DOM is loaded
let taskManager;
document.addEventListener('DOMContentLoaded', () => {
    taskManager = new TaskManager();
});

// Add keyboard shortcuts for tasks page
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + N for new task
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        const modal = new bootstrap.Modal(document.getElementById('addTaskModal'));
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

// Add drag and drop functionality for task reordering
document.addEventListener('DOMContentLoaded', () => {
    const tasksList = document.getElementById('tasksList');
    
    if (tasksList) {
        new Sortable(tasksList, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: function(evt) {
                // Update task order in array
                const taskElements = Array.from(tasksList.children);
                const newTasks = [];
                
                taskElements.forEach(element => {
                    const taskId = element.querySelector('[onclick*="toggleTask"]').getAttribute('onclick').match(/'([^']+)'/)[1];
                    const task = taskManager.tasks.find(t => t.id === taskId);
                    if (task) {
                        newTasks.push(task);
                    }
                });
                
                taskManager.tasks = newTasks;
                taskManager.saveTasks();
            }
        });
    }
});
