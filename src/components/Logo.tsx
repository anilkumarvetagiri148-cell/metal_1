import React from 'react';

interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ variant = 'light', compact = false }) => {
  const titleColor = variant === 'light' ? 'text-white' : 'text-navy-900';
  const subColor = variant === 'light' ? 'text-steel-300' : 'text-steel-500';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M20 2L35.5885 11V29L20 38L4.41154 29V11L20 2Z"
          fill="#0F2038"
          stroke="#F97316"
          strokeWidth="2.2"
        />
        <path d="M12 27L20 11L28 27H23.2L20 20.2L16.8 27H12Z" fill="#E8ECF2" />
        <rect x="13" y="29" width="14" height="2.4" rx="1.2" fill="#F97316" />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`font-display text-lg font-bold tracking-tight ${titleColor}`}>
            IRONPEAK <span className="text-alloy-orange">METALS</span>
          </span>
          <span className={`mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] ${subColor}`}>
            Iron · Zinc · Steel
          </span>
        </span>
      )}
    </span>
  );
};
