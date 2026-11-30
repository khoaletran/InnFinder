import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, Spinner } from '@heroui/react';
import {
  Award,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  Home,
  Mail,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Search,
  Star,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AdminErrorState } from '@/components/common/AdminStates';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { StatusBadge } from '@/components/common/TableParts';
import { adminService } from '@/services/admin.service';
import type { AdminReviewItem } from '@/types/admin.types';
import type { TrangThaiPhongTro } from '@/types/room.types';
import { formatDateTime, formatVND } from '@/utils/formatters';

function getRoomStatusDisplay(status: TrangThaiPhongTro): {
  label: string;
  className: string;
  dotClass: string;
} {
  switch (status) {
    case 'DA_DUYET':
      return {
        label: 'Đang hiển thị',
        className: 'bg-tone-green-soft text-tone-green-strong',
        dotClass: 'bg-tone-green-dot',
      };
    case 'CHO_DUYET':
      return {
        label: 'Chờ duyệt',
        className: 'bg-tone-amber-soft text-tone-amber-strong',
        dotClass: 'bg-tone-amber-dot',
      };
    case 'HOAN_THANH':
      return {
        label: 'Đã cho thuê',
        className: 'bg-tone-blue-soft text-tone-blue-strong',
        dotClass: 'bg-tone-blue-dot',
      };
    case 'HUY':
    default:
      return {
        label: 'Đã hủy / ẩn',
        className: 'bg-tone-red-soft text-tone-red-strong',
        dotClass: 'bg-tone-red-dot',
      };
  }
}

export const ReviewsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRoomId = searchParams.get('roomId') || '';

  const [searchInput, setSearchInput] = useState(initialRoomId);
  const [submittedKeyword, setSubmittedKeyword] = useState(initialRoomId);
  const [onlyWithReviews, setOnlyWithReviews] = useState(true);
  const [showRoomList, setShowRoomList] = useState(true);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(initialRoomId || null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [starFilter, setStarFilter] = useState<'ALL' | '5' | '4' | '3' | '2' | '1'>('ALL');
  const [deletingReview, setDeletingReview] = useState<AdminReviewItem | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const markBrokenImage = (url?: string | null) => {
    if (!url) return;
    setBrokenImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed.length > 0 && trimmed.length < 3) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (trimmed !== submittedKeyword) {
        setSubmittedKeyword(trimmed);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, submittedKeyword]);

  const {
    data: matchedRooms = [],
    isFetching: isSearchingRooms,
    isError: isSearchError,
    error: searchError,
  } = useQuery({
    queryKey: ['admin', 'reviews', 'room-search', submittedKeyword],
    queryFn: () => adminService.searchRoomsForReviewModeration(submittedKeyword),
    enabled: submittedKeyword.trim().length >= 3,
  });

  const visibleRooms = useMemo(() => {
    if (!onlyWithReviews) return matchedRooms;
    const withReviews = matchedRooms.filter((r) => r.reviewCount > 0);
    return withReviews;
  }, [matchedRooms, onlyWithReviews]);

  const activeRoomId = useMemo(() => {
    const pool = visibleRooms.length > 0 ? visibleRooms : matchedRooms;
    if (selectedRoomId && pool.some((r) => r.maPhongTro === selectedRoomId)) {
      return selectedRoomId;
    }
    if (visibleRooms.length > 0) {
      return visibleRooms[0].maPhongTro;
    }
    if (matchedRooms.length === 1) {
      return matchedRooms[0].maPhongTro;
    }
    if (initialRoomId && submittedKeyword === initialRoomId) {
      return initialRoomId;
    }
    return matchedRooms[0]?.maPhongTro ?? null;
  }, [selectedRoomId, visibleRooms, matchedRooms, initialRoomId, submittedKeyword]);

  const {
    data: roomDetail,
    isLoading: isLoadingDetail,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['admin', 'reviews', 'room-detail', activeRoomId],
    queryFn: () => adminService.getRoomReviewsDetail(activeRoomId!),
    enabled: Boolean(activeRoomId),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: string) => adminService.deleteReview(reviewId),
    onSuccess: () => {
      toast.success('Đã gỡ đánh giá khỏi phòng trọ');
      setDeletingReview(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Không thể gỡ đánh giá');
    },
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed.length > 0 && trimmed.length < 3) {
      toast.info('Vui lòng nhập ít nhất 3 ký tự để tra cứu');
      return;
    }
    setSelectedRoomId(null);
    setSelectedImageIdx(0);
    setStarFilter('ALL');
    setShowRoomList(true);
    setSubmittedKeyword(trimmed);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSubmittedKeyword('');
    setSelectedRoomId(null);
    setSelectedImageIdx(0);
    setStarFilter('ALL');
    if (searchParams.has('roomId')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setSelectedImageIdx(0);
    setStarFilter('ALL');
  };

  const handleCopyRoomId = (code: string) => {
    void navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success(`Đã sao chép mã phòng ${code}`);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const filteredReviews = useMemo(() => {
    const list = roomDetail?.reviews ?? [];
    if (starFilter === 'ALL') return list;
    const targetStar = Number(starFilter);
    return list.filter((rv) => rv.diem === targetStar);
  }, [roomDetail?.reviews, starFilter]);

  const room = roomDetail?.room;
  const images = room?.hinhAnhUrls ?? [];
  const mainImage = images[selectedImageIdx] || images[0] || null;
  const isMainImageBroken = !mainImage || Boolean(brokenImages[mainImage]);
  const roomStatusBadge = room ? getRoomStatusDisplay(room.trangThai) : null;
  const roomsWithReviewsCount = useMemo(
    () => matchedRooms.filter((r) => r.reviewCount > 0).length,
    [matchedRooms],
  );

  return (
    <div className="w-full space-y-5">
      {/* Thanh tra cứu & bảng chọn phòng gọn */}
      <Card className="bg-surface rounded-xl border border-border overflow-hidden p-0">
        <Card.Header className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <Card.Title className="text-sm font-semibold text-text">
              Tra cứu phòng trọ để kiểm tra &amp; gỡ đánh giá
            </Card.Title>
            <p className="text-xs text-text-muted mt-0.5">
              Tìm theo mã phòng (PT…), mã chủ trọ, SĐT, email hoặc họ tên chủ trọ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface-subtle text-xs font-medium text-text-secondary cursor-pointer select-none shrink-0 hover:border-border-strong">
              <input
                type="checkbox"
                checked={onlyWithReviews}
                onChange={(e) => setOnlyWithReviews(e.target.checked)}
                className="rounded border-border text-accent focus:ring-accent"
              />
              <span>Chỉ phòng có đánh giá</span>
            </label>

            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 flex-1 sm:flex-initial sm:min-w-[340px]"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Mã phòng, SĐT, email hoặc tên chủ trọ…"
                  className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-surface-subtle border border-border text-xs text-text placeholder:text-text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-surface focus:border-accent"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
              >
                {isSearchingRooms && <Spinner size="sm" color="current" />}
                <span>Tra cứu</span>
              </button>
            </form>
          </div>
        </Card.Header>

        {searchInput.trim().length > 0 && searchInput.trim().length < 3 && (
          <div className="px-4 py-2 border-b border-border bg-tone-amber-soft/50 text-[11px] font-medium text-tone-amber-strong">
            Nhập ít nhất 3 ký tự để tìm kiếm phòng trọ.
          </div>
        )}

        {/* Bảng chọn nhanh phòng khớp từ khóa */}
        {matchedRooms.length > 0 && (
          <div>
            <div className="px-4 py-2 bg-surface-subtle border-b border-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-text-secondary">
                Tìm thấy <strong className="text-text tabular-nums">{matchedRooms.length}</strong> phòng
                {matchedRooms.length > 0 && (
                  <span className="text-text-muted">
                    {' '}
                    ({roomsWithReviewsCount} phòng có đánh giá)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {onlyWithReviews && matchedRooms.length > roomsWithReviewsCount && (
                  <button
                    type="button"
                    onClick={() => setOnlyWithReviews(false)}
                    className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                  >
                    Hiện cả {matchedRooms.length} phòng
                  </button>
                )}
                {visibleRooms.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowRoomList((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-text cursor-pointer"
                  >
                    <span>{showRoomList ? 'Thu gọn danh sách' : 'Mở danh sách'}</span>
                    {showRoomList ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {showRoomList && (
              visibleRooms.length === 0 ? (
                <div className="px-4 py-4 text-xs text-text-muted flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Không có phòng nào có đánh giá trong {matchedRooms.length} phòng khớp từ khóa.
                  </span>
                  <button
                    type="button"
                    onClick={() => setOnlyWithReviews(false)}
                    className="font-semibold text-accent hover:underline cursor-pointer"
                  >
                    Hiển thị tất cả phòng (0 đánh giá)
                  </button>
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-subtle/80 border-b border-border text-[11px] font-medium text-text-muted uppercase tracking-wider sticky top-0 z-10">
                      <tr>
                        <th className="py-2 px-4 whitespace-nowrap">Phòng trọ</th>
                        <th className="py-2 px-4 whitespace-nowrap">Chủ trọ</th>
                        <th className="py-2 px-4 whitespace-nowrap">Giá thuê</th>
                        <th className="py-2 px-4 whitespace-nowrap">Đánh giá</th>
                        <th className="py-2 px-4 text-right whitespace-nowrap">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {visibleRooms.map((item) => {
                        const isSelected = activeRoomId === item.maPhongTro;
                        const statusMeta = getRoomStatusDisplay(item.trangThai);
                        const thumbBroken =
                          !item.hinhAnhDaiDien || Boolean(brokenImages[item.hinhAnhDaiDien]);
                        return (
                          <tr
                            key={item.maPhongTro}
                            onClick={() => handleSelectRoom(item.maPhongTro)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-accent-soft/45'
                                : 'hover:bg-surface-subtle'
                            }`}
                          >
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5 min-w-[220px]">
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface-muted border border-border shrink-0 flex items-center justify-center">
                                  {!thumbBroken && item.hinhAnhDaiDien ? (
                                    <img
                                      src={item.hinhAnhDaiDien}
                                      alt=""
                                      onError={() => markBrokenImage(item.hinhAnhDaiDien)}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Home className="w-4 h-4 text-text-subtle" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <code className="text-[11px] font-mono font-bold text-accent">
                                    #{item.maPhongTro}
                                  </code>
                                  <p className="text-xs font-medium text-text truncate max-w-[300px]">
                                    {item.diaChi}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <div className="font-medium text-text">{item.tenChuTro}</div>
                              <div className="text-[11px] text-text-muted tabular-nums">
                                {item.sdtChuTro || item.maChuTro}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-text tabular-nums whitespace-nowrap">
                              {formatVND(item.giaThue)}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              {item.reviewCount > 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-tone-amber-soft text-tone-amber-strong font-semibold tabular-nums">
                                  <Star className="w-3 h-3 fill-current" />
                                  {item.avgRating.toFixed(1)} ({item.reviewCount})
                                </span>
                              ) : (
                                <span className="text-text-muted">0 đánh giá</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              <StatusBadge
                                dotClass={statusMeta.dotClass}
                                className={statusMeta.className}
                              >
                                {statusMeta.label}
                              </StatusBadge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        )}
      </Card>

      {/* Kết quả hiển thị 2 cột phía dưới */}
      {isSearchError ? (
        <AdminErrorState
          title="Không thể tra cứu phòng trọ"
          message={searchError instanceof Error ? searchError.message : undefined}
        />
      ) : !submittedKeyword && !activeRoomId ? (
        <EmptyState
          title="Nhập mã phòng hoặc thông tin chủ trọ để bắt đầu"
          description="Hệ thống sẽ lọc nhanh các phòng khớp từ khóa, hiển thị toàn bộ thông tin phòng trọ bên trái và danh sách đánh giá của phòng đó bên phải."
          icon={<Search className="w-7 h-7" />}
        />
      ) : submittedKeyword.trim().length >= 3 && !isSearchingRooms && matchedRooms.length === 0 && !activeRoomId ? (
        <EmptyState
          title="Không tìm thấy phòng trọ phù hợp"
          description={`Không có phòng trọ hoặc chủ trọ nào khớp với "${submittedKeyword}". Hãy kiểm tra lại mã phòng (PT…), SĐT hoặc tên chủ trọ.`}
          icon={<Building2 className="w-7 h-7" />}
        />
      ) : isLoadingDetail ? (
        <div className="bg-surface rounded-xl border border-border p-12 flex flex-col items-center justify-center gap-3 text-text-muted">
          <Spinner size="md" />
          <p className="text-xs font-medium">Đang tải thông tin phòng trọ và danh sách đánh giá…</p>
        </div>
      ) : isDetailError ? (
        <AdminErrorState
          title="Không thể tải thông tin phòng trọ"
          message={detailError instanceof Error ? detailError.message : undefined}
          onRetry={() => void refetchDetail()}
        />
      ) : room && roomDetail ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* BÊN TRÁI: Thông tin phòng trọ & chủ trọ gọn gàng vừa 1 màn hình */}
          <Card className="lg:col-span-5 lg:sticky lg:top-20 bg-surface rounded-xl border border-border overflow-hidden p-0">
            <Card.Header className="p-4 border-b border-border flex items-start gap-3.5">
              <button
                type="button"
                disabled={isMainImageBroken}
                onClick={() => mainImage && !isMainImageBroken && setPreviewImageUrl(mainImage)}
                className={`relative w-24 h-24 rounded-xl overflow-hidden bg-surface-muted border border-border shrink-0 flex items-center justify-center ${
                  isMainImageBroken ? 'cursor-default' : 'cursor-zoom-in hover:border-accent'
                }`}
                title={isMainImageBroken ? 'Không có ảnh phòng' : 'Bấm để xem ảnh lớn'}
              >
                {!isMainImageBroken && mainImage ? (
                  <img
                    src={mainImage}
                    alt={room.diaChi}
                    onError={() => markBrokenImage(mainImage)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Home className="w-6 h-6 text-text-subtle" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyRoomId(room.maPhongTro)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-subtle border border-border text-[11px] font-mono font-bold text-accent hover:border-accent cursor-pointer"
                    title="Sao chép mã phòng"
                  >
                    <span>#{room.maPhongTro}</span>
                    {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                  {roomStatusBadge && (
                    <StatusBadge
                      dotClass={roomStatusBadge.dotClass}
                      className={roomStatusBadge.className}
                    >
                      {roomStatusBadge.label}
                    </StatusBadge>
                  )}
                  {room.tamAn && (
                    <StatusBadge
                      dotClass="bg-tone-red-dot"
                      className="bg-tone-red-soft text-tone-red-strong"
                    >
                      Đang tạm ẩn
                    </StatusBadge>
                  )}
                </div>

                <h3 className="text-sm font-bold text-text leading-snug flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                  <span>{room.diaChi}</span>
                </h3>
                <p className="text-xs text-text-muted">{room.tenLoaiPhong}</p>
              </div>
            </Card.Header>

            <Card.Content className="p-4 space-y-4">
              {/* Strip ảnh nhỏ nếu có nhiều ảnh */}
              {images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {images.map((url, idx) => {
                    const broken = Boolean(brokenImages[url]);
                    return (
                      <button
                        key={url + idx}
                        type="button"
                        onClick={() => {
                          setSelectedImageIdx(idx);
                          if (!broken) setPreviewImageUrl(url);
                        }}
                        className={`w-12 h-9 rounded-lg overflow-hidden border shrink-0 flex items-center justify-center bg-surface-muted cursor-pointer ${
                          idx === selectedImageIdx ? 'border-accent ring-1 ring-accent' : 'border-border'
                        }`}
                      >
                        {!broken ? (
                          <img
                            src={url}
                            alt=""
                            onError={() => markBrokenImage(url)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Home className="w-3.5 h-3.5 text-text-subtle" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Lưới thông số phòng */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5">
                  <span className="text-text-muted block">Giá thuê / tháng</span>
                  <strong className="text-sm font-bold text-text tabular-nums mt-0.5 block">
                    {formatVND(room.giaThue)}
                  </strong>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5">
                  <span className="text-text-muted block">Tiền cọc hợp đồng</span>
                  <strong className="text-sm font-bold text-text tabular-nums mt-0.5 block">
                    {formatVND(room.cocPhong)}
                  </strong>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5 flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5 text-text-subtle shrink-0" />
                  <div>
                    <span className="text-text-muted block">Diện tích</span>
                    <strong className="text-text tabular-nums">{room.dienTich} m²</strong>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-text-subtle shrink-0" />
                  <div>
                    <span className="text-text-muted block">Số người ở</span>
                    <strong className="text-text tabular-nums">Tối đa {room.soNguoi} người</strong>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5 flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-text-subtle shrink-0" />
                  <div>
                    <span className="text-text-muted block">Giá điện</span>
                    <strong className="text-text tabular-nums">
                      {room.giaDien > 0 ? `${formatVND(room.giaDien)}/kWh` : 'Theo đồng hồ'}
                    </strong>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-surface-subtle p-2.5 flex items-center gap-2">
                  <Droplets className="w-3.5 h-3.5 text-text-subtle shrink-0" />
                  <div>
                    <span className="text-text-muted block">Giá nước</span>
                    <strong className="text-text tabular-nums">
                      {room.giaNuocGia > 0
                        ? `${formatVND(room.giaNuocGia)}/${room.giaNuocTheoNguoi ? 'người' : 'm³'}`
                        : 'Thỏa thuận'}
                    </strong>
                  </div>
                </div>
              </div>

              {room.moTa && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-text">Mô tả phòng</p>
                  <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line line-clamp-4">
                    {room.moTa}
                  </p>
                </div>
              )}

              {room.tienIch.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {room.tienIch.map((ti) => (
                    <span
                      key={ti}
                      className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border text-[11px] font-medium text-text-secondary"
                    >
                      {ti}
                    </span>
                  ))}
                </div>
              )}

              {/* Chủ trọ sở hữu */}
              <div className="pt-3 border-t border-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text">Thông tin chủ trọ</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent tabular-nums">
                    <Award className="w-3.5 h-3.5" />
                    Uy tín {room.diemUyTinChuTro}/100
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-surface-subtle p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-text">{room.tenChuTro}</strong>
                    {room.maChuTro && (
                      <code className="text-[11px] font-mono text-text-muted">#{room.maChuTro}</code>
                    )}
                  </div>
                  {room.sdtChuTro && (
                    <div className="flex items-center gap-1.5 text-text-secondary tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-text-subtle" />
                      <span>{room.sdtChuTro}</span>
                    </div>
                  )}
                  {room.emailChuTro && (
                    <div className="flex items-center gap-1.5 text-text-secondary">
                      <Mail className="w-3.5 h-3.5 text-text-subtle" />
                      <span className="truncate">{room.emailChuTro}</span>
                    </div>
                  )}
                  <div className="text-[11px] text-text-muted pt-0.5">
                    Đăng ngày: {formatDateTime(room.thoiGianDang)}
                  </div>
                </div>
              </div>
            </Card.Content>
          </Card>

          {/* BÊN PHẢI: Toàn bộ đánh giá của phòng */}
          <Card className="lg:col-span-7 bg-surface rounded-xl border border-border overflow-hidden p-0">
            <Card.Header className="p-4 border-b border-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Card.Title className="text-sm font-semibold text-text">
                    Đánh giá của phòng #{room.maPhongTro}
                  </Card.Title>
                  <p className="text-xs text-text-muted mt-0.5">
                    Tổng cộng {roomDetail.reviewCount} lượt đánh giá từ khách đã xem phòng
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5">
                  <Star className="w-4 h-4 fill-current text-warning-text" />
                  <span className="text-sm font-bold text-text tabular-nums">
                    {roomDetail.reviewCount > 0 ? roomDetail.avgRating.toFixed(1) : '—'}
                  </span>
                  <span className="text-xs text-text-muted">/ 5</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', '5', '4', '3', '2', '1'] as const).map((key) => {
                  const active = starFilter === key;
                  const count =
                    key === 'ALL' ? roomDetail.reviewCount : (roomDetail.starCounts[key] ?? 0);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStarFilter(key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-surface border-border text-text-secondary hover:bg-surface-subtle'
                      }`}
                    >
                      <span>{key === 'ALL' ? 'Tất cả' : `${key} sao`}</span>
                      <span className={`tabular-nums ${active ? 'text-white/85' : 'text-text-muted'}`}>
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card.Header>

            <Card.Content className="p-0">
              {filteredReviews.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <MessageSquare className="w-7 h-7 text-text-subtle mx-auto" />
                  <p className="text-sm font-semibold text-text">
                    {roomDetail.reviewCount === 0
                      ? 'Phòng này chưa có đánh giá nào'
                      : `Không có đánh giá ${starFilter} sao nào cho phòng này`}
                  </p>
                  <p className="text-xs text-text-muted">
                    {roomDetail.reviewCount === 0
                      ? 'Khách thuê chỉ có thể gửi đánh giá sau khi đã xác nhận xem phòng.'
                      : 'Chọn "Tất cả" để xem các mức sao khác.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {filteredReviews.map((rev) => {
                    const avatarBroken =
                      !rev.hinhDaiDien || Boolean(brokenImages[rev.hinhDaiDien]);
                    return (
                      <div
                        key={rev.maDanhGia}
                        className="p-4 hover:bg-surface-subtle/60 transition-colors space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-accent-soft text-accent font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden border border-border">
                              {!avatarBroken && rev.hinhDaiDien ? (
                                <img
                                  src={rev.hinhDaiDien}
                                  alt=""
                                  onError={() => markBrokenImage(rev.hinhDaiDien)}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                rev.nguoiDanhGia.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-text">
                                  {rev.nguoiDanhGia}
                                </span>
                                {rev.tenDangNhap && (
                                  <span className="text-xs text-text-muted">@{rev.tenDangNhap}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <div className="flex items-center">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3.5 h-3.5 ${
                                        i < rev.diem ? 'fill-current text-warning-text' : 'text-border'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="text-[11px] text-text-muted tabular-nums">
                                  {formatDateTime(rev.thoiGian)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setDeletingReview(rev)}
                            className="px-3 py-1.5 rounded-lg bg-danger-bg hover:opacity-90 text-danger-text text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Gỡ đánh giá</span>
                          </button>
                        </div>

                        <p className="text-[13px] text-text-secondary leading-relaxed">
                          {rev.noiDung || (
                            <span className="italic text-text-muted">
                              Khách thuê đánh giá sao không kèm nhận xét
                            </span>
                          )}
                        </p>

                        <div className="text-[11px] font-mono text-text-subtle">
                          Mã đánh giá: #{rev.maDanhGia}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card.Content>
          </Card>
        </div>
      ) : null}

      {/* MODAL XEM ẢNH LỚN */}
      <Modal
        isOpen={!!previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
        title={room ? `Ảnh phòng #${room.maPhongTro}` : 'Ảnh phòng'}
        subtitle={room?.diaChi}
        maxWidth="lg"
      >
        {previewImageUrl && (
          <div className="rounded-xl overflow-hidden bg-surface-muted border border-border">
            <img
              src={previewImageUrl}
              alt={room?.diaChi || 'Ảnh phòng'}
              className="w-full max-h-[70vh] object-contain mx-auto"
            />
          </div>
        )}
      </Modal>

      {/* MODAL XÁC NHẬN GỠ ĐÁNH GIÁ */}
      <Modal
        isOpen={!!deletingReview}
        onClose={() => setDeletingReview(null)}
        title="Xác nhận gỡ đánh giá khỏi phòng trọ"
        subtitle={
          deletingReview
            ? `Mã #${deletingReview.maDanhGia} • Phòng #${deletingReview.phongTroId}`
            : undefined
        }
        maxWidth="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingReview(null)}
              className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-xs font-medium text-text-secondary cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleteReviewMutation.isPending}
              onClick={() => deletingReview && deleteReviewMutation.mutate(deletingReview.maDanhGia)}
              className="px-4 py-2 rounded-lg bg-danger-text hover:opacity-90 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-opacity"
            >
              {deleteReviewMutation.isPending && <Spinner size="sm" color="current" />}
              <span>Xác nhận gỡ</span>
            </button>
          </>
        }
      >
        {deletingReview && (
          <div className="space-y-2.5 text-xs text-text-secondary">
            <p>
              Bạn chắc chắn muốn gỡ đánh giá của{' '}
              <strong className="font-semibold text-text">{deletingReview.nguoiDanhGia}</strong> khỏi phòng{' '}
              <code className="font-mono text-accent">#{deletingReview.phongTroId}</code>? Thao tác này không thể hoàn tác.
            </p>
            <div className="p-3 rounded-lg bg-surface-subtle border border-border text-text-secondary italic">
              "{deletingReview.noiDung || 'Đánh giá không kèm nhận xét'}"
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
