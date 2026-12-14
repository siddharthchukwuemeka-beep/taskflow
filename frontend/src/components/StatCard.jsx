import Icon from './Icon.jsx'

export default function StatCard({ label, value, note, icon, tone, progress }) {
  const toneClasses = {
    violet: 'bg-violet-50 text-violet-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  }

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_4px_18px_rgba(27,39,74,0.035)] sm:p-6">
      <div className="flex items-start justify-between">
        <p className="text-sm font-semibold text-slate-500">{label}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneClasses[tone]}`}>
          <Icon name={icon} size={19} />
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        <p className="pb-1 text-xs font-medium text-slate-400">{note}</p>
      </div>
      {progress !== undefined && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-label={`${progress}% complete`}>
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </article>
  )
}
