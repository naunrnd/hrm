import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchContractById, updateContract, updateContractStatus } from '../api/contractApi'
import { useAuth } from '../context/AuthContext'
import type { Contract, ContractStatus } from '../types/contract'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { contractStatusColor, contractStatusLabel, settlementStatusLabel } from '../lib/statusStyles'
import { formatCurrency } from '../lib/format'
import { extractErrorMessage } from '../lib/apiError'

const FINALIZED_STATUSES: ContractStatus[] = ['SIGNED', 'REJECTED']

interface EditFormState {
  totalAmount: string
  startDate: string
  endDate: string
}

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>()
  const contractId = Number(id)
  const { role } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [contract, setContract] = useState<Contract | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showEditForm, setShowEditForm] = useState(false)
  const [editForm, setEditForm] = useState<EditFormState | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  function load() {
    if (!id) return
    setIsLoading(true)
    setError(null)
    fetchContractById(contractId)
      .then(setContract)
      .catch(() => setError('계약 정보를 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [id])

  function openEditForm() {
    if (!contract) return
    setEditForm({
      totalAmount: String(contract.totalAmount),
      startDate: contract.startDate ?? '',
      endDate: contract.endDate ?? '',
    })
    setEditError(null)
    setShowEditForm(true)
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault()
    if (!editForm) return
    setEditError(null)
    try {
      await updateContract(contractId, {
        totalAmount: Number(editForm.totalAmount),
        startDate: editForm.startDate || undefined,
        endDate: editForm.endDate || undefined,
      })
      setShowEditForm(false)
      load()
    } catch (err) {
      setEditError(extractErrorMessage(err, '계약 저장에 실패했습니다.'))
    }
  }

  async function handleStatusChange(status: ContractStatus) {
    setStatusError(null)
    try {
      await updateContractStatus(contractId, status)
      load()
    } catch (err) {
      setStatusError(extractErrorMessage(err, '계약 상태 변경에 실패했습니다.'))
    }
  }

  const finalized = contract ? FINALIZED_STATUSES.includes(contract.status) : false

  return (
    <div className="space-y-4">
      <Link to="/contracts" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
        ← 계약 목록으로 돌아가기
      </Link>

      {isLoading ? (
        <Spinner label="계약 정보를 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : !contract ? (
        <ErrorMessage message="계약을 찾을 수 없습니다." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{contract.projectTitle}</h1>
              <p className="mt-1 text-sm text-slate-400">
                <Link to={`/freelancers/${contract.freelancerId}`} className="text-indigo-600 hover:text-indigo-800">
                  {contract.freelancerName}
                </Link>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge
                status={contract.status}
                colorMap={contractStatusColor}
                labelMap={contractStatusLabel}
              />
              {isAdmin && !finalized && (
                <button
                  type="button"
                  onClick={() => (showEditForm ? setShowEditForm(false) : openEditForm())}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  {showEditForm ? '취소' : '수정'}
                </button>
              )}
            </div>
          </div>

          {isAdmin && showEditForm && editForm && (
            <form
              onSubmit={handleEditSubmit}
              className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">계약 금액</label>
                  <input
                    type="number"
                    required
                    value={editForm.totalAmount}
                    onChange={(e) => setEditForm({ ...editForm, totalAmount: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">시작일</label>
                  <input
                    type="date"
                    value={editForm.startDate}
                    onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">종료일</label>
                  <input
                    type="date"
                    value={editForm.endDate}
                    onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
              {editError && <ErrorMessage message={editError} />}
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                저장
              </button>
            </form>
          )}

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400">계약 금액</dt>
              <dd className="mt-1 text-sm text-slate-900">{formatCurrency(contract.totalAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">정산 상태</dt>
              <dd className="mt-1 text-sm text-slate-900">
                {settlementStatusLabel[contract.settlementStatus]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">계약 기간</dt>
              <dd className="mt-1 text-sm text-slate-900">
                {contract.startDate ?? '-'} ~ {contract.endDate ?? '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">프로젝트</dt>
              <dd className="mt-1 text-sm text-slate-900">
                <Link to={`/projects`} className="text-indigo-600 hover:text-indigo-800">
                  {contract.projectTitle}
                </Link>
              </dd>
            </div>
          </dl>

          {isAdmin && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">상태 변경</p>
              <div className="flex flex-wrap gap-2">
                {(contract.status === 'APPLIED' || contract.status === 'PROPOSED') && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange('INTERVIEW')}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    인터뷰로 변경
                  </button>
                )}
                {contract.status === 'INTERVIEW' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStatusChange('SIGNED')}
                      className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                    >
                      계약완료로 변경
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange('REJECTED')}
                      className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      반려
                    </button>
                  </>
                )}
                {finalized && <p className="text-xs text-slate-400">이미 종료된 계약은 상태를 변경할 수 없습니다.</p>}
              </div>
              {statusError && <div className="mt-2"><ErrorMessage message={statusError} /></div>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
