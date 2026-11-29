import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, ChevronLeft, ChevronRight, Home as HomeIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { PageContainer } from '@/components/common/PageContainer';
import { SkeletonList } from '@/components/common/SkeletonList';
import { RoomCard } from '@/components/room/RoomCard';
import { getDistanceInKm } from '@/components/room/searchHelpers';
import { getRecentRoomIds } from '@/services/recommendationHistory';
import { recommendationService, roomService } from '@/services/room.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';
import type { RoomSummaryResponse } from '@/types/room.types';
import { getValidCoords } from '@/utils/formatters';

type FeaturedTab = 'recommended' | 'new' | 'price';

const TABS: ReadonlyArray<{ key: FeaturedTab; label: string }> = [
  { key: 'recommended', label: 'Dành cho bạn' },
  { key: 'new', label: 'Mới nhất' },
  { key: 'price', label: 'Giá tốt' },
];

const ROOMS_PER_PAGE = 8;
const MAX_FEATURED_ROOMS = 32;

export const FeaturedRoomsSection: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<FeaturedTab>('recommended');
  const [page, setPage] = useState(0);
  const userId = useAuthStore((s) => s.user?.maNguoiDung ?? 'guest');
  const userLat = useRoomFilterStore((s) => s.userLat);
  const userLng = useRoomFilterStore((s) => s.userLng);
  const recentIds = useMemo(() => getRecentRoomIds(userId), [userId]);

  const gridRef = useRef<HTMLDivElement>(null);
  const impressionRef = useRef<Record<string, Promise<string>>>({});
  const tabBarRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = useCallback(() => {
    const activeEl = tabBtnRefs.current[tab];
    if (!activeEl) return;
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicator((prev) =>
      prev.left === left && prev.width === width && prev.ready
        ? prev
        : { left, width, ready: true },
    );
  }, [tab]);

  useLayoutEffect(() => {
    measureIndicator();
    if (!tabBarRef.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measureIndicator);
    observer.observe(tabBarRef.current);
    return () => observer.disconnect();
  }, [measureIndicator]);

  const {
    data: roomsPage,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['rooms', 'landing-featured', tab],
    staleTime: 2 * 60 * 1000,
    queryFn: () =>
      roomService.searchRooms({
        page: 0,
        size: MAX_FEATURED_ROOMS,
        minDiemUyTin: tab === 'recommended' ? 81 : undefined,
        sortBy: tab === 'price' ? 'giaThue' : 'thoiGianDang',
        sortDirection: tab === 'price' ? 'ASC' : 'DESC',
      }),
  });

  const { data: personalizedRooms } = useQuery({
    queryKey: ['rooms', 'recommendations', 'personalized', userId, recentIds.join(','), MAX_FEATURED_ROOMS],
    queryFn: () => recommendationService.getPersonalized(recentIds, MAX_FEATURED_ROOMS),
    enabled: tab === 'recommended',
    staleTime: 60_000,
  });

  const rooms = useMemo(() => {
    const rawRooms = roomsPage?.content || [];
    const baseRooms =
      tab === 'recommended'
        ? rawRooms.filter((room) => (room.diemUyTinChuTro ?? 0) > 80)
        : rawRooms;

    const recommendedRank = new Map<string, number>();
    personalizedRooms?.forEach((room, index) => {
      recommendedRank.set(room.maPhongTro, index);
    });

    const getRoomDistance = (room: RoomSummaryResponse): number => {
      if (userLat === undefined || userLng === undefined) return Number.POSITIVE_INFINITY;
      const coords = getValidCoords(room);
      if (!coords) return Number.POSITIVE_INFINITY;
      return getDistanceInKm(userLat, userLng, coords.lat, coords.lng);
    };

    const compareDistance = (a: RoomSummaryResponse, b: RoomSummaryResponse): number => {
      const distA = getRoomDistance(a);
      const distB = getRoomDistance(b);
      if (distA === distB) return 0;
      if (!Number.isFinite(distA)) return 1;
      if (!Number.isFinite(distB)) return -1;
      return distA - distB;
    };

    const getRoomTime = (room: RoomSummaryResponse): number =>
      room.thoiGianDang ? new Date(room.thoiGianDang).getTime() : 0;

    return [...baseRooms]
      .sort((a, b) => {
        if (tab === 'new') {
          const timeDiff = getRoomTime(b) - getRoomTime(a);
          if (timeDiff !== 0) return timeDiff;
          return compareDistance(a, b);
        }

        if (tab === 'price') {
          const priceDiff = (a.giaThue ?? 0) - (b.giaThue ?? 0);
          if (priceDiff !== 0) return priceDiff;
          return compareDistance(a, b);
        }

        const distA = getRoomDistance(a);
        const distB = getRoomDistance(b);
        const zoneA = Number.isFinite(distA) ? Math.floor(distA / 5) : Number.POSITIVE_INFINITY;
        const zoneB = Number.isFinite(distB) ? Math.floor(distB / 5) : Number.POSITIVE_INFINITY;
        if (zoneA !== zoneB) {
          return zoneA - zoneB;
        }

        const rankA = recommendedRank.get(a.maPhongTro) ?? Number.POSITIVE_INFINITY;
        const rankB = recommendedRank.get(b.maPhongTro) ?? Number.POSITIVE_INFINITY;
        if (rankA !== rankB) {
          return rankA - rankB;
        }

        const repDiff = (b.diemUyTinChuTro ?? 0) - (a.diemUyTinChuTro ?? 0);
        if (repDiff !== 0) return repDiff;

        const distDiff = compareDistance(a, b);
        if (distDiff !== 0) return distDiff;

        return getRoomTime(b) - getRoomTime(a);
      })
      .slice(0, MAX_FEATURED_ROOMS);
  }, [roomsPage?.content, personalizedRooms, tab, userLat, userLng]);

  const totalPages = Math.max(1, Math.ceil(rooms.length / ROOMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRooms = useMemo(
    () => rooms.slice(safePage * ROOMS_PER_PAGE, (safePage + 1) * ROOMS_PER_PAGE),
    [rooms, safePage],
  );

  useEffect(() => {
    impressionRef.current = {};
  }, [tab, userId]);

  const visibleRoomKeys = visibleRooms.map((room) => room.maPhongTro).join(',');
  useEffect(() => {
    if (tab !== 'recommended' || !visibleRoomKeys || !gridRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const ids = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => (entry.target as HTMLElement).dataset.featuredRoomId)
          .filter((id): id is string => Boolean(id && !impressionRef.current[id]));
        if (!ids.length) return;
        const request = recommendationService.trackImpression(ids, 'home_personalized');
        ids.forEach((id) => {
          impressionRef.current[id] = request;
        });
        void request.catch(() => undefined);
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry) => observer.unobserve(entry.target));
      },
      { threshold: 0.1 },
    );

    gridRef.current
      .querySelectorAll('[data-featured-room-id]')
      .forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [tab, visibleRoomKeys, userId]);

  const handleRecommendedRoomSelect = useCallback(
    (selectedRoom: RoomSummaryResponse) => {
      if (tab !== 'recommended') return;
      const id = selectedRoom.maPhongTro;
      if (!id) return;
      let request = impressionRef.current[id];
      if (!request) {
        request = recommendationService.trackImpression([id], 'home_personalized');
        impressionRef.current[id] = request;
      }
      void request
        .then((token) => (token ? recommendationService.trackClick(id, token) : undefined))
        .catch(() => undefined);
    },
    [tab],
  );

  return (
    <section className="border-y border-border bg-surface">
      <PageContainer width="wide" className="space-y-5 py-9">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-text tracking-tight">
            Phòng nổi bật
          </h2>
          <p className="text-sm text-text-muted mt-0.5">
            Tin đăng được kiểm duyệt thực tế và cập nhật mới mỗi ngày.
          </p>
        </div>
        <Link
          to="/search"
          className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 shrink-0"
        >
          <span>Xem tất cả</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div
        ref={tabBarRef}
        role="group"
        aria-label="Thứ tự hiển thị phòng"
        className="relative flex flex-wrap gap-2 border-b border-border"
      >
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            ref={(el) => {
              tabBtnRefs.current[key] = el;
            }}
            type="button"
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setPage(0);
            }}
            className="px-3.5 py-2.5 text-sm font-semibold text-text-muted hover:text-text aria-pressed:text-accent transition-colors duration-[var(--dur-fast)] cursor-pointer"
          >
            {label}
          </button>
        ))}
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

      {error ? (
        <div className="bg-surface rounded-[var(--radius-card)] border border-danger-border p-6 text-center space-y-3 shadow-[var(--shadow-card)]">
          <AlertCircle className="w-7 h-7 text-danger-text mx-auto" />
          <p className="text-sm font-bold text-text">Không thể tải danh sách phòng mới</p>
          <AppButton variant="primary" size="sm" onClick={() => void refetch()}>
            Thử lại
          </AppButton>
        </div>
      ) : isLoading ? (
        <SkeletonList
          variant="cards"
          count={8}
          columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        />
      ) : rooms.length > 0 ? (
        <>
          <div className="relative">
            {totalPages > 1 && safePage > 0 && (
              <button
                type="button"
                aria-label="Trang phòng trước"
                onClick={() => setPage((p) => Math.max(0, Math.min(p, totalPages - 1) - 1))}
                className="absolute left-2 xl:-left-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-border-strong bg-surface/95 text-text shadow-md backdrop-blur-sm flex items-center justify-center hover:border-accent hover:text-accent transition-all cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {totalPages > 1 && safePage < totalPages - 1 && (
              <button
                type="button"
                aria-label="Trang phòng tiếp theo"
                onClick={() =>
                  setPage((p) => Math.min(totalPages - 1, Math.min(p, totalPages - 1) + 1))
                }
                className="absolute right-2 xl:-right-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-border-strong bg-surface/95 text-text shadow-md backdrop-blur-sm flex items-center justify-center hover:border-accent hover:text-accent transition-all cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleRooms.map((room) => (
                <div key={room.maPhongTro} data-featured-room-id={room.maPhongTro}>
                  <RoomCard
                    room={room}
                    layout="vertical"
                    onSelect={tab === 'recommended' ? handleRecommendedRoomSelect : undefined}
                  />
                </div>
              ))}
            </div>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <div className="flex items-center gap-1.5" role="group" aria-label="Chọn trang phòng nổi bật">
                {Array.from({ length: totalPages }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Trang ${index + 1}`}
                    aria-current={safePage === index ? 'page' : undefined}
                    onClick={() => setPage(index)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      safePage === index
                        ? 'w-6 bg-accent'
                        : 'w-2 bg-border-strong hover:bg-text-muted'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-text-muted tabular-nums">
                Trang {safePage + 1} / {totalPages}
              </span>
            </div>
          )}
          <div className="pt-2 flex justify-center">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold text-text hover:border-accent hover:text-accent transition-colors"
            >
              <span>Xem thêm phòng trên trang Tìm kiếm</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      ) : (
        <EmptyState
          title="Chưa có phòng nổi bật phù hợp"
          description="Bạn có thể mở trang Tìm phòng để xem toàn bộ phòng trên danh sách hoặc bản đồ."
          icon={<HomeIcon className="w-6 h-6" />}
          action={
            <AppButton variant="primary" size="md" onClick={() => navigate('/search/map')}>
              Tìm phòng trên bản đồ
            </AppButton>
          }
        />
      )}
      </PageContainer>
    </section>
  );
};
