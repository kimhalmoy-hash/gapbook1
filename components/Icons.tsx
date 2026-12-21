export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" aria-hidden="true" className="shrink-0">
      <rect x="2" y="5" width="34" height="31" rx="9" fill="#FFC93C" stroke="#1F2A44" strokeWidth="2.5" />
      <path d="M2 14h34" stroke="#1F2A44" strokeWidth="2.5" />
      <path d="M12 2v7M26 2v7" stroke="#1F2A44" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12 25l5 5 9-10" fill="none" stroke="#1F2A44" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CalendarIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="4" width="15" height="13.5" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2.5 8h15M6.5 2v3.5M13.5 2v3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PinIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M10 17.5s5.5-4.7 5.5-9.2a5.5 5.5 0 1 0-11 0c0 4.5 5.5 9.2 5.5 9.2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="10" cy="8.3" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function AgeIcon({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.5 16.5c.8-2.9 3-4.3 5.5-4.3s4.7 1.4 5.5 4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function HolidayIcon({ navn, className = "h-7 w-7 shrink-0" }: { navn: "host" | "vinter" | "paske" | "sommer"; className?: string }) {
  if (navn === "host") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M22 6C13 6 7 11.5 6 21c9.5-1 16-6 16-15Z" fill="#FFF8EC" stroke="#1F2A44" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M6 22l9-9" stroke="#1F2A44" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (navn === "vinter") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M14 3v22M4.5 8.5l19 11M23.5 8.5l-19 11" stroke="#1F2A44" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M11 6l3 2.5L17 6M11 22l3-2.5L17 22M6 12l2.5-1.5L7.5 8M22 16l-2.5 1.5 1 2.5" stroke="#1F2A44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (navn === "paske") {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M14 4c-4.5 0-8 6.5-8 12a8 8 0 1 0 16 0c0-5.5-3.5-12-8-12Z" fill="#FFF8EC" stroke="#1F2A44" strokeWidth="2.2" />
        <path d="M7 15l3.5-2.5L14 15l3.5-2.5L21 15" stroke="#1F2A44" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="5.5" fill="#FFF8EC" stroke="#1F2A44" strokeWidth="2.2" />
      <path d="M14 3v3M14 22v3M3 14h3M22 14h3M6.2 6.2l2.2 2.2M19.6 19.6l2.2 2.2M21.8 6.2l-2.2 2.2M8.4 19.6l-2.2 2.2" stroke="#1F2A44" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
