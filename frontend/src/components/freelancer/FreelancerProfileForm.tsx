import type { FormEvent } from 'react'
import type { FreelancerStatus, Gender, RegistrationType } from '../../types/freelancer'
import { ErrorMessage } from '../common/ErrorMessage'
import { freelancerStatusLabel } from '../../lib/statusStyles'

export interface ProfileFormState {
  name: string
  phone: string
  landlinePhone: string
  status: FreelancerStatus
  availableDate: string
  birthDate: string
  gender: Gender | ''
  kosaGrade: string
  desiredCost: string
  workRegion: string
  remark: string
  email: string
  finalEducation: string
  partnerCompany: string
  registrationType: RegistrationType
  ratingComment: string
}

export const FREELANCER_STATUS_OPTIONS: FreelancerStatus[] = ['AVAILABLE', 'WORKING', 'RESTING']
export const GENDER_OPTIONS: Gender[] = ['M', 'F']
export const genderLabel: Record<Gender, string> = { M: '남', F: '여' }
export const EDUCATION_DEGREE_OPTIONS = ['고졸', '전문학사', '학사', '석사', '박사']
export const REGISTRATION_TYPE_OPTIONS: RegistrationType[] = ['POOL', 'MEMBER']
export const registrationTypeLabel: Record<RegistrationType, string> = {
  MEMBER: '회원가입',
  POOL: '인력풀 등록',
}

interface FreelancerProfileFormProps {
  form: ProfileFormState
  onChange: (form: ProfileFormState) => void
  onSubmit: (e: FormEvent) => void
  error: string | null
  submitLabel?: string
  // 등록구분(registrationType), 평가 코멘트(ratingComment)는 ADMIN이 관리하는 값으로,
  // 프리랜서 본인의 셀프서비스 프로필 수정 화면(MyFreelancerPage)에서는 노출하지 않는다.
  isAdmin?: boolean
}

export function FreelancerProfileForm({
  form,
  onChange,
  onSubmit,
  error,
  submitLabel = '저장',
  isAdmin = false,
}: FreelancerProfileFormProps) {
  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">이름</label>
          <input
            required
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">휴대폰번호</label>
          <input
            value={form.phone}
            onChange={(e) => onChange({ ...form, phone: e.target.value.replace(/[^0-9]/g, '') })}
            placeholder="숫자만 입력"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">유선전화번호</label>
          <input
            value={form.landlinePhone}
            onChange={(e) => onChange({ ...form, landlinePhone: e.target.value.replace(/[^0-9]/g, '') })}
            placeholder="숫자만 입력"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">가용 상태</label>
          <select
            value={form.status}
            onChange={(e) => onChange({ ...form, status: e.target.value as FreelancerStatus })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {FREELANCER_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {freelancerStatusLabel[s]}
              </option>
            ))}
          </select>
        </div>
        {isAdmin && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">등록구분</label>
            <select
              value={form.registrationType}
              onChange={(e) => onChange({ ...form, registrationType: e.target.value as RegistrationType })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {REGISTRATION_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {registrationTypeLabel[t]}
                </option>
              ))}
            </select>
          </div>
        )}
        {isAdmin && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">평가 코멘트</label>
            <input
              value={form.ratingComment}
              onChange={(e) => onChange({ ...form, ratingComment: e.target.value })}
              placeholder="예: 커뮤니케이션 원활하고 일정 준수 확실함"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        )}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">투입 가능일</label>
          <input
            type="date"
            value={form.availableDate}
            onChange={(e) => onChange({ ...form, availableDate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">생년월일</label>
          <input
            type="date"
            value={form.birthDate}
            onChange={(e) => onChange({ ...form, birthDate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">성별</label>
          <select
            value={form.gender}
            onChange={(e) => onChange({ ...form, gender: e.target.value as Gender | '' })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">선택 안 함</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {genderLabel[g]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">KOSA 등급</label>
          <select
            value={form.kosaGrade}
            onChange={(e) => onChange({ ...form, kosaGrade: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">선택 안 함</option>
            {['초급', '중급', '고급', '특급'].map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">월 희망단가 (만원)</label>
          <input
            type="number"
            value={form.desiredCost}
            onChange={(e) => onChange({ ...form, desiredCost: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">선호 근무지역</label>
          <input
            value={form.workRegion}
            onChange={(e) => onChange({ ...form, workRegion: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">이메일</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => onChange({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">최종학위</label>
          <select
            value={form.finalEducation}
            onChange={(e) => onChange({ ...form, finalEducation: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">선택 안 함</option>
            {EDUCATION_DEGREE_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">협력사</label>
          <input
            value={form.partnerCompany}
            onChange={(e) => onChange({ ...form, partnerCompany: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-700">메모</label>
          <textarea
            value={form.remark}
            onChange={(e) => onChange({ ...form, remark: e.target.value })}
            rows={2}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>
      {error && <ErrorMessage message={error} />}
      <button
        type="submit"
        className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
      >
        {submitLabel}
      </button>
    </form>
  )
}
