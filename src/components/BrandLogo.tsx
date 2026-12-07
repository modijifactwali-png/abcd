interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap ${className}`}
    >
      {/* Royal-blue rounded-square emblem with minimal geometric wrench + spark */}
      <svg
        viewBox="0 0 36 36"
        className="h-9 w-9 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#2563EB" />
        {/* Clean geometric diagonal wrench */}
        <path
          d="M23.15 11.1a4.85 4.85 0 0 0-5.4 5.95l-6.35 6.35a1.85 1.85 0 1 0 2.62 2.62l6.35-6.35a4.85 4.85 0 0 0 5.95-5.4l-2.66 2.66-2.58-.59-.59-2.58 2.66-2.66Z"
          fill="#FFFFFF"
        />
        {/* Crisp 4-point spark accent in upper-left */}
        <path
          d="M11.6 7.4l.78 2.22 2.22.78-2.22.78-.78 2.22-.78-2.22-2.22-.78 2.22-.78.78-2.22Z"
          fill="#BFDBFE"
        />
      </svg>

      {/* Bold, sharp, well-spaced sans-serif wordmark */}
      <span
        className="text-[1.28rem] font-extrabold leading-none text-[#0F172A] tracking-[0.025em]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Tool<span className="inline-block tracking-[0.04em]">ix</span>oo
      </span>
    </span>
  );
}
