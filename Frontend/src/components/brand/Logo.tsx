import { useId } from "react";
import { BRAND } from "@/lib/brand";

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  const gradientId = `cairn-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label={BRAND.name}
      className={className}
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34B5A3" />
          <stop offset="1" stopColor="#0F6B5F" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${gradientId})`} />
      <rect x="6" y="20.5" width="20" height="5.5" rx="2.75" fill="#fff" />
      <rect x="9.5" y="13.5" width="14" height="5.5" rx="2.75" fill="#fff" fillOpacity=".92" />
      <rect x="12.5" y="6.5" width="8" height="5.5" rx="2.75" fill="#fff" fillOpacity=".85" />
      <circle cx="24.5" cy="8.5" r="2.4" fill="#E0A458" />
    </svg>
  );
}

export function Logo({
  size = 32,
  showName = true,
  className = "",
}: {
  size?: number;
  showName?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {showName && <span className="text-base font-semibold tracking-tight">{BRAND.name}</span>}
    </span>
  );
}
