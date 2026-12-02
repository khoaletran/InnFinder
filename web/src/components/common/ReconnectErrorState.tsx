import React, { useEffect, useId, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { InnFinderPinIcon } from '@/components/common/InnFinderLogo';

const MAP_WIDTH = 300;
const MAP_HEIGHT = 290;
const COMPACT_SCALE = 0.72;
const STATION_A = { x: 64, y: 205 };
const STATION_B = { x: 236, y: 86 };

const HOP_DURATION_MS = 620;
const PAUSE_DURATION_MS = 420;
const RETRY_PULSE_MS = 700;

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function formatReconnectErrorMessage(error: unknown, fallback?: string): string {
  const defaultMsg =
    fallback ?? 'Không thể kết nối tới máy chủ. Hệ thống đang tự động thử lại.';
  if (!error) return defaultMsg;

  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : '';
  const trimmed = raw.trim();
  if (!trimmed) return defaultMsg;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes('network error') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused') ||
    lower.includes('err_network') ||
    /\b5\d\d\b/.test(lower)
  ) {
    return defaultMsg;
  }

  return trimmed;
}

export interface ReconnectErrorStateProps {
  error?: unknown;
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
  autoRetry?: boolean;
  retryIntervalSeconds?: number;
  className?: string;
}

export const ReconnectErrorState: React.FC<ReconnectErrorStateProps> = ({
  error,
  title = 'Đang kết nối lại máy chủ',
  message,
  onRetry,
  compact = false,
  autoRetry = true,
  retryIntervalSeconds = 5,
  className = '',
}) => {
  const gradientId = useId();
  const [countdown, setCountdown] = useState(retryIntervalSeconds);
  const [isRetrying, setIsRetrying] = useState(false);
  const [rippleTarget, setRippleTarget] = useState<'A' | 'B' | null>(null);

  const onRetryRef = useRef(onRetry);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onRetryRef.current = onRetry;
  }, [onRetry]);

  // Continuous back-and-forth pin hopping animation between Station A and Station B
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const setPinTransform = (progress: number, arcLift: number, tiltDeg: number) => {
      const x = STATION_A.x + (STATION_B.x - STATION_A.x) * progress;
      const y = STATION_A.y + (STATION_B.y - STATION_A.y) * progress;
      const effectiveLift = prefersReducedMotion ? 0 : arcLift;
      const effectiveTilt = prefersReducedMotion ? 0 : tiltDeg;
      const scaleBounce = 1 + 0.22 * effectiveLift;
      const liftPx = -72 * effectiveLift;

      if (pinRef.current) {
        pinRef.current.style.transform = `translate3d(${x - 24}px, ${y - 46 + liftPx}px, 0) scale(${scaleBounce}) rotate(${effectiveTilt}deg)`;
      }
      if (shadowRef.current) {
        const shadowScale = 1 - 0.62 * effectiveLift;
        const shadowOpacity = 0.32 - 0.22 * effectiveLift;
        shadowRef.current.style.opacity = String(shadowOpacity);
        shadowRef.current.style.transform = `translate3d(${x - 13}px, ${y - 5}px, 0) scale(${shadowScale}, ${shadowScale * 0.55})`;
      }
    };

    if (prefersReducedMotion) {
      setPinTransform(0.5, 0, 0);
      return;
    }

    setPinTransform(0, 0, 0);

    type Phase = 'HOP_TO_B' | 'PAUSE_AT_B' | 'HOP_TO_A' | 'PAUSE_AT_A';
    let phase: Phase = 'HOP_TO_B';
    let phaseElapsed = 0;
    let lastTime = performance.now();
    let rafId: number | null = null;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;
      phaseElapsed += dt;

      if (phase === 'HOP_TO_B') {
        const raw = Math.min(phaseElapsed / HOP_DURATION_MS, 1);
        const eased = easeInOutCubic(raw);
        const arcLift = Math.sin(Math.PI * raw);
        const tiltDeg = Math.sin(Math.PI * raw * 1.4) * 14;
        setPinTransform(eased, arcLift, tiltDeg);

        if (raw >= 1) {
          setPinTransform(1, 0, 0);
          setRippleTarget('B');
          phase = 'PAUSE_AT_B';
          phaseElapsed = 0;
        }
      } else if (phase === 'PAUSE_AT_B') {
        if (phaseElapsed >= PAUSE_DURATION_MS) {
          setRippleTarget(null);
          phase = 'HOP_TO_A';
          phaseElapsed = 0;
        }
      } else if (phase === 'HOP_TO_A') {
        const raw = Math.min(phaseElapsed / HOP_DURATION_MS, 1);
        const eased = easeInOutCubic(raw);
        const progress = 1 - eased;
        const arcLift = Math.sin(Math.PI * raw);
        const tiltDeg = Math.sin(Math.PI * raw * 1.4) * -14;
        setPinTransform(progress, arcLift, tiltDeg);

        if (raw >= 1) {
          setPinTransform(0, 0, 0);
          setRippleTarget('A');
          phase = 'PAUSE_AT_A';
          phaseElapsed = 0;
        }
      } else if (phase === 'PAUSE_AT_A') {
        if (phaseElapsed >= PAUSE_DURATION_MS) {
          setRippleTarget(null);
          phase = 'HOP_TO_B';
          phaseElapsed = 0;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const triggerRetry = () => {
    if (!onRetryRef.current) return;
    setIsRetrying(true);
    setCountdown(retryIntervalSeconds);
    onRetryRef.current();

    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setIsRetrying(false);
    }, RETRY_PULSE_MS);
  };

  // Auto-reconnect countdown
  useEffect(() => {
    if (!autoRetry || !onRetry) return;

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsRetrying(true);
          onRetryRef.current?.();
          if (pulseTimerRef.current !== null) {
            window.clearTimeout(pulseTimerRef.current);
          }
          pulseTimerRef.current = window.setTimeout(() => {
            setIsRetrying(false);
          }, RETRY_PULSE_MS);
          return retryIntervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [autoRetry, Boolean(onRetry), retryIntervalSeconds]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const resolvedMessage = message
    ? formatReconnectErrorMessage(message)
    : formatReconnectErrorMessage(error);
  const ripplePos = rippleTarget === 'B' ? STATION_B : STATION_A;

  const mapFrameWidth = compact ? Math.round(MAP_WIDTH * COMPACT_SCALE) : MAP_WIDTH;
  const mapFrameHeight = compact ? Math.round(MAP_HEIGHT * COMPACT_SCALE) : MAP_HEIGHT;

  return (
    <div
      role="alert"
      className={`rounded-[var(--radius-card)] bg-surface border border-border shadow-[var(--shadow-card)] text-center flex flex-col items-center justify-center ${
        compact ? 'p-5 gap-3.5' : 'p-7 sm:p-8 gap-4'
      } ${className}`}
    >
      {/* Bản đồ hành trình 2 trạm với Pin nhảy qua lại liên tục */}
      <div
        className="rounded-2xl bg-teal-50/90 border border-teal-200 flex items-center justify-center overflow-hidden shrink-0"
        style={{
          width: mapFrameWidth + (compact ? 12 : 16),
          height: mapFrameHeight + (compact ? 12 : 16),
        }}
      >
        <div
          className="relative shrink-0"
          style={{ width: mapFrameWidth, height: mapFrameHeight }}
        >
          <div
            className="relative"
            style={{
              width: MAP_WIDTH,
              height: MAP_HEIGHT,
              transform: compact ? `scale(${COMPACT_SCALE})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            <svg width={MAP_WIDTH} height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F0FDFA" />
                  <stop offset="100%" stopColor="#E0F2FE" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} rx="16" fill={`url(#${gradientId})`} />
              <rect x="14" y="18" width="84" height="54" rx="8" fill="#DCFCE7" opacity="0.7" />
              <rect x="115" y="16" width="70" height="48" rx="6" fill="#E2E8F0" opacity="0.6" />
              <rect x="200" y="145" width="84" height="75" rx="8" fill="#DCFCE7" opacity="0.65" />
              <rect x="20" y="96" width="68" height="52" rx="6" fill="#E2E8F0" opacity="0.55" />
              <rect x="108" y="170" width="76" height="72" rx="8" fill="#E2E8F0" opacity="0.55" />

              <path
                d="M -10 140 Q 85 110, 155 152 T 315 118"
                stroke="#BAE6FD"
                strokeWidth="16"
                fill="none"
                strokeLinecap="round"
              />

              <line x1="0" y1="86" x2={MAP_WIDTH} y2="86" stroke="#FFFFFF" strokeWidth="6" />
              <line x1="0" y1="205" x2={MAP_WIDTH} y2="205" stroke="#FFFFFF" strokeWidth="6" />
              <line x1="64" y1="0" x2="64" y2={MAP_HEIGHT} stroke="#FFFFFF" strokeWidth="6" />
              <line x1="236" y1="0" x2="236" y2={MAP_HEIGHT} stroke="#FFFFFF" strokeWidth="6" />

              <path
                d={`M ${STATION_A.x} ${STATION_A.y} Q 138 205, 150 145 T ${STATION_B.x} ${STATION_B.y}`}
                stroke="#118A7E"
                strokeWidth="3.5"
                strokeDasharray="7, 6"
                fill="none"
                strokeLinecap="round"
              />

              <g>
                <circle cx={STATION_A.x} cy={STATION_A.y} r="15" fill="#CCFBF1" opacity="0.9" />
                <circle cx={STATION_A.x} cy={STATION_A.y} r="7.5" fill="#118A7E" />
                <circle cx={STATION_A.x} cy={STATION_A.y} r="3" fill="#FFFFFF" />
              </g>

              <g>
                <circle cx={STATION_B.x} cy={STATION_B.y} r="15" fill="#CCFBF1" opacity="0.9" />
                <circle cx={STATION_B.x} cy={STATION_B.y} r="7.5" fill="#118A7E" />
                <circle cx={STATION_B.x} cy={STATION_B.y} r="3" fill="#FFFFFF" />
              </g>
            </svg>

            {/* Sóng lan tỏa khi Pin chạm trạm */}
            {rippleTarget && (
              <div
                key={rippleTarget}
                style={{
                  left: ripplePos.x - 24,
                  top: ripplePos.y - 24,
                  width: 48,
                  height: 48,
                }}
                className="absolute rounded-full border-2 border-[#118A7E] bg-[#118A7E]/20 animate-ping pointer-events-none"
              />
            )}

            {/* Bóng đổ của Pin */}
            <div
              ref={shadowRef}
              style={{
                left: 0,
                top: 0,
                width: 26,
                height: 10,
                borderRadius: 13,
                backgroundColor: '#0F172A',
                opacity: 0.32,
              }}
              className="absolute pointer-events-none"
            />

            {/* Dấu định vị Pin nhảy qua lại giữa 2 trạm */}
            <div
              ref={pinRef}
              style={{
                left: 0,
                top: 0,
                width: 48,
                height: 48,
              }}
              className="absolute pointer-events-none motion-reduce:animate-pulse"
            >
              <InnFinderPinIcon size={48} />
            </div>
          </div>
        </div>
      </div>

      {/* Nội dung thông báo & nút kết nối thủ công */}
      <div className="space-y-1.5 max-w-md">
        <h3 className={`font-bold text-text ${compact ? 'text-sm' : 'text-base'}`}>
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
          {resolvedMessage}
        </p>
      </div>

      {onRetry && (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={triggerRetry}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] bg-accent hover:bg-accent-hover text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
            <span>Kết nối lại ngay</span>
          </button>

          {autoRetry && (
            <p
              aria-live="polite"
              className="text-[11px] font-medium text-text-muted tabular-nums"
            >
              {isRetrying
                ? 'Đang thử kết nối…'
                : `Tự động thử lại sau ${countdown} giây`}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
