import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from './components/Icon.jsx'
import Sidebar from './components/Sidebar.jsx'
import StatCard from './components/StatCard.jsx'
import TaskForm from './components/TaskForm.jsx'
import TaskItem from './components/TaskItem.jsx'
import { createTask, deleteTask, getTasks, setTaskCompletion, updateTask } from './api/tasks.js'

const filters = [
  { label: 'All tasks', value: 'all' },
  { label: 'In progress', value: 'pending' },
  { label: 'Completed', value: 'completed' },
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

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'completed' ? task.completed : !task.completed)
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${task.title} ${task.description}`.toLowerCase().includes(query)
    return matchesStatus && matchesSearch
  }), [tasks, statusFilter, search])

  function showToast(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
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

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-800 lg:flex">
      <Sidebar activeView={activeView} onNavigate={handleNavigation} taskCount={tasks.length} />

      <main className="min-w-0 flex-1 px-5 pb-10 sm:px-8 lg:px-11 lg:py-8 xl:px-14">
        <header className="flex items-center justify-between gap-4 py-5 lg:py-0">
          <div>
            <p className="hidden text-xs font-medium text-slate-400 sm:block">{getTodayLabel()}</p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:mt-1 sm:text-2xl">{getGreeting()}, Alex <span aria-hidden="true">☀️</span></h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">Here’s what’s happening with your tasks today.</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" aria-label="Search tasks" onClick={() => document.getElementById('task-search')?.focus()} className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600 sm:flex"><Icon name="search" size={18} /></button>
            <button type="button" aria-label="Notifications" onClick={() => showToast('You’re all caught up!')} className="relative hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600 sm:flex"><Icon name="bell" size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" /></button>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4d7c7] text-xs font-bold text-[#8b5945] ring-2 ring-white">AM</span>
          </div>
        </header>

        <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:mt-9 xl:grid-cols-3" aria-label="Task statistics">
          <StatCard label="Total tasks" value={tasks.length} note="in your list" icon="grid" tone="violet" />
          <StatCard label="Completed" value={completedCount} note={`${completionRate}% of total`} icon="check" tone="green" progress={completionRate} />
          <StatCard label="In progress" value={pendingCount} note="left to do" icon="calendar" tone="amber" />
        </section>

        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_18px_rgba(27,39,74,0.035)] sm:mt-9" aria-labelledby="task-list-heading">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-6 sm:py-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 id="task-list-heading" className="text-lg font-bold tracking-tight text-slate-900">My tasks</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">{visibleTasks.length}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">Keep your momentum going, one task at a time.</p>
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
            <div>{visibleTasks.map((task) => <TaskItem key={task.id} task={task} onToggle={handleToggle} onEdit={openEditForm} onDelete={handleDelete} busy={busyTaskIds.includes(task.id)} />)}</div>
          ) : (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500"><Icon name={search ? 'search' : 'check'} size={25} /></span>
              <h3 className="mt-4 text-sm font-bold text-slate-800">{search ? 'No matching tasks' : statusFilter === 'completed' ? 'Nothing completed just yet' : 'You’re all caught up!'}</h3>
              <p className="mx-auto mt-1 max-w-xs text-sm text-slate-400">{search ? 'Try another search, or clear the search field.' : statusFilter === 'completed' ? 'Finished tasks will show up here. You’ve got this!' : 'There are no tasks here right now. Add one to get started.'}</p>
              {!search && statusFilter !== 'completed' && <button type="button" onClick={openCreateForm} className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700">Create your first task <span aria-hidden="true">→</span></button>}
            </div>
          )}
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">A little progress each day adds up to big results. <span aria-hidden="true">✨</span></p>
      </main>

      {formOpen && <TaskForm task={formTask} onClose={() => { if (!saving) { setFormOpen(false); setFormTask(null); setFormError('') } }} onSave={handleSave} saving={saving} error={formError} />}
      <div role="status" aria-live="polite" className={`fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl transition-all ${toast ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}>{toast}</div>
    </div>
  )
}
