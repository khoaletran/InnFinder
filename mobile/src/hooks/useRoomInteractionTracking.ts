import { useCallback, useEffect, useRef } from 'react';
import { roomService } from '../services/room.service';
import type { RoomSummaryResponse } from '../types/room.types';

const MAX_BATCH_SIZE = 24;

interface UseRoomInteractionTrackingOptions {
  source: string;
  enabled?: boolean;
  resetKey?: string;
}

export function useRoomInteractionTracking({
  source,
  enabled = true,
  resetKey = '',
}: UseRoomInteractionTrackingOptions) {
  const impressionsRef = useRef<Map<string, Promise<string>>>(new Map());
  const sourceRef = useRef(source);
  const enabledRef = useRef(enabled);
  sourceRef.current = source;
  enabledRef.current = enabled;

  useEffect(() => {
    impressionsRef.current.clear();
  }, [source, resetKey]);

  const trackImpressions = useCallback((rawIds: string[]) => {
    if (!enabledRef.current || !rawIds.length) return;
    const ids = Array.from(
      new Set(rawIds.filter((id) => Boolean(id) && !impressionsRef.current.has(id))),
    );
    if (!ids.length) return;

    const currentSource = sourceRef.current;
    for (let i = 0; i < ids.length; i += MAX_BATCH_SIZE) {
      const chunk = ids.slice(i, i + MAX_BATCH_SIZE);
      const request = roomService
        .trackImpression(chunk, currentSource)
        .catch((err) => {
          chunk.forEach((id) => {
            if (impressionsRef.current.get(id) === request) {
              impressionsRef.current.delete(id);
            }
          });
          throw err;
        });
      chunk.forEach((id) => impressionsRef.current.set(id, request));
      void request.catch(() => undefined);
    }
  }, []);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { item: RoomSummaryResponse; isViewable: boolean | null }[] }) => {
      if (!enabledRef.current) return;
      const ids = viewableItems
        .filter((v) => v.isViewable)
        .map((v) => v.item.maPhongTro);
      if (ids.length) {
        trackImpressions(ids);
      }
    },
  ).current;

  const trackClick = useCallback((roomId: string) => {
    if (!enabledRef.current || !roomId) return;
    let request = impressionsRef.current.get(roomId);
    if (!request) {
      request = roomService
        .trackImpression([roomId], sourceRef.current)
        .catch((err) => {
          if (impressionsRef.current.get(roomId) === request) {
            impressionsRef.current.delete(roomId);
          }
          throw err;
        });
      impressionsRef.current.set(roomId, request);
    }
    void request
      .then((impressionId) =>
        impressionId ? roomService.trackClick(roomId, impressionId) : undefined,
      )
      .catch(() => undefined);
  }, []);

  return { trackImpressions, onViewableItemsChanged, trackClick };
}
