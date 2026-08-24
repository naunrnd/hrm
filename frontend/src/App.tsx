import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppShell } from './components/layout/AppShell'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminRoute } from './components/auth/AdminRoute'
import { HomeRoute } from './components/auth/HomeRoute'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { FreelancerHomePage } from './pages/FreelancerHomePage'
import { FreelancerDetailPage } from './pages/FreelancerDetailPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { ContractsPage } from './pages/ContractsPage'
import { ContractDetailPage } from './pages/ContractDetailPage'
import { UsersPage } from './pages/UsersPage'
import { SkillsPage } from './pages/SkillsPage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppShell>
                  <Routes>
                    <Route path="/" element={<HomeRoute />} />
                    <Route path="/freelancers" element={<FreelancerHomePage />} />
                    <Route
                      path="/freelancers/:id"
                      element={
                        <AdminRoute>
                          <FreelancerDetailPage />
                        </AdminRoute>
                      }
                    />
                    <Route path="/projects" element={<ProjectsPage />} />
                    <Route path="/projects/:id" element={<ProjectDetailPage />} />
                    <Route path="/contracts" element={<ContractsPage />} />
                    <Route
                      path="/contracts/:id"
                      element={
                        <AdminRoute>
                          <ContractDetailPage />
                        </AdminRoute>
                      }
                    />
                    <Route
                      path="/users"
                      element={
                        <AdminRoute>
                          <UsersPage />
                        </AdminRoute>
                      }
                    />
                    <Route
                      path="/skills"
                      element={
                        <AdminRoute>
                          <SkillsPage />
                        </AdminRoute>
                      }
                    />
                  </Routes>
                </AppShell>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
