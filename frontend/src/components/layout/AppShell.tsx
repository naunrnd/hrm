import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { IconBriefcase, IconDashboard, IconDocument, IconLogout, IconShieldUser, IconTag, IconUsers } from '../common/icons'

const ADMIN_NAV_ITEMS = [
  { to: '/', label: '대시보드', icon: IconDashboard, end: true },
  { to: '/freelancers', label: '프리랜서', icon: IconUsers, end: false },
  { to: '/projects', label: '프로젝트', icon: IconBriefcase, end: false },
  { to: '/contracts', label: '계약', icon: IconDocument, end: false },
  { to: '/skills', label: '기술', icon: IconTag, end: false },
  { to: '/users', label: '사용자', icon: IconShieldUser, end: false },
]

const FREELANCER_NAV_ITEMS = [
  { to: '/freelancers', label: '프리랜서', icon: IconUsers, end: false },
  { to: '/projects', label: '프로젝트', icon: IconBriefcase, end: false },
  { to: '/contracts', label: '계약', icon: IconDocument, end: false },
]

const roleLabel: Record<string, string> = {
  ADMIN: '관리자',
  FREELANCER: '프리랜서',
}

export function AppShell({ children }: { children: ReactNode }) {
  const { email, role, logout } = useAuth()
  const navigate = useNavigate()
  const navItems = role === 'ADMIN' ? ADMIN_NAV_ITEMS : FREELANCER_NAV_ITEMS

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="flex h-14 items-center justify-between px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              R
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-slate-900">RMS 인력 관리 시스템</p>
              <p className="hidden truncate text-[11px] text-slate-400 sm:block">IT 프리랜서 매칭 &amp; 계약 관리</p>
            </div>
          </div>
          {email && (
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-900">{email}</p>
                <p className="text-[11px] text-slate-400">{role ? roleLabel[role] : ''}</p>
              </div>
              <span className="hidden h-8 w-px bg-slate-200 sm:block" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <IconLogout className="h-4 w-4" />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="flex">
        <nav className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-20 shrink-0 flex-col items-center gap-1 border-r border-slate-200 bg-white py-4 sm:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex w-16 flex-col items-center gap-1 rounded-lg py-2.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-5 pb-24 sm:px-8 sm:py-7 sm:pb-7">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-stretch justify-around border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                isActive ? 'text-indigo-600' : 'text-slate-400'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
