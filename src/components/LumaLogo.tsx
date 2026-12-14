interface LumaLogoProps {
  variant?: 'primary' | 'light';
  showSubtext?: boolean;
  className?: string;
}

export function LumaLogo({
  variant = 'primary',
  showSubtext = false,
  className = '',
}: LumaLogoProps) {
  const mainColor = variant === 'light' ? 'text-white' : 'text-[#E0812F]';
  const subColor = variant === 'light' ? 'text-white/85' : 'text-[#2B2B2B]/70';

  return (
    <span className={`inline-flex flex-col leading-none select-none ${className}`}>
      <span
        className={`font-display text-2xl font-bold tracking-tight ${mainColor}`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Luma
      </span>
      {showSubtext && (
        <span className={`mt-0.5 text-[10px] font-medium tracking-[0.28em] uppercase ${subColor}`}>
          MARKETING
        </span>
      )}
    </span>
  );
}
