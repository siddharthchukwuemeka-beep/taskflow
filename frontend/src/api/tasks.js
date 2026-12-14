const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error(`Could not reach the TaskFlow API at ${API_BASE_URL}. Check that the backend is running.`)
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(result?.error?.message || `Request failed (${response.status})`)
  }

  return result?.data
}

function normalizeTask(task) {
  return {
    ...task,
    id: task._id || task.id,
    priority: task.priority ? task.priority[0].toUpperCase() + task.priority.slice(1).toLowerCase() : 'Medium',
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
  }
}

function toApiTask(task) {
  return {
    ...task,
    priority: task.priority.toLowerCase(),
    dueDate: task.dueDate || null,
  }
}

export async function getTasks() {
  const tasks = await request('/tasks')
  return tasks.map(normalizeTask)
}

export async function createTask(task) {
  return normalizeTask(await request('/tasks', {
    method: 'POST',
    body: JSON.stringify(toApiTask(task)),
  }))
}

export async function updateTask(id, task) {
  return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(toApiTask(task)),
  }))
}

export async function setTaskCompletion(id, completed) {
  return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  }))
}

export async function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
