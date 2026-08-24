import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function base(children: React.ReactNode, props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  )
}

export function IconDashboard(props: IconProps) {
  return base(
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.5" />
      <rect x="13.5" y="11" width="7" height="9.5" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    </>,
    props,
  )
}

export function IconUsers(props: IconProps) {
  return base(
    <>
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3.5 20c0-3.31 2.46-6 6-6s6 2.69 6 6" />
      <circle cx="17" cy="8" r="2.5" />
      <path d="M20.5 20c0-2.6-1.6-4.8-3.85-5.6" />
    </>,
    props,
  )
}

export function IconBriefcase(props: IconProps) {
  return base(
    <>
      <rect x="3" y="7.5" width="18" height="12" rx="2" />
      <path d="M8 7.5V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.5" />
      <path d="M3 12.5h18" />
    </>,
    props,
  )
}

export function IconDocument(props: IconProps) {
  return base(
    <>
      <path d="M6.5 3.5h7l4 4v12a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" />
      <path d="M13.5 3.5v4h4" />
      <path d="M8.5 12.5h7M8.5 15.5h7M8.5 9.5h3" />
    </>,
    props,
  )
}

export function IconShieldUser(props: IconProps) {
  return base(
    <>
      <path d="M12 3.5 5 6v5.2c0 4.4 3 7.4 7 9.3 4-1.9 7-4.9 7-9.3V6l-7-2.5Z" />
      <circle cx="12" cy="10.3" r="2" />
      <path d="M8.7 15c.6-1.4 1.9-2.2 3.3-2.2s2.7.8 3.3 2.2" />
    </>,
    props,
  )
}

export function IconTag(props: IconProps) {
  return base(
    <>
      <path d="M11.5 3.5h5A2 2 0 0 1 18.5 5.5v5a2 2 0 0 1-.6 1.4l-7.9 7.9a2 2 0 0 1-2.8 0l-4.5-4.5a2 2 0 0 1 0-2.8l7.9-7.9a2 2 0 0 1 1.4-.6Z" />
      <circle cx="14.5" cy="8.5" r="1.25" />
    </>,
    props,
  )
}

export function IconLogout(props: IconProps) {
  return base(
    <>
      <path d="M9 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h3" />
      <path d="M14.5 8 19 12l-4.5 4" />
      <path d="M19 12H9" />
    </>,
    props,
  )
}

export function IconSearch(props: IconProps) {
  return base(
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M20 20l-4.8-4.8" />
    </>,
    props,
  )
}

export function IconChevronLeft(props: IconProps) {
  return base(<path d="M14.5 5.5 8 12l6.5 6.5" />, props)
}

export function IconChevronRight(props: IconProps) {
  return base(<path d="M9.5 5.5 16 12l-6.5 6.5" />, props)
}

export function IconRefresh(props: IconProps) {
  return base(
    <>
      <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
      <path d="M20 12a8 8 0 0 1-13.66 5.66L4 15.5" />
      <path d="M4 20v-4.5h4.5" />
    </>,
    props,
  )
}

export function IconPulse(props: IconProps) {
  return base(<path d="M3 12h4l2-6 4 12 2-6h6" />, props)
}
