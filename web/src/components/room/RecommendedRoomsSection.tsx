import React, { useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/common/PageContainer';
import { RoomCard } from '@/components/room/RoomCard';
import { useRoomImpressionTracking } from '@/hooks/useRoomImpressionTracking';
import { recommendationService } from '@/services/room.service';
import { getRecentRoomIds, recordViewedRoom } from '@/services/recommendationHistory';
import { useAuthStore } from '@/store/useAuthStore';
import type { RoomSummaryResponse } from '@/types/room.types';

const VIEW_DWELL_MS = 5_000;

interface RecommendedRoomsSectionProps {
  /** Nếu truyền roomId -> hiển thị "Phòng tương tự phù hợp với bạn". Nếu không -> hiển thị "Gợi ý dành riêng cho bạn". */
  roomId?: string;
  limit?: number;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const RecommendedRoomsSection: React.FC<RecommendedRoomsSectionProps> = ({
  roomId,
  limit,
  title,
  subtitle,
  compact = false,
}) => {
  const userId = useAuthStore((s) => s.user?.maNguoiDung ?? 'guest');
  const effectiveLimit = limit ?? (roomId ? 6 : 8);
  const recentIds = useMemo(() => (roomId ? [] : getRecentRoomIds(userId)), [roomId, userId]);
  const source = roomId ? 'detail_similar' : 'home_personalized';

  useEffect(() => {
    if (!roomId) return;
    const timer = window.setTimeout(() => {
      recordViewedRoom(roomId);
    }, VIEW_DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [roomId, userId]);

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: roomId
      ? ['rooms', 'recommendations', 'similar', roomId, effectiveLimit]
      : ['rooms', 'recommendations', 'personalized', userId, recentIds.join(','), effectiveLimit],
    queryFn: () =>
      roomId
        ? recommendationService.getSimilar(roomId, effectiveLimit)
        : recommendationService.getPersonalized(recentIds, effectiveLimit),
    staleTime: 60_000,
  });

  const roomKeys = rooms.map((room) => room.maPhongTro).join(',');
  const { containerRef: container, trackClick } = useRoomImpressionTracking({
    source,
    resetKey: `${userId}:${roomId ?? ''}`,
    observeKey: roomKeys,
  });

  const handleRoomSelect = useCallback(
    (selectedRoom: RoomSummaryResponse) => {
      if (selectedRoom.maPhongTro) {
        trackClick(selectedRoom.maPhongTro);
      }
    },
    [trackClick],
  );

  if (!isLoading && rooms.length === 0) {
    return null;
  }

  const heading =
    title ?? (roomId ? 'Phòng tương tự phù hợp với bạn' : 'Gợi ý dành riêng cho bạn');
  const desc =
    subtitle ??
    (roomId
      ? 'Được đề xuất dựa trên mức giá, vị trí và đặc điểm tương đồng với phòng bạn đang xem'
      : 'Cá nhân hóa từ các phòng bạn yêu thích, lịch xem gần đây và điểm uy tín chủ trọ');

  const content = (
    <div ref={container} className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent bg-accent-soft px-2.5 py-1 rounded-[var(--radius-badge)] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gợi ý thông minh</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-text tracking-tight">
            {heading}
          </h2>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">{desc}</p>
        </div>

        <Link
          to="/search"
          className="text-xs sm:text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 shrink-0"
        >
          <span>Khám phá thêm</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: Math.min(4, effectiveLimit) }, (_, i) => (
            <div key={i} className="h-72 rounded-[var(--radius-card)] bg-surface-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div
          className={
            compact
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
          }
        >
          {rooms.map((room) => (
            <div key={room.maPhongTro} data-track-room-id={room.maPhongTro}>
              <RoomCard room={room} onSelect={handleRoomSelect} />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (compact) {
    return <section className="pt-8 border-t border-border">{content}</section>;
  }

  return (
    <PageContainer width="wide" className="py-10">
      {content}
    </PageContainer>
  );
};
