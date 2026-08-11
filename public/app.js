document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const todoForm = document.getElementById('todo-form');
  const taskTitle = document.getElementById('task-title');
  const taskDesc = document.getElementById('task-desc');
  const taskPriority = document.getElementById('task-priority');
  const taskCategory = document.getElementById('task-category');
  const taskDueDate = document.getElementById('task-duedate');
  const titleError = document.getElementById('title-error');
  
  const searchInput = document.getElementById('search-input');
  const filterPriority = document.getElementById('filter-priority');
  const sortBy = document.getElementById('sort-by');
  const statusFilterButtons = document.querySelectorAll('[data-filter="status"]');
  const categoryPillsContainer = document.getElementById('category-pills');
  
  const todosContainer = document.getElementById('todos-container');
  const tasksBadgeCount = document.getElementById('tasks-badge-count');
  const statsCompletedCount = document.getElementById('stats-completed-count');
  const statsTotalCount = document.getElementById('stats-total-count');
  const statsPercentText = document.getElementById('stats-percent-text');
  const progressBarFill = document.getElementById('progress-bar-fill');
  const toastContainer = document.getElementById('toast-container');

  // --- State ---
  let todos = [];
  let currentStatusFilter = 'all';
  let currentCategoryFilter = 'all';

  // --- API Functions ---
  const fetchTodos = async () => {
    try {
      const response = await fetch('/api/todos');
      if (!response.ok) throw new Error('Failed to fetch tasks');
      todos = await response.json();
      renderDashboard();
    } catch (error) {
      console.error(error);
      showToast('Error loading tasks. Please try again.', 'error');
      todosContainer.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="9" x2="15" y2="15"></line><line x1="15" y1="9" x2="9" y2="15"></line></svg>
          <p>Failed to load tasks</p>
          <span>Check if the server is running properly.</span>
        </div>
      `;
    }
  };

  const createTodo = async (todoData) => {
    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todoData)
      });
      if (!response.ok) throw new Error('Failed to create task');
      const newTodo = await response.json();
      todos.push(newTodo);
      showToast(`Task "${newTodo.title}" created successfully!`, 'success');
      
      // Reset form
      todoForm.reset();
      todoForm.querySelectorAll('.form-group').forEach(group => group.classList.remove('has-error'));
      
      renderDashboard();
    } catch (error) {
      console.error(error);
      showToast('Failed to create task. Please try again.', 'error');
    }
  };

  const updateTodo = async (id, updatedFields) => {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });
      if (!response.ok) throw new Error('Failed to update task');
      const updatedTodo = await response.json();
      
      // Update local state
      todos = todos.map(todo => todo.id === id ? updatedTodo : todo);
      
      if (updatedFields.hasOwnProperty('completed')) {
        const statusMessage = updatedTodo.completed ? 'completed' : 'reactivated';
        showToast(`Task marked as ${statusMessage}!`, 'info');
      } else {
        showToast('Task updated successfully!', 'success');
      }
      
      renderDashboard();
    } catch (error) {
      console.error(error);
      showToast('Failed to update task. Please try again.', 'error');
      // Re-fetch to sync state in case of UI error
      fetchTodos();
    }
  };

  const deleteTodo = async (id, title) => {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete task');
      
      todos = todos.filter(todo => todo.id !== id);
      showToast(`Task "${title}" deleted.`, 'info');
      renderDashboard();
    } catch (error) {
      console.error(error);
      showToast('Failed to delete task. Please try again.', 'error');
    }
  };

  // --- Rendering Logic ---
  
  // Extract categories dynamically to populate filter pills
  const getCategories = () => {
    const categories = todos
      .map(todo => todo.category)
      .filter(category => category && category.trim() !== '');
    return ['all', ...new Set(categories)];
  };

  const renderCategoryPills = () => {
    const categories = getCategories();
    
    // Maintain filter if it still exists, else reset to all
    if (!categories.includes(currentCategoryFilter)) {
      currentCategoryFilter = 'all';
    }

    categoryPillsContainer.innerHTML = categories.map(cat => {
      const displayLabel = cat === 'all' ? 'All Categories' : cat;
      const activeClass = currentCategoryFilter === cat ? 'active' : '';
      return `<button class="category-pill ${activeClass}" data-category="${cat}">${displayLabel}</button>`;
    }).join('');

    // Add event listeners to newly rendered pills
    document.querySelectorAll('.category-pill').forEach(pill => {
      pill.addEventListener('click', (e) => {
        currentCategoryFilter = e.target.getAttribute('data-category');
        document.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
        e.target.classList.add('active');
        renderDashboard();
      });
    });
  };

  const renderStats = (filteredCount, totalCount) => {
    const completedCount = todos.filter(t => t.completed).length;
    const allCount = todos.length;
    
    statsCompletedCount.textContent = completedCount;
    statsTotalCount.textContent = allCount;
    
    const percentage = allCount > 0 ? Math.round((completedCount / allCount) * 100) : 0;
    statsPercentText.textContent = `${percentage}%`;
    progressBarFill.style.width = `${percentage}%`;
    
    tasksBadgeCount.textContent = filteredCount;
  };

  const renderDashboard = () => {
    // 1. Render Category Pills
    renderCategoryPills();

    // 2. Filter Todos
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedPriority = filterPriority.value;
    
    let filteredTodos = todos.filter(todo => {
      // Search text filter
      const matchesSearch = todo.title.toLowerCase().includes(searchTerm) || 
                            todo.description.toLowerCase().includes(searchTerm);
      
      // Status filter
      let matchesStatus = true;
      if (currentStatusFilter === 'active') matchesStatus = !todo.completed;
      if (currentStatusFilter === 'completed') matchesStatus = todo.completed;
      
      // Priority filter
      const matchesPriority = selectedPriority === 'all' || todo.priority === selectedPriority;
      
      // Category filter
      const matchesCategory = currentCategoryFilter === 'all' || todo.category === currentCategoryFilter;
      
      return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
    });

    // 3. Sort Todos
    const [sortField, sortOrder] = sortBy.value.split('-');
    filteredTodos.sort((a, b) => {
      if (sortField === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return sortOrder === 'asc' 
          ? new Date(a.dueDate) - new Date(b.dueDate)
          : new Date(b.dueDate) - new Date(a.dueDate);
      }
      
      if (sortField === 'priority') {
        const priorityWeights = { high: 3, medium: 2, low: 1 };
        return sortOrder === 'desc'
          ? priorityWeights[b.priority] - priorityWeights[a.priority]
          : priorityWeights[a.priority] - priorityWeights[b.priority];
      }
      
      // Default: dateCreated (mocked by array index order since ID is random)
      // Since we don't have true dateCreated field, we'll keep list stable or mock.
      // High ID can mean newest, but array indexing is better.
      const indexA = todos.indexOf(a);
      const indexB = todos.indexOf(b);
      return sortOrder === 'desc' ? indexB - indexA : indexA - indexB;
    });

    // 4. Render Task Stats
    renderStats(filteredTodos.length, todos.length);

    // 5. Render Task List DOM
    if (filteredTodos.length === 0) {
      let message = 'No tasks found';
      let subMessage = 'Try clearing your search or status filters.';
      
      if (todos.length === 0) {
        message = 'All caught up!';
        subMessage = 'Create a new task on the left panel to get started.';
      }

      todosContainer.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          <p>${message}</p>
          <span>${subMessage}</span>
        </div>
      `;
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];

    todosContainer.innerHTML = filteredTodos.map(todo => {
      const priorityClass = `priority-${todo.priority}`;
      const completedClass = todo.completed ? 'completed' : '';
      
      // Determine due date display and urgency classes
      let dueDateBadge = '';
      if (todo.dueDate) {
        let dateClass = '';
        let dateLabel = todo.dueDate;
        
        if (todo.dueDate < todayStr && !todo.completed) {
          dateClass = 'overdue';
          dateLabel = `Overdue: ${todo.dueDate}`;
        } else if (todo.dueDate === todayStr && !todo.completed) {
          dateClass = 'due-today';
          dateLabel = 'Due Today';
        }
        
        dueDateBadge = `
          <div class="meta-tag tag-duedate ${dateClass}">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            <span>${dateLabel}</span>
          </div>
        `;
      }

      const categoryBadge = todo.category ? `
        <div class="meta-tag tag-category">
          <span>${todo.category}</span>
        </div>
      ` : '';

      return `
        <div class="task-item ${priorityClass} ${completedClass}" data-id="${todo.id}">
          <label class="checkbox-container">
            <input type="checkbox" class="toggle-checkbox" ${todo.completed ? 'checked' : ''}>
            <span class="checkmark"></span>
          </label>
          
          <div class="task-content">
            <h3 class="task-title-text">${escapeHTML(todo.title)}</h3>
            ${todo.description ? `<p class="task-description">${escapeHTML(todo.description)}</p>` : ''}
            
            <div class="task-meta">
              <div class="meta-tag tag-priority-${todo.priority}">
                <span>${todo.priority.charAt(0).toUpperCase() + todo.priority.slice(1)}</span>
              </div>
              ${categoryBadge}
              ${dueDateBadge}
            </div>
          </div>

          <div class="task-actions">
            <button class="action-btn btn-delete" aria-label="Delete task">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Add DOM event listeners for rendered task items
    todosContainer.querySelectorAll('.task-item').forEach(item => {
      const id = item.getAttribute('data-id');
      const title = item.querySelector('.task-title-text').textContent;
      
      // Checkbox Toggle Completion
      const checkbox = item.querySelector('.toggle-checkbox');
      checkbox.addEventListener('change', (e) => {
        updateTodo(id, { completed: e.target.checked });
      });

      // Delete Button Click
      const deleteBtn = item.querySelector('.btn-delete');
      deleteBtn.addEventListener('click', () => {
        // Trigger scale-out animation first, then call API delete
        item.style.animation = 'scaleOut 0.3s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards';
        setTimeout(() => {
          deleteTodo(id, title);
        }, 300);
      });
    });
  };

  // --- Helper Functions ---
  const escapeHTML = (str) => {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  };

  const showToast = (message, type = 'info') => {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose toast icon based on type
    let icon = '';
    if (type === 'success') {
      icon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'error') {
      icon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
      icon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        ${icon}
        <span>${message}</span>
      </div>
      <button style="background:none; border:none; color:var(--text-muted); cursor:pointer;" onclick="this.parentElement.remove()">✕</button>
    `;

    toastContainer.appendChild(toast);

    // Auto-remove toast after 3 seconds
    setTimeout(() => {
      toast.style.animation = 'slideOutRight 0.3s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3000);
  };

  // --- Event Listeners ---

  // Form Submit (New Task)
  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const titleVal = taskTitle.value.trim();
    const descVal = taskDesc.value.trim();
    const priorityVal = taskPriority.value;
    const categoryVal = taskCategory.value.trim();
    const dueDateVal = taskDueDate.value;
    
    let hasError = false;
    
    // Client-side validation
    if (!titleVal) {
      todoForm.querySelector('.form-group').classList.add('has-error');
      hasError = true;
    } else {
      todoForm.querySelector('.form-group').classList.remove('has-error');
    }
    
    if (hasError) return;

    createTodo({
      title: titleVal,
      description: descVal,
      priority: priorityVal,
      category: categoryVal,
      dueDate: dueDateVal
    });
  });

  // Title validation trigger
  taskTitle.addEventListener('input', () => {
    if (taskTitle.value.trim()) {
      todoForm.querySelector('.form-group').classList.remove('has-error');
    }
  });

  // Search input change
  searchInput.addEventListener('input', () => {
    renderDashboard();
  });

  // Status Filter clicks
  statusFilterButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      statusFilterButtons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentStatusFilter = e.target.getAttribute('data-value');
      renderDashboard();
    });
  });

  // Priority Filter change
  filterPriority.addEventListener('change', () => {
    renderDashboard();
  });

  // Sort change
  sortBy.addEventListener('change', () => {
    renderDashboard();
  });

  // Initialize App
  fetchTodos();
});
