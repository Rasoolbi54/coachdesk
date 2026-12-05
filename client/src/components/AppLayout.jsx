// The frame around every logged-in page:
//  - a sidebar on the left with icons (on phones it slides in from a menu button)
//  - a top bar with the centre's name and the logged-in user
//  - the page itself
import { Suspense, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BillingProvider } from '../context/BillingContext'
import PlanBanner from './PlanBanner'
import Avatar from './Avatar'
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

// light = white text, for the dark sidebar
export function Logo({ light = false }) {
  return (
    <span className={`flex items-center gap-2 text-[15px] font-semibold tracking-tight ${light ? 'text-white' : 'text-neutral-900'}`}>
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 shadow-sm shadow-brand-600/40">
        <span className="h-2.5 w-2.5 rounded-[3px] border-2 border-white" />
      </span>
      CoachDesk
    </span>
  )
}


function NavItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors ${
          isActive ? 'bg-brand-600 font-medium text-white shadow-sm shadow-brand-950/40' : 'text-slate-300 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      <Icon name={item.icon} size={16} />
      {item.label}
    </NavLink>
  )
}

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo light />
      </div>

      <nav className="flex-1 px-3 py-4">
        <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
        <div className="space-y-1">
          {NAV[user.role].map((item) => (
            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="space-y-1 border-t border-white/10 px-3 py-3">
        {(BOTTOM_NAV[user.role] ?? []).map((item) => (
          <NavItem key={item.to} item={item} onNavigate={onNavigate} />
        ))}
        <button
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <Icon name="logout" size={16} />
          Log out
        </button>
      </div>
    </div>
  )
}

function TopBar({ onMenu }) {
  const { user } = useAuth()
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-neutral-200/80 bg-white/90 px-3 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenu} className="-ml-1 rounded-md p-1.5 text-neutral-600 hover:bg-neutral-100 lg:hidden" aria-label="Open menu">
          <Icon name="menu" size={18} />
        </button>
        <p className="truncate text-[15px] font-semibold text-neutral-900">{user.centreName}</p>
        {user.centreCity && (
          <span className="hidden rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700 sm:inline">
            {user.centreCity}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden text-right sm:block">
          <p className="text-[13px] font-medium leading-tight text-neutral-900">{user.name}</p>
          <p className="text-[11px] leading-tight text-neutral-500">{ROLE_LABEL[user.role]}</p>
        </div>
        <span className="rounded-full ring-2 ring-white"><Avatar name={user.name} size="lg" /></span>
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
      <aside className="fixed inset-y-0 left-0 hidden w-60 bg-brand-950 lg:block">
        <Sidebar />
      </aside>

      {/* Phone slide-in menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral-900/30" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-brand-950">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-60">
        <TopBar onMenu={() => setMenuOpen(true)} />
        <PlanBanner />
        <main className="px-3 py-5 sm:px-6 lg:py-7">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
