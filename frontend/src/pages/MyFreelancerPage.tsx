import { useEffect, useState, type FormEvent } from 'react'
import { fetchMyContracts } from '../api/contractApi'
import { fetchMyFreelancer, updateMyFreelancer } from '../api/freelancerApi'
import type { Contract } from '../types/contract'
import type { Freelancer } from '../types/freelancer'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { FreelancerProfileForm, genderLabel, type ProfileFormState } from '../components/freelancer/FreelancerProfileForm'
import {
  contractStatusColor,
  contractStatusLabel,
  freelancerStatusColor,
  freelancerStatusLabel,
  settlementStatusLabel,
  skillLevelLabel,
} from '../lib/statusStyles'
import { formatCurrency } from '../lib/format'
import { extractErrorMessage } from '../lib/apiError'

export function MyFreelancerPage() {
  const [freelancer, setFreelancer] = useState<Freelancer | null>(null)
  const [contracts, setContracts] = useState<Contract[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showProfileForm, setShowProfileForm] = useState(false)
  const [profileForm, setProfileForm] = useState<ProfileFormState | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  function load() {
    setIsLoading(true)
    setError(null)
    Promise.all([fetchMyFreelancer(), fetchMyContracts()])
      .then(([freelancerData, contractData]) => {
        setFreelancer(freelancerData)
        setContracts(contractData)
      })
      .catch(() => setError('내 정보를 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [])

  function openProfileForm() {
    if (!freelancer) return
    setProfileForm({
      name: freelancer.name,
      phone: freelancer.phone ?? '',
      landlinePhone: freelancer.landlinePhone ?? '',
      status: freelancer.status,
      availableDate: freelancer.availableDate ?? '',
      birthDate: freelancer.birthDate ?? '',
      gender: freelancer.gender ?? '',
      kosaGrade: freelancer.kosaGrade ?? '',
      desiredCost: freelancer.desiredCost != null ? String(freelancer.desiredCost) : '',
      workRegion: freelancer.workRegion ?? '',
      remark: freelancer.remark ?? '',
      email: freelancer.email ?? '',
      finalEducation: freelancer.finalEducation ?? '',
      partnerCompany: freelancer.partnerCompany ?? '',
      registrationType: freelancer.registrationType,
      ratingComment: freelancer.ratingComment ?? '',
    })
    setProfileError(null)
    setShowProfileForm(true)
  }

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault()
    if (!profileForm) return
    setProfileError(null)
    try {
      await updateMyFreelancer({
        name: profileForm.name,
        phone: profileForm.phone || undefined,
        landlinePhone: profileForm.landlinePhone || undefined,
        status: profileForm.status,
        availableDate: profileForm.availableDate || undefined,
        birthDate: profileForm.birthDate || undefined,
        gender: profileForm.gender || undefined,
        kosaGrade: profileForm.kosaGrade || undefined,
        desiredCost: profileForm.desiredCost ? Number(profileForm.desiredCost) : undefined,
        workRegion: profileForm.workRegion || undefined,
        remark: profileForm.remark || undefined,
        email: profileForm.email || undefined,
        finalEducation: profileForm.finalEducation || undefined,
        partnerCompany: profileForm.partnerCompany || undefined,
        registrationType: profileForm.registrationType,
        ratingComment: profileForm.ratingComment || undefined,
      })
      setShowProfileForm(false)
      load()
    } catch (err) {
      setProfileError(extractErrorMessage(err, '프로필 저장에 실패했습니다.'))
    }
  }

  if (isLoading) return <Spinner label="내 정보를 불러오는 중..." />
  if (error) return <ErrorMessage message={error} />
  if (!freelancer) return <ErrorMessage message="내 프리랜서 정보를 찾을 수 없습니다." />

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{freelancer.name}</h1>
            <p className="mt-1 text-sm text-slate-400">
              {freelancer.ratingGrade && `평가등급 ${freelancer.ratingGrade}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={freelancer.status} colorMap={freelancerStatusColor} labelMap={freelancerStatusLabel} />
            <button
              type="button"
              onClick={() => (showProfileForm ? setShowProfileForm(false) : openProfileForm())}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              {showProfileForm ? '취소' : '내 정보 수정'}
            </button>
          </div>
        </div>

        {showProfileForm && profileForm && (
          <FreelancerProfileForm
            form={profileForm}
            onChange={setProfileForm}
            onSubmit={handleProfileSubmit}
            error={profileError}
            submitLabel="저장"
          />
        )}

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-400">휴대폰번호</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.phone ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">유선전화번호</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.landlinePhone ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">투입 가능일</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.availableDate ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">평가 코멘트</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.ratingComment ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">생년월일 / 성별</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {freelancer.birthDate ?? '-'} {freelancer.gender && `(${genderLabel[freelancer.gender]})`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">KOSA 등급</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.kosaGrade ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">월 희망단가</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {freelancer.desiredCost != null ? `${freelancer.desiredCost.toLocaleString()}만원` : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">선호 근무지역</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.workRegion ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">이메일</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.email ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">최종학위</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.finalEducation ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">협력사</dt>
            <dd className="mt-1 text-sm text-slate-900">{freelancer.partnerCompany ?? '-'}</dd>
          </div>
          {freelancer.remark && (
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-400">메모</dt>
              <dd className="mt-1 text-sm text-slate-900">{freelancer.remark}</dd>
            </div>
          )}
        </dl>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">기술 스택</p>
          {freelancer.skills.length === 0 ? (
            <p className="text-sm text-slate-400">등록된 기술 스택이 없습니다.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {freelancer.skills.map((skill) => (
                <span
                  key={skill.skillId}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700"
                >
                  {skill.skillName} · {skillLevelLabel[skill.level]}
                  {skill.experienceMonths != null && ` · ${skill.experienceMonths}개월`}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">계약 내역</h2>
        {contracts.length === 0 ? (
          <p className="text-sm text-slate-400">계약 내역이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-400">
                  <th className="pb-2 pr-4 font-medium">프로젝트</th>
                  <th className="pb-2 pr-4 font-medium">계약금액</th>
                  <th className="pb-2 pr-4 font-medium">기간</th>
                  <th className="pb-2 pr-4 font-medium">상태</th>
                  <th className="pb-2 font-medium">정산 상태</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((contract) => (
                  <tr key={contract.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-4 text-slate-900">{contract.projectTitle}</td>
                    <td className="py-2 pr-4 text-slate-900">{formatCurrency(contract.totalAmount)}</td>
                    <td className="py-2 pr-4 text-slate-500">
                      {contract.startDate ?? '-'} ~ {contract.endDate ?? '-'}
                    </td>
                    <td className="py-2 pr-4">
                      <StatusBadge status={contract.status} colorMap={contractStatusColor} labelMap={contractStatusLabel} />
                    </td>
                    <td className="py-2 text-slate-500">{settlementStatusLabel[contract.settlementStatus]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
