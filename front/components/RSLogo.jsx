'use client'

import Link from 'next/link'

const SIZES = {
  sm: 'size-7 text-[0.65rem]',
  md: 'size-9 text-xs',
}

export function RSLogo({ href = '/admin', size = 'md', label, className = '' }) {
  const box = (
    <span
      className={`flex items-center justify-center rounded-md bg-white text-zinc-900 font-bold tracking-tight shrink-0 ${SIZES[size] ?? SIZES.md}`}
    >
      RS
    </span>
  )

  const content = label
    ? (
      <span className="flex items-center gap-2">
        {box}
        <span className="text-sm font-medium">{label}</span>
      </span>
    )
    : box

  if(!href) {
    return <span className={className}>{content}</span>
  }

  return (
    <Link
      href={href}
      aria-label="Back to admin home"
      className={`inline-flex items-center transition-opacity hover:opacity-80 ${className}`}
    >
      {content}
    </Link>
  )
}

export default RSLogo
