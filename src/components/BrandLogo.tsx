interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center select-none whitespace-nowrap text-[#0F172A] ${className}`}
    >
      {/* Transparent vector Toolixoo wordmark with twin curved smile & arch arrows */}
      <svg
        viewBox="0 0 218 54"
        className="h-10 w-auto shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Toolixoo"
      >
        {/* Top curved arch arrow over the second "oo" */}
        <path
          d="M144 13.5C153.5 3.8 182.5 3.8 192.5 13.5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M142.5 9.6L143.6 14.3L148.3 13.6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M194 9.6L192.9 14.3L188.2 13.6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Bold geometric Toolixoo wordmark */}
        <text
          x="6"
          y="37"
          fill="currentColor"
          fontFamily="var(--font-display), 'Manrope', sans-serif"
          fontWeight="800"
          fontSize="35"
          letterSpacing="-0.5"
        >
          Toolixoo
        </text>

        {/* Bottom curved smile arrow under the first "oo" */}
        <path
          d="M36 41.2C45.5 50.6 74.5 50.6 84 41.2"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M34.5 45L35.6 40.3L40.3 41"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M85.5 45L84.4 40.3L79.7 41"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
