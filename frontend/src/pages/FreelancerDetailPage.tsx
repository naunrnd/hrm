import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  addFreelancerSkillsBatch,
  bulkUploadFreelancerSkills,
  downloadFreelancerCareerProfile,
  downloadFreelancerCareerProfilePptx,
  fetchFreelancerById,
  removeFreelancerSkill,
  updateFreelancer,
  updateFreelancerSkill,
} from '../api/freelancerApi'
import { fetchContracts } from '../api/contractApi'
import { fetchSkills } from '../api/skillApi'
import { fetchProjects } from '../api/projectApi'
import {
  bulkUploadFreelancerEvals,
  createFreelancerEval,
  deleteFreelancerEval,
  fetchFreelancerEvals,
  updateFreelancerEval,
} from '../api/freelancerEvalApi'
import {
  bulkUploadFreelancerEducations,
  createFreelancerEducation,
  deleteFreelancerEducation,
  fetchFreelancerEducations,
  updateFreelancerEducation,
} from '../api/freelancerEducationApi'
import {
  bulkUploadFreelancerCareers,
  createFreelancerCareer,
  deleteFreelancerCareer,
  fetchFreelancerCareers,
  updateFreelancerCareer,
} from '../api/freelancerCareerApi'
import { useAuth } from '../context/AuthContext'
import type { Freelancer, SkillLevel } from '../types/freelancer'
import type { Contract } from '../types/contract'
import type { Skill } from '../types/skill'
import type { Project } from '../types/project'
import type { FreelancerEval, FreelancerEvalRequest } from '../types/freelancerEval'
import type { FreelancerEducation, FreelancerEducationRequest } from '../types/freelancerEducation'
import type { FreelancerCareer, FreelancerCareerRequest } from '../types/freelancerCareer'
import { StatusBadge } from '../components/common/StatusBadge'
import { Spinner } from '../components/common/Spinner'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { BulkUploadButton } from '../components/common/BulkUploadButton'
import { IconChevronRight } from '../components/common/icons'
import {
  EDUCATION_DEGREE_OPTIONS,
  FreelancerProfileForm,
  genderLabel,
  registrationTypeLabel,
  type ProfileFormState,
} from '../components/freelancer/FreelancerProfileForm'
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
import { ALL_ITEMS_PAGE_SIZE } from '../lib/pagination'
import { saveBlobAsFile } from '../lib/download'

const SKILL_LEVEL_OPTIONS: SkillLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']

// skills.category는 자유 입력 텍스트라 값이 늘어날 수 있다. 표준 분류(017 마이그레이션 참고)는
// 정해진 순서로 먼저 보여주고, 그 밖의(관리자가 임의로 입력한) 카테고리는 이름순으로 뒤에 붙인다.
const SKILL_CATEGORY_ORDER = [
  '언어',
  '프론트엔드 프레임워크',
  '백엔드 프레임워크',
  'DBMS',
  'OS',
  '모바일',
  '개발도구',
  'WAS/미들웨어',
  '웹 UI 솔루션',
  '클라우드',
  '메시징/스트리밍',
  '기타',
]

function groupSkillsByCategory(skills: Skill[]): { category: string; skills: Skill[] }[] {
  const groups = new Map<string, Skill[]>()
  for (const skill of skills) {
    const category = skill.category?.trim() || '기타'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category)!.push(skill)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const ai = SKILL_CATEGORY_ORDER.indexOf(a)
      const bi = SKILL_CATEGORY_ORDER.indexOf(b)
      if (ai !== -1 && bi !== -1) return ai - bi
      if (ai !== -1) return -1
      if (bi !== -1) return 1
      return a.localeCompare(b)
    })
    .map(([category, list]) => ({
      category,
      skills: list.sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

interface FreelancerEvalFormState {
  projectId: string
  evalTitle: string
  techScore: string
  attitudeScore: string
  evalComment: string
}

const EMPTY_EVAL_FORM: FreelancerEvalFormState = {
  projectId: '',
  evalTitle: '',
  techScore: '',
  attitudeScore: '',
  evalComment: '',
}

interface FreelancerEducationFormState {
  schoolName: string
  major: string
  degree: string
  graduationDate: string
  remark: string
}

const EMPTY_EDUCATION_FORM: FreelancerEducationFormState = {
  schoolName: '',
  major: '',
  degree: EDUCATION_DEGREE_OPTIONS[2],
  graduationDate: '',
  remark: '',
}

interface FreelancerCareerFormState {
  projectName: string
  startDate: string
  endDate: string
  clientName: string
  workCompany: string
  role: string
  industryType: string
  mainTask: string
  language: string
  dbms: string
  tool: string
  frontendFramework: string
  backendFramework: string
  os: string
  etcEnvironment: string
}

const EMPTY_CAREER_FORM: FreelancerCareerFormState = {
  projectName: '',
  startDate: '',
  endDate: '',
  clientName: '',
  workCompany: '',
  role: '',
  industryType: '',
  mainTask: '',
  language: '',
  dbms: '',
  tool: '',
  frontendFramework: '',
  backendFramework: '',
  os: '',
  etcEnvironment: '',
}

export function FreelancerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const freelancerId = Number(id)
  const { role } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [freelancer, setFreelancer] = useState<Freelancer | null>(null)
  const [contracts, setContracts] = useState<Contract[]>([])
  const [allSkills, setAllSkills] = useState<Skill[]>([])
  const [allProjects, setAllProjects] = useState<Project[]>([])
  const [freelancerEvals, setFreelancerEvals] = useState<FreelancerEval[]>([])
  const [freelancerEducations, setFreelancerEducations] = useState<FreelancerEducation[]>([])
  const [freelancerCareers, setFreelancerCareers] = useState<FreelancerCareer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showProfileForm, setShowProfileForm] = useState(false)
  const [profileForm, setProfileForm] = useState<ProfileFormState | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [isDownloadingCareerProfile, setIsDownloadingCareerProfile] = useState(false)
  const [careerProfileError, setCareerProfileError] = useState<string | null>(null)

  const [isDownloadingCareerProfilePptx, setIsDownloadingCareerProfilePptx] = useState(false)
  const [careerProfilePptxError, setCareerProfilePptxError] = useState<string | null>(null)

  const [newSkillIds, setNewSkillIds] = useState<number[]>([])
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>('BEGINNER')
  const [newSkillExperienceMonths, setNewSkillExperienceMonths] = useState('')
  const [skillError, setSkillError] = useState<string | null>(null)
  // "추가할 기술 선택" 목록에서 접어둔(숨긴) 카테고리. 기본값은 빈 집합 - 전부 펼쳐진 상태.
  const [collapsedSkillCategories, setCollapsedSkillCategories] = useState<Set<string>>(new Set())

  const [showEvalForm, setShowEvalForm] = useState(false)
  const [editingEvalId, setEditingEvalId] = useState<number | null>(null)
  const [evalForm, setEvalForm] = useState<FreelancerEvalFormState>(EMPTY_EVAL_FORM)
  const [evalError, setEvalError] = useState<string | null>(null)

  const [showEducationForm, setShowEducationForm] = useState(false)
  const [editingEducationId, setEditingEducationId] = useState<number | null>(null)
  const [educationForm, setEducationForm] = useState<FreelancerEducationFormState>(EMPTY_EDUCATION_FORM)
  const [educationError, setEducationError] = useState<string | null>(null)

  const [showCareerForm, setShowCareerForm] = useState(false)
  const [editingCareerId, setEditingCareerId] = useState<number | null>(null)
  const [careerForm, setCareerForm] = useState<FreelancerCareerFormState>(EMPTY_CAREER_FORM)
  const [careerError, setCareerError] = useState<string | null>(null)

  function load() {
    if (!id) return
    setIsLoading(true)
    setError(null)
    Promise.all([
      fetchFreelancerById(freelancerId),
      fetchContracts({ size: ALL_ITEMS_PAGE_SIZE }),
      fetchSkills(),
      fetchProjects({ size: ALL_ITEMS_PAGE_SIZE }),
      fetchFreelancerEvals(freelancerId),
      fetchFreelancerEducations(freelancerId),
      fetchFreelancerCareers(freelancerId),
    ])
      .then(([freelancerData, contractData, skillData, projectData, evalData, educationData, careerData]) => {
        setFreelancer(freelancerData)
        setContracts(contractData.content.filter((c) => c.freelancerId === freelancerId))
        setAllSkills(skillData)
        setAllProjects(projectData.content)
        setFreelancerEvals(evalData)
        setFreelancerEducations(educationData)
        setFreelancerCareers(careerData)
      })
      .catch(() => setError('프리랜서 정보를 불러오지 못했습니다. 백엔드 서버 연결을 확인해주세요.'))
      .finally(() => setIsLoading(false))
  }

  useEffect(load, [id])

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
      await updateFreelancer(freelancerId, {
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

  async function handleDownloadCareerProfile() {
    if (!freelancer) return
    setIsDownloadingCareerProfile(true)
    setCareerProfileError(null)
    try {
      const blob = await downloadFreelancerCareerProfile(freelancerId)
      saveBlobAsFile(blob, `${freelancer.name}_경력소개서.docx`)
    } catch (err) {
      setCareerProfileError(extractErrorMessage(err, '경력소개서 생성에 실패했습니다.'))
    } finally {
      setIsDownloadingCareerProfile(false)
    }
  }

  async function handleDownloadCareerProfilePptx() {
    if (!freelancer) return
    setIsDownloadingCareerProfilePptx(true)
    setCareerProfilePptxError(null)
    try {
      const blob = await downloadFreelancerCareerProfilePptx(freelancerId)
      saveBlobAsFile(blob, `${freelancer.name}_경력소개서_핑거양식.pptx`)
    } catch (err) {
      setCareerProfilePptxError(extractErrorMessage(err, '경력소개서(핑거양식) 생성에 실패했습니다.'))
    } finally {
      setIsDownloadingCareerProfilePptx(false)
    }
  }

  function toggleNewSkillId(skillId: number) {
    setNewSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    )
  }

  function toggleSkillCategoryCollapsed(category: string) {
    setCollapsedSkillCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }

  async function handleAddSkill(e: FormEvent) {
    e.preventDefault()
    setSkillError(null)
    if (newSkillIds.length === 0) {
      setSkillError('추가할 기술을 하나 이상 선택하세요.')
      return
    }
    try {
      await addFreelancerSkillsBatch(freelancerId, {
        skills: newSkillIds.map((skillId) => ({
          skillId,
          level: newSkillLevel,
          experienceMonths: newSkillExperienceMonths ? Number(newSkillExperienceMonths) : undefined,
        })),
      })
      setNewSkillIds([])
      setNewSkillLevel('BEGINNER')
      setNewSkillExperienceMonths('')
      load()
    } catch (err) {
      setSkillError(extractErrorMessage(err, '기술 스택 추가에 실패했습니다.'))
    }
  }

  async function handleSkillLevelChange(skillId: number, level: SkillLevel, experienceMonths: number | null) {
    try {
      await updateFreelancerSkill(freelancerId, skillId, {
        level,
        experienceMonths: experienceMonths ?? undefined,
      })
      load()
    } catch {
      setSkillError('기술 스택 등급 변경에 실패했습니다.')
    }
  }

  async function handleRemoveSkill(skillId: number) {
    try {
      await removeFreelancerSkill(freelancerId, skillId)
      load()
    } catch {
      setSkillError('기술 스택 삭제에 실패했습니다.')
    }
  }

  function openCreateEvalForm() {
    setEditingEvalId(null)
    setEvalForm(EMPTY_EVAL_FORM)
    setEvalError(null)
    setShowEvalForm(true)
  }

  function openEditEvalForm(evalItem: FreelancerEval) {
    setEditingEvalId(evalItem.id)
    setEvalForm({
      projectId: evalItem.projectId != null ? String(evalItem.projectId) : '',
      evalTitle: evalItem.evalTitle,
      techScore: String(evalItem.techScore),
      attitudeScore: String(evalItem.attitudeScore),
      evalComment: evalItem.evalComment ?? '',
    })
    setEvalError(null)
    setShowEvalForm(true)
  }

  async function handleEvalSubmit(e: FormEvent) {
    e.preventDefault()
    setEvalError(null)
    try {
      const payload: FreelancerEvalRequest = {
        projectId: evalForm.projectId ? Number(evalForm.projectId) : undefined,
        evalTitle: evalForm.evalTitle,
        techScore: Number(evalForm.techScore),
        attitudeScore: Number(evalForm.attitudeScore),
        evalComment: evalForm.evalComment || undefined,
      }
      if (editingEvalId) {
        await updateFreelancerEval(freelancerId, editingEvalId, payload)
      } else {
        await createFreelancerEval(freelancerId, payload)
      }
      setShowEvalForm(false)
      load()
    } catch (err) {
      setEvalError(extractErrorMessage(err, '평가 저장에 실패했습니다.'))
    }
  }

  async function handleDeleteEval(evalId: number) {
    try {
      await deleteFreelancerEval(freelancerId, evalId)
      load()
    } catch {
      setEvalError('평가 삭제에 실패했습니다.')
    }
  }

  function openCreateEducationForm() {
    setEditingEducationId(null)
    setEducationForm(EMPTY_EDUCATION_FORM)
    setEducationError(null)
    setShowEducationForm(true)
  }

  function openEditEducationForm(education: FreelancerEducation) {
    setEditingEducationId(education.id)
    setEducationForm({
      schoolName: education.schoolName,
      major: education.major ?? '',
      degree: education.degree,
      graduationDate: education.graduationDate ?? '',
      remark: education.remark ?? '',
    })
    setEducationError(null)
    setShowEducationForm(true)
  }

  async function handleEducationSubmit(e: FormEvent) {
    e.preventDefault()
    setEducationError(null)
    try {
      const payload: FreelancerEducationRequest = {
        schoolName: educationForm.schoolName,
        major: educationForm.major || undefined,
        degree: educationForm.degree,
        graduationDate: educationForm.graduationDate || undefined,
        remark: educationForm.remark || undefined,
      }
      if (editingEducationId) {
        await updateFreelancerEducation(freelancerId, editingEducationId, payload)
      } else {
        await createFreelancerEducation(freelancerId, payload)
      }
      setShowEducationForm(false)
      load()
    } catch (err) {
      setEducationError(extractErrorMessage(err, '학력 저장에 실패했습니다.'))
    }
  }

  async function handleDeleteEducation(educationId: number) {
    try {
      await deleteFreelancerEducation(freelancerId, educationId)
      load()
    } catch {
      setEducationError('학력 삭제에 실패했습니다.')
    }
  }

  function openCreateCareerForm() {
    setEditingCareerId(null)
    setCareerForm(EMPTY_CAREER_FORM)
    setCareerError(null)
    setShowCareerForm(true)
  }

  function openEditCareerForm(career: FreelancerCareer) {
    setEditingCareerId(career.id)
    setCareerForm({
      projectName: career.projectName,
      startDate: career.startDate,
      endDate: career.endDate ?? '',
      clientName: career.clientName ?? '',
      workCompany: career.workCompany ?? '',
      role: career.role ?? '',
      industryType: career.industryType ?? '',
      mainTask: career.mainTask ?? '',
      language: career.language ?? '',
      dbms: career.dbms ?? '',
      tool: career.tool ?? '',
      frontendFramework: career.frontendFramework ?? '',
      backendFramework: career.backendFramework ?? '',
      os: career.os ?? '',
      etcEnvironment: career.etcEnvironment ?? '',
    })
    setCareerError(null)
    setShowCareerForm(true)
  }

  async function handleCareerSubmit(e: FormEvent) {
    e.preventDefault()
    setCareerError(null)
    try {
      const payload: FreelancerCareerRequest = {
        projectName: careerForm.projectName,
        startDate: careerForm.startDate,
        endDate: careerForm.endDate || undefined,
        clientName: careerForm.clientName || undefined,
        workCompany: careerForm.workCompany || undefined,
        role: careerForm.role || undefined,
        industryType: careerForm.industryType || undefined,
        mainTask: careerForm.mainTask || undefined,
        language: careerForm.language || undefined,
        dbms: careerForm.dbms || undefined,
        tool: careerForm.tool || undefined,
        frontendFramework: careerForm.frontendFramework || undefined,
        backendFramework: careerForm.backendFramework || undefined,
        os: careerForm.os || undefined,
        etcEnvironment: careerForm.etcEnvironment || undefined,
      }
      if (editingCareerId) {
        await updateFreelancerCareer(freelancerId, editingCareerId, payload)
      } else {
        await createFreelancerCareer(freelancerId, payload)
      }
      setShowCareerForm(false)
      load()
    } catch (err) {
      setCareerError(extractErrorMessage(err, '경력 저장에 실패했습니다.'))
    }
  }

  async function handleDeleteCareer(careerId: number) {
    try {
      await deleteFreelancerCareer(freelancerId, careerId)
      load()
    } catch {
      setCareerError('경력 삭제에 실패했습니다.')
    }
  }

  const unassignedSkills = freelancer
    ? allSkills.filter((s) => !freelancer.skills.some((fs) => fs.skillId === s.id))
    : []
  const unassignedSkillsByCategory = groupSkillsByCategory(unassignedSkills)

  return (
    <div className="space-y-4">
      <Link to="/freelancers" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
        ← 프리랜서 디렉토리로 돌아가기
      </Link>

      {isLoading ? (
        <Spinner label="프리랜서 정보를 불러오는 중..." />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : !freelancer ? (
        <ErrorMessage message="프리랜서를 찾을 수 없습니다." />
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-semibold text-slate-900">{freelancer.name}</h1>
                <p className="mt-1 text-sm text-slate-400">
                  {registrationTypeLabel[freelancer.registrationType]}
                  {freelancer.ratingGrade && ` · 평가등급 ${freelancer.ratingGrade}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge
                  status={freelancer.status}
                  colorMap={freelancerStatusColor}
                  labelMap={freelancerStatusLabel}
                />
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleDownloadCareerProfile}
                    disabled={isDownloadingCareerProfile}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isDownloadingCareerProfile ? '생성 중...' : '경력소개서 다운로드(더나은양식)'}
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleDownloadCareerProfilePptx}
                    disabled={isDownloadingCareerProfilePptx}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isDownloadingCareerProfilePptx ? '생성 중...' : '경력소개서 다운로드(핑거양식)'}
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => (showProfileForm ? setShowProfileForm(false) : openProfileForm())}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    {showProfileForm ? '취소' : '프로필 수정'}
                  </button>
                )}
              </div>
            </div>

            {careerProfileError && (
              <div className="mt-3">
                <ErrorMessage message={careerProfileError} />
              </div>
            )}

            {careerProfilePptxError && (
              <div className="mt-3">
                <ErrorMessage message={careerProfilePptxError} />
              </div>
            )}

            {isAdmin && showProfileForm && profileForm && (
              <FreelancerProfileForm
                form={profileForm}
                onChange={setProfileForm}
                onSubmit={handleProfileSubmit}
                error={profileError}
                submitLabel="저장"
                isAdmin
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
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">기술 스택</p>
                {isAdmin && (
                  <BulkUploadButton
                    columnsHint="기술명, 숙련도(초급/중급/고급), 경력개월"
                    onUpload={(file) => bulkUploadFreelancerSkills(freelancerId, file)}
                    onDone={load}
                  />
                )}
              </div>
              {freelancer.skills.length === 0 ? (
                <p className="text-sm text-slate-400">등록된 기술 스택이 없습니다.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {freelancer.skills.map((skill) => (
                    <span
                      key={skill.skillId}
                      className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700"
                    >
                      {skill.skillName}
                      {isAdmin ? (
                        <>
                          <select
                            value={skill.level}
                            onChange={(e) =>
                              handleSkillLevelChange(
                                skill.skillId,
                                e.target.value as SkillLevel,
                                skill.experienceMonths,
                              )
                            }
                            className="rounded border-none bg-transparent text-xs text-indigo-700 focus:outline-none"
                          >
                            {SKILL_LEVEL_OPTIONS.map((lvl) => (
                              <option key={lvl} value={lvl}>
                                {skillLevelLabel[lvl]}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            value={skill.experienceMonths ?? ''}
                            onChange={(e) =>
                              handleSkillLevelChange(
                                skill.skillId,
                                skill.level,
                                e.target.value ? Number(e.target.value) : null,
                              )
                            }
                            placeholder="경력(개월)"
                            title="경력(개월)"
                            className="w-16 rounded border-none bg-transparent text-xs text-indigo-700 focus:outline-none"
                          />
                        </>
                      ) : (
                        <>
                          · {skillLevelLabel[skill.level]}
                          {skill.experienceMonths != null && ` · ${skill.experienceMonths}개월`}
                        </>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill.skillId)}
                          className="text-indigo-400 hover:text-rose-600"
                          aria-label="삭제"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}

              {isAdmin && (
                <form onSubmit={handleAddSkill} className="mt-3 space-y-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      추가할 기술 선택 (복수 선택 가능)
                    </label>
                    {unassignedSkills.length === 0 ? (
                      <p className="text-xs text-slate-400">추가할 수 있는 기술이 없습니다.</p>
                    ) : (
                      <div className="max-h-64 space-y-3 overflow-y-auto rounded-lg border border-slate-300 p-2">
                        {unassignedSkillsByCategory.map(({ category, skills }) => {
                          const isCollapsed = collapsedSkillCategories.has(category)
                          const selectedCount = skills.filter((s) => newSkillIds.includes(s.id)).length
                          return (
                            <div key={category}>
                              <button
                                type="button"
                                onClick={() => toggleSkillCategoryCollapsed(category)}
                                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700"
                                aria-expanded={!isCollapsed}
                              >
                                <IconChevronRight
                                  className={`h-3 w-3 transition-transform ${isCollapsed ? '' : 'rotate-90'}`}
                                />
                                {category}
                                {isCollapsed && selectedCount > 0 && (
                                  <span className="font-normal text-indigo-600">({selectedCount}개 선택됨)</span>
                                )}
                              </button>
                              {!isCollapsed && (
                                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                  {skills.map((s) => (
                                    <label key={s.id} className="flex items-center gap-1.5 text-sm text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={newSkillIds.includes(s.id)}
                                        onChange={() => toggleNewSkillId(s.id)}
                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                      />
                                      {s.name}
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex items-end gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">숙련도</label>
                      <select
                        value={newSkillLevel}
                        onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {SKILL_LEVEL_OPTIONS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {skillLevelLabel[lvl]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">경력(개월)</label>
                      <input
                        type="number"
                        value={newSkillExperienceMonths}
                        onChange={(e) => setNewSkillExperienceMonths(e.target.value)}
                        placeholder="예: 36"
                        className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={unassignedSkills.length === 0}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      선택한 기술 추가{newSkillIds.length > 0 ? ` (${newSkillIds.length})` : ''}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">
                    선택한 숙련도와 경력(개월)은 체크한 모든 기술에 동일하게 적용됩니다.
                  </p>
                </form>
              )}
              {skillError && <div className="mt-2"><ErrorMessage message={skillError} /></div>}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">프로젝트/인터뷰 평가</h2>
              {isAdmin && (
                <div className="flex items-center gap-3">
                  <BulkUploadButton
                    columnsHint="평가제목, 관련프로젝트명, 기술점수(1~5), 태도점수(1~5), 평가의견"
                    onUpload={(file) => bulkUploadFreelancerEvals(freelancerId, file)}
                    onDone={load}
                  />
                  <button
                    type="button"
                    onClick={() => (showEvalForm ? setShowEvalForm(false) : openCreateEvalForm())}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    {showEvalForm ? '취소' : '평가 추가'}
                  </button>
                </div>
              )}
            </div>

            {isAdmin && showEvalForm && (
              <form onSubmit={handleEvalSubmit} className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">평가 제목</label>
                    <input
                      required
                      value={evalForm.evalTitle}
                      onChange={(e) => setEvalForm({ ...evalForm, evalTitle: e.target.value })}
                      placeholder="투입 프로젝트명 또는 인터뷰/서류전형 제목"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      관련 프로젝트 (선택)
                    </label>
                    <select
                      value={evalForm.projectId}
                      onChange={(e) => setEvalForm({ ...evalForm, projectId: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">해당 없음 (인터뷰/서류전형 등)</option>
                      {allProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        기술 역량 (1~5)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={5}
                        value={evalForm.techScore}
                        onChange={(e) => setEvalForm({ ...evalForm, techScore: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        근태/협업 (1~5)
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={5}
                        value={evalForm.attitudeScore}
                        onChange={(e) => setEvalForm({ ...evalForm, attitudeScore: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">종합 평판 의견</label>
                  <textarea
                    value={evalForm.evalComment}
                    onChange={(e) => setEvalForm({ ...evalForm, evalComment: e.target.value })}
                    rows={2}
                    placeholder="예: 일정 준수 확실하고 커뮤니케이션 우수함"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                {evalError && <ErrorMessage message={evalError} />}
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  {editingEvalId ? '수정 저장' : '등록'}
                </button>
              </form>
            )}

            {freelancerEvals.length === 0 ? (
              <p className="text-sm text-slate-400">등록된 평가가 없습니다.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {freelancerEvals.map((evalItem) => (
                  <li key={evalItem.id} className="flex items-start justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {evalItem.evalTitle}
                        {evalItem.projectTitle && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            ({evalItem.projectTitle})
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        평가자 {evalItem.evaluatorEmail} · 기술 {evalItem.techScore}점 · 근태/협업{' '}
                        {evalItem.attitudeScore}점
                      </p>
                      {evalItem.evalComment && (
                        <p className="mt-1 text-sm text-slate-500">{evalItem.evalComment}</p>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditEvalForm(evalItem)}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEval(evalItem.id)}
                          className="text-xs font-medium text-rose-600 hover:text-rose-800"
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">학력</h2>
              {isAdmin && (
                <div className="flex items-center gap-3">
                  <BulkUploadButton
                    columnsHint="학교명, 전공, 학위(고졸/전문학사/학사/석사/박사), 졸업일, 메모"
                    onUpload={(file) => bulkUploadFreelancerEducations(freelancerId, file)}
                    onDone={load}
                  />
                  <button
                    type="button"
                    onClick={() => (showEducationForm ? setShowEducationForm(false) : openCreateEducationForm())}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    {showEducationForm ? '취소' : '학력 추가'}
                  </button>
                </div>
              )}
            </div>

            {isAdmin && showEducationForm && (
              <form
                onSubmit={handleEducationSubmit}
                className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">학교명</label>
                    <input
                      required
                      value={educationForm.schoolName}
                      onChange={(e) => setEducationForm({ ...educationForm, schoolName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">전공</label>
                    <input
                      value={educationForm.major}
                      onChange={(e) => setEducationForm({ ...educationForm, major: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">학위</label>
                    <select
                      value={educationForm.degree}
                      onChange={(e) => setEducationForm({ ...educationForm, degree: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {EDUCATION_DEGREE_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">졸업일</label>
                    <input
                      type="date"
                      value={educationForm.graduationDate}
                      onChange={(e) => setEducationForm({ ...educationForm, graduationDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">메모</label>
                  <textarea
                    value={educationForm.remark}
                    onChange={(e) => setEducationForm({ ...educationForm, remark: e.target.value })}
                    rows={2}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                {educationError && <ErrorMessage message={educationError} />}
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  {editingEducationId ? '수정 저장' : '등록'}
                </button>
              </form>
            )}

            {freelancerEducations.length === 0 ? (
              <p className="text-sm text-slate-400">등록된 학력이 없습니다.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {freelancerEducations.map((education) => (
                  <li key={education.id} className="flex items-start justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {education.schoolName}
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          {education.degree}
                          {education.major && ` · ${education.major}`}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {education.graduationDate ? `졸업일 ${education.graduationDate}` : '졸업일 미상'}
                      </p>
                      {education.remark && (
                        <p className="mt-1 text-sm text-slate-500">{education.remark}</p>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditEducationForm(education)}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEducation(education.id)}
                          className="text-xs font-medium text-rose-600 hover:text-rose-800"
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">외부 프로젝트 경력</h2>
                <p className="mt-0.5 text-xs text-slate-400">당사 계약 외에 프리랜서가 수행한 경력사항입니다.</p>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-3">
                  <BulkUploadButton
                    columnsHint="프로젝트명, 시작일, 종료일, 고객사, 근무회사, 역할, 산업분야, 주요업무, 언어, DBMS, TOOL, FE Framework, BE Framework, OS, 기타"
                    onUpload={(file) => bulkUploadFreelancerCareers(freelancerId, file)}
                    onDone={load}
                  />
                  <button
                    type="button"
                    onClick={() => (showCareerForm ? setShowCareerForm(false) : openCreateCareerForm())}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    {showCareerForm ? '취소' : '경력 추가'}
                  </button>
                </div>
              )}
            </div>

            {isAdmin && showCareerForm && (
              <form
                onSubmit={handleCareerSubmit}
                className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">프로젝트명</label>
                    <input
                      required
                      value={careerForm.projectName}
                      onChange={(e) => setCareerForm({ ...careerForm, projectName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">참여 시작일</label>
                      <input
                        type="date"
                        required
                        value={careerForm.startDate}
                        onChange={(e) => setCareerForm({ ...careerForm, startDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">참여 종료일</label>
                      <input
                        type="date"
                        value={careerForm.endDate}
                        onChange={(e) => setCareerForm({ ...careerForm, endDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">고객사</label>
                    <input
                      value={careerForm.clientName}
                      onChange={(e) => setCareerForm({ ...careerForm, clientName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">근무회사</label>
                    <input
                      value={careerForm.workCompany}
                      onChange={(e) => setCareerForm({ ...careerForm, workCompany: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">역할</label>
                    <input
                      value={careerForm.role}
                      onChange={(e) => setCareerForm({ ...careerForm, role: e.target.value })}
                      placeholder="예: 개발자, PL, PM"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">산업분야</label>
                    <input
                      value={careerForm.industryType}
                      onChange={(e) => setCareerForm({ ...careerForm, industryType: e.target.value })}
                      placeholder="예: 금융, 공공, 제조"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">주요 수행업무</label>
                  <textarea
                    value={careerForm.mainTask}
                    onChange={(e) => setCareerForm({ ...careerForm, mainTask: e.target.value })}
                    rows={2}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">개발 환경</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">언어</label>
                    <input
                      value={careerForm.language}
                      onChange={(e) => setCareerForm({ ...careerForm, language: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">DBMS</label>
                    <input
                      value={careerForm.dbms}
                      onChange={(e) => setCareerForm({ ...careerForm, dbms: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">TOOL</label>
                    <input
                      value={careerForm.tool}
                      onChange={(e) => setCareerForm({ ...careerForm, tool: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">FrontEnd Framework</label>
                    <input
                      value={careerForm.frontendFramework}
                      onChange={(e) => setCareerForm({ ...careerForm, frontendFramework: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">BackEnd Framework</label>
                    <input
                      value={careerForm.backendFramework}
                      onChange={(e) => setCareerForm({ ...careerForm, backendFramework: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">OS</label>
                    <input
                      value={careerForm.os}
                      onChange={(e) => setCareerForm({ ...careerForm, os: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">기타</label>
                  <textarea
                    value={careerForm.etcEnvironment}
                    onChange={(e) => setCareerForm({ ...careerForm, etcEnvironment: e.target.value })}
                    rows={2}
                    placeholder="위 항목 외 기타 개발 환경"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {careerError && <ErrorMessage message={careerError} />}
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  {editingCareerId ? '수정 저장' : '등록'}
                </button>
              </form>
            )}

            {freelancerCareers.length === 0 ? (
              <p className="text-sm text-slate-400">등록된 외부 프로젝트 경력이 없습니다.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {freelancerCareers.map((career) => {
                  const envItems = [
                    career.language,
                    career.dbms,
                    career.tool,
                    career.frontendFramework,
                    career.backendFramework,
                    career.os,
                    career.etcEnvironment,
                  ].filter(Boolean)
                  return (
                    <li key={career.id} className="flex items-start justify-between py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {career.projectName}
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            {career.startDate} ~ {career.endDate ?? '진행중'}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {[career.clientName, career.workCompany, career.role, career.industryType]
                            .filter(Boolean)
                            .join(' · ') || '-'}
                        </p>
                        {career.mainTask && <p className="mt-1 text-sm text-slate-500">{career.mainTask}</p>}
                        {envItems.length > 0 && (
                          <p className="mt-1 text-xs text-slate-400">{envItems.join(' · ')}</p>
                        )}
                      </div>
                      {isAdmin && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => openEditCareerForm(career)}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCareer(career.id)}
                            className="text-xs font-medium text-rose-600 hover:text-rose-800"
                          >
                            삭제
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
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
                          <StatusBadge
                            status={contract.status}
                            colorMap={contractStatusColor}
                            labelMap={contractStatusLabel}
                          />
                        </td>
                        <td className="py-2 text-slate-500">
                          {settlementStatusLabel[contract.settlementStatus]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
