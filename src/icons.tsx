type IconProps = {
  className?: string
}

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function MarkIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="26" height="26" rx="7" fill="currentColor" opacity="0.16" />
      <path d="M11 14.2V12a5 5 0 0 1 10 0v2.2" {...stroke} />
      <rect x="9" y="14.2" width="14" height="10.2" rx="2.2" {...stroke} />
      <circle cx="16" cy="19.2" r="1.2" fill="currentColor" />
    </svg>
  )
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M6.2 8.2V6.4a3.8 3.8 0 0 1 7.6 0v1.8" {...stroke} />
      <rect x="4.2" y="8.2" width="11.6" height="8.2" rx="1.8" {...stroke} />
    </svg>
  )
}

export function UnlockIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M6.2 8.2V6.4a3.8 3.8 0 0 1 7.2-1.5" {...stroke} />
      <rect x="4.2" y="8.2" width="11.6" height="8.2" rx="1.8" {...stroke} />
      <path d="M10 11.4v2.2" {...stroke} />
    </svg>
  )
}

export function FolderIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3.5 6.2A1.7 1.7 0 0 1 5.2 4.5h3l1.4 1.6h5.2A1.7 1.7 0 0 1 16.5 7.8v6.5a1.7 1.7 0 0 1-1.7 1.7H5.2A1.7 1.7 0 0 1 3.5 14.3V6.2Z"
        {...stroke}
      />
    </svg>
  )
}

export function PasteIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="5.5" y="5.5" width="10" height="11" rx="1.5" {...stroke} />
      <path d="M8 5.5V4.6A1.1 1.1 0 0 1 9.1 3.5h1.8A1.1 1.1 0 0 1 12 4.6v.9" {...stroke} />
    </svg>
  )
}

export function CopyIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="7" y="6.5" width="8.5" height="9.5" rx="1.5" {...stroke} />
      <path d="M5.5 13.2V5.8A1.3 1.3 0 0 1 6.8 4.5H13" {...stroke} />
    </svg>
  )
}

export function DownloadIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 4v8.2" {...stroke} />
      <path d="m6.8 9.6 3.2 3.2 3.2-3.2" {...stroke} />
      <path d="M4.5 15.5h11" {...stroke} />
    </svg>
  )
}

export function SparkIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3.5v3M10 13.5v3M3.5 10h3M13.5 10h3M5.6 5.6l2.1 2.1M12.3 12.3l2.1 2.1M14.4 5.6l-2.1 2.1M7.7 12.3l-2.1 2.1"
        {...stroke}
      />
    </svg>
  )
}

export function EyeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M2.8 10s2.6-4.5 7.2-4.5S17.2 10 17.2 10s-2.6 4.5-7.2 4.5S2.8 10 2.8 10Z" {...stroke} />
      <circle cx="10" cy="10" r="1.8" {...stroke} />
    </svg>
  )
}

export function EyeOffIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3.2 3.2 16.8 16.8" {...stroke} />
      <path d="M8.1 8.3A2 2 0 0 0 10 12a2 2 0 0 0 1.8-1.1" {...stroke} />
      <path
        d="M5.1 6.4C3.7 7.5 2.8 10 2.8 10s2.6 4.5 7.2 4.5c1.3 0 2.4-.3 3.4-.8M14.7 13.3c1.5-1.1 2.5-3.3 2.5-3.3S14.6 5.5 10 5.5c-.6 0-1.2.1-1.7.2"
        {...stroke}
      />
    </svg>
  )
}

export function ClearIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M5 5.5h10M8 5.5V4.4A1 1 0 0 1 9 3.4h2a1 1 0 0 1 1 1v1.1M7.2 8v6.2M12.8 8v6.2M5.8 5.5l.6 10.1a1.2 1.2 0 0 0 1.2 1.1h5a1.2 1.2 0 0 0 1.2-1.1l.6-10.1"
        {...stroke}
      />
    </svg>
  )
}
