import React, { useRef, useState } from 'react';
import { Card } from '@heroui/react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, Heart, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { roomService } from '@/services/room.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useFavoriteStore } from '@/store/useFavoriteStore';
import type { RoomSummaryResponse } from '@/types/room.types';
import {
  formatElectricityPrice,
  formatRelativeTime,
  formatVNDShort,
  formatWaterPrice,
} from '@/utils/formatters';
import { navigateWithViewTransition } from '@/utils/viewTransition';

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

const isRecentRoom = (thoiGianDang: string | undefined, nowMs: number): boolean => {
  if (!thoiGianDang) return false;
  const postedTime = new Date(thoiGianDang).getTime();
  if (Number.isNaN(postedTime)) return false;
  return nowMs - postedTime <= THREE_DAYS_MS;
};

interface RoomCardProps {
  room: RoomSummaryResponse;
  layout?: 'vertical' | 'horizontal';
  distanceInKm?: number | null;
  onSelect?: (room: RoomSummaryResponse) => void;
  isSelected?: boolean;
  isHighlighted?: boolean;
  onHoverChange?: (roomId: string | null) => void;
  onRemoveFavorite?: (roomId: string) => void;
  showRemoveFavoriteButton?: boolean;
  homeCompact?: boolean;
}

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  layout = 'vertical',
  distanceInKm,
  onSelect,
  isSelected = false,
  isHighlighted = false,
  onHoverChange,
  onRemoveFavorite,
  showRemoveFavoriteButton = false,
  homeCompact = false,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  const [heartTick, setHeartTick] = useState(0);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isFavorite, toggleFavorite } = useFavoriteStore();
  const favorited = isFavorite(room.maPhongTro);
  const isNewRoom = isRecentRoom(room.thoiGianDang, nowMs);

  const prefetchRoomDetail = () => {
    void queryClient.prefetchQuery({
      queryKey: ['rooms', 'detail', room.maPhongTro],
      queryFn: () => roomService.getRoomDetail(room.maPhongTro, { trackView: false }),
      staleTime: 1000 * 60,
    });
  };

  const formatPrice = (price: number) => {
    if (!price || price <= 0) return 'Thỏa thuận';
    return formatVNDShort(price, '/tháng');
  };

  const primaryImage =
    room.anhDaiDien ||
    (room.hinhAnh && room.hinhAnh.length > 0 ? room.hinhAnh[0].duongDan : null) ||
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800';

  const roomTitle =
    room.tieuDe ||
    `${room.tenLoaiPhong || 'Phòng trọ tiện nghi'} - ${room.diaChi.split(',')[0] || ''}`;

  const detailUrl = `/room/${room.maPhongTro}`;

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartTick((t) => t + 1);
    if (showRemoveFavoriteButton && onRemoveFavorite) {
      onRemoveFavorite(room.maPhongTro);
      toast.success('Đã bỏ lưu phòng khỏi danh sách yêu thích');
    } else {
      void toggleFavorite(room, isAuthenticated).then((added) => {
        toast.success(
          added
            ? 'Đã lưu vào danh sách phòng yêu thích'
            : 'Đã bỏ lưu phòng khỏi danh sách yêu thích',
        );
      });
    }
  };

  const openRoomDetail = (e?: React.MouseEvent) => {
    onSelect?.(room);
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
    }
    navigateWithViewTransition(navigate, detailUrl, undefined, imgRef.current);
  };

  const activeRingClass =
    isHighlighted || isSelected
      ? 'border-accent ring-2 ring-accent/25 bg-accent-soft/20'
      : 'border-border hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]';

  if (layout === 'horizontal') {
    return (
      <Card
        onClick={() => openRoomDetail()}
        onMouseEnter={() => {
          onHoverChange?.(room.maPhongTro);
          prefetchRoomDetail();
        }}
        onFocus={prefetchRoomDetail}
        onMouseLeave={() => onHoverChange?.(null)}
        className={`group bg-surface rounded-[var(--radius-card)] border shadow-[var(--shadow-card)] transition-[background-color,border-color,box-shadow] duration-[var(--dur-fast)] cursor-pointer overflow-hidden flex flex-col sm:flex-row p-4 gap-4 ${activeRingClass}`}
      >
        <div className="relative w-full sm:w-52 h-44 sm:h-40 rounded-[var(--radius-control)] overflow-hidden bg-surface-muted shrink-0">
          <img
            ref={imgRef}
            src={primaryImage}
            alt={roomTitle}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {isNewRoom && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-[var(--radius-badge)] bg-accent text-white text-xs font-semibold shadow-xs">
              Mới
            </span>
          )}

          <button
            type="button"
            onClick={handleFavoriteClick}
            className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-surface/95 flex items-center justify-center shadow-xs hover:bg-surface active:scale-95 transition-[background-color,transform] duration-[var(--dur-instant)] cursor-pointer"
            title={favorited ? 'Bỏ yêu thích' : 'Yêu thích'}
            aria-label={favorited ? 'Bỏ yêu thích' : 'Yêu thích'}
          >
            <Heart
              key={heartTick}
              className={`w-4 h-4 ${heartTick > 0 ? 'animate-heart-pop' : ''} ${
                favorited ? 'fill-danger-text text-danger-text' : 'text-text-secondary'
              }`}
            />
          </button>
        </div>

        <Card.Content className="flex-1 flex flex-col justify-between p-0 min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold text-text text-base line-clamp-1 group-hover:text-accent transition-colors">
                {roomTitle}
              </h3>
              <span className="text-xs font-semibold text-text-muted shrink-0 tabular-nums">
                {room.dienTich} m²
              </span>
            </div>

            <div className="text-lg font-extrabold text-accent tracking-tight tabular-nums">
              {formatPrice(room.giaThue)}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-text-secondary font-medium">
              <span>Điện {formatElectricityPrice(room.giaDien)}</span>
              <span>Nước {formatWaterPrice(room.giaNuoc)}</span>
            </div>

            <div className="flex items-center justify-between gap-2 text-sm text-text-secondary">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-text-muted shrink-0" />
                <span className="truncate">{room.diaChi}</span>
              </div>
              {distanceInKm !== undefined && distanceInKm !== null && (
                <span className="shrink-0 text-xs font-semibold text-accent bg-accent-soft border border-accent-border px-2 py-0.5 rounded-[var(--radius-badge)] tabular-nums">
                  {distanceInKm < 1
                    ? `${Math.round(distanceInKm * 1000)} m`
                    : `${distanceInKm.toFixed(1)} km`}
                </span>
              )}
            </div>

            {room.dsTienIch && room.dsTienIch.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {room.dsTienIch.slice(0, 3).map((amenity) => (
                  <span
                    key={amenity}
                    className="rounded-[var(--radius-badge)] bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-text-secondary"
                  >
                    {amenity}
                  </span>
                ))}
                {room.dsTienIch.length > 3 && (
                  <span className="text-[11px] font-medium text-text-muted">
                    +{room.dsTienIch.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-xs">
            <span className="text-text-muted font-medium">
              {room.tenLoaiPhong || 'Phòng trọ'}
            </span>
            <Link
              to={detailUrl}
              onClick={openRoomDetail}
              className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1"
            >
              Xem chi tiết <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Card.Content>
      </Card>
    );
  }

  if (homeCompact) {
    const booking = '/appointments/schedule/' + room.maPhongTro;
    return (
      <article
        onMouseEnter={prefetchRoomDetail}
        onFocus={prefetchRoomDetail}
        className="flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-card)] hover:border-border-strong hover:shadow-[var(--shadow-card-hover)] transition-[border-color,box-shadow] duration-[var(--dur-fast)]"
      >
        <div className="relative aspect-square bg-surface-muted">
          <Link to={detailUrl} onClick={openRoomDetail} className="block h-full">
            <img ref={imgRef} src={primaryImage} alt={roomTitle} loading="lazy" className="h-full w-full object-cover" />
          </Link>
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={favorited ? 'Bỏ yêu thích' : 'Yêu thích'}
            aria-pressed={favorited}
            className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-surface/95 text-text-secondary shadow-xs cursor-pointer"
          >
            <Heart
              key={heartTick}
              aria-hidden="true"
              className={`${heartTick > 0 ? 'animate-heart-pop' : ''} ${
                favorited ? 'size-4 fill-danger-text text-danger-text' : 'size-4'
              }`}
            />
          </button>
          {(room.thoiGianDang || !!room.hinhAnh?.length) && (
            <span className="absolute bottom-2 left-2 rounded-[var(--radius-badge)] bg-sidebar-bg/85 px-2 py-0.5 text-xs text-white tabular-nums">
              {[room.thoiGianDang && formatRelativeTime(room.thoiGianDang), room.hinhAnh?.length && room.hinhAnh.length + ' ảnh']
                .filter(Boolean)
                .join(' • ')}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-3">
          <Link to={detailUrl} onClick={openRoomDetail} className="line-clamp-2 min-h-10 text-sm font-semibold text-text hover:text-accent">
            {roomTitle}
          </Link>
          <p className="text-sm font-bold text-accent tabular-nums">{formatPrice(room.giaThue)}</p>
          <div className="flex flex-wrap gap-x-2.5 text-[11px] font-medium text-text-muted">
            <span>Điện {formatElectricityPrice(room.giaDien)}</span>
            <span>Nước {formatWaterPrice(room.giaNuoc)}</span>
          </div>
          <p className="truncate text-xs text-text-secondary" title={room.diaChi}>
            {room.dienTich} m² — {room.tenLoaiPhong || 'Phòng trọ'} — {room.diaChi}
          </p>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1 font-semibold text-accent">
              <ShieldCheck aria-hidden="true" className="size-3.5" /> Đã kiểm duyệt
            </span>
            {typeof room.diemUyTinChuTro === 'number' && (
              <span className="text-highlight font-semibold tabular-nums">Uy tín {room.diemUyTinChuTro}/100</span>
            )}
          </div>
          <Link
            to={isAuthenticated ? booking : '/login?returnUrl=' + encodeURIComponent(booking)}
            className="mt-auto flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-accent-soft px-2 text-center text-xs font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
          >
            <Calendar aria-hidden="true" className="size-3.5" /> Đặt lịch xem
          </Link>
        </div>
      </article>
    );
  }

  return (
    <Card
      onClick={() => openRoomDetail()}
      onMouseEnter={() => {
        onHoverChange?.(room.maPhongTro);
        prefetchRoomDetail();
      }}
      onFocus={prefetchRoomDetail}
      onMouseLeave={() => onHoverChange?.(null)}
      className={`group bg-surface rounded-[var(--radius-card)] border shadow-[var(--shadow-card)] overflow-hidden transition-[background-color,border-color,box-shadow] duration-[var(--dur-fast)] flex flex-col justify-between p-0 cursor-pointer ${activeRingClass}`}
    >
      <div>
        <div className="relative aspect-[16/10] w-full bg-surface-muted overflow-hidden">
          <img
            ref={imgRef}
            src={primaryImage}
            alt={roomTitle}
            className="w-full h-full object-cover"
            loading="lazy"
          />

          {isNewRoom && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[var(--radius-badge)] bg-accent text-white text-[11px] font-semibold shadow-xs">
              Mới
            </span>
          )}

          <button
            type="button"
            onClick={handleFavoriteClick}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-surface/95 flex items-center justify-center shadow-xs hover:bg-surface active:scale-95 transition-[background-color,transform] duration-[var(--dur-instant)] cursor-pointer"
            title={favorited ? 'Bỏ yêu thích' : 'Yêu thích'}
            aria-label={favorited ? 'Bỏ yêu thích' : 'Yêu thích'}
          >
            <Heart
              key={heartTick}
              className={`w-3.5 h-3.5 ${heartTick > 0 ? 'animate-heart-pop' : ''} ${
                favorited ? 'fill-danger-text text-danger-text' : 'text-text-secondary'
              }`}
            />
          </button>
        </div>

        <Card.Content className="p-3 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={detailUrl}
              onClick={openRoomDetail}
              className="font-bold text-text text-sm line-clamp-1 group-hover:text-accent transition-colors"
            >
              {roomTitle}
            </Link>
            <span className="text-[11px] font-semibold text-text-muted shrink-0 tabular-nums">
              {room.dienTich} m²
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-base font-extrabold text-accent tracking-tight tabular-nums">
              {formatPrice(room.giaThue)}
            </span>
            {distanceInKm !== undefined && distanceInKm !== null ? (
              <span className="text-[11px] font-semibold text-accent bg-accent-soft px-1.5 py-0.5 rounded-[var(--radius-badge)] tabular-nums">
                {distanceInKm < 1
                  ? `${Math.round(distanceInKm * 1000)} m`
                  : `${distanceInKm.toFixed(1)} km`}
              </span>
            ) : room.soNguoi ? (
              <span className="text-[11px] text-text-muted flex items-center gap-1 tabular-nums">
                <Users className="w-3 h-3" />
                {room.soNguoi} người
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1 text-xs text-text-secondary">
            <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <span className="truncate">{room.diaChi}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-text-muted font-medium">
            <span>Điện {formatElectricityPrice(room.giaDien)}</span>
            <span>Nước {formatWaterPrice(room.giaNuoc)}</span>
          </div>

          {room.dsTienIch && room.dsTienIch.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              {room.dsTienIch.slice(0, 2).map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-[var(--radius-badge)] bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-text-secondary"
                >
                  {amenity}
                </span>
              ))}
              {room.dsTienIch.length > 2 && (
                <span className="text-[10px] font-medium text-text-muted">
                  +{room.dsTienIch.length - 2}
                </span>
              )}
            </div>
          )}
        </Card.Content>
      </div>

      <Card.Footer className="px-3 pb-3 pt-2 flex items-center justify-between border-t border-border">
        {showRemoveFavoriteButton ? (
          <button
            type="button"
            onClick={handleFavoriteClick}
            className="text-[11px] font-semibold text-danger-text hover:opacity-80 transition-opacity py-0.5 cursor-pointer"
          >
            Bỏ yêu thích
          </button>
        ) : (
          <span className="text-[11px] font-medium text-text-muted truncate pr-2">
            {room.tenLoaiPhong || 'Phòng trọ'}
          </span>
        )}
      </Card.Footer>
    </Card>
  );
};
