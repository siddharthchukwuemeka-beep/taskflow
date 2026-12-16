const API_BASE_URL = (location.hostname.endsWith('github.io')
  ? 'https://taskflow-three-ashen.vercel.app/api'
  : (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'))).replace(/\/$/, '')

async function request(path, options = {}) {
  let response
  const token = localStorage.getItem('taskflow_token')

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      })
    } finally {
      clearTimeout(timeoutId)
    }
  } catch {
    throw new Error('Could not reach TaskFlow. Please check your connection and try again.')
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

const LOCAL_USERS_KEY = 'taskflow_local_users'
const LOCAL_TASKS_KEY = 'taskflow_local_tasks'

function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function newLocalToken() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function defaultSettings() {
  return { emailAlerts: true, pushAlerts: false, showCompleted: true, compactList: false, theme: 'light' }
}

function localPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    settings: user.settings || defaultSettings(),
    profilePhoto: user.profilePhoto || '',
    avatar: user.avatar || 'avatar-sunrise',
  }
}

function localCurrentUser() {
  const token = localStorage.getItem('taskflow_token')
  if (!token) throw new Error('Authentication is required')
  const users = readLocal(LOCAL_USERS_KEY)
  const user = users.find((item) => item.sessionToken === token)
  if (!user) throw new Error('Session is invalid or expired')
  return user
}

function localSignup(name, email, password) {
  const users = readLocal(LOCAL_USERS_KEY)
  if (users.some((item) => item.email === email.toLowerCase())) {
    throw new Error('An account already exists with this email')
  }
  const user = {
    id: newLocalToken(),
    name,
    email: email.toLowerCase(),
    password,
    sessionToken: newLocalToken(),
    settings: defaultSettings(),
    profilePhoto: '',
    avatar: 'avatar-sunrise',
  }
  users.push(user)
  writeLocal(LOCAL_USERS_KEY, users)
  return { token: user.sessionToken, user: localPublicUser(user) }
}

function localLogin(email, password) {
  const users = readLocal(LOCAL_USERS_KEY)
  const user = users.find((item) => item.email === email.toLowerCase())
  if (!user || user.password !== password) throw new Error('Email or password is incorrect')
  user.sessionToken = newLocalToken()
  writeLocal(LOCAL_USERS_KEY, users)
  return { token: user.sessionToken, user: localPublicUser(user) }
}

function localTasks() {
  const user = localCurrentUser()
  return readLocal(LOCAL_TASKS_KEY).filter((task) => task.userId === user.id)
}

function saveLocalTasks(tasks) {
  const allTasks = readLocal(LOCAL_TASKS_KEY)
  const user = localCurrentUser()
  writeLocal(LOCAL_TASKS_KEY, [...allTasks.filter((task) => task.userId !== user.id), ...tasks])
}

export async function migrateLegacyAccount(name, email, password) {
  if (!location.hostname.endsWith('github.io') && !location.hostname.endsWith('vercel.app')) return null
  const users = readLocal(LOCAL_USERS_KEY)
  const localUser = users.find((item) => item.email === email.trim().toLowerCase())
  if (!localUser) return null

  const tasks = readLocal(LOCAL_TASKS_KEY)
    .filter((task) => task.userId === localUser.id)
    .map((task) => ({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate,
      completed: task.completed,
    }))

  return request('/auth/migrate-local', {
    method: 'POST',
    body: JSON.stringify({
      name: localUser.name || name,
      email: localUser.email,
      password: localUser.password || password,
      settings: localUser.settings,
      profilePhoto: localUser.profilePhoto,
      avatar: localUser.avatar,
      tasks,
    }),
  })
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

export async function signup(name, email, password) {
  return request('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) })
}

export async function login(email, password) {
  try {
    await migrateLegacyAccount('', email, password)
  } catch { /* continue to normal login; migration is optional */ }
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }) })
}

export async function forgotPassword(email) {
  return request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
}

export async function resetPassword(token, password) {
  return request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) })
}

export async function getCurrentUser() {
  return request('/auth/me')
}

export async function logoutUser() {
  return request('/auth/logout', { method: 'POST' })
}

export async function saveUserSettings(settings) {
  return request('/auth/settings', { method: 'PATCH', body: JSON.stringify(settings) })
}

export async function saveUserProfile(profile) {
  return request('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) })
}
