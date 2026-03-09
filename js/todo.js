/**
 * todo.js — Task Management
 * CRUD for tasks with actual time tracking + focus stats integration
 */

document.addEventListener('DOMContentLoaded', () => {
  const { saveData, loadData, showToast, getToday, formatDuration } = window.SSC;

  const STORAGE_KEY = 'ssc_tasks';

  // ── DOM Refs ────────────────────────────────────────────────────────────
  const taskTitle     = document.getElementById('task-title');
  const taskSubject   = document.getElementById('task-subject');
  const taskEstTime   = document.getElementById('task-est-time');
  const addTaskBtn    = document.getElementById('add-task-btn');
  const pendingList   = document.getElementById('pending-tasks');
  const completedList = document.getElementById('completed-tasks');
  const totalTasksEl  = document.getElementById('todo-total');
  const doneTasksEl   = document.getElementById('todo-done');
  const pendingCntEl  = document.getElementById('todo-pending');
  const focusTimeEl   = document.getElementById('todo-focus-time');

  // ── Data Helpers ─────────────────────────────────────────────────────────
  function getTasks()     { return loadData(STORAGE_KEY, []); }
  function saveTasks(arr) { saveData(STORAGE_KEY, arr); }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ── Add Task ──────────────────────────────────────────────────────────────
  if (addTaskBtn) {
    addTaskBtn.addEventListener('click', addTask);
  }

  [taskTitle, taskSubject, taskEstTime].forEach(el => {
    if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
  });

  function addTask() {
    const title    = taskTitle?.value.trim();
    const subject  = taskSubject?.value.trim();
    const estTime  = parseInt(taskEstTime?.value) || 0;

    if (!title)   { showToast('Please enter a task title.', 'error'); return; }
    if (!subject) { showToast('Please enter a subject.', 'error'); return; }

    const tasks = getTasks();
    tasks.unshift({
      id:           Date.now(),
      title,
      subject,
      estTime,
      actualTime:   0,
      completed:    false,
      completedDate: null,
      createdAt:    getToday()
    });
    saveTasks(tasks);

    if (taskTitle)   taskTitle.value   = '';
    if (taskSubject) taskSubject.value = '';
    if (taskEstTime) taskEstTime.value = '';

    showToast(`Task added: "${title}"`, 'success');
    render();
  }

  // ── Delete Task ──────────────────────────────────────────────────────────
  window.todoDeleteTask = function(id) {
    const tasks = getTasks().filter(t => t.id !== id);
    saveTasks(tasks);
    showToast('Task deleted.', 'info');
    render();
  };

  // ── Toggle Complete ──────────────────────────────────────────────────────
  window.todoToggleTask = function(id) {
    const tasks = getTasks();
    const task  = tasks.find(t => t.id === id);
    if (!task) return;

    if (!task.completed) {
      // Ask for actual time spent
      showActualTimeModal(task, tasks);
    } else {
      // Undo completion
      task.completed     = false;
      task.completedDate = null;
      task.actualTime    = 0;
      saveTasks(tasks);
      showToast('Task marked as pending.', 'info');
      render();
    }
  };

  // ── Edit Task ────────────────────────────────────────────────────────────
  window.todoEditTask = function(id) {
    const tasks = getTasks();
    const task  = tasks.find(t => t.id === id);
    if (!task) return;

    const modal = createModal(`
      <h3 style="font-family:var(--font-head);font-size:1.25rem;font-weight:700;margin-bottom:24px">Edit Task</h3>
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="form-group">
          <label class="form-label">Task Title</label>
          <input class="form-input" id="edit-title" value="${escHtml(task.title)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Subject</label>
          <input class="form-input" id="edit-subject" value="${escHtml(task.subject)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Estimated Time (min)</label>
          <input class="form-input" type="number" id="edit-est" value="${task.estTime}" min="0" />
        </div>
        <div style="display:flex;gap:10px;margin-top:8px">
          <button class="btn btn-primary" style="flex:1" onclick="todoSaveEdit(${id})">Save</button>
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        </div>
      </div>
    `);
  };

  window.todoSaveEdit = function(id) {
    const title   = document.getElementById('edit-title')?.value.trim();
    const subject = document.getElementById('edit-subject')?.value.trim();
    const estTime = parseInt(document.getElementById('edit-est')?.value) || 0;

    if (!title || !subject) { showToast('Fill in all required fields.', 'error'); return; }

    const tasks = getTasks();
    const task  = tasks.find(t => t.id === id);
    if (task) { task.title = title; task.subject = subject; task.estTime = estTime; }
    saveTasks(tasks);
    closeModal();
    showToast('Task updated.', 'success');
    render();
  };

  // ── Actual Time Modal ────────────────────────────────────────────────────
  function showActualTimeModal(task, tasks) {
    createModal(`
      <div style="text-align:center;margin-bottom:24px">
        <div style="font-size:2rem;margin-bottom:12px">🎉</div>
        <h3 style="font-family:var(--font-head);font-size:1.2rem;font-weight:700;margin-bottom:6px">
          Task Completed!
        </h3>
        <p style="color:var(--text-muted);font-size:0.875rem">
          "${escHtml(task.title)}"
        </p>
      </div>
      <div class="form-group" style="margin-bottom:20px">
        <label class="form-label">Actual Time Spent (minutes)</label>
        <input class="form-input" type="number" id="actual-time-input"
               placeholder="e.g. 45" min="1" value="${task.estTime || ''}" />
        <p style="font-size:0.78rem;color:var(--text-muted);margin-top:6px">
          This will be added to your focus statistics.
        </p>
      </div>
      <div style="display:flex;gap:10px">
        <button class="btn btn-success" style="flex:1" onclick="todoConfirmComplete(${task.id})">
          ✓ Confirm & Save
        </button>
        <button class="btn btn-outline" onclick="closeModal()">Skip</button>
      </div>
    `);
  }

  window.todoConfirmComplete = function(id) {
    const input = document.getElementById('actual-time-input');
    const actualTime = parseInt(input?.value) || 0;

    const tasks = getTasks();
    const task  = tasks.find(t => t.id === id);
    if (task) {
      task.completed     = true;
      task.completedDate = getToday();
      task.actualTime    = actualTime;
    }
    saveTasks(tasks);

    // Also add to focus sessions if time was entered
    if (actualTime > 0) {
      const sessions = loadData('ssc_focus_sessions', []);
      sessions.unshift({
        id:        Date.now(),
        subject:   task.subject,
        topic:     `Task: ${task.title}`,
        minutes:   actualTime,
        date:      getToday(),
        createdAt: new Date().toISOString()
      });
      saveData('ssc_focus_sessions', sessions);
    }

    closeModal();
    showToast('Great work! Task completed 🎉', 'success');
    render();
  };

  // ── Modal Helpers ─────────────────────────────────────────────────────────
  let _modalEl = null;

  function createModal(html) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'todo-modal-overlay';
    overlay.innerHTML = `<div class="modal">${html}</div>`;
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
    _modalEl = overlay;
    return overlay;
  }

  window.closeModal = function() {
    if (_modalEl) { _modalEl.remove(); _modalEl = null; }
  };

  // ── Render Tasks ──────────────────────────────────────────────────────────
  function renderTaskItem(task) {
    const isCompleted = task.completed;
    return `
      <div class="task-item ${isCompleted ? 'completed' : ''}" id="task-${task.id}">
        <div class="task-check ${isCompleted ? 'checked' : ''}"
             onclick="todoToggleTask(${task.id})" title="${isCompleted ? 'Mark pending' : 'Mark complete'}">
          ${isCompleted ? '✓' : ''}
        </div>
        <div class="task-body">
          <div class="task-title">${escHtml(task.title)}</div>
          <div class="task-meta">
            <span class="badge badge-blue">${escHtml(task.subject)}</span>
            ${task.estTime ? `<span class="text-xs text-muted">Est: ${formatDuration(task.estTime)}</span>` : ''}
            ${isCompleted && task.actualTime ? `<span class="badge badge-green">Actual: ${formatDuration(task.actualTime)}</span>` : ''}
            <span class="text-xs text-muted">${task.createdAt}</span>
          </div>
        </div>
        <div class="task-actions">
          ${!isCompleted ? `<button class="btn btn-sm btn-ghost" onclick="todoEditTask(${task.id})" title="Edit">✎</button>` : ''}
          <button class="btn btn-sm btn-danger" onclick="todoDeleteTask(${task.id})" title="Delete">✕</button>
        </div>
      </div>`;
  }

  function render() {
    const tasks     = getTasks();
    const pending   = tasks.filter(t => !t.completed);
    const completed = tasks.filter(t => t.completed);

    // Stats
    const totalFocusTime = completed.reduce((sum, t) => sum + (t.actualTime || 0), 0);
    if (totalTasksEl) totalTasksEl.textContent = tasks.length;
    if (doneTasksEl)  doneTasksEl.textContent  = completed.length;
    if (pendingCntEl) pendingCntEl.textContent  = pending.length;
    if (focusTimeEl)  focusTimeEl.textContent   = formatDuration(totalFocusTime);

    // Pending list
    if (pendingList) {
      if (pending.length === 0) {
        pendingList.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">✅</div>
            <h3>All caught up!</h3>
            <p>Add a new task to get started.</p>
          </div>`;
      } else {
        pendingList.innerHTML = pending.map(renderTaskItem).join('');
      }
    }

    // Completed list
    if (completedList) {
      if (completed.length === 0) {
        completedList.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">🏁</div>
            <h3>No completed tasks yet</h3>
            <p>Finish a task to see it here.</p>
          </div>`;
      } else {
        completedList.innerHTML = completed.map(renderTaskItem).join('');
      }
    }
  }

  // Init
  render();
});
