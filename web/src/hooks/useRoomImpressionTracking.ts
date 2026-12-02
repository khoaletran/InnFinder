import { useCallback, useEffect, useRef } from 'react';
import { recommendationService } from '@/services/room.service';

const MAX_BATCH_SIZE = 24;
const FLUSH_DELAY_MS = 250;

interface UseRoomImpressionTrackingOptions {
  source: string;
  enabled?: boolean;
  resetKey?: string;
  observeKey?: string;
}

/**
 * Tracks visible room impressions (batched up to 24 IDs) and room clicks
 * bound to their impression ticket. Failed impression requests are evicted
 * so subsequent visibility or clicks can retry cleanly.
 */
export function useRoomImpressionTracking({
  source,
  enabled = true,
  resetKey = '',
  observeKey = '',
}: UseRoomImpressionTrackingOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const impressionMapRef = useRef<Record<string, Promise<string>>>({});
  const pendingIdsRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<number | null>(null);
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const flushPending = useCallback(() => {
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const ids = Array.from(pendingIdsRef.current);
    pendingIdsRef.current.clear();
    if (!ids.length) return;

    const currentSource = sourceRef.current;
    for (let i = 0; i < ids.length; i += MAX_BATCH_SIZE) {
      const chunk = ids.slice(i, i + MAX_BATCH_SIZE);
      const request = recommendationService
        .trackImpression(chunk, currentSource)
        .catch((err) => {
          chunk.forEach((id) => {
            if (impressionMapRef.current[id] === request) {
              delete impressionMapRef.current[id];
            }
          });
          throw err;
        });
      chunk.forEach((id) => {
        impressionMapRef.current[id] = request;
      });
      void request.catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    impressionMapRef.current = {};
    pendingIdsRef.current.clear();
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
  }, [source, resetKey]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
    };
  }, []);

  const trackVisibleIds = useCallback(
    (ids: string[]) => {
      if (!enabled || !ids.length) return;
      let added = false;
      for (const id of ids) {
        if (id && !impressionMapRef.current[id] && !pendingIdsRef.current.has(id)) {
          pendingIdsRef.current.add(id);
          added = true;
        }
      }
      if (!added) return;
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = window.setTimeout(flushPending, FLUSH_DELAY_MS);
    },
    [enabled, flushPending],
  );

  useEffect(() => {
    if (!enabled || !observeKey || !containerRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleIds = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => (entry.target as HTMLElement).dataset.trackRoomId)
          .filter((id): id is string => Boolean(id && !impressionMapRef.current[id]));

        if (visibleIds.length) {
          trackVisibleIds(visibleIds);
          entries
            .filter((entry) => entry.isIntersecting)
            .forEach((entry) => observer.unobserve(entry.target));
        }
      },
      { threshold: 0.1 },
    );

    containerRef.current
      .querySelectorAll('[data-track-room-id]')
      .forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [enabled, observeKey, source, resetKey, trackVisibleIds]);

  const trackClick = useCallback(
    (roomId: string) => {
      if (!enabled || !roomId) return;
      flushPending();
      let request = impressionMapRef.current[roomId];
      if (!request) {
        request = recommendationService
          .trackImpression([roomId], sourceRef.current)
          .catch((err) => {
            if (impressionMapRef.current[roomId] === request) {
              delete impressionMapRef.current[roomId];
            }
            throw err;
          });
        impressionMapRef.current[roomId] = request;
      }
      void request
        .then((token) => (token ? recommendationService.trackClick(roomId, token) : undefined))
        .catch(() => undefined);
    },
    [enabled, flushPending],
  );

  return { containerRef, trackVisibleIds, trackClick };
}
