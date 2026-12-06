export function Card({ className = '', children }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white shadow-card ${className}`}>
      {children}
    </section>
  )
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const styles = {
    primary: 'bg-pine-600 text-white hover:bg-pine-700',
    ghost: 'bg-white text-ink border border-slate-200 hover:bg-mist',
    amber: 'bg-amber-500 text-ink hover:brightness-95',
    danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-ink">
        {label}
        {hint && <span className="text-xs font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export const controlClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-pine-600 focus:ring-2 focus:ring-pine-100 disabled:bg-slate-50'

export function Stat({ label, value, detail }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-400">{detail}</p>}
    </Card>
  )
}

export function Empty({ title, body, action }) {
  return (
    <Card className="px-6 py-16 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`} />
}

export function Badge({ children }) {
  return <span className="rounded-full bg-pine-50 px-2.5 py-1 text-xs font-semibold text-pine-700">{children}</span>
}

export function CarMark({ className = 'h-16 w-16' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#E8F4EF" />
      <path d="M14 38h36l-4-10a6 6 0 0 0-5.5-3.5H24.2A6 6 0 0 0 18.8 28L14 38Z" fill="#176B55" />
      <path d="M12 38h40v6a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-6Z" fill="#115444" />
      <circle cx="22" cy="48" r="4" fill="#172B27" />
      <circle cx="42" cy="48" r="4" fill="#172B27" />
      <circle cx="22" cy="48" r="1.6" fill="#E9A23B" />
      <circle cx="42" cy="48" r="1.6" fill="#E9A23B" />
    </svg>
  )
}
