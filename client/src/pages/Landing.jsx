// The public home page: what CoachDesk does, with Register and Login buttons.
import { Link, Navigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Logo } from '../components/AppLayout'

const YEAR = new Date().getFullYear()

const FEATURES = [
  { title: 'Attendance in 30 seconds', text: 'Pick a batch, tap “Mark all present”, then tap the few who are absent.' },
  { title: 'Fees you never lose track of', text: 'See who has paid, who is due and who is overdue for every month.' },
  { title: 'Marks with real insight', text: 'Score trend, weak topics and rank in the batch for every student.' },
  { title: 'A view for parents', text: 'Parents check attendance, fees and results on their phone, without calling you.' },
]

export default function Landing() {
  const { user } = useAuth()
  if (user) return <Navigate to={homePath(user.role)} replace />

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Link to="/login" className="rounded-md px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900">
            Log in
          </Link>
          <Link to="/register" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
            Register your centre
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-16 sm:pt-24">
        <p className="text-sm font-medium text-neutral-500">For coaching and tuition centres</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
          Run your coaching centre without registers.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-neutral-600">
          Students, batches, attendance, fees and test marks in one simple app, with a separate view for parents.
          Set up in under 10 minutes.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/register" className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800">
            Register your centre
          </Link>
          <Link to="/login" className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50">
            Log in
          </Link>
        </div>
      </section>

      <section className="border-t border-neutral-200 bg-neutral-50">
        <div className="mx-auto grid max-w-5xl gap-px overflow-hidden px-6 py-16 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="py-5 pr-8">
              <h3 className="text-base font-semibold text-neutral-900">{f.title}</h3>
              <p className="mt-1.5 text-sm text-neutral-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-6 py-8 text-sm text-neutral-500">© {YEAR} CoachDesk</footer>
    </div>
  )
}
