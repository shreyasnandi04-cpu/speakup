/**
 * Icon set — inline SVG, single visual language: 1.75 stroke, round caps,
 * 24px grid, currentColor. No emoji anywhere in the product (no-emoji-icons).
 */
type IconProps = {
  size?: number;
  className?: string;
  strokeWidth?: number;
};

function Svg({
  size = 20,
  className,
  strokeWidth = 1.75,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const LockIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </Svg>
);

export const ExamIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4" />
    <path d="m8.5 12.5 2 2 4-4.5" />
  </Svg>
);

export const KeyboardIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
  </Svg>
);

export const LettersIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 16 6.5 7l3.5 9" />
    <path d="M4 13h5" />
    <path d="M14 16v-4.5a2.5 2.5 0 0 1 5 0V16" />
    <path d="M14 13.5h5" />
  </Svg>
);

export const HomeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
  </Svg>
);

export const GraphIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="12" cy="7" r="2.5" />
    <circle cx="19" cy="15" r="2.5" />
    <path d="M7.7 16.1 10.4 9.2M13.9 8.4l3.6 5.2" />
  </Svg>
);

export const GameIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 12h4M9 10v4" />
    <circle cx="15.5" cy="11" r="0.8" fill="currentColor" stroke="none" />
    <circle cx="17.5" cy="13.5" r="0.8" fill="currentColor" stroke="none" />
    <path d="M6.6 6.5h10.8a3.6 3.6 0 0 1 3.5 2.8l1 5.3a2.8 2.8 0 0 1-5.2 1.9l-.7-1.3H7l-.7 1.3a2.8 2.8 0 0 1-5.2-1.9l1-5.3a3.6 3.6 0 0 1 3.5-2.8Z" />
  </Svg>
);

export const CallIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="2.5" y="6" width="12.5" height="12" rx="2.5" />
    <path d="m15 11.5 5-2.8a.6.6 0 0 1 .9.5v5.6a.6.6 0 0 1-.9.5L15 12.5Z" />
  </Svg>
);

export const MicIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9" y="2.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" />
  </Svg>
);

export const MicOffIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 5.5a3 3 0 0 1 6 0V9m0 3.6a3 3 0 0 1-4.8.9" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 9.9 5.6M18.5 11.5v.6" />
    <path d="M12 18v3.5M3.5 3.5l17 17" />
  </Svg>
);

export const BuildingIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 20.5h18" />
    <path d="M12 3.5 4.5 8.2v12.3h15V8.2L12 3.5Z" />
    <path d="M9.5 20.5v-4.2h5v4.2" />
    <path d="M9 11.5h1.5M13.5 11.5H15" />
  </Svg>
);

export const ChartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Svg>
);

export const SparkIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5 13.7 9l5.3 1.7-5.3 1.7L12 18l-1.7-5.6L5 10.7 10.3 9 12 3.5Z" />
    <path d="M18.5 3.5v3M20 5h-3" />
  </Svg>
);

export const CheckIcon = (p: IconProps) => (
  <Svg {...p} strokeWidth={p.strokeWidth ?? 2.25}>
    <path d="m4.5 12.5 5 5 10-11" />
  </Svg>
);

export const CloseIcon = (p: IconProps) => (
  <Svg {...p} strokeWidth={p.strokeWidth ?? 2}>
    <path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" />
  </Svg>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const SpeakerIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9.5h3L11.5 6v12L7 14.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
    <path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.8 7a7 7 0 0 1 0 10" />
  </Svg>
);

export const FlameIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2.5s5.5 4.2 5.5 9.2a5.5 5.5 0 0 1-11 0c0-1.8.8-3.2 1.7-4.3 0 1.6.9 2.6 1.9 2.6 1.4 0 2-1.4 2-3.2 0-1.6-.5-3-.1-4.3Z" />
  </Svg>
);

export const ClockIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);

export const SettingsIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" />
  </Svg>
);

export const SunIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  </Svg>
);

export const MoonIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
  </Svg>
);

/** Town — a cluster of roofs, distinct from the single BuildingIcon. */
export const TownIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 20.5h19" />
    <path d="M4 20.5v-6l3.5-2.8 3.5 2.8v6" />
    <path d="M13 20.5v-9l3.5-2.8L20 11.5v9" />
  </Svg>
);

export const UserIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M4.5 20c1-3.8 4.2-6 7.5-6s6.5 2.2 7.5 6" />
  </Svg>
);

/** A class: two people, one in front. */
export const UsersIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="9" r="3.25" />
    <path d="M3 19.5c.8-3.3 3.2-5.2 6-5.2s5.2 1.9 6 5.2" />
    <path d="M15.5 6.2a3 3 0 0 1 0 5.6" />
    <path d="M17.5 14.6c1.7.7 2.9 2.4 3.5 4.9" />
  </Svg>
);

export const AlertIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5 21.5 20h-19L12 3.5Z" />
    <path d="M12 10v4M12 16.8v.2" />
  </Svg>
);

export const GemIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5.5 4.5 3.2-2h6.6l3.2 2 2 4-8 13-8-13 2-4Z" />
    <path d="m5.5 4.5 6.5 1.8 6.5-1.8M3.5 8.5h17M12 6.3l-2.2 2.2L12 21.5l2.2-13L12 6.3Z" />
  </Svg>
);

export const CompassIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.8" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </Svg>
);

export const BrainIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9.3 4.2A3.2 3.2 0 0 0 6 7.3a3 3 0 0 0-1.2 5.8A3.3 3.3 0 0 0 8 18.7a3.2 3.2 0 0 0 4 1.1V4.8a3 3 0 0 0-2.7-.6Z" />
    <path d="M14.7 4.2A3.2 3.2 0 0 1 18 7.3a3 3 0 0 1 1.2 5.8 3.3 3.3 0 0 1-3.2 5.6 3.2 3.2 0 0 1-4 1.1V4.8a3 3 0 0 1 2.7-.6Z" />
    <path d="M8 8.5h2M14 8.5h2M8.5 13h1.5M14 13h1.5M9 17h1M14 17h1" />
  </Svg>
);

export const HeartIcon = (p: IconProps & { filled?: boolean }) => (
  <Svg {...p}>
    <path
      d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3Z"
      fill={p.filled ? 'currentColor' : 'none'}
    />
  </Svg>
);
