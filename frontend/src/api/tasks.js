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

export async function getTasks() {
  if (location.hostname.endsWith('github.io')) {
    try { return localTasks().map(normalizeTask) } catch { /* no signed-in local account */ }
  }
  try {
    const tasks = await request('/tasks')
    return tasks.map(normalizeTask)
  } catch (error) {
    if (location.hostname.endsWith('github.io')) {
      try { return localTasks().map(normalizeTask) } catch { /* no local account */ }
    }
    throw error
  }
}

export async function createTask(task) {
  if (location.hostname.endsWith('github.io')) {
    try {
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
    } catch { /* try remote MongoDB account */ }
  }

  try {
    return normalizeTask(await request('/tasks', {
      method: 'POST',
      body: JSON.stringify(toApiTask(task)),
    }))
  } catch (error) {
    throw error
  }
}

export async function updateTask(id, task) {
  if (location.hostname.endsWith('github.io')) {
    try {
      const tasks = localTasks()
      const index = tasks.findIndex((item) => (item._id || item.id) === id)
      if (index >= 0) {
        tasks[index] = { ...tasks[index], ...toApiTask(task), updatedAt: new Date().toISOString() }
        saveLocalTasks(tasks)
        return normalizeTask(tasks[index])
      }
    } catch { /* try remote MongoDB account */ }
  }
  return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(toApiTask(task)),
  }))
}

export async function setTaskCompletion(id, completed) {
  if (location.hostname.endsWith('github.io')) {
    try {
      const tasks = localTasks()
      const index = tasks.findIndex((item) => (item._id || item.id) === id)
      if (index >= 0) {
        tasks[index] = { ...tasks[index], completed, updatedAt: new Date().toISOString() }
        saveLocalTasks(tasks)
        return normalizeTask(tasks[index])
      }
    } catch { /* try remote MongoDB account */ }
  }
  return normalizeTask(await request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  }))
}

export async function deleteTask(id) {
  if (location.hostname.endsWith('github.io')) {
    try {
      const tasks = localTasks()
      if (tasks.some((item) => (item._id || item.id) === id)) {
        saveLocalTasks(tasks.filter((item) => (item._id || item.id) !== id))
        return { deleted: true }
      }
    } catch { /* try remote MongoDB account */ }
  }
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function signup(name, email, password) {
  if (location.hostname.endsWith('github.io')) return localSignup(name, email, password)
  return request('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) })
}

export async function login(email, password) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const localUser = users.find((user) => user.email === email.trim().toLowerCase())
    if (localUser) {
      if (localUser.password !== password) throw new Error('The password you entered is incorrect')
      localUser.sessionToken = newLocalToken()
      writeLocal(LOCAL_USERS_KEY, users)
      return { token: localUser.sessionToken, user: localPublicUser(localUser) }
    }
  }

  try {
    return await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }) })
  } catch (error) {
    throw error
  }
}

function localUsersHasData(users) {
  return Array.isArray(users) && users.length > 0
}

export async function forgotPassword(email) {
  if (location.hostname.endsWith('github.io')) {
    const normalizedEmail = email.trim().toLowerCase()
    const users = readLocal(LOCAL_USERS_KEY)
    const user = users.find((item) => item.email === normalizedEmail)
    if (!user) throw new Error('No account was found with this email address')

    const resetToken = newLocalToken()
    user.passwordResetToken = resetToken
    user.passwordResetExpires = Date.now() + 30 * 60 * 1000
    writeLocal(LOCAL_USERS_KEY, users)
    return { message: 'A reset token was generated. Enter a new password to continue.', resetToken }
  }

  return request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
}

export async function resetPassword(token, password) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = users.find((item) => item.passwordResetToken === token)
    if (!user || !user.passwordResetExpires || user.passwordResetExpires < Date.now()) {
      throw new Error('The password reset token is invalid or expired')
    }

    user.password = password
    user.passwordResetToken = null
    user.passwordResetExpires = null
    user.sessionToken = null
    writeLocal(LOCAL_USERS_KEY, users)
    localStorage.removeItem('taskflow_token')
    localStorage.removeItem('taskflow_signed_in')
    return { message: 'Password updated successfully. Please sign in again.' }
  }

  return request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) })
}

export async function getCurrentUser() {
  if (location.hostname.endsWith('github.io')) {
    try {
      const user = localCurrentUser()
      const cachedPhoto = localStorage.getItem('taskflow_profile_photo') || ''
      if (!user.profilePhoto && cachedPhoto) user.profilePhoto = cachedPhoto
      const publicUser = localPublicUser(user)
      if (publicUser.profilePhoto) localStorage.setItem('taskflow_profile_photo', publicUser.profilePhoto)
      return publicUser
    } catch { /* fall through */ }
  }
  return request('/auth/me')
}

export async function logoutUser() {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    try {
      const user = localCurrentUser()
      user.sessionToken = null
      writeLocal(LOCAL_USERS_KEY, users)
    } catch { /* no local session */ }
    localStorage.removeItem('taskflow_token')
    localStorage.removeItem('taskflow_signed_in')
    return { signedOut: true }
  }
  return request('/auth/logout', { method: 'POST' })
}

export async function saveUserSettings(settings) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    user.settings = { ...user.settings, ...settings }
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
  return request('/auth/settings', { method: 'PATCH', body: JSON.stringify(settings) })
}

export async function saveUserProfile(profile) {
  if (location.hostname.endsWith('github.io')) {
    const users = readLocal(LOCAL_USERS_KEY)
    const user = localCurrentUser()
    if (profile.name !== undefined) user.name = String(profile.name).trim()
    if (profile.profilePhoto !== undefined) {
      user.profilePhoto = String(profile.profilePhoto)
      localStorage.setItem('taskflow_profile_photo', profile.profilePhoto)
    }
    if (profile.avatar !== undefined) user.avatar = String(profile.avatar)
    writeLocal(LOCAL_USERS_KEY, users)
    return localPublicUser(user)
  }
  return request('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) })
}
