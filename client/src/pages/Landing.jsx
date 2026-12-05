// The public home page: what CoachDesk does, features, pricing and sign-up.
// Logged-in users skip it and go straight to their home page in the app.
import { Link, Navigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Logo } from '../components/AppLayout'
import Icon from '../components/icons'

const YEAR = new Date().getFullYear()

// Set VITE_CONTACT_EMAIL in client/.env to show a contact address in the footer.
const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL

const FEATURES = [
  { icon: 'attendance', title: 'Attendance in 30 seconds', text: 'Pick a batch, tap “Mark all present”, then tap the few who are absent. Works on any phone.' },
  { icon: 'fees', title: 'Fee tracking & reminders', text: 'See who has paid, who is due and who is overdue, with printable receipts. WhatsApp reminders coming soon.' },
  { icon: 'tests', title: 'Tests & weak-topic analytics', text: 'Enter marks once. See each student’s score trend, rank in the batch and the topics they need to practise.' },
  { icon: 'smartphone', title: 'Parent app', text: 'Parents check attendance, fees and test results on their phone, without calling the centre.' },
  { icon: 'inbox', title: 'Enquiry tracking', text: 'Log walk-in and phone enquiries, set follow-ups and turn an enquiry into a student in one click.', soon: true },
  { icon: 'alert', title: 'Students-at-risk alerts', text: 'Every morning, see which students are slipping on attendance, marks or fees, so you can call the parent early.' },
]

const PLANS = [
  { name: 'Starter', price: 299, students: 100, note: 'For small tuition centres' },
  { name: 'Growth', price: 499, students: 300, note: 'For growing coaching centres', highlight: true },
]

const PLAN_INCLUDES = ['All features included', '14-day free trial', 'No card needed', 'Owner, teacher and parent logins']

export default function Landing() {
  const { user } = useAuth()
  if (user) return <Navigate to={homePath(user.role)} replace />

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/"><Logo /></Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#features" className="hidden rounded-md px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900 sm:block">Features</a>
            <a href="#pricing" className="hidden rounded-md px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900 sm:block">Pricing</a>
            <Link to="/login" className="rounded-md px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900">Login</Link>
            <Link to="/register" className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Start free trial
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <p className="text-sm font-medium text-neutral-500">For coaching and tuition centres</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          Run your coaching centre <span className="text-brand-600">without registers.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-neutral-600">
          Attendance, fees, tests and parent updates in one simple app — plus alerts for what needs your attention today.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/register" className="rounded-md bg-brand-600 px-5 py-3 text-sm font-medium text-white hover:bg-brand-700">
            Start 14-day free trial
          </Link>
          <span className="text-sm text-neutral-500">No card needed · Set up in 10 minutes</span>
        </div>

        <Preview />
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-14 border-t border-neutral-200 bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Everything a small centre needs. Nothing it doesn’t.</h2>
          <p className="mt-2 max-w-2xl text-neutral-600">Built for centres with 50–300 students, run from a phone or a laptop.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-lg border border-neutral-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                    <Icon name={f.icon} size={17} />
                  </span>
                  {f.soon && (
                    <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-neutral-500">Coming soon</span>
                  )}
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-neutral-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-14 border-t border-neutral-200">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Simple pricing</h2>
          <p className="mt-2 text-neutral-600">Every plan includes every feature. Pay monthly, cancel anytime.</p>
          <div className="mt-10 grid max-w-3xl gap-4 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div key={plan.name} className={`rounded-lg border bg-white p-6 ${plan.highlight ? 'border-brand-600' : 'border-neutral-200'}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{plan.name}</h3>
                  {plan.highlight && <span className="rounded bg-brand-600 px-2 py-0.5 text-[11px] font-medium text-white">Popular</span>}
                </div>
                <p className="mt-1 text-sm text-neutral-500">{plan.note}</p>
                <p className="mt-5 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight">₹{plan.price}</span>
                  <span className="text-sm text-neutral-500">/month</span>
                </p>
                <p className="mt-1 text-sm font-medium text-neutral-700">Up to {plan.students} students</p>
                <ul className="mt-5 space-y-2 border-t border-neutral-100 pt-5">
                  {PLAN_INCLUDES.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-neutral-700">
                      <Icon name="check" size={15} strokeWidth={2.25} className="text-neutral-900" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`mt-6 block rounded-md px-4 py-2.5 text-center text-sm font-medium ${
                    plan.highlight ? 'bg-brand-600 text-white hover:bg-brand-700' : 'border border-neutral-300 text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  Start 14-day free trial
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {YEAR} CoachDesk</span>
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-neutral-900">
              {CONTACT_EMAIL}
            </a>
          )}
        </div>
      </footer>
    </div>
  )
}

// A small picture of the app made from HTML (sample numbers), so visitors
// see what they get without needing screenshots.
function Preview() {
  const stats = [
    ['Active students', '148'],
    ['Attendance today', '91%'],
    ['Collected this month', '₹1,84,500'],
    ['Pending fees', '₹42,000'],
  ]
  const alerts = [
    ['Kavya N.', 'Attendance fell to 60% (absent 4 of last 10 classes)'],
    ['Aditya K.', 'Scored 35% in Physics – Unit test'],
    ['Tanvi S.', '₹1,500 fee overdue for 45 days'],
  ]
  return (
    <div className="mt-14 rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3 sm:p-5" aria-label="Example of the CoachDesk dashboard">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-neutral-200 bg-white px-4 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">{label}</p>
            <p className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
          <p className="text-sm font-semibold">Needs attention</p>
          <span className="h-2 w-2 rounded-full bg-amber-500" />
        </div>
        <ul>
          {alerts.map(([name, reason]) => (
            <li key={name} className="flex flex-col gap-0.5 border-b border-neutral-100 px-4 py-2.5 last:border-0 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium">{name}</span>
              <span className="flex items-center gap-2 text-xs text-neutral-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                {reason}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-2 text-center text-[11px] text-neutral-400">Example data</p>
    </div>
  )
}
