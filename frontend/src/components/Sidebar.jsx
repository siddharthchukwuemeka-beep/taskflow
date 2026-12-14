import Icon from './Icon.jsx'

const navigation = [
  { label: 'Overview', icon: 'grid', filter: 'all' },
  { label: 'My tasks', icon: 'check', filter: 'all' },
  { label: 'Upcoming', icon: 'calendar', filter: 'pending' },
]

export default function Sidebar({ activeView, onNavigate, taskCount }) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white px-5 py-4 lg:min-h-screen lg:w-[250px] lg:border-b-0 lg:border-r lg:px-6 lg:py-7">
      <a href="#home" className="mb-5 flex items-center gap-3 lg:mb-12" aria-label="TaskFlow home">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
          <Icon name="check" size={22} />
        </span>
        <span className="text-[19px] font-bold tracking-tight text-slate-900">taskflow<span className="text-indigo-600">.</span></span>
      </a>

      <nav aria-label="Main navigation" className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
        {navigation.map((item) => {
          const isActive = activeView === item.label
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.label, item.filter)}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition lg:w-full ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
            >
              <Icon name={item.icon} size={19} />
              {item.label}
              {item.label === 'My tasks' && <span className="ml-auto hidden rounded-md bg-white px-2 py-0.5 text-xs text-slate-500 lg:inline">{taskCount}</span>}
            </button>
          )
        })}
      </nav>

      <div className="my-7 hidden border-t border-slate-100 lg:block" />
      <p className="mb-3 hidden px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 lg:block">Workspace</p>
      <div className="hidden items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 lg:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-700">P</span>
        Personal
        <span className="ml-auto text-slate-400">⌄</span>
      </div>

      <div className="mt-auto hidden rounded-2xl bg-indigo-50 p-4 lg:block">
        <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm"><Icon name="sparkle" size={19} /></span>
        <p className="text-sm font-bold text-slate-800">Make room for focus</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">Little steps add up. Keep your tasks moving and celebrate your progress.</p>
      </div>

      <button type="button" className="mt-5 hidden items-center gap-3 border-t border-slate-100 pt-5 text-sm font-semibold text-slate-500 hover:text-slate-800 lg:flex">
        <Icon name="settings" size={19} /> Settings
      </button>
    </aside>
  )
}
