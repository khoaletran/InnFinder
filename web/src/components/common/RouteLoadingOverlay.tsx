import React, { useEffect, useRef, useState } from 'react';
import { useIsFetching } from '@tanstack/react-query';
import { MapJourneyLoader } from './MapJourneyLoader';

interface RouteLoadingOverlayProps {
  message?: string;
}

const PROGRESS_DELAY_MS = 250;
const COLD_START_DELAY_MS = 1500;
const COMPLETE_FADE_MS = 220;

const BACKGROUND_QUERY_ROOTS = new Set(['notifications', 'chat', 'landlord-notifications']);

let initialAppBootSettled = false;

export const RouteLoadingOverlay: React.FC<RouteLoadingOverlayProps> = ({ message }) => {
  const activeFetches = useIsFetching({
    predicate: (query) => {
      if (query.state.fetchStatus !== 'fetching') return false;
      const rootKey = String(query.queryKey[0] ?? '');
      const secondKey = String(query.queryKey[1] ?? '');
      if (BACKGROUND_QUERY_ROOTS.has(rootKey)) return false;
      if (secondKey === 'notifications-feed' || secondKey === 'unread-count') return false;
      return true;
    },
  });

  const isFetching = activeFetches > 0;
  const [barVisible, setBarVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showColdStart, setShowColdStart] = useState(false);

  const delayTimerRef = useRef<number | null>(null);
  const trickleTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const coldStartTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (delayTimerRef.current !== null) {
        window.clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
      if (trickleTimerRef.current !== null) {
        window.clearInterval(trickleTimerRef.current);
        trickleTimerRef.current = null;
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      if (coldStartTimerRef.current !== null) {
        window.clearTimeout(coldStartTimerRef.current);
        coldStartTimerRef.current = null;
      }
    };

    clearTimers();

    if (isFetching) {
      delayTimerRef.current = window.setTimeout(() => {
        setBarVisible(true);
        setProgress(28);
        trickleTimerRef.current = window.setInterval(() => {
          setProgress((prev) => (prev >= 86 ? prev : prev + Math.max(2, (88 - prev) * 0.18)));
        }, 280);
      }, PROGRESS_DELAY_MS);

      if (!initialAppBootSettled) {
        coldStartTimerRef.current = window.setTimeout(() => {
          if (!initialAppBootSettled) {
            setShowColdStart(true);
          }
        }, COLD_START_DELAY_MS);
      }
    } else {
      initialAppBootSettled = true;
      delayTimerRef.current = window.setTimeout(() => {
        setShowColdStart(false);
        setBarVisible((wasVisible) => {
          if (!wasVisible) return false;
          setProgress(100);
          fadeTimerRef.current = window.setTimeout(() => {
            setBarVisible(false);
            setProgress(0);
          }, COMPLETE_FADE_MS);
          return true;
        });
      }, 0);
    }

    return clearTimers;
  }, [isFetching]);

  return (
    <>
      {barVisible && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-[70] h-[2.5px] pointer-events-none bg-transparent"
        >
          <div
            className="h-full bg-accent shadow-[0_0_8px_rgba(13,148,136,0.45)] transition-[width,opacity] duration-200 ease-out"
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
              opacity: progress >= 100 ? 0 : 1,
            }}
          />
        </div>
      )}

      {showColdStart && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[65] bg-bg/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="rounded-2xl bg-white/95 border border-slate-200 shadow-xl px-5 py-4">
            <MapJourneyLoader
              compact
              isDataReady={!isFetching}
              message={message ?? 'Đang kết nối máy chủ InnFinder…'}
            />
          </div>
        </div>
      )}
    </>
  );
};
