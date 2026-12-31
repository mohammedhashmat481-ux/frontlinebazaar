export interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="34" height="34" rx="10" fill="#18181B" />
        <path
          d="M9.5 23V11H12.8L18.6 19V11H21.7V23H18.5L12.6 14.9V23H9.5Z"
          fill="#FFFFFF"
        />
        <circle cx="25.2" cy="11.5" r="2.6" fill="#EA580C" />
      </svg>
      <span
        className={`font-extrabold tracking-tight text-[#18181B] ${
          compact ? "text-base sm:text-lg" : "text-lg"
        }`}
      >
        New Frontline <span className="text-[#C2410C]">Bazaar</span>
      </span>
    </span>
  );
}
