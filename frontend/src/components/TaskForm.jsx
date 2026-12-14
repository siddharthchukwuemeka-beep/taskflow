import { useState } from 'react'
import Icon from './Icon.jsx'

const emptyTask = { title: '', description: '', priority: 'Medium', dueDate: '' }

export default function TaskForm({ task, onClose, onSave, saving = false, error = '' }) {
  const [values, setValues] = useState(task ? { ...task } : emptyTask)
  const [validationError, setValidationError] = useState('')

  function updateField(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!values.title.trim()) {
      setValidationError('Please enter a task title.')
      return
    }
    if (values.title.trim().length > 120) {
      setValidationError('Task titles can be up to 120 characters.')
      return
    }
    if (values.description.trim().length > 1000) {
      setValidationError('Descriptions can be up to 1,000 characters.')
      return
    }
    setValidationError('')
    onSave({
      title: values.title.trim(),
      description: values.description.trim(),
      priority: values.priority,
      dueDate: values.dueDate || null,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="task-form-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Your workspace</p>
            <h2 id="task-form-title" className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{task ? 'Edit task' : 'Create a task'}</h2>
            <p className="mt-1 text-sm text-slate-500">A small step is still a step forward.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Icon name="close" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <label className="block text-sm font-semibold text-slate-700">
            Task title <span className="text-rose-500">*</span>
            <input autoFocus required maxLength={120} name="title" value={values.title} onChange={(event) => { updateField(event); setValidationError('') }} aria-invalid={Boolean(validationError && !values.title.trim())} aria-describedby={validationError ? 'task-form-error' : undefined} placeholder="e.g. Plan the week" className="form-field mt-1.5" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Description <span className="font-normal text-slate-400">(optional)</span>
            <textarea name="description" value={values.description} onChange={updateField} rows="3" maxLength={1000} placeholder="Add a little more detail..." className="form-field mt-1.5 resize-y" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Priority
              <select name="priority" value={values.priority} onChange={updateField} className="form-field mt-1.5">
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Due date <span className="font-normal text-slate-400">(optional)</span>
              <input type="date" name="dueDate" value={values.dueDate || ''} onChange={updateField} className="form-field mt-1.5" />
            </label>
          </div>
          {(validationError || error) && <p id="task-form-error" role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{validationError || error}</p>}
          <div className="flex justify-end gap-3 pt-3">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"><Icon name="check" size={17} />{saving ? 'Saving...' : task ? 'Save changes' : 'Add task'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
