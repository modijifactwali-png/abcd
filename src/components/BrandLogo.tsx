interface BrandLogoProps {
  className?: string;
}

const BRAND_ICON_SRC = '/assets/aistudio/Gemini_Generated_Image_fiq53dfiq53dfiq5_c84f5288.png';

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap ${className}`}
    >
      {/* Clipped edge-to-edge so the uploaded royal-blue icon renders cleanly with zero white margin on Light & True Black Dark modes */}
      <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#2563EB]">
        <img
          src={BRAND_ICON_SRC}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover scale-[1.64]"
        />
      </span>

      {/* Bold, crisp Toolixoo wordmark adapting automatically to Light & True Black Dark modes */}
      <span
        className="text-[1.32rem] font-extrabold leading-none tracking-[-0.015em] text-[#0F172A]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Tool<span className="text-[#2563EB]">ix</span>oo
      </span>
    </span>
  );
}
