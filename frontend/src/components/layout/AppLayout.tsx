import { Route as RouteIcon } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';

import { ApiStatusBadge } from './ApiStatusBadge';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-blue-50 text-blue-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

/** Shared chrome for every page: header navigation, main slot and footer. */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="order-1 flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <RouteIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              Maze Solver
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="order-3 flex w-full items-center gap-1 sm:order-2 sm:w-auto"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/solver" className={navLinkClass}>
              Solver
            </NavLink>
            <NavLink to="/comparison" className={navLinkClass}>
              Comparison
            </NavLink>
          </nav>

          <div className="order-2 sm:order-3">
            <ApiStatusBadge />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Addis Ababa Science and Technology University · SWENG5012 Advanced
            Algorithms and Problem Solving
          </p>
          <p>Maze Solver project · Mahi &amp; Meaza</p>
        </div>
      </footer>
    </div>
  );
}
