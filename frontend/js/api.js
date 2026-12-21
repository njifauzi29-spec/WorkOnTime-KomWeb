const API_BASE_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : '/api';

async function requestJSON(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Terjadi kesalahan saat menghubungi server.');
  }
  return data;
}

async function fetchCategories() {
  const res = await requestJSON('/categories');
  return res.data;
}

async function fetchTasks(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category_id) params.set('category_id', filters.category_id);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.status) params.set('status', filters.status);

  const queryString = params.toString() ? `?${params.toString()}` : '';
  const res = await requestJSON(`/tasks${queryString}`);
  return res.data;
}

async function createTaskAPI(payload) {
  const res = await requestJSON('/tasks', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.data;
}

async function updateTaskAPI(id, payload) {
  const res = await requestJSON(`/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  return res.data;
}

async function updateTaskStatusAPI(taskId, newStatus) {
  const res = await requestJSON(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: newStatus })
  });
  return res.data;
}

async function deleteTaskAPI(id) {
  return requestJSON(`/tasks/${id}`, {
    method: 'DELETE'
  });
}
