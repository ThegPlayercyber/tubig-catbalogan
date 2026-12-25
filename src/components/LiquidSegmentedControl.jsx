import { playLiquidTap } from '../utils/liquidSound.js';

/**
 * Reusable Apple iOS 26 sliding Liquid Glass segmented control.
 * Renders a single spring-gliding glass droplet thumb behind transparent tab buttons.
 */
export default function LiquidSegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  buttonClassName = '',
  role = 'tablist',
}) {
  const count = options.length;
  const rawIndex = options.findIndex((opt) => opt.id === value);
  const activeIndex = rawIndex >= 0 ? rawIndex : 0;

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      className={`ios-segmented relative grid items-center ${className}`}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {/* Single sliding Liquid Glass droplet thumb */}
      <span
        aria-hidden="true"
        className="ios-segmented-thumb pointer-events-none absolute top-[3.5px] bottom-[3.5px] left-[3.5px] transition-transform duration-300"
        style={{
          width: `calc((100% - 7px) / ${count})`,
          transform: `translateX(calc(${activeIndex} * 100%))`,
          transitionTimingFunction: 'var(--lg-spring-snappy)',
        }}
      />

      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role={role === 'tablist' ? 'tab' : undefined}
            aria-selected={role === 'tablist' ? active : undefined}
            aria-pressed={role !== 'tablist' ? active : undefined}
            disabled={opt.disabled}
            onClick={() => {
              if (opt.id !== value) {
                playLiquidTap('tab');
              }
              onChange(opt.id);
            }}
            className={`ios-press relative z-10 min-h-[34px] min-w-0 truncate px-2 text-[13px] whitespace-nowrap transition-colors duration-200 ${
              active
                ? 'font-semibold text-[#0B1120] dark:text-white'
                : 'font-medium text-[#4E5B6E] hover:text-[#121826] dark:text-[#A1ACBD] dark:hover:text-white'
            } ${buttonClassName}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
