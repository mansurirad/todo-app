// Todo App Class
class TodoApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.theme = localStorage.getItem('theme') || 'light';
        this.selectedTasks = new Set();
        
        this.initializeApp();
        this.bindEvents();
        this.updateStats();
        this.renderTasks();
    }

    // Initialize the application
    initializeApp() {
        // Set current date
        document.getElementById('currentDate').textContent = 
            new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

        // Set theme
        document.documentElement.setAttribute('data-theme', this.theme);
        this.updateThemeIcon();
    }

    // Bind all event listeners
    bindEvents() {
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Stats toggle
        document.getElementById('statsBtn').addEventListener('click', () => {
            this.toggleStats();
        });

        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchTasks(e.target.value);
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setFilter(btn.dataset.filter);
            });
        });

        // Sort dropdown
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.setSortOrder(e.target.value);
        });

        // Bulk actions
        document.getElementById('selectAllBtn').addEventListener('click', () => {
            this.toggleSelectAll();
        });

        document.getElementById('deleteSelectedBtn').addEventListener('click', () => {
            this.deleteSelectedTasks();
        });

        document.getElementById('completeSelectedBtn').addEventListener('click', () => {
            this.completeSelectedTasks();
        });

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeEditModal();
        });

        document.getElementById('cancelEdit').addEventListener('click', () => {
            this.closeEditModal();
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEditedTask();
        });

        // Close modal on overlay click
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.closeEditModal();
            }
        });
    }

    // Add new task
    addTask() {
        const taskInput = document.getElementById('taskInput');
        const categorySelect = document.getElementById('categorySelect');
        const prioritySelect = document.getElementById('prioritySelect');
        const dueDateInput = document.getElementById('dueDateInput');

        const taskText = taskInput.value.trim();
        if (!taskText) return;

        const newTask = {
            id: Date.now().toString(),
            text: taskText,
            category: categorySelect.value,
            priority: prioritySelect.value,
            dueDate: dueDateInput.value,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        this.tasks.unshift(newTask);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();

        // Reset form
        taskInput.value = '';
        dueDateInput.value = '';
        taskInput.focus();

        // Show success message
        this.showNotification('Task added successfully!', 'success');
    }

    // Toggle task completion
    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            
            const message = task.completed ? 'Task completed!' : 'Task marked as pending';
            this.showNotification(message, 'success');
        }
    }

    // Delete task
    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.selectedTasks.delete(taskId);
            
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            
            this.showNotification('Task deleted successfully!', 'info');
        }
    }

    // Open edit modal
    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        document.getElementById('editTaskId').value = task.id;
        document.getElementById('editTaskInput').value = task.text;
        document.getElementById('editCategorySelect').value = task.category;
        document.getElementById('editPrioritySelect').value = task.priority;
        document.getElementById('editDueDateInput').value = task.dueDate;

        document.getElementById('editModal').classList.add('show');
    }

    // Save edited task
    saveEditedTask() {
        const taskId = document.getElementById('editTaskId').value;
        const task = this.tasks.find(t => t.id === taskId);
        
        if (task) {
            task.text = document.getElementById('editTaskInput').value.trim();
            task.category = document.getElementById('editCategorySelect').value;
            task.priority = document.getElementById('editPrioritySelect').value;
            task.dueDate = document.getElementById('editDueDateInput').value;

            this.saveTasks();
            this.renderTasks();
            this.closeEditModal();
            
            this.showNotification('Task updated successfully!', 'success');
        }
    }

    // Close edit modal
    closeEditModal() {
        document.getElementById('editModal').classList.remove('show');
    }

    // Toggle task selection
    toggleTaskSelection(taskId) {
        if (this.selectedTasks.has(taskId)) {
            this.selectedTasks.delete(taskId);
        } else {
            this.selectedTasks.add(taskId);
        }
        
        this.updateBulkActions();
        this.renderTasks();
    }

    // Toggle select all
    toggleSelectAll() {
        const visibleTasks = this.getFilteredTasks();
        const allSelected = visibleTasks.every(task => this.selectedTasks.has(task.id));
        
        if (allSelected) {
            // Deselect all
            visibleTasks.forEach(task => this.selectedTasks.delete(task.id));
        } else {
            // Select all
            visibleTasks.forEach(task => this.selectedTasks.add(task.id));
        }
        
        this.updateBulkActions();
        this.renderTasks();
    }

    // Delete selected tasks
    deleteSelectedTasks() {
        if (this.selectedTasks.size === 0) return;
        
        if (confirm(`Delete ${this.selectedTasks.size} selected tasks?`)) {
            this.tasks = this.tasks.filter(task => !this.selectedTasks.has(task.id));
            this.selectedTasks.clear();
            
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.updateBulkActions();
            
            this.showNotification('Selected tasks deleted!', 'info');
        }
    }

    // Complete selected tasks
    completeSelectedTasks() {
        if (this.selectedTasks.size === 0) return;
        
        this.tasks.forEach(task => {
            if (this.selectedTasks.has(task.id) && !task.completed) {
                task.completed = true;
                task.completedAt = new Date().toISOString();
            }
        });
        
        this.selectedTasks.clear();
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.updateBulkActions();
        
        this.showNotification('Selected tasks completed!', 'success');
    }

    // Update bulk actions visibility
    updateBulkActions() {
        const bulkActions = document.getElementById('bulkActions');
        const selectAllBtn = document.getElementById('selectAllBtn');
        
        if (this.selectedTasks.size > 0) {
            bulkActions.classList.add('show');
        } else {
            bulkActions.classList.remove('show');
        }
        
        // Update select all button text
        const visibleTasks = this.getFilteredTasks();
        const allSelected = visibleTasks.length > 0 && 
                           visibleTasks.every(task => this.selectedTasks.has(task.id));
        
        selectAllBtn.innerHTML = allSelected 
            ? '<i class="fas fa-square"></i> Deselect All'
            : '<i class="fas fa-check-square"></i> Select All';
    }

    // Set filter
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.renderTasks();
    }

    // Set sort order
    setSortOrder(sortOrder) {
        this.currentSort = sortOrder;
        this.renderTasks();
    }

    // Search tasks
    searchTasks(query) {
        this.searchQuery = query.toLowerCase();
        this.renderTasks();
    }

    // Get filtered and sorted tasks
    getFilteredTasks() {
        let filteredTasks = [...this.tasks];

        // Apply search filter
        if (this.searchQuery) {
            filteredTasks = filteredTasks.filter(task =>
                task.text.toLowerCase().includes(this.searchQuery) ||
                task.category.toLowerCase().includes(this.searchQuery)
            );
        }

        // Apply status filter
        switch (this.currentFilter) {
            case 'completed':
                filteredTasks = filteredTasks.filter(task => task.completed);
                break;
            case 'pending':
                filteredTasks = filteredTasks.filter(task => !task.completed);
                break;
        }

        // Apply sorting
        switch (this.currentSort) {
            case 'oldest':
                filteredTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;
            case 'priority':
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                filteredTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
                break;
            case 'dueDate':
                filteredTasks.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
                break;
            case 'alphabetical':
                filteredTasks.sort((a, b) => a.text.localeCompare(b.text));
                break;
            default: // newest
                filteredTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        return filteredTasks;
    }

    // Render all tasks
    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            tasksList.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            tasksList.style.display = 'block';
            emptyState.style.display = 'none';
            
            tasksList.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');
        }

        this.updateFilterCounts();
        this.updateBulkActions();
    }

    // Create HTML for a single task
    createTaskHTML(task) {
        const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;
        const isSelected = this.selectedTasks.has(task.id);
        
        return `
            <div class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                     onclick="todoApp.toggleTask('${task.id}')">
                    ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                </div>
                
                <div class="task-checkbox" onclick="todoApp.toggleTaskSelection('${task.id}')"
                     style="margin-left: 10px;">
                    ${isSelected ? '<i class="fas fa-check"></i>' : ''}
                </div>
                
                <div class="task-content">
                    <div class="task-text">${this.escapeHtml(task.text)}</div>
                    <div class="task-meta">
                        <span class="task-category">${task.category}</span>
                        <span class="task-priority ${task.priority}">${task.priority} priority</span>
                        ${task.dueDate ? `<span class="task-due-date ${isOverdue ? 'overdue' : ''}">
                            <i class="fas fa-calendar"></i> ${this.formatDate(task.dueDate)}
                        </span>` : ''}
                    </div>
                </div>
                
                <div class="task-actions">
                    <button class="task-btn edit" onclick="todoApp.editTask('${task.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="task-btn delete" onclick="todoApp.deleteTask('${task.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    // Update filter button counts
    updateFilterCounts() {
        const allTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const pendingTasks = allTasks - completedTasks;

        document.getElementById('allCount').textContent = allTasks;
        document.getElementById('completedCount').textContent = completedTasks;
        document.getElementById('pendingCount').textContent = pendingTasks;
    }

    // Update statistics
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('pendingTasks').textContent = pending;
        document.getElementById('completionRate').textContent = `${completionRate}%`;
    }

    // Toggle theme
    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', this.theme);
        localStorage.setItem('theme', this.theme);
        this.updateThemeIcon();
    }

    // Update theme icon
    updateThemeIcon() {
        const themeBtn = document.getElementById('themeToggle');
        themeBtn.innerHTML = this.theme === 'light' 
            ? '<i class="fas fa-moon"></i>' 
            : '<i class="fas fa-sun"></i>';
    }

    // Toggle stats visibility
    toggleStats() {
        const statsContainer = document.getElementById('statsContainer');
        const isVisible = statsContainer.style.display !== 'none';
        statsContainer.style.display = isVisible ? 'none' : 'grid';
    }

    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            ${message}
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'}-color);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            box-shadow: var(--shadow-lg);
            z-index: 1001;
            animation: slideInRight 0.3s ease-out;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Get notification icon
    getNotificationIcon(type) {
        switch (type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }

    // Utility functions
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    // Save tasks to localStorage
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }
}

// Add notification animations
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(notificationStyles);

// Initialize the app when DOM is loaded
let todoApp;
document.addEventListener('DOMContentLoaded', () => {
    todoApp = new TodoApp();
});