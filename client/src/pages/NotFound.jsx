// Shown for any address that doesn't exist.
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-medium text-neutral-500">404</p>
      <h1 className="mt-2 text-xl font-semibold text-neutral-900">Page not found</h1>
      <Link to="/" className="mt-6 text-sm font-medium text-neutral-900 hover:underline">
        Go home
      </Link>
    </div>
  )
}
