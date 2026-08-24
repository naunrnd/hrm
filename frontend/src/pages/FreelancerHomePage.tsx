import { useAuth } from '../context/AuthContext'
import { FreelancerDirectoryPage } from './FreelancerDirectoryPage'
import { MyFreelancerPage } from './MyFreelancerPage'

// "/freelancers" 경로: ADMIN은 전체 프리랜서 디렉토리를, FREELANCER는 자신의 정보만 볼 수 있다.
export function FreelancerHomePage() {
  const { role } = useAuth()
  return role === 'ADMIN' ? <FreelancerDirectoryPage /> : <MyFreelancerPage />
}
