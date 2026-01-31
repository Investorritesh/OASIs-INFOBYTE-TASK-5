document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskInput = document.getElementById('task-input');
    const addBtn = document.getElementById('add-btn');
    const pendingList = document.getElementById('pending-list');
    const completedList = document.getElementById('completed-list');
    const pendingCount = document.getElementById('pending-count');
    const completedCount = document.getElementById('completed-count');
    const pendingEmpty = document.getElementById('pending-empty');
    const completedEmpty = document.getElementById('completed-empty');
    const curentDateDisplay = document.getElementById('current-date');

    // State
    let tasks = JSON.parse(localStorage.getItem('oasis_tasks')) || [];

    // Initialize
    setTodaysDate();
    renderTasks();

    // Event Listeners
    addBtn.addEventListener('click', addTask);

    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    // Functions

    function setTodaysDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
        curentDateDisplay.textContent = new Date().toLocaleDateString('en-US', options);
    }

    function addTask() {
        const text = taskInput.value.trim();
        if (text === '') return;

        const newTask = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        tasks.unshift(newTask); // Add to top
        saveTasks();
        renderTasks();

        taskInput.value = '';
        taskInput.focus();
    }

    function toggleComplete(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                return {
                    ...task,
                    completed: !task.completed,
                    completedAt: !task.completed ? new Date().toISOString() : null
                };
            }
            return task;
        });
        saveTasks();
        renderTasks();
    }

    function deleteTask(id) {
        const taskElement = document.querySelector(`li[data-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.add('removing');

            // Wait for transition to finish (matches CSS 0.3s)
            setTimeout(() => {
                tasks = tasks.filter(task => task.id !== id);
                saveTasks();
                renderTasks();
            }, 300);
        } else {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
        }
    }

    function editTask(id) {
        const taskElement = document.querySelector(`li[data-id="${id}"]`);
        const textSpan = taskElement.querySelector('.task-text');
        const currentText = tasks.find(t => t.id === id).text;

        // Create input for editing
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentText;
        input.className = 'edit-task-input';

        // Replace span with input
        textSpan.replaceWith(input);
        input.focus();

        function saveEdit() {
            const newText = input.value.trim();
            if (newText) {
                tasks = tasks.map(t => t.id === id ? { ...t, text: newText } : t);
                saveTasks();
            }
            renderTasks();
        }

        // Save on Enter or Blur
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveEdit();
            } else if (e.key === 'Escape') {
                renderTasks(); // Cancel edit
            }
        });

        input.addEventListener('blur', saveEdit);
    }

    function saveTasks() {
        localStorage.setItem('oasis_tasks', JSON.stringify(tasks));
    }

    function formatDate(isoString) {
        const date = new Date(isoString);
        return date.toLocaleString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            month: 'short',
            day: 'numeric'
        });
    }

    function createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;

        const dateDisplay = task.completed
            ? `Completed: ${formatDate(task.completedAt)}`
            : `Added: ${formatDate(task.createdAt)}`;

        li.innerHTML = `
            <input type="checkbox" class="check-btn" ${task.completed ? 'checked' : ''}>
            <div class="task-content">
                <span class="task-text">${escapeHtml(task.text)}</span>
                <span class="task-date">${dateDisplay}</span>
            </div>
            <div class="task-actions">
                <button class="action-btn edit" title="Edit">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="action-btn delete" title="Delete">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;

        // Bind events
        const checkBtn = li.querySelector('.check-btn');
        checkBtn.addEventListener('change', () => toggleComplete(task.id));

        const editBtn = li.querySelector('.edit');
        editBtn.addEventListener('click', () => editTask(task.id));

        const deleteBtn = li.querySelector('.delete');
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        return li;
    }

    function renderTasks() {
        // Clear lists
        pendingList.innerHTML = '';
        completedList.innerHTML = '';

        const pendingTasks = tasks.filter(t => !t.completed);
        const completedTasks = tasks.filter(t => t.completed);

        // Update counts
        pendingCount.textContent = pendingTasks.length;
        completedCount.textContent = completedTasks.length;

        // Render Pending
        if (pendingTasks.length === 0) {
            pendingEmpty.classList.add('visible');
        } else {
            pendingEmpty.classList.remove('visible');
            pendingTasks.forEach(task => {
                pendingList.appendChild(createTaskElement(task));
            });
        }

        // Render Completed
        if (completedTasks.length === 0) {
            completedEmpty.classList.add('visible');
        } else {
            completedEmpty.classList.remove('visible');
            // Sort completed by most recently completed
            completedTasks
                .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
                .forEach(task => {
                    completedList.appendChild(createTaskElement(task));
                });
        }
    }

    // Helper to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
