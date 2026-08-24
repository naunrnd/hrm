import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function AdminRoute({ children }: { children: ReactNode }) {
  const { role } = useAuth()

  if (role !== 'ADMIN') {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
