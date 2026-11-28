import React, { useState } from 'react';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Spinner } from '@heroui/react';
import { CheckCircle2, Clock, Compass, Eye, EyeOff, MapPin, RotateCcw, Search, ShieldCheck, Trash2, X, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { tour360Service } from '@/services/tour360.service';
import { Modal } from '@/components/common/Modal';
import { Tour360ViewerModal } from '@/components/tour360/Tour360ViewerModal';
import { StatusTabBar } from '@/components/common/StatusTabBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  AdminErrorState,
  AdminTableSkeleton,
} from '@/components/common/AdminStates';
import { formatVND } from '@/utils/formatters';
import type { AdminPostItem } from '@/types/admin.types';
import type { TrangThaiPhongTro } from '@/types/room.types';

export const PostsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<TrangThaiPhongTro>('CHO_DUYET');
  const [page, setPage] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [previewRoom, setPreviewRoom] = useState<AdminPostItem | null>(null);
  const [tour360Open, setTour360Open] = useState(false);

  const [actionModal, setActionModal] = useState<{
    mode: 'reject' | 'hide' | 'delete';
    roomId: string;
    roomLabel: string;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  const { data: previewRoomTour } = useQuery({
    queryKey: ['rooms', 'tour-360', previewRoom?.maPhongTro],
    queryFn: () => tour360Service.getRoomTour(previewRoom!.maPhongTro),
    enabled: Boolean(previewRoom?.maPhongTro),
    retry: false,
  });

  const {
    data: roomsPage,
    isLoading,
    isFetching,
    isPlaceholderData,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'rooms', 'paged', statusFilter, page],
    queryFn: () => adminService.getRoomsPaged(statusFilter, page, 15, false),
    placeholderData: keepPreviousData,
  });

  const { data: roomStatusCounts, refetch: refetchCounts } = useQuery({
    queryKey: ['admin', 'rooms', 'counts'],
    queryFn: () => adminService.getRoomStatusCounts(),
    staleTime: 45_000,
  });

  const handleRefresh = () => {
    void refetch();
    void refetchCounts();
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => adminService.approveRoom(id),
    onSuccess: () => {
      toast.success('Phê duyệt bài đăng thành công! Phòng đã được hiển thị công khai.');
      setPreviewRoom(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Lỗi phê duyệt bài đăng');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.rejectRoom(id, reason),
    onSuccess: () => {
      toast.success('Đã từ chối bài đăng và gửi thông báo tới Chủ trọ');
      setActionModal(null);
      setActionReason('');
      setPreviewRoom(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Lỗi từ chối bài đăng');
    },
  });

  const hideMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.hideRoom(id, reason),
    onSuccess: () => {
      toast.success('Đã ẩn bài đăng khỏi danh sách công khai');
      setActionModal(null);
      setActionReason('');
      setPreviewRoom(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Lỗi ẩn bài đăng');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminService.deleteRoom(id, reason),
    onSuccess: () => {
      toast.success('Đã xóa/gỡ bài đăng khỏi hệ thống');
      setActionModal(null);
      setActionReason('');
      setPreviewRoom(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Lỗi xóa bài đăng');
    },
  });

  const openReasonModal = (mode: 'reject' | 'hide' | 'delete', room: AdminPostItem) => {
    setActionModal({
      mode,
      roomId: room.maPhongTro,
      roomLabel: room.tieuDe || `Phòng #${room.maPhongTro}`,
    });
    setActionReason('');
  };

  const handleConfirmAction = () => {
    if (!actionModal) return;
    const defaultReasons: Record<'reject' | 'hide' | 'delete', string> = {
      reject: 'Thông tin phòng hoặc hình ảnh không đáp ứng tiêu chuẩn kiểm duyệt của sàn',
      hide: 'Bài đăng bị ẩn sau hậu kiểm do nội dung hoặc trạng thái phòng không còn phù hợp',
      delete: 'Admin gỡ bỏ bài đăng vi phạm quy định của sàn',
    };
    const reason = actionReason.trim() || defaultReasons[actionModal.mode];
    if (actionModal.mode === 'reject') {
      rejectMutation.mutate({ id: actionModal.roomId, reason });
    } else if (actionModal.mode === 'hide') {
      hideMutation.mutate({ id: actionModal.roomId, reason });
    } else {
      deleteMutation.mutate({ id: actionModal.roomId, reason });
    }
  };

  const isActionPending =
    rejectMutation.isPending || hideMutation.isPending || deleteMutation.isPending;

  const statusCounts = roomStatusCounts ?? {
    CHO_DUYET: 0,
    DA_DUYET: 0,
    HOAN_THANH: 0,
    HUY: 0,
  };
  const rawList = roomsPage?.content ?? [];
  const normalizedKw = searchKeyword.trim().toLowerCase();
  const currentList = normalizedKw
    ? rawList.filter((r) => {
        const fields = [
          r.maPhongTro,
          r.tieuDe,
          r.diaChi,
          r.tenChuTro,
          r.maChuTro,
          r.sdtChuTro,
        ];
        return fields.some((f) => f && f.toLowerCase().includes(normalizedKw));
      })
    : rawList;
  const totalPages = Math.max(roomsPage?.totalPages ?? 1, 1);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      {/* Status Tab Bar (giống mẫu tab Lịch xem phòng) */}
      <StatusTabBar
        ariaLabel="Lọc bài đăng theo trạng thái"
        activeKey={statusFilter}
        onChange={(nextStatus) => {
          setPage(0);
          setStatusFilter(nextStatus);
        }}
        tabs={[
          { key: 'CHO_DUYET', label: 'Chờ duyệt', count: statusCounts.CHO_DUYET, icon: Clock },
          {
            key: 'DA_DUYET',
            label: 'Đã duyệt',
            count: statusCounts.DA_DUYET,
            icon: CheckCircle2,
          },
          {
            key: 'HOAN_THANH',
            label: 'Đã thuê',
            count: statusCounts.HOAN_THANH,
            icon: ShieldCheck,
          },
          {
            key: 'HUY',
            label: 'Đã hủy / Từ chối',
            count: statusCounts.HUY,
            icon: XCircle,
          },
        ]}
      />

      {/* Main Table Card */}
      {isError ? (
        <AdminErrorState
          title="Không thể tải danh sách bài đăng phòng trọ"
          message={error instanceof Error ? error.message : undefined}
          onRetry={handleRefresh}
        />
      ) : (
        <Card className="bg-surface rounded-xl border border-border overflow-hidden p-0">
          <Card.Header className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 text-text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm theo mã phòng, tiêu đề, địa chỉ, chủ trọ hoặc SĐT…"
                className="w-full pl-9 pr-8 py-2 rounded-lg bg-surface-subtle border border-border text-xs text-text placeholder:text-text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-surface focus:border-accent"
              />
              {searchKeyword && (
                <button
                  type="button"
                  onClick={() => setSearchKeyword('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-xs text-text-muted shrink-0 tabular-nums">
              Hiển thị <strong className="text-text">{currentList.length}</strong> bài đăng
            </span>
          </Card.Header>
          <Card.Content className="p-0 overflow-x-auto">
            <table aria-label="Kiểm duyệt phòng" className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-medium text-text-muted uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">Mã & Phòng trọ</th>
                  <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">Giá thuê / Tháng</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">Địa chỉ</th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">Chủ trọ</th>
                  <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y divide-border/70 transition-opacity duration-200 ${
                  isPlaceholderData && isFetching ? 'opacity-60' : 'opacity-100'
                }`}
              >
                {isLoading && !roomsPage ? (
                  <AdminTableSkeleton rows={6} cols={5} />
                ) : currentList.length > 0 ? (
                  currentList.map((room) => {
                    const coverImg =
                      room.hinhAnh?.[0] ||
                      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500';
                    const displayTitle = room.tieuDe || `Phòng #${room.maPhongTro}`;
                    return (
                      <tr key={room.maPhongTro} className="hover:bg-surface-subtle transition-colors">
                        <td className="py-3 px-4 min-w-[260px]">
                          <div className="flex items-center gap-3">
                            <img
                              src={coverImg}
                              alt=""
                              className="w-12 h-12 rounded-lg object-cover border border-border shrink-0"
                            />
                            <div className="min-w-0">
                              <div
                                title={displayTitle}
                                className="font-semibold text-text max-w-xs truncate"
                              >
                                {displayTitle}
                              </div>
                              <code className="text-[11px] text-accent font-mono">
                                {room.maPhongTro}
                              </code>
                              <div className="text-[11px] text-text-muted whitespace-nowrap">
                                {room.dienTich} m² • {room.soNguoi} người
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-text">{formatVND(room.giaThue)}</div>
                          <div className="text-[11px] text-text-muted whitespace-nowrap">
                            Cọc HĐ: {formatVND(room.cocPhong)}
                          </div>
                        </td>
                        <td
                          title={room.diaChi}
                          className="py-3 px-4 text-text-secondary max-w-[240px] truncate"
                        >
                          {room.diaChi}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-text whitespace-nowrap">
                            {room.tenChuTro || 'Chủ trọ'}
                          </div>
                          <div className="text-[11px] text-text-muted whitespace-nowrap">
                            {room.sdtChuTro}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap w-px">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewRoom(room)}
                              title="Xem chi tiết kiểm duyệt"
                              className="p-1.5 text-text-muted hover:text-accent hover:bg-accent-soft rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {room.trangThai === 'CHO_DUYET' && (
                              <>
                                <button
                                  type="button"
                                  disabled={approveMutation.isPending}
                                  onClick={() => approveMutation.mutate(room.maPhongTro)}
                                  title="Phê duyệt bài đăng"
                                  className="p-1.5 text-success-text hover:bg-success-bg rounded-lg transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openReasonModal('reject', room)}
                                  title="Từ chối duyệt"
                                  className="p-1.5 text-danger-text hover:bg-danger-bg rounded-lg transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                            {room.trangThai === 'DA_DUYET' && (
                              <button
                                type="button"
                                onClick={() => openReasonModal('hide', room)}
                                title="Ẩn bài"
                                className="p-1.5 text-tone-amber-strong hover:bg-tone-amber-soft rounded-lg transition-colors cursor-pointer"
                              >
                                <EyeOff className="w-4 h-4" />
                              </button>
                            )}
                            {room.trangThai === 'HUY' && (
                              <button
                                type="button"
                                disabled={approveMutation.isPending}
                                onClick={() => approveMutation.mutate(room.maPhongTro)}
                                title="Khôi phục hiển thị"
                                className="p-1.5 text-success-text hover:bg-success-bg rounded-lg transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}
                            {room.trangThai !== 'HOAN_THANH' && (
                              <button
                                type="button"
                                onClick={() => openReasonModal('delete', room)}
                                title="Xóa bài đăng"
                                className="p-1.5 text-danger-text hover:bg-danger-bg rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-text-muted">
                      Không có bài đăng nào trong danh sách này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card.Content>
          {totalPages > 1 && (
            <Card.Footer className="p-4 border-t border-border flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer transition-colors"
              >
                Trang trước
              </button>
              <span className="text-text-muted font-medium tabular-nums">
                Trang {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:bg-surface-subtle disabled:opacity-40 cursor-pointer transition-colors"
              >
                Trang sau
              </button>
            </Card.Footer>
          )}
        </Card>
      )}

      {/* MODAL CHI TIẾT DUYỆT BÀI ĐĂNG */}
      <Modal
        isOpen={!!previewRoom}
        onClose={() => setPreviewRoom(null)}
        title={previewRoom ? previewRoom.tieuDe || `Phòng #${previewRoom.maPhongTro}` : 'Chi tiết bài đăng'}
        subtitle={previewRoom ? `Mã phòng trọ: ${previewRoom.maPhongTro}` : undefined}
        maxWidth="2xl"
        footer={
          previewRoom?.trangThai === 'CHO_DUYET' ? (
            <>
              <button
                type="button"
                onClick={() => openReasonModal('reject', previewRoom)}
                className="px-4 py-2 rounded-lg border border-danger-border bg-surface text-danger-text hover:bg-danger-bg text-xs font-medium cursor-pointer transition-colors"
              >
                Từ chối duyệt bài
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate(previewRoom.maPhongTro)}
                className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {approveMutation.isPending && <Spinner size="sm" color="current" />}
                Phê duyệt hiển thị
              </button>
            </>
          ) : previewRoom?.trangThai === 'DA_DUYET' ? (
            <>
              <button
                type="button"
                onClick={() => openReasonModal('delete', previewRoom)}
                className="px-4 py-2 rounded-lg border border-danger-border bg-surface text-danger-text hover:bg-danger-bg text-xs font-medium cursor-pointer transition-colors"
              >
                Xóa bài
              </button>
              <button
                type="button"
                onClick={() => openReasonModal('hide', previewRoom)}
                className="px-4 py-2 rounded-lg bg-tone-amber-soft text-tone-amber-strong hover:opacity-90 text-xs font-semibold cursor-pointer transition-opacity"
              >
                Ẩn bài
              </button>
              <button
                type="button"
                onClick={() => setPreviewRoom(null)}
                className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-text-secondary text-xs font-medium cursor-pointer transition-colors"
              >
                Đóng
              </button>
            </>
          ) : previewRoom?.trangThai === 'HUY' ? (
            <>
              <button
                type="button"
                onClick={() => openReasonModal('delete', previewRoom)}
                className="px-4 py-2 rounded-lg border border-danger-border bg-surface text-danger-text hover:bg-danger-bg text-xs font-medium cursor-pointer transition-colors"
              >
                Xóa bài
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate(previewRoom.maPhongTro)}
                className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {approveMutation.isPending && <Spinner size="sm" color="current" />}
                Khôi phục hiển thị
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setPreviewRoom(null)}
              className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-text-secondary text-xs font-medium cursor-pointer transition-colors"
            >
              Đóng
            </button>
          )
        }
      >
        {previewRoom && (
          <div className="space-y-4">
            {/* Photo Gallery */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="block text-xs font-medium text-text-secondary">
                  Hình ảnh chụp thực tế ({previewRoom.hinhAnh?.length || 0} ảnh)
                </span>
                {previewRoomTour && previewRoomTour.nodes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTour360Open(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Xem Tour 360° ({previewRoomTour.nodeCount} góc)</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {previewRoom.hinhAnh?.map((img, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-lg border border-border overflow-hidden bg-surface-subtle"
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>

            {/* Meta Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-3 bg-surface-subtle border border-border rounded-lg">
                <span className="text-[11px] text-text-muted block">Giá thuê</span>
                <span className="font-semibold text-accent tabular-nums">
                  {formatVND(previewRoom.giaThue)} / tháng
                </span>
              </div>
              <div className="p-3 bg-surface-subtle border border-border rounded-lg">
                <span className="text-[11px] text-text-muted block">Cọc hợp đồng</span>
                <span className="font-semibold text-text tabular-nums">{formatVND(previewRoom.cocPhong)}</span>
              </div>
              <div className="p-3 bg-surface-subtle border border-border rounded-lg">
                <span className="text-[11px] text-text-muted block">Diện tích</span>
                <span className="font-semibold text-text tabular-nums">{previewRoom.dienTich} m²</span>
              </div>
              <div className="p-3 bg-surface-subtle border border-border rounded-lg">
                <span className="text-[11px] text-text-muted block">Số người ở</span>
                <span className="font-semibold text-text tabular-nums">{previewRoom.soNguoi} người</span>
              </div>
            </div>

            {/* Address & GPS */}
            <div className="p-3 bg-surface-subtle border border-border rounded-lg text-xs space-y-1">
              <div className="flex items-center gap-2 text-text-secondary">
                <MapPin className="w-4 h-4 text-accent shrink-0" />
                <span>{previewRoom.diaChi}</span>
              </div>
              {previewRoom.kinhDo && previewRoom.viDo && (
                <div className="text-[11px] text-text-muted font-mono">
                  Tọa độ GPS: ({previewRoom.kinhDo}, {previewRoom.viDo})
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <span className="block text-xs font-medium text-text-secondary mb-1">
                Mô tả chi tiết phòng trọ
              </span>
              <p className="text-xs text-text-secondary leading-relaxed bg-surface-subtle border border-border p-3 rounded-lg">
                {previewRoom.moTa || 'Chưa có mô tả chi tiết'}
              </p>
            </div>

            {/* Landlord Info */}
            <div className="p-3 bg-surface-subtle border border-border rounded-lg flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-muted text-text-secondary font-semibold flex items-center justify-center text-xs">
                  CT
                </div>
                <div>
                  <span className="font-medium text-text">{previewRoom.tenChuTro}</span>
                  <div className="text-text-muted text-[11px]">{previewRoom.sdtChuTro}</div>
                </div>
              </div>
              <StatusBadge status={previewRoom.trangThai} domain="room" />
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL TỪ CHỐI / ẨN / XÓA BÀI ĐĂNG KÈM LÝ DO */}
      <Modal
        isOpen={!!actionModal}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.mode === 'reject'
            ? 'Từ chối bài đăng phòng trọ'
            : actionModal?.mode === 'hide'
              ? 'Ẩn bài đăng'
              : 'Xóa bài đăng phòng trọ'
        }
        subtitle={
          actionModal?.mode === 'reject'
            ? `${actionModal.roomLabel} — Bài đăng sẽ chuyển sang trạng thái đã hủy/từ chối.`
            : actionModal?.mode === 'hide'
              ? `${actionModal.roomLabel} — Bài đăng sẽ tạm ẩn khỏi kết quả tìm kiếm công khai.`
              : `${actionModal?.roomLabel ?? ''} — Xóa vĩnh viễn bài chưa phát sinh lịch hẹn/đánh giá, hoặc gỡ khỏi tìm kiếm nếu đã có giao dịch.`
        }
        maxWidth="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActionModal(null)}
              className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-xs font-medium text-text-secondary cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isActionPending}
              onClick={handleConfirmAction}
              className={`px-4 py-2 rounded-lg text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 ${
                actionModal?.mode === 'hide' ? 'bg-amber-600' : 'bg-danger-text'
              }`}
            >
              {isActionPending && <Spinner size="sm" color="current" />}
              {actionModal?.mode === 'reject'
                ? 'Xác nhận từ chối'
                : actionModal?.mode === 'hide'
                  ? 'Xác nhận ẩn bài'
                  : 'Xác nhận xóa bài'}
            </button>
          </>
        }
      >
        <textarea
          rows={3}
          placeholder="Nhập lý do xử lý (VD: Thông tin sai thực tế, phòng đã ngừng cho thuê, hình ảnh vi phạm)…"
          value={actionReason}
          onChange={(e) => setActionReason(e.target.value)}
          className="w-full p-2.5 rounded-lg border border-border bg-surface text-xs text-text placeholder:text-text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:border-danger-text"
        />
      </Modal>

      <Tour360ViewerModal
        isOpen={tour360Open}
        tour={previewRoomTour ?? null}
        title={previewRoom ? previewRoom.tieuDe || `Phòng #${previewRoom.maPhongTro}` : 'Tour 360°'}
        subtitle={previewRoom?.diaChi}
        onClose={() => setTour360Open(false)}
      />
    </div>
  );
};
