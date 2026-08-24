export const contractStatusColor: Record<string, string> = {
  APPLIED: 'bg-sky-50 text-sky-700 ring-sky-200',
  PROPOSED: 'bg-amber-50 text-amber-700 ring-amber-200',
  INTERVIEW: 'bg-blue-50 text-blue-700 ring-blue-200',
  SIGNED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export const contractStatusLabel: Record<string, string> = {
  APPLIED: '지원',
  PROPOSED: '제안',
  INTERVIEW: '인터뷰',
  SIGNED: '계약완료',
  REJECTED: '반려',
}

export const projectStatusColor: Record<string, string> = {
  RECRUITING: 'bg-amber-50 text-amber-700 ring-amber-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 ring-blue-200',
  COMPLETED: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export const projectStatusLabel: Record<string, string> = {
  RECRUITING: '모집중',
  IN_PROGRESS: '진행중',
  COMPLETED: '종료',
}

export const freelancerStatusColor: Record<string, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  WORKING: 'bg-blue-50 text-blue-700 ring-blue-200',
  RESTING: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export const freelancerStatusLabel: Record<string, string> = {
  AVAILABLE: '가용',
  WORKING: '투입중',
  RESTING: '휴식중',
}

export const settlementStatusLabel: Record<string, string> = {
  PENDING: '정산대기',
  IN_PROGRESS: '정산중',
  COMPLETED: '정산완료',
}

export const skillLevelLabel: Record<string, string> = {
  BEGINNER: '초급',
  INTERMEDIATE: '중급',
  ADVANCED: '고급',
}
