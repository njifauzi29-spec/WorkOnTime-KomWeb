let categoriesCache = [];
let tasksCache = [];
let pendingDeleteTask = null;

const el = {
  filterCategory: document.getElementById('filterCategory'),
  filterPriority: document.getElementById('filterPriority'),
  btnResetFilter: document.getElementById('btnResetFilter'),
  btnClearDone: document.getElementById('btnClearDone'),
  feedbackBanner: document.getElementById('feedbackBanner'),
  statTotal: document.getElementById('statTotal'),
  statUrgent: document.getElementById('statUrgent'),
  statDone: document.getElementById('statDone'),
  spotlightTitle: document.getElementById('spotlightTitle'),
  spotlightMeta: document.getElementById('spotlightMeta'),
  spotlightBadge: document.getElementById('spotlightBadge'),
  lists: {
    todo: document.getElementById('list-todo'),
    in_progress: document.getElementById('list-in_progress'),
    done: document.getElementById('list-done')
  },
  counts: {
    todo: document.getElementById('count-todo'),
    in_progress: document.getElementById('count-in_progress'),
    done: document.getElementById('count-done')
  },
  btnOpenCreate: document.getElementById('btnOpenCreate'),
  taskModal: document.getElementById('taskModal'),
  taskModalTitle: document.getElementById('taskModalTitle'),
  btnCloseTaskModal: document.getElementById('btnCloseTaskModal'),
  btnCancelTaskModal: document.getElementById('btnCancelTaskModal'),
  taskForm: document.getElementById('taskForm'),
  taskId: document.getElementById('taskId'),
  taskTitle: document.getElementById('taskTitle'),
  taskDescription: document.getElementById('taskDescription'),
  taskPriority: document.getElementById('taskPriority'),
  taskStatus: document.getElementById('taskStatus'),
  taskBufferDate: document.getElementById('taskBufferDate'),
  taskDueDate: document.getElementById('taskDueDate'),
  taskCategory: document.getElementById('taskCategory'),
  formError: document.getElementById('formError'),
  deleteModal: document.getElementById('deleteModal'),
  deleteTaskTitle: document.getElementById('deleteTaskTitle'),
  btnCloseDeleteModal: document.getElementById('btnCloseDeleteModal'),
  btnCancelDelete: document.getElementById('btnCancelDelete'),
  btnConfirmDelete: document.getElementById('btnConfirmDelete')
};

const DAY_MS = 24 * 60 * 60 * 1000;

function getStartOfTodayMs() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

function parseDateOnlyMs(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime())
    ? null
    : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
}

function getUrgencyMetrics(task) {
  const todayMs = getStartOfTodayMs();
  const bufferMs = parseDateOnlyMs(task.buffer_date);
  const dueMs = parseDateOnlyMs(task.due_date);

  const effectiveMs = bufferMs !== null ? bufferMs : dueMs;
  const daysLeft = effectiveMs !== null ? Math.round((effectiveMs - todayMs) / DAY_MS) : null;
  const dueDaysLeft = dueMs !== null ? Math.round((dueMs - todayMs) / DAY_MS) : null;

  return { daysLeft, dueDaysLeft, bufferMs, dueMs, effectiveMs };
}

function compareTasksByDeadlinePriority(a, b) {
  const mA = getUrgencyMetrics(a);
  const mB = getUrgencyMetrics(b);

  if (mA.effectiveMs !== null && mB.effectiveMs !== null) {
    if (mA.effectiveMs !== mB.effectiveMs) {
      return mA.effectiveMs - mB.effectiveMs;
    }
    if (mA.dueMs !== null && mB.dueMs !== null && mA.dueMs !== mB.dueMs) {
      return mA.dueMs - mB.dueMs;
    }
  } else if (mA.effectiveMs !== null) {
    return -1;
  } else if (mB.effectiveMs !== null) {
    return 1;
  }

  return Number(b.id) - Number(a.id);
}

function isTaskUrgent(task) {
  if (task.status === 'done') return false;
  const { daysLeft, dueDaysLeft } = getUrgencyMetrics(task);
  return (dueDaysLeft !== null && dueDaysLeft <= 1) || (daysLeft !== null && daysLeft <= 2);
}

function getUrgencyStyle(task) {
  if (task.status === 'done') {
    return { className: 'urgency-none', badgeHtml: '' };
  }

  const { daysLeft, dueDaysLeft } = getUrgencyMetrics(task);

  if (dueDaysLeft !== null && dueDaysLeft <= 1) {
    const label = dueDaysLeft < 0 ? 'Melewati Due Date!' : dueDaysLeft === 0 ? 'Due Date Hari Ini!' : 'Due Date Besok!';
    return {
      className: 'urgency-critical',
      badgeHtml: `<span class="badge-urgent">${label}</span>`
    };
  }

  if (daysLeft !== null && daysLeft <= 0) {
    return {
      className: 'urgency-critical',
      badgeHtml: '<span class="badge-buffer">Masuk Buffer — Prioritas Utama!</span>'
    };
  }

  if (daysLeft !== null && daysLeft <= 2) {
    return {
      className: 'urgency-warning',
      badgeHtml: `<span class="badge-buffer">Buffer ${daysLeft} Hari Lagi</span>`
    };
  }

  if (daysLeft !== null && daysLeft <= 5) {
    return {
      className: 'urgency-soon',
      badgeHtml: ''
    };
  }

  if (daysLeft !== null) {
    return {
      className: 'urgency-normal',
      badgeHtml: ''
    };
  }

  return { className: 'urgency-none', badgeHtml: '' };
}

function updateSidebarInsights(sortedTasks) {
  const total = sortedTasks.length;
  const urgent = sortedTasks.filter(isTaskUrgent).length;
  const done = sortedTasks.filter((t) => t.status === 'done').length;

  el.statTotal.textContent = total;
  el.statUrgent.textContent = urgent;
  el.statDone.textContent = done;

  const activeTasks = sortedTasks.filter((t) => t.status !== 'done');
  if (activeTasks.length === 0) {
    el.spotlightTitle.textContent = 'Semua tugas beres!';
    el.spotlightMeta.textContent = 'Tidak ada tugas aktif yang menunggu tenggat.';
    el.spotlightBadge.textContent = 'Kosong';
    return;
  }

  const topTask = activeTasks[0];
  const { daysLeft, dueDaysLeft } = getUrgencyMetrics(topTask);
  el.spotlightTitle.textContent = topTask.title;

  const targetDate = topTask.buffer_date || topTask.due_date || 'Tanpa tanggal';
  el.spotlightMeta.textContent = `Target terdekat: ${targetDate} • ${topTask.category_name || 'Umum'}`;

  if ((dueDaysLeft !== null && dueDaysLeft <= 1) || (daysLeft !== null && daysLeft <= 0)) {
    el.spotlightBadge.textContent = 'Mendesak';
  } else if (daysLeft !== null && daysLeft <= 2) {
    el.spotlightBadge.textContent = `H-${daysLeft}`;
  } else {
    el.spotlightBadge.textContent = 'Terjadwal';
  }
}

function showFeedback(message) {
  el.feedbackBanner.textContent = message;
  el.feedbackBanner.classList.remove('hidden');
}

function hideFeedback() {
  el.feedbackBanner.textContent = '';
  el.feedbackBanner.classList.add('hidden');
}

function showFormError(message) {
  el.formError.textContent = message;
  el.formError.classList.remove('hidden');
}

function hideFormError() {
  el.formError.textContent = '';
  el.formError.classList.add('hidden');
}

function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function populateCategorySelects(categories) {
  const currentFilter = el.filterCategory.value;
  el.filterCategory.innerHTML = '<option value="">Semua Kategori</option>';
  el.taskCategory.innerHTML = '<option value="">Tanpa Kategori</option>';

  categories.forEach((cat) => {
    const filterOpt = document.createElement('option');
    filterOpt.value = cat.id;
    filterOpt.textContent = cat.name;
    el.filterCategory.appendChild(filterOpt);

    const formOpt = document.createElement('option');
    formOpt.value = cat.id;
    formOpt.textContent = cat.name;
    el.taskCategory.appendChild(formOpt);
  });

  if (currentFilter) {
    el.filterCategory.value = currentFilter;
  }
}

function createTaskCardElement(task) {
  const urgency = getUrgencyStyle(task);
  const card = document.createElement('article');
  card.className = `task-card ${urgency.className}`;
  card.draggable = true;
  card.dataset.id = task.id;

  const categoryLabel = task.category_name || 'Tanpa Kategori';
  const bufferText = task.buffer_date || '-';
  const dueText = task.due_date || '-';

  card.innerHTML = `
    <div class="card-top">
      <span class="priority-badge priority-${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
      <span class="category-tag">${escapeHTML(categoryLabel)}</span>
    </div>
    <h4 class="task-title">${escapeHTML(task.title)}</h4>
    ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
    <div class="dates-info">
      <span>Buffer Date: <strong>${escapeHTML(bufferText)}</strong></span>
      <span>Due Date: <strong>${escapeHTML(dueText)}</strong></span>
    </div>
    ${urgency.badgeHtml}
    <div class="card-actions">
      <select class="status-select" aria-label="Ubah status tugas">
        <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
        <option value="in_progress" ${task.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
        <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
      </select>
      <div class="action-btns">
        <button type="button" class="btn btn-secondary btn-sm btn-edit">Edit</button>
        <button type="button" class="btn btn-danger btn-sm btn-delete">Hapus</button>
      </div>
    </div>
  `;

  card.addEventListener('dragstart', (e) => {
    card.classList.add('dragging');
    e.dataTransfer.setData('text/plain', String(task.id));
  });

  card.addEventListener('dragend', () => {
    card.classList.remove('dragging');
  });

  card.querySelector('.status-select').addEventListener('change', async (e) => {
    await updateCardStatus(task.id, e.target.value);
  });

  card.querySelector('.btn-edit').addEventListener('click', () => {
    openEditModal(task);
  });

  card.querySelector('.btn-delete').addEventListener('click', () => {
    openDeleteModal(task);
  });

  return card;
}

function renderKanbanBoard() {
  Object.values(el.lists).forEach((list) => {
    list.innerHTML = '';
  });

  const totals = { todo: 0, in_progress: 0, done: 0 };
  const sortedTasks = [...tasksCache].sort(compareTasksByDeadlinePriority);

  sortedTasks.forEach((task) => {
    const targetList = el.lists[task.status] || el.lists.todo;
    const statusKey = el.lists[task.status] ? task.status : 'todo';
    totals[statusKey] += 1;
    targetList.appendChild(createTaskCardElement(task));
  });

  el.counts.todo.textContent = totals.todo;
  el.counts.in_progress.textContent = totals.in_progress;
  el.counts.done.textContent = totals.done;
  if (el.btnClearDone) {
    el.btnClearDone.classList.toggle('hidden', totals.done === 0);
  }
  updateSidebarInsights(sortedTasks);
}

async function loadBoardData() {
  hideFeedback();
  try {
    const filters = {
      category_id: el.filterCategory.value,
      priority: el.filterPriority.value
    };
    tasksCache = await fetchTasks(filters);
    renderKanbanBoard();
  } catch (err) {
    showFeedback(err.message || 'Gagal memuat data tugas dari server.');
  }
}

async function updateCardStatus(taskId, newStatus) {
  hideFeedback();
  try {
    await updateTaskStatusAPI(taskId, newStatus);
    await loadBoardData();
  } catch (err) {
    showFeedback(err.message || 'Gagal memperbarui status tugas.');
    await loadBoardData();
  }
}

function openCreateModal() {
  hideFormError();
  el.taskModalTitle.textContent = 'Tambah Tugas Baru';
  el.taskForm.reset();
  el.taskId.value = '';
  el.taskPriority.value = 'medium';
  el.taskStatus.value = 'todo';
  el.taskModal.classList.remove('hidden');
  el.taskTitle.focus();
}

function openEditModal(task) {
  hideFormError();
  el.taskModalTitle.textContent = 'Edit Tugas';
  el.taskId.value = task.id;
  el.taskTitle.value = task.title || '';
  el.taskDescription.value = task.description || '';
  el.taskPriority.value = task.priority || 'medium';
  el.taskStatus.value = task.status || 'todo';
  el.taskBufferDate.value = task.buffer_date || '';
  el.taskDueDate.value = task.due_date || '';
  el.taskCategory.value = task.category_id ? String(task.category_id) : '';
  el.taskModal.classList.remove('hidden');
  el.taskTitle.focus();
}

function closeTaskModal() {
  el.taskModal.classList.add('hidden');
  hideFormError();
}

function openDeleteModal(task) {
  pendingDeleteTask = task;
  el.deleteTaskTitle.textContent = task.title;
  el.deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  pendingDeleteTask = null;
  el.deleteModal.classList.add('hidden');
}

function setupDragAndDrop() {
  Object.entries(el.lists).forEach(([status, listEl]) => {
    listEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      listEl.classList.add('drag-over');
    });

    listEl.addEventListener('dragleave', () => {
      listEl.classList.remove('drag-over');
    });

    listEl.addEventListener('drop', async (e) => {
      e.preventDefault();
      listEl.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      if (!taskId) return;
      await updateCardStatus(Number(taskId), status);
    });
  });
}

el.taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideFormError();

  const title = el.taskTitle.value.trim();
  const bufferDate = el.taskBufferDate.value;
  const dueDate = el.taskDueDate.value;

  if (!title) {
    showFormError('Judul tugas wajib diisi.');
    return;
  }

  if (bufferDate && dueDate && new Date(bufferDate) > new Date(dueDate)) {
    showFormError('Tanggal buffer tidak boleh lebih lambat dari tenggat waktu asli.');
    return;
  }

  const payload = {
    title,
    description: el.taskDescription.value.trim(),
    priority: el.taskPriority.value,
    status: el.taskStatus.value,
    buffer_date: bufferDate || null,
    due_date: dueDate || null,
    category_id: el.taskCategory.value ? Number(el.taskCategory.value) : null
  };

  try {
    if (el.taskId.value) {
      await updateTaskAPI(Number(el.taskId.value), payload);
    } else {
      await createTaskAPI(payload);
    }
    closeTaskModal();
    await loadBoardData();
  } catch (err) {
    showFormError(err.message || 'Gagal menyimpan data tugas.');
  }
});

el.btnConfirmDelete.addEventListener('click', async () => {
  if (!pendingDeleteTask) return;
  try {
    await deleteTaskAPI(pendingDeleteTask.id);
    closeDeleteModal();
    await loadBoardData();
  } catch (err) {
    closeDeleteModal();
    showFeedback(err.message || 'Gagal menghapus tugas.');
  }
});

if (el.btnClearDone) {
  el.btnClearDone.addEventListener('click', async () => {
    const doneTasks = tasksCache.filter((t) => t.status === 'done');
    if (doneTasks.length === 0) return;

    const yakin = window.confirm(
      `Hapus semua ${doneTasks.length} tugas yang sudah berstatus Done? Tindakan ini tidak bisa dibatalkan.`
    );
    if (!yakin) return;

    hideFeedback();
    try {
      await Promise.all(doneTasks.map((task) => deleteTaskAPI(task.id)));
      await loadBoardData();
    } catch (err) {
      showFeedback(err.message || 'Gagal menghapus semua tugas Done.');
      await loadBoardData();
    }
  });
}

el.btnOpenCreate.addEventListener('click', openCreateModal);
el.btnCloseTaskModal.addEventListener('click', closeTaskModal);
el.btnCancelTaskModal.addEventListener('click', closeTaskModal);
el.btnCloseDeleteModal.addEventListener('click', closeDeleteModal);
el.btnCancelDelete.addEventListener('click', closeDeleteModal);

el.filterCategory.addEventListener('change', loadBoardData);
el.filterPriority.addEventListener('change', loadBoardData);
el.btnResetFilter.addEventListener('click', async () => {
  el.filterCategory.value = '';
  el.filterPriority.value = '';
  await loadBoardData();
});

document.addEventListener('DOMContentLoaded', async () => {
  setupDragAndDrop();
  try {
    categoriesCache = await fetchCategories();
    populateCategorySelects(categoriesCache);
  } catch (err) {
    showFeedback('Gagal memuat daftar kategori dari server.');
  }
  await loadBoardData();
});