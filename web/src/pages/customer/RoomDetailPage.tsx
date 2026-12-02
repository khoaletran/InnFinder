import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@heroui/react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Heart,
  Images,
  MapPin,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AppBreadcrumb } from '@/components/common/AppBreadcrumb';
import { AppButton } from '@/components/common/AppButton';
import { CommuteDistancePanel } from '@/components/room/CommuteDistancePanel';
import { Tour360ViewerModal } from '@/components/tour360/Tour360ViewerModal';
import { RecommendedRoomsSection } from '@/components/room/RecommendedRoomsSection';
import { roomService } from '@/services/room.service';
import { tour360Service } from '@/services/tour360.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useFavoriteStore } from '@/store/useFavoriteStore';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';
import type { RoomSummaryResponse } from '@/types/room.types';
import {
  formatDate,
  formatElectricityPrice,
  formatVND,
  formatVNDShort,
  formatWaterPrice,
  getValidCoords,
} from '@/utils/formatters';

export const RoomDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { isFavorite, toggleFavorite } = useFavoriteStore();
  const lastSearchMode = useRoomFilterStore((s) => s.lastSearchMode);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [tourModalOpen, setTourModalOpen] = useState(false);
  const [heartTick, setHeartTick] = useState(0);
  const [carouselState, setCarouselState] = useState<{ roomId?: string; index: number }>({
    roomId: id,
    index: 0,
  });

  const { data: room, isLoading } = useQuery({
    queryKey: ['rooms', 'detail', id],
    queryFn: () => roomService.getRoomDetail(id || ''),
    enabled: !!id,
    refetchOnMount: 'always',
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['rooms', 'reviews', id],
    queryFn: () => roomService.getRoomReviews(id || ''),
    enabled: !!id,
  });

  const { data: roomTour } = useQuery({
    queryKey: ['rooms', 'tour-360', id],
    queryFn: () => tour360Service.getRoomTour(id || ''),
    enabled: !!id,
  });

  const images: string[] = useMemo(() => {
    if (!room) return [];
    if (room.dsHinhAnh && room.dsHinhAnh.length > 0) {
      const urls = room.dsHinhAnh.map((img) => img.url).filter(Boolean);
      if (urls.length > 0) return urls;
    }
    if (room.hinhAnh && room.hinhAnh.length > 0) {
      const urls = room.hinhAnh.map((img) => img.duongDan).filter(Boolean);
      if (urls.length > 0) return urls;
    }
    return ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200'];
  }, [room]);

  const currentIndex = carouselState.roomId === id ? carouselState.index : 0;
  const safeImageIndex = images.length > 0 ? currentIndex % images.length : 0;

  const setImageIndex = (updater: number | ((prev: number) => number)) => {
    setCarouselState((prev) => {
      const base = prev.roomId === id ? prev.index : 0;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { roomId: id, index: next };
    });
  };

  useEffect(() => {
    if (!lightboxOpen || images.length === 0) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      } else if (event.key === 'ArrowLeft') {
        setCarouselState((prev) => {
          const base = prev.roomId === id ? prev.index : 0;
          return { roomId: id, index: (base - 1 + images.length) % images.length };
        });
      } else if (event.key === 'ArrowRight') {
        setCarouselState((prev) => {
          const base = prev.roomId === id ? prev.index : 0;
          return { roomId: id, index: (base + 1) % images.length };
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, images.length, id]);

  if (isLoading) {
    return (
      <div className="flex-1 bg-bg flex flex-col">
        <AppBreadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Tìm kiếm phòng', to: '/search' },
            { label: 'Chi tiết phòng trọ' },
          ]}
        />
        <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse">
          <div className="h-[360px] lg:h-[440px] w-full rounded-[var(--radius-modal)] bg-surface-muted" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="h-8 w-3/4 rounded-lg bg-surface-muted" />
              <div className="h-4 w-1/2 rounded bg-surface-muted" />
              <div className="h-28 rounded-[var(--radius-card)] bg-surface border border-border" />
              <div className="h-40 rounded-[var(--radius-card)] bg-surface border border-border" />
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="h-64 rounded-[var(--radius-card)] bg-surface border border-border" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex-1 bg-bg flex flex-col">
        <AppBreadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Tìm kiếm phòng', to: '/search' },
            { label: 'Chi tiết phòng' },
          ]}
        />
        <div className="flex-1 max-w-lg mx-auto flex flex-col items-center justify-center p-6 text-center py-20">
          <h2 className="text-xl font-bold text-text mb-2">Không tìm thấy phòng trọ</h2>
          <p className="text-sm text-text-muted mb-6">
            Phòng này có thể đã được cho thuê hoàn tất hoặc tạm ẩn khỏi hệ thống.
          </p>
          <Link
            to="/search"
            className="px-6 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-[var(--radius-control)] font-semibold text-sm transition-colors"
          >
            Quay lại tìm kiếm
          </Link>
        </div>
      </div>
    );
  }

  const favorited = isFavorite(room.maPhongTro);

  const amenitiesList: string[] =
    room.dsTienIch
      ?.map((a) => (typeof a === 'string' ? a : a.tenTienIch))
      .filter(Boolean) ?? [];

  const roomTypeLabel =
    room.loaiPhong?.tenLoaiPhongTro || room.loaiPhong?.tenLoaiPhong || 'Phòng trọ';

  const roomTitle =
    room.tieuDe ||
    room.tenPhong ||
    `${roomTypeLabel} - ${room.diaChi.split(',')[0] || ''}`;

  // Tách bạch rõ tiền cọc hợp đồng (cocPhong) và cọc giữ chân lịch xem (soTienCoc) theo AGENTS.md Mục 2.2 & 2.3
  const contractDeposit = room.cocPhong ?? room.coc ?? room.giaThue;
  const viewingDeposit = room.loaiPhong?.soTienCoc ?? 200_000;
  const landlordScore = room.chuTro?.diemUyTin ?? 100;

  const roomCoords = getValidCoords(room);
  const roomMapSummary: RoomSummaryResponse = {
    maPhongTro: room.maPhongTro,
    diaChi: room.diaChi,
    giaThue: room.giaThue,
    dienTich: room.dienTich,
    soNguoi: room.soNguoi,
    kinhDo: room.kinhDo,
    viDo: room.viDo,
    tieuDe: roomTitle,
  };

  const handleBookViewing = () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để đặt lịch hẹn xem phòng');
      navigate('/login', { state: { from: { pathname: `/appointments/schedule/${room.maPhongTro}` } } });
      return;
    }
    navigate(`/appointments/schedule/${room.maPhongTro}`);
  };

  const handleToggleFavorite = async () => {
    setHeartTick((t) => t + 1);
    const added = await toggleFavorite(
      {
        maPhongTro: room.maPhongTro,
        diaChi: room.diaChi,
        giaThue: room.giaThue,
        dienTich: room.dienTich,
        soNguoi: room.soNguoi,
        kinhDo: room.kinhDo,
        viDo: room.viDo,
        anhDaiDien: images[0],
        tieuDe: roomTitle,
      },
      isAuthenticated,
    );
    toast.success(added ? 'Đã lưu vào danh sách phòng yêu thích' : 'Đã bỏ lưu phòng yêu thích');
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImageIndex((prev) => (prev + 1) % images.length);
  };

  const openLightboxAt = (index: number) => {
    setImageIndex(index);
    setLightboxOpen(true);
  };

  return (
    <div className="flex-1 bg-bg flex flex-col">
      <AppBreadcrumb
        items={
          lastSearchMode === 'map'
            ? [
                { label: 'Trang chủ', to: '/' },
                { label: 'Tìm kiếm phòng', to: '/search' },
                { label: 'Tìm trên bản đồ', to: '/search/map' },
                { label: roomTitle },
              ]
            : [
                { label: 'Trang chủ', to: '/' },
                { label: 'Tìm kiếm phòng', to: '/search' },
                { label: roomTitle },
              ]
        }
      />
      <main className="flex-1 max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {/* Main Stage (object-contain không cắt/zoom ảnh) + Thumbnail Strip */}
        <div className="mb-8 space-y-3">
          <div
            onClick={() => openLightboxAt(safeImageIndex)}
            className="relative h-[320px] sm:h-[440px] lg:h-[480px] rounded-[var(--radius-modal)] overflow-hidden border border-border bg-sidebar-bg group cursor-pointer flex items-center justify-center"
          >
            <img
              src={images[safeImageIndex]}
              alt={`${roomTitle} - ảnh ${safeImageIndex + 1}`}
              style={{ viewTransitionName: 'room-hero-image' }}
              className="max-h-full max-w-full w-full h-full object-contain"
            />

            {roomTour && roomTour.nodes.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTourModalOpen(true);
                }}
                className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-accent/95 hover:bg-accent px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Tour 360° ({roomTour.nodes.length} góc)</span>
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openLightboxAt(safeImageIndex);
              }}
              className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-[var(--radius-control)] bg-surface/95 hover:bg-surface border border-border px-3.5 py-1.5 text-xs font-semibold text-text shadow-sm transition-colors cursor-pointer tabular-nums"
            >
              <Images className="w-3.5 h-3.5 text-accent" />
              <span>
                Xem toàn màn hình ({safeImageIndex + 1}/{images.length})
              </span>
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={handlePrevImage}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-surface/90 hover:bg-surface text-text shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  onClick={handleNextImage}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-surface/90 hover:bg-surface text-text shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {images.map((img, idx) => {
                const isActive = idx === safeImageIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImageIndex(idx)}
                    aria-label={`Xem ảnh ${idx + 1}`}
                    aria-pressed={isActive}
                    className={`relative aspect-[4/3] h-16 sm:h-20 w-24 sm:w-28 shrink-0 rounded-[var(--radius-control)] overflow-hidden border-2 bg-surface-muted transition-[border-color,opacity,transform] duration-[var(--dur-fast)] cursor-pointer ${
                      isActive
                        ? 'border-accent ring-2 ring-accent/25 opacity-100'
                        : 'border-border opacity-75 hover:opacity-100 hover:border-border-strong'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${roomTitle} - thu nhỏ ${idx + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* CỘT TRÁI (8/12) */}
          <div className="lg:col-span-8 space-y-7">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight leading-snug">
                {roomTitle}
              </h1>

              <div className="mt-2.5 flex items-center gap-1.5 text-sm text-text-secondary">
                <MapPin className="w-4 h-4 text-accent shrink-0" />
                <span>{room.diaChi}</span>
              </div>
            </div>

            {/* Bảng thông số chính & chi phí điện nước đồng nhất, đường kẻ mảnh */}
            <div className="rounded-[var(--radius-card)] border border-border bg-surface overflow-hidden">
              <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
                <div className="p-3.5 text-center">
                  <dd className="text-base font-bold text-text tabular-nums">{room.dienTich} m²</dd>
                  <dt className="text-xs font-medium text-text-muted mt-0.5">Diện tích</dt>
                </div>
                <div className="p-3.5 text-center">
                  <dd className="text-base font-bold text-text">{roomTypeLabel}</dd>
                  <dt className="text-xs font-medium text-text-muted mt-0.5">Loại phòng</dt>
                </div>
                <div className="p-3.5 text-center">
                  <dd className="text-base font-bold text-text tabular-nums">{room.soNguoi || 2} người</dd>
                  <dt className="text-xs font-medium text-text-muted mt-0.5">Sức chứa</dt>
                </div>
              </dl>
              <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border bg-surface-subtle">
                <div className="flex items-center justify-between px-4 py-3 text-xs">
                  <dt className="font-medium text-text-muted">Giá điện</dt>
                  <dd className="font-bold text-text tabular-nums">
                    {formatElectricityPrice(room.giaDien)}
                  </dd>
                </div>
                <div className="flex items-center justify-between px-4 py-3 text-xs">
                  <dt className="font-medium text-text-muted">Giá nước</dt>
                  <dd className="font-bold text-text tabular-nums">
                    {formatWaterPrice(room.giaNuoc)}
                    {room.giaNuoc && room.giaNuoc.gia > 0 && (
                      <span className="font-medium text-text-muted">
                        {' '}
                        ({room.giaNuoc.theoNguoi ? 'theo đầu người' : 'theo m³'})
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Tiện ích */}
            <div className="pt-5 border-t border-border">
              <h2 className="text-lg font-bold text-text mb-4">Tiện ích trang bị</h2>
              {amenitiesList.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {amenitiesList.map((amenity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-text-secondary"
                    >
                      <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">Chưa cập nhật tiện ích</p>
              )}
            </div>

            {/* Mô tả & Nội quy */}
            <div className="pt-5 border-t border-border space-y-3">
              <h2 className="text-lg font-bold text-text">Mô tả chi tiết &amp; Nội quy</h2>
              <p className="max-w-[68ch] text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                {room.moTa ||
                  'Phòng sạch đẹp, thoáng mát, giờ giấc linh hoạt, an ninh đảm bảo 24/7. Tiền thuê phòng và tiền cọc hợp đồng thỏa thuận thanh toán trực tiếp với Chủ trọ khi ký hợp đồng.'}
              </p>
            </div>

            {/* Vị trí trên bản đồ */}
            <div className="pt-5 border-t border-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-text">Vị trí trên bản đồ</h2>
                {roomCoords && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${roomCoords.lat},${roomCoords.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover"
                  >
                    <span>Mở Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {roomCoords ? (
                <CommuteDistancePanel roomCoords={roomCoords} roomMapSummary={roomMapSummary} />
              ) : (
                <div className="p-6 rounded-[var(--radius-card)] bg-surface border border-border text-center text-xs text-text-muted">
                  Phòng này chưa cập nhật tọa độ bản đồ.
                </div>
              )}
            </div>

            {/* Đánh giá từ khách đã xem */}
            <div className="pt-5 border-t border-border space-y-4">
              <h2 className="text-lg font-bold text-text">
                Đánh giá từ khách đã xem ({reviews.length})
              </h2>
              {reviews.length > 0 ? (
                <div className="divide-y divide-border rounded-[var(--radius-card)] border border-border bg-surface">
                  {reviews.map((rev) => (
                    <div key={rev.maDanhGia} className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-xs text-text">
                            {rev.tenNguoiDung || rev.tenDangNhap || 'Khách thuê'}
                          </span>
                          {rev.ngayDanhGia && (
                            <span className="ml-2 text-xs text-text-muted">
                              {formatDate(rev.ngayDanhGia)}
                            </span>
                          )}
                        </div>
                        <div className="text-highlight font-bold text-xs" aria-label={`${rev.diem} sao`}>
                          {'★'.repeat(rev.diem)}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-text-secondary max-w-[68ch]">{rev.noiDung}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-muted">
                  Chưa có đánh giá nào cho phòng này. Hãy đặt lịch xem phòng để trải nghiệm thực tế!
                </p>
              )}
            </div>
          </div>

          {/* CỘT PHẢI (4/12): Sticky Booking Card chuẩn HeroUI v3 */}
          <div className="lg:col-span-4">
            <Card className="sticky top-20 bg-surface rounded-[var(--radius-modal)] border border-border shadow-[var(--shadow-card-hover)] p-6 space-y-5">
              <Card.Header className="p-0 flex flex-col items-start gap-1">
                <Card.Title className="text-2xl font-extrabold text-text tracking-tight tabular-nums">
                  {formatVNDShort(room.giaThue)}
                </Card.Title>
                <Card.Description className="text-xs text-text-muted font-medium">
                  Cọc xem phòng:{' '}
                  <strong className="text-accent tabular-nums">{formatVND(viewingDeposit)}</strong>
                </Card.Description>
              </Card.Header>

              <Card.Content className="p-0 space-y-3">
                <div className="p-3.5 rounded-[var(--radius-card)] bg-surface-subtle border border-border text-xs space-y-2">
                  <div className="flex justify-between text-text-secondary">
                    <span>Cọc hợp đồng:</span>
                    <strong className="text-text tabular-nums">{formatVND(contractDeposit)}</strong>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Giá điện:</span>
                    <strong className="text-text tabular-nums">
                      {formatElectricityPrice(room.giaDien)}
                    </strong>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Giá nước:</span>
                    <strong className="text-text text-right tabular-nums">
                      {room.giaNuoc && room.giaNuoc.gia > 0
                        ? `${formatWaterPrice(room.giaNuoc)} (${
                            room.giaNuoc.theoNguoi ? 'đầu người' : 'theo m³'
                          })`
                        : 'Thỏa thuận'}
                    </strong>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Phí dịch vụ khách thuê:</span>
                    <strong className="text-success-text">Miễn phí (0 ₫)</strong>
                  </div>
                </div>

                <AppButton
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleBookViewing}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Đặt lịch xem phòng</span>
                </AppButton>

                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  className={`w-full h-10 rounded-[var(--radius-control)] border text-xs font-semibold transition-[background-color,border-color,color,transform] duration-[var(--dur-instant)] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer ${
                    favorited
                      ? 'bg-danger-bg border-danger-border text-danger-text'
                      : 'bg-surface border-border text-text-secondary hover:bg-surface-subtle'
                  }`}
                >
                  <Heart
                    key={heartTick}
                    className={`w-4 h-4 ${heartTick > 0 ? 'animate-heart-pop' : ''} ${
                      favorited ? 'fill-danger-text text-danger-text' : ''
                    }`}
                  />
                  <span>{favorited ? 'Đã lưu vào yêu thích' : 'Thêm vào yêu thích'}</span>
                </button>
              </Card.Content>

              <Card.Footer className="p-0 pt-4 border-t border-border flex flex-col gap-3">
                <div className="flex items-center gap-3 w-full">
                  <div className="w-11 h-11 rounded-full bg-accent-soft border border-accent-border text-accent font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                    {room.chuTro?.hinhDaiDien ? (
                      <img
                        src={room.chuTro.hinhDaiDien}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (room.chuTro?.hoVaTen || room.chuTro?.hoTen || 'CT')
                        .substring(0, 2)
                        .toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-text truncate">
                      {room.chuTro?.hoVaTen || room.chuTro?.hoTen || 'Chủ trọ xác thực'}
                    </div>
                    <div className="text-xs text-highlight font-semibold flex items-center gap-1 tabular-nums">
                      <Award className="w-3.5 h-3.5" />
                      Uy tín {landlordScore} điểm
                    </div>
                  </div>
                </div>
              </Card.Footer>
            </Card>
          </div>
        </div>

        {/* Phòng tương tự phù hợp với bạn */}
        <div className="mt-10">
          <RecommendedRoomsSection roomId={room.maPhongTro} compact />
        </div>
      </main>

      <Tour360ViewerModal
        isOpen={tourModalOpen}
        tour={roomTour ?? null}
        title={roomTitle}
        subtitle={room.diaChi}
        onClose={() => setTourModalOpen(false)}
      />

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phòng toàn màn hình"
          className="fixed inset-0 z-50 bg-sidebar-bg/95 flex flex-col p-4 sm:p-6"
        >
          <div className="flex justify-between items-center text-white mb-3 shrink-0">
            <span className="text-sm font-semibold tabular-nums">
              Ảnh {safeImageIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Đóng trình xem ảnh"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center justify-center">
            {images.length > 1 && (
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={handlePrevImage}
                className="absolute left-2 sm:left-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              key={safeImageIndex}
              src={images[safeImageIndex]}
              alt={`${roomTitle} - ảnh ${safeImageIndex + 1}`}
              className="max-h-full max-w-full object-contain rounded-[var(--radius-card)] animate-fade-up"
            />

            {images.length > 1 && (
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={handleNextImage}
                className="absolute right-2 sm:right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  aria-label={`Chọn ảnh ${idx + 1}`}
                  className={`h-14 w-20 rounded-[var(--radius-control)] overflow-hidden border-2 shrink-0 transition-[border-color,opacity] cursor-pointer ${
                    idx === safeImageIndex
                      ? 'border-white opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
