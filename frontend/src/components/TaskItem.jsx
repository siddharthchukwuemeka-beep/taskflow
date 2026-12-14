import Icon from './Icon.jsx'

const today = new Date()
today.setHours(0, 0, 0, 0)

const priorityStyles = {
  High: 'bg-rose-50 text-rose-600',
  Medium: 'bg-amber-50 text-amber-700',
  Low: 'bg-sky-50 text-sky-700',
}

function formatDueDate(date) {
  if (!date) return 'No due date'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function TaskItem({ task, onToggle, onEdit, onDelete, busy = false }) {
  return (
    <article className={`group flex gap-3 border-b border-slate-100 px-5 py-4 transition last:border-0 hover:bg-slate-50/70 sm:gap-4 sm:px-6 ${task.completed ? 'opacity-65' : ''}`}>
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        disabled={busy}
        aria-label={task.completed ? `Mark ${task.title} as pending` : `Mark ${task.title} as completed`}
        className={`mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border transition disabled:cursor-wait disabled:opacity-50 ${task.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent hover:border-indigo-500'}`}
      >
        <Icon name="check" size={13} className={busy ? 'animate-pulse' : ''} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className={`text-sm font-bold text-slate-800 ${task.completed ? 'text-slate-400 line-through' : ''}`}>{task.title}</h3>
          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${priorityStyles[task.priority]}`}>{task.priority}</span>
        </div>
        {task.description && <p className="mt-1 line-clamp-1 text-xs leading-5 text-slate-500">{task.description}</p>}
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
          <Icon name="calendar" size={14} />
          <span>{formatDueDate(task.dueDate)}</span>
          {task.dueDate && new Date(`${task.dueDate}T00:00:00`) < today && !task.completed && <span className="font-semibold text-rose-500">· Overdue</span>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 self-center opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <button type="button" onClick={() => onEdit(task)} disabled={busy} aria-label={`Edit ${task.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-wait disabled:opacity-50"><Icon name="edit" size={16} /></button>
        <button type="button" onClick={() => onDelete(task)} disabled={busy} aria-label={`Delete ${task.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-wait disabled:opacity-50"><Icon name="trash" size={16} /></button>
      </div>
    </article>
  )
}
