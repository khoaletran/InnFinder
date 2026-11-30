import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface StatusTabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
  icon?: React.ComponentType<{ className?: string }>;
}

interface StatusTabBarProps<T extends string> {
  tabs: Array<StatusTabItem<NoInfer<T>>>;
  activeKey: T;
  onChange: (key: NoInfer<T>) => void;
  ariaLabel?: string;
}

export function StatusTabBar<T extends string>({
  tabs,
  activeKey,
  onChange,
  ariaLabel = 'Lọc theo trạng thái',
}: StatusTabBarProps<T>): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = useCallback(() => {
    const container = containerRef.current;
    const activeEl = tabRefs.current[activeKey];
    if (!container || !activeEl) return;
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicator((prev) =>
      prev.left === left && prev.width === width && prev.ready
        ? prev
        : { left, width, ready: true },
    );
  }, [activeKey]);

  useLayoutEffect(() => {
    measureIndicator();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measureIndicator);
    observer.observe(container);
    Object.values(tabRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [measureIndicator, tabs]);

  return (
    <div className="bg-surface rounded-[var(--radius-card)] border border-border overflow-hidden">
      <div
        ref={containerRef}
        role="group"
        aria-label={ariaLabel}
        className="relative flex items-center overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab) => {
          const isActive = activeKey === tab.key;
          const Icon = tab.icon;
          const count = tab.count;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[tab.key] = el;
              }}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(tab.key)}
              className={`flex-1 min-w-max focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent py-3 px-3 sm:px-4 text-[13px] transition-colors duration-[var(--dur-fast)] relative flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'text-accent font-semibold bg-surface'
                  : 'text-text-muted font-medium hover:text-text hover:bg-surface-subtle'
              }`}
            >
              {Icon && (
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-accent' : 'text-text-muted'}`}
                />
              )}
              <span>{tab.label}</span>
              {count !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-[var(--radius-badge)] text-xs font-medium transition-colors leading-none tabular-nums ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : count > 0
                        ? 'bg-surface-muted text-text-secondary'
                        : 'bg-surface-subtle text-text-muted'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {indicator.ready && (
          <span
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
            className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-accent transition-[transform,width] duration-[var(--dur-fast)] ease-[var(--ease-standard)]"
          />
        )}
      </div>
    </div>
  );
}
