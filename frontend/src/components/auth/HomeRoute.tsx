import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { DashboardPage } from '../../pages/DashboardPage'

// 홈("/") 화면: ADMIN은 대시보드를, FREELANCER는 자신의 정보 화면으로 이동한다.
export function HomeRoute() {
  const { role } = useAuth()

  if (role !== 'ADMIN') {
    return <Navigate to="/freelancers" replace />
  }

  return <DashboardPage />
}
