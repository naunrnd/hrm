import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchContracts } from '../api/contractApi'
import { fetchProjects } from '../api/projectApi'
import { searchFreelancers } from '../api/freelancerApi'
import { MetricCard } from '../components/common/MetricCard'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { PageHeader } from '../components/common/PageHeader'
import { IconBriefcase, IconDocument, IconUsers } from '../components/common/icons'
import { contractStatusColor, contractStatusLabel, projectStatusColor, projectStatusLabel } from '../lib/statusStyles'
import { ALL_ITEMS_PAGE_SIZE } from '../lib/pagination'
import type { Freelancer } from '../types/freelancer'
import type { Project, ProjectStatus } from '../types/project'
import type { Contract } from '../types/contract'

const RECENT_PROPOSALS_LIMIT = 5
const PROJECT_STATUS_ORDER: ProjectStatus[] = ['RECRUITING', 'IN_PROGRESS', 'COMPLETED']

export function DashboardPage() {
  const [freelancers, setFreelancers] = useState<Freelancer[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [contracts, setContracts] = useState<Contract[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setIsLoading(true)
      setError(null)
      try {
        const [freelancerData, projectData, contractData] = await Promise.all([
          searchFreelancers({ size: ALL_ITEMS_PAGE_SIZE }),
          fetchProjects({ size: ALL_ITEMS_PAGE_SIZE }),
          fetchContracts({ size: ALL_ITEMS_PAGE_SIZE }),
        ])
        if (cancelled) return
        setFreelancers(freelancerData.content)
        setProjects(projectData.content)
        setContracts(contractData.content)
      } catch {
        if (!cancelled) setError('대시보드 데이터를 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const activeProjectCount = useMemo(
    () => projects.filter((project) => project.status === 'IN_PROGRESS').length,
    [projects],
  )

  const utilizationRate = useMemo(() => {
    if (freelancers.length === 0) return 0
    const working = freelancers.filter((freelancer) => freelancer.status === 'WORKING').length
    return Math.round((working / freelancers.length) * 100)
  }, [freelancers])

  const recentProposals = useMemo(() => contracts.slice(0, RECENT_PROPOSALS_LIMIT), [contracts])

  const projectStatusCounts = useMemo(() => {
    const counts = new Map<ProjectStatus, number>()
    for (const project of projects) {
      counts.set(project.status, (counts.get(project.status) ?? 0) + 1)
    }
    return counts
  }, [projects])

  if (isLoading) return <Spinner label="대시보드를 불러오는 중..." />
  if (error) return <ErrorMessage message={error} />

  return (
    <div className="space-y-6">
      <PageHeader title="대시보드" breadcrumb={['대시보드']} description="인력·프로젝트·계약 현황 요약" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="전체 프리랜서"
          value={String(freelancers.length)}
          to="/freelancers"
          icon={IconUsers}
          accent="indigo"
        />
        <MetricCard
          label="진행중인 프로젝트"
          value={String(activeProjectCount)}
          to="/projects"
          icon={IconBriefcase}
          accent="sky"
        />
        <MetricCard
          label="가동률"
          value={`${utilizationRate}%`}
          hint="투입중 / 전체 프리랜서"
          icon={IconDocument}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">최근 계약 제안</h2>
            <Link to="/contracts" className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
              전체보기 ›
            </Link>
          </div>
          {recentProposals.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">최근 계약 제안이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentProposals.map((contract) => (
                <li key={contract.id}>
                  <Link
                    to={`/contracts/${contract.id}`}
                    className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {contract.freelancerName}
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-500">{contract.projectTitle}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        계약금액 {contract.totalAmount.toLocaleString()}원
                      </p>
                    </div>
                    <StatusBadge
                      status={contract.status}
                      colorMap={contractStatusColor}
                      labelMap={contractStatusLabel}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">프로젝트 현황</h2>
            <button type="button" className="text-slate-300 hover:text-slate-500" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
                <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.66 5.66L4 15.5M4 20v-4.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <ul className="divide-y divide-slate-100 px-5">
            {PROJECT_STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center justify-between py-3">
                <span className="text-sm text-slate-500">{projectStatusLabel[status]}</span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={status} colorMap={projectStatusColor} labelMap={{ [status]: `${projectStatusCounts.get(status) ?? 0}건` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
