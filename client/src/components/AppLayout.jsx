// The frame around every logged-in page:
//  - a sidebar on the left with icons (on phones it slides in from a menu button)
//  - a top bar with the centre's name and the logged-in user
//  - the page itself
import { Suspense, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BillingProvider } from '../context/BillingContext'
import PlanBanner from './PlanBanner'
import Icon from './icons'
import { Loading } from './ui'

// Which links each role sees in the sidebar.
const NAV = {
  ADMIN: [
    { to: '/app/dashboard', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/app/students', label: 'Students', icon: 'students' },
    { to: '/app/batches', label: 'Batches', icon: 'batches' },
    { to: '/app/attendance', label: 'Attendance', icon: 'attendance' },
    { to: '/app/fees', label: 'Fees', icon: 'fees' },
    { to: '/app/tests', label: 'Tests', icon: 'tests' },
    { to: '/app/users', label: 'Teachers & parents', icon: 'people' },
  ],
  TEACHER: [
    { to: '/app/my-batches', label: 'My batches', icon: 'batches', end: true },
    { to: '/app/attendance', label: 'Attendance', icon: 'attendance' },
    { to: '/app/tests', label: 'Tests', icon: 'tests' },
  ],
  PARENT: [{ to: '/app/parent', label: 'My child', icon: 'child', end: true }],
}
const BOTTOM_NAV = {
  ADMIN: [
    { to: '/app/billing', label: 'Billing & plan', icon: 'file' },
    { to: '/app/settings', label: 'Settings', icon: 'settings' },
  ],
}

const ROLE_LABEL = { ADMIN: 'Administrator', TEACHER: 'Teacher', PARENT: 'Parent' }

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-neutral-900">
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900">
        <span className="h-2.5 w-2.5 rounded-[3px] border-2 border-white" />
      </span>
      CoachDesk
    </span>
  )
}

// "Rajesh Kumar" -> "RK"
const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

function NavItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] transition-colors ${
          isActive ? 'bg-neutral-100 font-medium text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
        }`
      }
    >
      <Icon name={item.icon} size={15} />
      {item.label}
    </NavLink>
  )
}

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-neutral-200 px-4">
        <Logo />
      </div>

      <nav className="flex-1 px-3 py-4">
        <p className="mb-2 px-2.5 text-[10.5px] font-medium uppercase tracking-wider text-neutral-400">Menu</p>
        <div className="space-y-0.5">
          {NAV[user.role].map((item) => (
            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="space-y-0.5 border-t border-neutral-200 px-3 py-3">
        {(BOTTOM_NAV[user.role] ?? []).map((item) => (
          <NavItem key={item.to} item={item} onNavigate={onNavigate} />
        ))}
        <button
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
        >
          <Icon name="logout" size={15} />
          Log out
        </button>
      </div>
    </div>
  )
}

function TopBar({ onMenu }) {
  const { user } = useAuth()
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-neutral-200 bg-white/90 px-3 backdrop-blur sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenu} className="-ml-1 rounded-md p-1.5 text-neutral-600 hover:bg-neutral-100 lg:hidden" aria-label="Open menu">
          <Icon name="menu" size={18} />
        </button>
        <p className="truncate text-sm font-semibold text-neutral-900">{user.centreName}</p>
        {user.centreCity && (
          <span className="hidden rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-neutral-500 sm:inline">
            {user.centreCity}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden text-right sm:block">
          <p className="text-[13px] font-medium leading-tight text-neutral-900">{user.name}</p>
          <p className="text-[11px] leading-tight text-neutral-500">{ROLE_LABEL[user.role]}</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-[11px] font-semibold text-white">
          {initials(user.name)}
        </span>
      </div>
    </header>
  )
}

// The plan status (for the banner) is loaded once for the whole app.
export default function AppLayout() {
  return (
    <BillingProvider>
      <Layout />
    </BillingProvider>
  )
}

function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-56 border-r border-neutral-200 bg-white lg:block">
        <Sidebar />
      </aside>

      {/* Phone slide-in menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral-900/30" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-56">
        <TopBar onMenu={() => setMenuOpen(true)} />
        <PlanBanner />
        <main className="px-3 py-5 sm:px-5 lg:py-6">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
