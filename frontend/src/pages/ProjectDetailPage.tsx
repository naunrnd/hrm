import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { applyToProject, fetchProjectById } from '../api/projectApi'
import { fetchMyContracts } from '../api/contractApi'
import { useAuth } from '../context/AuthContext'
import type { Project } from '../types/project'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { projectStatusColor, projectStatusLabel } from '../lib/statusStyles'
import { formatCurrency } from '../lib/format'
import { extractErrorMessage } from '../lib/apiError'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)
  const { role } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [project, setProject] = useState<Project | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [alreadyApplied, setAlreadyApplied] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [applyError, setApplyError] = useState<string | null>(null)

  function load() {
    if (!id) return
    setIsLoading(true)
    setError(null)
    fetchProjectById(projectId)
      .then(setProject)
      .catch(() => setError('프로젝트 정보를 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [id])

  useEffect(() => {
    if (isAdmin || !id) return
    fetchMyContracts()
      .then((contracts) => setAlreadyApplied(contracts.some((c) => c.projectId === projectId)))
      .catch(() => setAlreadyApplied(false))
  }, [isAdmin, id, projectId])

  async function handleApply() {
    setIsApplying(true)
    setApplyError(null)
    try {
      await applyToProject(projectId)
      setAlreadyApplied(true)
    } catch (err) {
      setApplyError(extractErrorMessage(err, '지원에 실패했습니다.'))
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/projects" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
        ← 프로젝트 목록으로 돌아가기
      </Link>

      {isLoading ? (
        <Spinner label="프로젝트 정보를 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : !project ? (
        <ErrorMessage message="프로젝트를 찾을 수 없습니다." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{project.title}</h1>
              <p className="mt-1 text-sm text-slate-400">
                {project.clientName}
                {project.industryType && ` · ${project.industryType}`}
              </p>
            </div>
            <StatusBadge status={project.status} colorMap={projectStatusColor} labelMap={projectStatusLabel} />
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400">수행 역할</dt>
              <dd className="mt-1 text-sm text-slate-900">{project.role}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">기간</dt>
              <dd className="mt-1 text-sm text-slate-900">
                {project.startDate ?? '-'} ~ {project.endDate ?? '-'}
              </dd>
            </div>
            {isAdmin && (
              <div>
                <dt className="text-xs text-slate-400">예산</dt>
                <dd className="mt-1 text-sm text-slate-900">{formatCurrency(project.budget)}</dd>
              </div>
            )}
            {isAdmin && (
              <div>
                <dt className="text-xs text-slate-400">필요 인원수</dt>
                <dd className="mt-1 text-sm text-slate-900">{project.requiredHeadcount ?? '-'}</dd>
              </div>
            )}
            {project.mainTask && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-400">담당 업무</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{project.mainTask}</dd>
              </div>
            )}
            {project.description && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-400">내용</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{project.description}</dd>
              </div>
            )}
          </dl>

          {!isAdmin && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              {project.status !== 'RECRUITING' && !alreadyApplied ? (
                <p className="text-sm text-slate-400">모집중인 프로젝트가 아니므로 지원할 수 없습니다.</p>
              ) : (
                <button
                  type="button"
                  disabled={alreadyApplied || isApplying}
                  onClick={handleApply}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {alreadyApplied ? '지원완료' : isApplying ? '지원 중...' : '이 프로젝트에 지원하기'}
                </button>
              )}
              {applyError && (
                <div className="mt-2">
                  <ErrorMessage message={applyError} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
