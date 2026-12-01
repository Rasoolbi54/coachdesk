// The simple centred frame shared by the Login and Register pages.
import { Link } from 'react-router-dom'
import { Logo } from '../components/AppLayout'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="mb-8">
        <Logo />
      </Link>
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-lg font-semibold text-neutral-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <p className="mt-6 text-sm text-neutral-500">{footer}</p>}
    </div>
  )
}
