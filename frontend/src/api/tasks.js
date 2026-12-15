const API_BASE_URL = (location.hostname.endsWith('github.io')
  ? '/taskflow/api'
  : (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'))).replace(/\/$/, '')

async function request(path, options = {}) {
  let response
  const token = localStorage.getItem('taskflow_token')

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000)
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

export async function getTasks() {
  if (location.hostname.endsWith('github.io')) return localTasks().map(normalizeTask)
  try {
    const tasks = await request('/tasks')
    return tasks.map(normalizeTask)
  } catch {
    return localTasks().map(normalizeTask)
  }
}

export async function createTask(task) {
  if (location.hostname.endsWith('github.io')) {
    const user = localCurrentUser()
    const created = { _id: newLocalToken(), userId: user.id, title: task.title, description: task.description || '', priority: (task.priority || 'Medium').toLowerCase(), dueDate: task.dueDate || null, completed: Boolean(task.completed), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    saveLocalTasks([...localTasks(), created])
    return normalizeTask(created)
  }
  try {
    return normalizeTask(await request('/tasks', {
      method: 'POST',
      body: JSON.stringify(toApiTask(task)),
    }))
  } catch {
    const user = localCurrentUser()
    const created = {
      _id: newLocalToken(),
      userId: user.id,
      title: task.title,
      description: task.description || '',
      priority: (task.priority || 'Medium').toLowerCase(),
      dueDate: task.dueDate || null,
      completed: Boolean(task.completed),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    saveLocalTasks([...localTasks(), created])
    return normalizeTask(created)
  }
}

export async function updateTask(id, task) {
  try {
    return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(toApiTask(task)),
    }))
  } catch {
    const tasks = localTasks()
    const index = tasks.findIndex((item) => (item._id || item.id) === id)
    if (index < 0) throw new Error('Task not found')
    tasks[index] = { ...tasks[index], ...toApiTask(task), _id: tasks[index]._id || tasks[index].id, updatedAt: new Date().toISOString() }
    saveLocalTasks(tasks)
    return normalizeTask(tasks[index])
  }
}

export async function setTaskCompletion(id, completed) {
  try {
    return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }))
  } catch {
    const tasks = localTasks()
    const index = tasks.findIndex((item) => (item._id || item.id) === id)
    if (index < 0) throw new Error('Task not found')
    tasks[index] = { ...tasks[index], completed, updatedAt: new Date().toISOString() }
    saveLocalTasks(tasks)
    return normalizeTask(tasks[index])
  }
}

export async function deleteTask(id) {
  try {
    return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
  } catch {
    saveLocalTasks(localTasks().filter((item) => (item._id || item.id) !== id))
    return { deleted: true }
  }
}

export async function signup(name, email, password) {
  if (location.hostname.endsWith('github.io')) return localSignup(name, email, password)
  try {
    return request('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) })
  } catch {
    return localSignup(name, email, password)
  }
}

export async function login(email, password) {
  if (location.hostname.endsWith('github.io')) return localLogin(email, password)
  try {
    return request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  } catch {
    return localLogin(email, password)
  }
}

export async function getCurrentUser() {
  if (location.hostname.endsWith('github.io')) return localPublicUser(localCurrentUser())
  try {
    return request('/auth/me')
  } catch {
    return localPublicUser(localCurrentUser())
  }
}

export async function logoutUser() {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    user.sessionToken = null
    writeLocal(LOCAL_USERS_KEY, users)
    return { signedOut: true }
  }
  try {
    return request('/auth/logout', { method: 'POST' })
  } catch {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    user.sessionToken = null
    writeLocal(LOCAL_USERS_KEY, users)
    return { signedOut: true }
  }
}

export async function saveUserSettings(settings) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    user.settings = { ...user.settings, ...settings }
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
  try {
    return request('/auth/settings', { method: 'PATCH', body: JSON.stringify(settings) })
  } catch {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    user.settings = { ...user.settings, ...settings }
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
}

export async function saveUserProfile(profile) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    if (profile.name !== undefined) user.name = String(profile.name).trim()
    if (profile.profilePhoto !== undefined) user.profilePhoto = String(profile.profilePhoto)
    if (profile.avatar !== undefined) user.avatar = String(profile.avatar)
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
  try {
    return request('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) })
  } catch {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    if (profile.name !== undefined) user.name = String(profile.name).trim()
    if (profile.profilePhoto !== undefined) user.profilePhoto = String(profile.profilePhoto)
    if (profile.avatar !== undefined) user.avatar = String(profile.avatar)
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
}
