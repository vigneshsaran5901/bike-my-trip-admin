interface BrandMarkProps {
  compact?: boolean
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center bg-[#111111] dark:bg-[#D1FF00]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 17L8.5 7H14.5L11.5 12.5H16.5L13 17H3Z"
            className="fill-[#D1FF00] dark:fill-[#0B0B0B]"
          />
          <path
            d="M16 7H21L18.5 11.5H13.5L16 7Z"
            className="fill-[#D1FF00] dark:fill-[#0B0B0B]"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[21px] font-black tracking-[0.04em] uppercase text-[var(--bmt-text)]">
            BIKE MY TRIP
          </span>
          <span className="font-mono-label mt-0.5 text-[9px] font-semibold text-[var(--bmt-text-muted)]">
            ADMIN // CONSOLE
          </span>
        </div>
      )}
    </div>
  )
}
