import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from './components/Icon.jsx'
import Sidebar from './components/Sidebar.jsx'
import StatCard from './components/StatCard.jsx'
import TaskForm from './components/TaskForm.jsx'
import TaskItem from './components/TaskItem.jsx'
import { createTask, deleteTask, forgotPassword, getTasks, getCurrentUser, login, logoutUser, resetPassword, saveUserProfile, saveUserSettings, setTaskCompletion, signup, updateTask } from './api/tasks.js'

const filters = [
  { label: 'All tasks', value: 'all' },
  { label: 'In progress', value: 'pending' },
  { label: 'Completed', value: 'completed' },
]

const profileAvatars = [
  { id: 'avatar-sunrise', emoji: '🌅', label: 'Sunrise', gradient: 'linear-gradient(135deg,#f59e0b,#fb7185)' },
  { id: 'avatar-ocean', emoji: '🌊', label: 'Ocean', gradient: 'linear-gradient(135deg,#06b6d4,#6366f1)' },
  { id: 'avatar-forest', emoji: '🌿', label: 'Forest', gradient: 'linear-gradient(135deg,#10b981,#84cc16)' },
  { id: 'avatar-violet', emoji: '🔮', label: 'Violet', gradient: 'linear-gradient(135deg,#8b5cf6,#ec4899)' },
  { id: 'avatar-night', emoji: '🌙', label: 'Night', gradient: 'linear-gradient(135deg,#1e293b,#475569)' },
  { id: 'avatar-bloom', emoji: '🌸', label: 'Bloom', gradient: 'linear-gradient(135deg,#fb7185,#f9a8d4)' },
]

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function getTodayLabel() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyTaskIds, setBusyTaskIds] = useState([])
  const [formError, setFormError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeView, setActiveView] = useState('Overview')
  const [search, setSearch] = useState('')
  const [formTask, setFormTask] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notificationsRead, setNotificationsRead] = useState(false)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('signin')
  const [authName, setAuthName] = useState(() => localStorage.getItem('taskflow_name') || 'Alex Morgan')
  const [authEmail, setAuthEmail] = useState(() => localStorage.getItem('taskflow_email') || '')
  const [authPassword, setAuthPassword] = useState('')
  const [signedIn, setSignedIn] = useState(() => localStorage.getItem('taskflow_signed_in') === 'true')
  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('taskflow_settings')) || { emailAlerts: true, pushAlerts: false, showCompleted: true, compactList: false, theme: 'light' }
    } catch {
      return { emailAlerts: true, pushAlerts: false, showCompleted: true, compactList: false, theme: 'light' }
    }
  })
  const [profilePhoto, setProfilePhoto] = useState(() => localStorage.getItem('taskflow_profile_photo') || '')
  const [selectedAvatar, setSelectedAvatar] = useState(() => localStorage.getItem('taskflow_avatar') || 'avatar-sunrise')
  const [resetToken, setResetToken] = useState('')
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [resetMode, setResetMode] = useState(false)
  const [authFeedback, setAuthFeedback] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('taskflow_token')) return
    getCurrentUser()
      .then((user) => {
        setAuthName(user.name)
        setAuthEmail(user.email)
        setProfilePhoto(user.profilePhoto || localStorage.getItem('taskflow_profile_photo') || '')
        setSelectedAvatar(user.avatar || 'avatar-sunrise')
        localStorage.setItem('taskflow_profile_photo', user.profilePhoto || '')
        localStorage.setItem('taskflow_avatar', user.avatar || 'avatar-sunrise')
        setSettings(user.settings)
        localStorage.setItem('taskflow_settings', JSON.stringify(user.settings))
        document.documentElement.classList.toggle('dark', user.settings.theme === 'dark')
        setSignedIn(true)
      })
      .catch(() => {
        localStorage.removeItem('taskflow_signed_in')
        localStorage.removeItem('taskflow_token')
        setSignedIn(false)
      })
  }, [])

  const loadTasks = useCallback(async () => {
    try {
      setTasks(await getTasks())
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  function retryLoadingTasks() {
    setLoading(true)
    setLoadError('')
    loadTasks()
  }

  useEffect(() => {
    let active = true
    if (!localStorage.getItem('taskflow_token')) {
      setLoading(false)
      setAuthOpen(true)
      return () => { active = false }
    }
    getTasks()
      .then((loadedTasks) => {
        if (active) setTasks(loadedTasks)
      })
      .catch((error) => {
        if (active) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const completedCount = tasks.filter((task) => task.completed).length
  const pendingCount = tasks.length - completedCount
  const completionRate = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0

  const visibleTasks = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return tasks.filter((task) => {
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'completed' ? task.completed : !task.completed)
      const matchesUpcoming = activeView !== 'Upcoming' || (!task.completed && task.dueDate)
      const matchesUpcomingDate = activeView !== 'Upcoming' || (task.dueDate && new Date(`${task.dueDate}T00:00:00`) >= today)
      const matchesCompletedPreference = settings.showCompleted || statusFilter === 'completed' || !task.completed
      const query = search.trim().toLowerCase()
      const matchesSearch = !query || `${task.title} ${task.description} ${task.priority}`.toLowerCase().includes(query)
      return matchesStatus && matchesUpcoming && matchesUpcomingDate && matchesCompletedPreference && matchesSearch
    })
  }, [tasks, statusFilter, search, activeView, settings.showCompleted])

  function showToast(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 3800)
  }

  function showAuthFeedback(message) {
    setAuthFeedback(message)
  }

  function handleNavigation(view, filter) {
    setActiveView(view)
    setStatusFilter(filter)
  }

  async function handleSave(taskData) {
    setSaving(true)
    setFormError('')
    try {
      const savedTask = formTask
        ? await updateTask(formTask.id, taskData)
        : await createTask(taskData)
      setTasks((current) => formTask
        ? current.map((task) => task.id === savedTask.id ? savedTask : task)
        : [savedTask, ...current])
      showToast(formTask ? 'Task updated successfully' : 'Your new task is ready')
      setFormOpen(false)
      setFormTask(null)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  function openCreateForm() {
    setFormTask(null)
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(task) {
    setFormTask(task)
    setFormError('')
    setFormOpen(true)
  }

  async function handleDelete(task) {
    if (!window.confirm(`Delete “${task.title}”? This can't be undone.`)) return

    setBusyTaskIds((current) => [...current, task.id])
    try {
      await deleteTask(task.id)
      setTasks((current) => current.filter((item) => item.id !== task.id))
      showToast('Task deleted')
    } catch (error) {
      showToast(error.message)
    } finally {
      setBusyTaskIds((current) => current.filter((id) => id !== task.id))
    }
  }

  async function handleToggle(id) {
    const task = tasks.find((item) => item.id === id)
    if (!task) return

    setBusyTaskIds((current) => [...current, id])
    try {
      const updatedTask = await setTaskCompletion(id, !task.completed)
      setTasks((current) => current.map((item) => item.id === id ? updatedTask : item))
      showToast(updatedTask.completed ? 'Nice work — task completed!' : 'Task moved back to in progress')
    } catch (error) {
      showToast(error.message)
    } finally {
      setBusyTaskIds((current) => current.filter((taskId) => taskId !== id))
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const overdueTasks = tasks.filter((task) => !task.completed && task.dueDate && new Date(`${task.dueDate}T00:00:00`) < today)
  const dueSoonTasks = tasks.filter((task) => !task.completed && task.dueDate && new Date(`${task.dueDate}T00:00:00`) >= today)
  const notifications = [
    ...overdueTasks.slice(0, 3).map((task) => ({ id: `overdue-${task.id}`, title: 'Task overdue', text: task.title, tone: 'rose' })),
    ...dueSoonTasks.slice(0, 3).map((task) => ({ id: `due-${task.id}`, title: 'Upcoming deadline', text: task.title, tone: 'amber' })),
  ]

  async function updateSetting(key, value) {
    const next = { ...settings, [key]: value }
    setSettings(next)
    localStorage.setItem('taskflow_settings', JSON.stringify(next))
    if (key === 'theme') document.documentElement.classList.toggle('dark', value === 'dark')
    if (localStorage.getItem('taskflow_token')) {
      try { await saveUserSettings(next) } catch (error) { showToast(error.message) }
    }
  }

  async function handleAuthSubmit(event) {
    event.preventDefault()
    const name = authName.trim()
    const email = authEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthFeedback('Enter a valid email address')
      return
    }

    if (!email || authPassword.length < 6 || (authMode === 'signup' && !name)) {
      showAuthFeedback(authMode === 'signup' ? 'Enter your name, email, and a 6-character password' : 'Enter your email and a 6-character password')
      return
    }

    try {
      const result = authMode === 'signup'
        ? await signup(name, email, authPassword)
        : await login(email, authPassword)
      localStorage.setItem('taskflow_token', result.token)
      localStorage.setItem('taskflow_name', result.user.name)
      localStorage.setItem('taskflow_email', result.user.email)
      localStorage.setItem('taskflow_signed_in', 'true')
      setAuthName(result.user.name)
      setAuthEmail(result.user.email)
      setProfilePhoto(result.user.profilePhoto || '')
      setSelectedAvatar(result.user.avatar || 'avatar-sunrise')
      setSettings(result.user.settings)
      localStorage.setItem('taskflow_settings', JSON.stringify(result.user.settings))
      localStorage.setItem('taskflow_profile_photo', result.user.profilePhoto || '')
      localStorage.setItem('taskflow_avatar', result.user.avatar || 'avatar-sunrise')
      document.documentElement.classList.toggle('dark', result.user.settings.theme === 'dark')
      setSignedIn(true)
      setAuthOpen(false)
      setAuthPassword('')
      showToast(authMode === 'signup' ? 'Account created and signed in' : 'Welcome back')
      setLoading(true)
      setTasks(await getTasks())
      setLoading(false)
    } catch (error) {
      showAuthFeedback(error.message)
    }
  }

  async function handleSignOut() {
    try { await logoutUser() } catch { /* clear local session even if API is unavailable */ }
    localStorage.removeItem('taskflow_signed_in')
    localStorage.removeItem('taskflow_token')
    setSignedIn(false)
    setTasks([])
    setAuthOpen(true)
    setAuthMode('signin')
  }

  const initials = authName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'AM'

  async function handleProfileSave() {
    if (!signedIn) {
      setAuthOpen(true)
      return
    }
    try {
      const user = await saveUserProfile({ name: authName, profilePhoto, avatar: selectedAvatar })
      setAuthName(user.name)
      setProfilePhoto(user.profilePhoto)
      setSelectedAvatar(user.avatar)
      localStorage.setItem('taskflow_name', user.name)
      localStorage.setItem('taskflow_profile_photo', user.profilePhoto || '')
      localStorage.setItem('taskflow_avatar', user.avatar)
      showToast('Profile saved')
    } catch (error) {
      showToast(error.message)
    }
  }

  function handlePhotoUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast('Please choose an image smaller than 8 MB')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const canvas = document.createElement('canvas')
        const size = 480
        canvas.width = size
        canvas.height = size
        const context = canvas.getContext('2d')
        const scale = Math.max(size / image.width, size / image.height)
        const width = image.width * scale
        const height = image.height * scale
        context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)
        setProfilePhoto(canvas.toDataURL('image/jpeg', 0.82))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  async function handleForgotPassword() {
    if (!authEmail) {
      showAuthFeedback('Enter your email first')
      return
    }
    try {
      const result = await forgotPassword(authEmail)
      if (result.resetToken) {
        setResetMode(true)
        setResetToken(result.resetToken)
      } else {
        setResetMode(false)
      }
      showAuthFeedback(result.resetToken ? 'A reset token was generated. Enter a new password to continue.' : result.message)
    } catch (error) {
      showAuthFeedback(error.message)
    }
  }

  async function handleResetPassword() {
    if (!resetToken || resetPasswordValue.length < 6) {
      showAuthFeedback('Enter the reset token and a 6-character new password')
      return
    }
    try {
      const result = await resetPassword(resetToken, resetPasswordValue)
      showAuthFeedback(result.message)
      setResetToken('')
      setResetPasswordValue('')
      setResetMode(false)
      setResetToken('')
      setAuthMode('signin')
      setSignedIn(false)
      setAuthPassword('')
      setAuthOpen(true)
    } catch (error) {
      showAuthFeedback(error.message)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-800 lg:flex">
      <Sidebar activeView={activeView} onNavigate={handleNavigation} onProfile={() => handleNavigation('Profile', 'all')} onSettings={() => handleNavigation('Settings', 'all')} taskCount={tasks.length} />

      <main className="min-w-0 flex-1 px-5 pb-10 sm:px-8 lg:px-11 lg:py-8 xl:px-14">
        <header className="flex items-center justify-between gap-4 py-5 lg:py-0">
          <div>
            <p className="hidden text-xs font-medium text-slate-400 sm:block">{getTodayLabel()}</p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:mt-1 sm:text-2xl">{getGreeting()}, {signedIn ? authName.split(' ')[0] : 'Alex'} <span aria-hidden="true">☀️</span></h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">Here’s what’s happening with your tasks today.</p>
          </div>
          <div className="relative flex items-center gap-2 sm:gap-3">
            {globalSearchOpen && <label className="relative hidden w-52 sm:block"><span className="sr-only">Global task search</span><Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input autoFocus id="global-task-search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === 'Escape' && setGlobalSearchOpen(false)} placeholder="Search everything..." className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /><button type="button" aria-label="Close global search" onClick={() => setGlobalSearchOpen(false)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="close" size={14} /></button></label>}
            {!globalSearchOpen && <button type="button" aria-label="Open global search" onClick={() => setGlobalSearchOpen(true)} className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600 sm:flex"><Icon name="search" size={18} /></button>}
            <div className="relative">
              <button type="button" aria-label="Notifications" onClick={() => { setNotificationsOpen((open) => !open); setNotificationsRead(true) }} className="relative hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600 sm:flex"><Icon name="bell" size={18} />{!notificationsRead && notifications.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />}</button>
              {notificationsOpen && <div className="absolute right-0 top-12 z-40 w-[min(21rem,calc(100vw-2.5rem))] rounded-2xl border border-slate-100 bg-white p-2 shadow-2xl"><div className="flex items-center justify-between px-3 py-2"><p className="text-sm font-bold text-slate-900">Notifications</p><button type="button" onClick={() => setNotificationsRead(true)} className="text-xs font-semibold text-indigo-600">Mark all read</button></div>{notifications.length ? notifications.map((item) => <button key={item.id} type="button" onClick={() => { setNotificationsOpen(false); handleNavigation('Upcoming', 'pending') }} className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left hover:bg-slate-50"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.tone === 'rose' ? 'bg-rose-500' : 'bg-amber-500'}`} /><span><span className="block text-xs font-bold text-slate-800">{item.title}</span><span className="mt-0.5 block text-xs text-slate-500">{item.text}</span></span></button>) : <p className="px-3 py-8 text-center text-sm text-slate-400">You’re all caught up!</p>}</div>}
            </div>
            <button type="button" onClick={() => setAuthOpen(true)} aria-label="Open account" className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full ring-2 ring-white">{profilePhoto ? <img src={profilePhoto} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-lg" style={{ background: profileAvatars.find((item) => item.id === selectedAvatar)?.gradient || profileAvatars[0].gradient }}>{profileAvatars.find((item) => item.id === selectedAvatar)?.emoji || initials}</span>}</button>
          </div>
        </header>

        {activeView !== 'Settings' && activeView !== 'Profile' && <>
          <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:mt-9 xl:grid-cols-3" aria-label="Task statistics">
            <StatCard label="Total tasks" value={tasks.length} note="in your list" icon="grid" tone="violet" />
            <StatCard label="Completed" value={completedCount} note={`${completionRate}% of total`} icon="check" tone="green" progress={completionRate} />
            <StatCard label="In progress" value={pendingCount} note="left to do" icon="calendar" tone="amber" />
          </section>

          <section className="mt-7 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_18px_rgba(27,39,74,0.035)] sm:mt-9" aria-labelledby="task-list-heading">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 sm:py-6 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="task-list-heading" className="text-lg font-bold tracking-tight text-slate-900">{activeView === 'Upcoming' ? 'Upcoming tasks' : 'My tasks'}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">{visibleTasks.length}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">{activeView === 'Upcoming' ? 'Plan ahead for deadlines that are still on the way.' : 'Keep your momentum going, one task at a time.'}</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="relative min-w-0 sm:w-48">
                  <span className="sr-only">Search tasks</span>
                  <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input id="task-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks..." className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />
                </label>
                <button type="button" onClick={openCreateForm} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700"><Icon name="plus" size={18} />New task</button>
              </div>
            </div>

            <div className="flex gap-5 overflow-x-auto border-b border-slate-100 px-5 sm:gap-6 sm:px-6" role="tablist" aria-label="Filter tasks by status">
              {filters.map((filter) => (
                <button key={filter.value} type="button" role="tab" aria-selected={statusFilter === filter.value} onClick={() => setStatusFilter(filter.value)} className={`relative shrink-0 py-3.5 text-xs font-semibold transition sm:text-sm ${statusFilter === filter.value ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-700'}`}>
                  {filter.label}
                  {statusFilter === filter.value && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-indigo-600" />}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 px-6 py-14 text-sm font-medium text-slate-500" role="status"><span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />Loading your tasks...</div>
            ) : loadError ? (
              <div className="px-6 py-12 text-center" role="alert">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><Icon name="close" size={24} /></span>
                <h3 className="mt-4 text-sm font-bold text-slate-800">Couldn’t load your tasks</h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{loadError}</p>
                <button type="button" onClick={retryLoadingTasks} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Try again</button>
              </div>
            ) : visibleTasks.length > 0 ? (
              <div className={settings.compactList ? 'divide-y divide-slate-50 [&>article]:py-2' : ''}>{visibleTasks.map((task) => <TaskItem key={task.id} task={task} onToggle={handleToggle} onEdit={openEditForm} onDelete={handleDelete} busy={busyTaskIds.includes(task.id)} />)}</div>
            ) : (
              <div className="px-6 py-14 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500"><Icon name={search ? 'search' : 'check'} size={25} /></span>
                <h3 className="mt-4 text-sm font-bold text-slate-800">{search ? 'No matching tasks' : statusFilter === 'completed' ? 'Nothing completed just yet' : 'You’re all caught up!'}</h3>
                <p className="mx-auto mt-1 max-w-xs text-sm text-slate-400">{search ? 'Try another search, or clear the search field.' : statusFilter === 'completed' ? 'Finished tasks will show up here. You’ve got this!' : 'There are no tasks here right now. Add one to get started.'}</p>
                {!search && statusFilter !== 'completed' && <button type="button" onClick={openCreateForm} className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700">Create your first task <span aria-hidden="true">→</span></button>}
              </div>
            )}
          </section>
        </>}

        {activeView === 'Settings' && <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_18rem]">
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
            <div className="border-b border-slate-100 px-6 py-5"><h2 className="text-lg font-bold text-slate-900">Preferences</h2><p className="mt-1 text-sm text-slate-400">Personalize notifications and your task view.</p></div>
            <div className="divide-y divide-slate-100">
              {[['emailAlerts','Email reminders','Receive a summary for upcoming and overdue tasks'],['pushAlerts','In-app notifications','Show notifications for deadlines'],['showCompleted','Show completed tasks','Keep completed tasks in the main task view'],['compactList','Compact task list','Use tighter spacing for more tasks on screen'],['theme','Dark mode','Use a dark color theme across TaskFlow']].map(([key,title,description]) => { const enabled = key === 'theme' ? settings.theme === 'dark' : settings[key]; return <div key={key} className="flex items-center justify-between gap-4 px-6 py-5"><div><p className="text-sm font-bold text-slate-800">{title}</p><p className="mt-1 text-xs text-slate-400">{description}</p></div><button type="button" role="switch" aria-checked={enabled} onClick={() => updateSetting(key, key === 'theme' ? (settings.theme === 'dark' ? 'light' : 'dark') : !settings[key])} className={`relative h-6 w-11 shrink-0 rounded-full transition ${enabled ? 'bg-indigo-600' : 'bg-slate-200'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${enabled ? 'left-6' : 'left-1'}`} /></button></div> })}
            </div>
          </div>
          <aside className="rounded-2xl border border-slate-100 bg-white p-6"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4d7c7] text-sm font-bold text-[#8b5945]">{initials}</span><h3 className="mt-4 font-bold text-slate-900">{signedIn ? authName : 'Guest account'}</h3><p className="mt-1 text-sm text-slate-400">{signedIn ? authEmail : 'Sign in to personalize TaskFlow'}</p><button type="button" onClick={() => signedIn ? handleSignOut() : setAuthOpen(true)} className="mt-5 w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:border-indigo-200 hover:text-indigo-600">{signedIn ? 'Sign out' : 'Sign in'}</button></aside>
        </section>}

        {activeView === 'Profile' && <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_18rem]">
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
            <div className="border-b border-slate-100 px-6 py-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Personal workspace</p><h2 className="mt-1 text-lg font-bold text-slate-900">Profile</h2><p className="mt-1 text-sm text-slate-400">Choose how you appear across TaskFlow.</p></div>
            <div className="space-y-7 p-6">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                {profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-24 w-24 rounded-full object-cover ring-4 ring-indigo-100" /> : <div className="flex h-24 w-24 items-center justify-center rounded-full text-3xl shadow-inner ring-4 ring-indigo-100" style={{ background: profileAvatars.find((item) => item.id === selectedAvatar)?.gradient || profileAvatars[0].gradient }}><span aria-hidden="true">{profileAvatars.find((item) => item.id === selectedAvatar)?.emoji || '🌅'}</span></div>}
                <div><label htmlFor="profile-photo" className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600">Upload from gallery</label><input id="profile-photo" type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" /><button type="button" onClick={() => setProfilePhoto('')} className="ml-3 text-sm font-semibold text-slate-400 hover:text-rose-500">Remove</button><p className="mt-2 text-xs text-slate-400">JPG, PNG, or other images up to 8 MB.</p></div>
              </div>
              <label className="block max-w-md text-sm font-semibold text-slate-700">Display name<input value={authName} onChange={(event) => setAuthName(event.target.value)} maxLength={80} className="form-field mt-1.5" /></label>
              <div><p className="mb-3 text-sm font-bold text-slate-800">Choose an avatar</p><div className="grid grid-cols-3 gap-3 sm:grid-cols-6">{profileAvatars.map((avatar) => <button key={avatar.id} type="button" aria-label={avatar.label} aria-pressed={selectedAvatar === avatar.id} onClick={() => { setSelectedAvatar(avatar.id); setProfilePhoto('') }} className={`flex aspect-square items-center justify-center rounded-2xl text-2xl transition hover:-translate-y-0.5 ${selectedAvatar === avatar.id ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white' : 'ring-1 ring-slate-200'}`} style={{ background: avatar.gradient }}><span>{avatar.emoji}</span></button>)}</div></div>
              <div className="flex justify-end"><button type="button" onClick={handleProfileSave} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700">Save profile</button></div>
            </div>
          </div>
          <aside className="rounded-2xl border border-slate-100 bg-white p-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Preview</p>{profilePhoto ? <img src={profilePhoto} alt="Profile preview" className="mx-auto mt-5 h-24 w-24 rounded-full object-cover ring-4 ring-indigo-100" /> : <div className="mx-auto mt-5 flex h-24 w-24 items-center justify-center rounded-full text-3xl ring-4 ring-indigo-100" style={{ background: profileAvatars.find((item) => item.id === selectedAvatar)?.gradient || profileAvatars[0].gradient }}>{profileAvatars.find((item) => item.id === selectedAvatar)?.emoji}</div>}<h3 className="mt-4 text-center font-bold text-slate-900">{authName || 'Your name'}</h3><p className="mt-1 text-center text-sm text-slate-400">{authEmail || 'Guest account'}</p></aside>
        </section>}

        {activeView === 'Settings' && <p className="mt-5 text-center text-xs text-slate-400">Preferences are saved on this device.</p>}
        {activeView === 'Profile' && <p className="mt-5 text-center text-xs text-slate-400">Profile changes are saved to your account.</p>}
        {!['Settings', 'Profile'].includes(activeView) && <p className="mt-5 text-center text-xs text-slate-400">A little progress each day adds up to big results. <span aria-hidden="true">✨</span></p>}
      </main>

      {formOpen && <TaskForm task={formTask} onClose={() => { if (!saving) { setFormOpen(false); setFormTask(null); setFormError('') } }} onSave={handleSave} saving={saving} error={formError} />}
      {authOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/25 p-4" onMouseDown={(event) => event.target === event.currentTarget && setAuthOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="auth-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"><div className="mb-5 flex items-center gap-3"><img src={`${import.meta.env.BASE_URL}taskflow-logo.svg`} alt="TaskFlow" className="h-12 w-12 shrink-0 drop-shadow-md" /><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">TaskFlow account</p><p className="mt-0.5 text-sm text-slate-400">Your work, in flow.</p></div></div><div className="flex items-start justify-between"><div><h2 id="auth-title" className="text-2xl font-bold text-slate-900">{signedIn ? 'Your account' : authMode === 'signin' ? 'Welcome back' : 'Create your account'}</h2></div><button type="button" aria-label="Close account dialog" onClick={() => setAuthOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><Icon name="close" /></button></div>{!signedIn && <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">Name<input value={authName === 'Alex Morgan' ? '' : authName} onChange={(event) => setAuthName(event.target.value)} placeholder="Alex Morgan" className="form-field mt-1.5" /></label><label className="block text-sm font-semibold text-slate-700">Email<input type="email" value={authEmail} onChange={(event) => { setAuthEmail(event.target.value); setAuthFeedback('') }} placeholder="alex@example.com" className="form-field mt-1.5" /></label><label className="block text-sm font-semibold text-slate-700">Password<input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="At least 6 characters" className="form-field mt-1.5" /></label>{authFeedback && <p role="alert" className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2.5 text-sm font-medium text-indigo-700">{authFeedback}</p>}<button type="submit" className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200">{authMode === 'signin' ? 'Sign in' : 'Create account'}</button>{authMode === 'signin' && <div className="space-y-3"><button type="button" onClick={handleForgotPassword} className="w-full text-center text-sm font-semibold text-indigo-600">Forgot password?</button>{resetMode && <div className="grid gap-2 rounded-xl border border-slate-200 p-3"><input type="password" value={resetPasswordValue} onChange={(event) => setResetPasswordValue(event.target.value)} placeholder="New password (6+ characters)" className="form-field" /><button type="button" onClick={handleResetPassword} className="rounded-xl border border-indigo-200 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50">Reset password</button></div>}</div>}<button type="button" onClick={() => setAuthMode((mode) => mode === 'signin' ? 'signup' : 'signin')} className="w-full text-center text-sm font-semibold text-indigo-600">{authMode === 'signin' ? 'Create a new account' : 'Already have an account? Sign in'}</button></form>}
      {signedIn && <div className="mt-7"><div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4d7c7] text-sm font-bold text-[#8b5945]">{initials}</span><div><p className="font-bold text-slate-900">{authName}</p><p className="mt-1 text-sm text-slate-500">{authEmail}</p></div></div><button type="button" onClick={handleSignOut} className="mt-5 w-full rounded-xl border border-rose-200 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50">Sign out</button></div>}
      </section></div>}
      <div role="status" aria-live="polite" className={`fixed left-1/2 top-5 z-[90] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-950 px-5 py-3 text-center text-sm font-semibold text-white shadow-2xl transition-all ${toast ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'}`}>{toast}</div>
    </div>
  )
}
