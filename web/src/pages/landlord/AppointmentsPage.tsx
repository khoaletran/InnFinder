import { LandlordQueryError } from '@/components/landlord/LandlordQueryError';
import React, { useEffect, useMemo, useState } from 'react';
import { Card, Chip } from '@heroui/react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar as CalendarIcon,
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Handshake,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DeclineReasonModal } from '@/components/booking/DeclineReasonModal';
import { Modal } from '@/components/common/Modal';
import { ChatDrawer } from '@/components/chat/ChatDrawer';
import { AppointmentDetailModal } from '@/components/landlord/AppointmentDetailModal';
import { ApproveAppointmentModal } from '@/components/landlord/ApproveAppointmentModal';
import { CancelAppointmentModal } from '@/components/landlord/CancelAppointmentModal';
import { landlordService } from '@/services/landlord.service';
import type { TrangThaiDatLich } from '@/types/booking.types';
import type { LandlordAppointmentItem } from '@/types/landlord.types';
import { formatPhoneNumber, formatVND } from '@/utils/formatters';

type StatusFilter = 'ALL' | TrangThaiDatLich;

interface StatusTabConfig {
  key: StatusFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STATUS_TABS: StatusTabConfig[] = [
  { key: 'ALL', label: 'Tất cả', icon: CalendarIcon },
  { key: 'CHO_XAC_NHAN', label: 'Chờ xác nhận', icon: Clock },
  { key: 'XAC_NHAN', label: 'Đã xác nhận', icon: CheckCircle2 },
  { key: 'HOAN_THANH', label: 'Hoàn tất', icon: ShieldCheck },
  { key: 'HUY', label: 'Đã hủy', icon: XCircle },
];

const toLocalIsoDate = (offsetDays: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const AppointmentsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [page, setPage] = useState<number>(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setPage(0);
  }, [filter, selectedDate, debouncedSearch]);

  const [selectedApprove, setSelectedApprove] = useState<LandlordAppointmentItem | null>(null);
  const [selectedCancel, setSelectedCancel] = useState<LandlordAppointmentItem | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<LandlordAppointmentItem | null>(null);
  const [chatTarget, setChatTarget] = useState<LandlordAppointmentItem | null>(null);
  const [decisionAgreeTarget, setDecisionAgreeTarget] = useState<LandlordAppointmentItem | null>(
    null,
  );
  const [decisionDeclineTarget, setDecisionDeclineTarget] =
    useState<LandlordAppointmentItem | null>(null);
  const [selectedNoShowTarget, setSelectedNoShowTarget] =
    useState<LandlordAppointmentItem | null>(null);

  const today = useMemo(() => toLocalIsoDate(0), []);
  const tomorrow = useMemo(() => toLocalIsoDate(1), []);
  const dayAfterTomorrow = useMemo(() => toLocalIsoDate(2), []);

  const {
    data: appointmentsPage,
    isLoading,
    isFetching,
    error: loadError,
    refetch,
  } = useQuery({
    queryKey: ['landlord', 'appointments-paged', page, filter, selectedDate, debouncedSearch],
    queryFn: () =>
      landlordService.getAppointmentsPaged(page, 10, {
        status: filter === 'ALL' ? undefined : filter,
        date: selectedDate || undefined,
        search: debouncedSearch || undefined,
      }),
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const { data: serverStatusCounts } = useQuery({
    queryKey: ['landlord', 'appointments-status-counts'],
    queryFn: () => landlordService.getAppointmentStatusCounts(),
    retry: 1,
    staleTime: 30_000,
  });

  const appointments = useMemo(
    () => appointmentsPage?.content ?? [],
    [appointmentsPage],
  );
  const totalAppointments = appointmentsPage?.totalElements ?? appointments.length;
  const totalPages = Math.max(1, appointmentsPage?.totalPages ?? 1);

  const invalidateRelated = () => {
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'notifications'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'appointments'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'appointments-paged'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'appointments-status-counts'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'dashboard-stats'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'wallet'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'rooms'] });
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => landlordService.approveAppointment(id),
    onSuccess: () => {
      invalidateRelated();
      setSelectedApprove(null);
      toast.success('Xác nhận lịch hẹn xem phòng thành công!');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Không thể duyệt lịch hẹn');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      landlordService.cancelAppointment(id, reason),
    onSuccess: () => {
      invalidateRelated();
      setSelectedCancel(null);
      toast.success('Đã từ chối lịch hẹn xem phòng');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Không thể từ chối lịch hẹn');
    },
  });

  const noShowMutation = useMutation({
    mutationFn: (id: string) => landlordService.reportNoShow(id),
    onSuccess: () => {
      invalidateRelated();
      setSelectedNoShowTarget(null);
      toast.success(
        'Đã ghi nhận báo cáo khách vắng mặt. Sàn đang tạm giữ cọc đối soát 24h trước khi giải ngân vào ví của bạn.',
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Không thể báo cáo khách vắng mặt');
    },
  });

  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      agreed,
      reason,
    }: {
      id: string;
      agreed: boolean;
      reason?: string;
    }) => landlordService.submitDecision(id, agreed, reason),
    onSuccess: (updated, variables) => {
      invalidateRelated();
      setDecisionAgreeTarget(null);
      setDecisionDeclineTarget(null);
      const cocVal = updated.coc ?? 0;
      const phiVal = updated.phiThu ?? 0;
      const netVal = Math.max(0, cocVal - phiVal);

      if (updated.trangThai === 'HOAN_THANH') {
        toast.success(
          `Chốt thuê thành công! Hệ thống đã trích phí hoa hồng (${formatVND(phiVal)}) và chuyển ${formatVND(netVal)} vào ví của bạn.`,
        );
      } else if (updated.trangThai === 'HUY' || !variables.agreed) {
        toast.success(
          `Đã ghi nhận từ chối cho thuê. Hệ thống hoàn trả đủ 100% cọc thế chân (${formatVND(cocVal)}) vào ví của bạn.`,
        );
      } else {
        toast.success(
          'Đã ghi nhận quyết định đồng ý cho thuê của bạn. Đang chờ Khách hàng xác nhận độc lập.',
        );
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Không thể cập nhật quyết định cho thuê',
      );
    },
  });

  // Đếm số lượng theo từng trạng thái cho thanh tab Shopee (lấy từ server để chính xác toàn bộ DB)
  const statusCounts = useMemo<Record<StatusFilter, number>>(() => {
    if (serverStatusCounts) {
      return {
        ALL: serverStatusCounts.ALL ?? 0,
        CHO_XAC_NHAN: serverStatusCounts.CHO_XAC_NHAN ?? 0,
        XAC_NHAN: serverStatusCounts.XAC_NHAN ?? 0,
        HOAN_THANH: serverStatusCounts.HOAN_THANH ?? 0,
        HUY: serverStatusCounts.HUY ?? 0,
      };
    }
    return {
      ALL: totalAppointments,
      CHO_XAC_NHAN: 0,
      XAC_NHAN: 0,
      HOAN_THANH: 0,
      HUY: 0,
    };
  }, [serverStatusCounts, totalAppointments]);

  const filtered = appointments;

  const agreeCoc = decisionAgreeTarget?.coc ?? 0;
  const agreePhi = decisionAgreeTarget?.phiThu ?? 0;
  const agreeNet = Math.max(0, agreeCoc - agreePhi);

  const declineCoc = decisionDeclineTarget?.coc ?? 0;

  if (loadError) return <LandlordQueryError error={loadError} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <Card className="bg-surface rounded-xl border border-border overflow-x-clip p-0">
        <Card.Header className="p-0 border-b border-border sticky top-16 z-30 bg-white/95 backdrop-blur-md rounded-t-xl">
          {/* Hàng 1: Ô tìm kiếm + Chọn ngày + Hôm nay / Ngày mai / Ngày kia */}
          <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm theo tên khách, SĐT, phòng…"
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-surface-subtle border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-surface focus:border-accent text-slate-800 placeholder-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-surface-subtle border border-border px-3 py-1.5 rounded-lg">
                <CalendarIcon className="w-4 h-4 text-teal-600" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs text-slate-700 font-semibold bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 cursor-pointer"
                  title="Chọn ngày lọc lịch hẹn"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="p-0.5 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                    title="Xóa lọc ngày"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDate(today)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer ${
                    selectedDate === today
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(tomorrow)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer ${
                    selectedDate === tomorrow
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  Ngày mai
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(dayAfterTomorrow)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer ${
                    selectedDate === dayAfterTomorrow
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  Ngày kia
                </button>
                {(selectedDate || searchTerm || filter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate('');
                      setSearchTerm('');
                      setFilter('ALL');
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-border hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                  >
                    Đặt lại
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Hàng 2: Thanh trạng thái gạch chân chia đều */}
          <div className="flex items-center border-t border-slate-100 overflow-x-auto bg-white">
            {STATUS_TABS.map((tab) => {
              const isActive = filter === tab.key;
              const count = statusCounts[tab.key] ?? 0;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-teal-700 text-teal-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50/70'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                      isActive
                        ? 'bg-teal-50 text-teal-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </Card.Header>

        <Card.Content className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600 mb-2" />
              <span className="text-xs">Đang tải danh sách lịch hẹn xem phòng…</span>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-3.5 whitespace-nowrap">Khách Hẹn Xem</th>
                  <th className="py-3.5 px-3.5">Phòng Trọ</th>
                  <th className="py-3.5 px-3.5 whitespace-nowrap">Thời Gian Hẹn</th>
                  <th className="py-3.5 px-3.5 whitespace-nowrap">Cọc &amp; Phí Sàn</th>
                  <th className="py-3.5 px-3.5 whitespace-nowrap">Trạng Thái</th>
                  <th className="py-3.5 px-3.5 text-right whitespace-nowrap">Hành Động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Không tìm thấy lịch hẹn nào theo tiêu chí lọc.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const canDecide =
                      item.trangThai === 'XAC_NHAN' &&
                      (item.daNhanLaiCoc === true || (item.coc ?? 0) === 0) &&
                      (item.chuTroDongY === null || item.chuTroDongY === undefined);

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedDetail(item)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div>
                            <span className="font-bold text-slate-800 text-xs block group-hover:text-teal-700 transition-colors">
                              {item.khachHangTen}
                            </span>
                            <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                              <Phone className="w-3 h-3 text-teal-600" />
                              {formatPhoneNumber(item.sdt)}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={
                                item.hinhAnh ||
                                'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=100'
                              }
                              alt={item.phongTen}
                              className="w-10 h-10 rounded-xl object-cover shrink-0 ring-1 ring-slate-100 bg-slate-100"
                            />
                            <div className="min-w-0 max-w-[210px]">
                              <span className="font-bold text-slate-800 block truncate">
                                {item.phongTen}
                              </span>
                              <span className="text-[10px] text-slate-400 block truncate">
                                {item.diaChiPhong || `#${item.maPhongTro || ''}`}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-teal-600" />
                              {item.thoiGian}
                            </span>
                            <span className="text-[11px] text-slate-500 block font-medium">
                              {item.ngayHen}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-black text-teal-700 text-sm block">
                            {formatVND(item.coc)}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium block">
                            Phí hoa hồng: {formatVND(item.phiThu)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={
                              item.trangThai === 'CHO_XAC_NHAN'
                                ? 'warning'
                                : item.trangThai === 'XAC_NHAN'
                                  ? 'accent'
                                  : item.trangThai === 'HOAN_THANH'
                                    ? 'success'
                                    : 'danger'
                            }
                          >
                            <Chip.Label>
                              {item.trangThai === 'CHO_XAC_NHAN'
                                ? 'Chờ duyệt lịch'
                                : item.trangThai === 'XAC_NHAN'
                                  ? 'Đã xác nhận'
                                  : item.trangThai === 'HOAN_THANH'
                                    ? 'Thuê thành công'
                                    : 'Đã hủy'}
                            </Chip.Label>
                          </Chip>
                        </td>

                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.trangThai === 'CHO_XAC_NHAN' && (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedCancel(item)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              >
                                Từ chối
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedApprove(item)}
                                disabled={(item.coc ?? 0) > 0 && item.daNopCoc !== true}
                                title={(item.coc ?? 0) > 0 && item.daNopCoc !== true ? 'Khách chưa nộp cọc' : 'Xác nhận lịch xem'}
                                className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                              >
                                Duyệt lịch
                              </button>
                            </div>
                          )}

                          {item.trangThai === 'XAC_NHAN' && !item.daNhanLaiCoc && (() => {
                            const isNoShowEligible = item.rawNgayHen
                              ? new Date().getTime() >= new Date(item.rawNgayHen).getTime() + 30 * 60 * 1000
                              : false;
                            return (
                              <div className="flex flex-col items-end gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 text-right">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  {isNoShowEligible
                                    ? 'Quá 30p - Khách chưa xác nhận'
                                    : 'Chờ khách xác nhận nhận lại cọc'}
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setChatTarget(item);
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    <span>Nhắn tin</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCancel(item)}
                                    className="px-2.5 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer transition-colors"
                                  >
                                    Hủy lịch
                                  </button>
                                  {isNoShowEligible ? (
                                    <button
                                      type="button"
                                      disabled={noShowMutation.isPending}
                                      onClick={() => setSelectedNoShowTarget(item)}
                                      className="px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                                    >
                                      <AlertCircle className="w-3 h-3 text-rose-600" />
                                      <span>Báo khách vắng mặt</span>
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        disabled
                                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 bg-slate-100 rounded-lg cursor-not-allowed opacity-70"
                                      >
                                        Từ chối cho thuê
                                      </button>
                                      <button
                                        type="button"
                                        disabled
                                        className="px-2.5 py-1 text-[11px] font-bold text-slate-400 bg-slate-100 rounded-lg cursor-not-allowed opacity-70 flex items-center gap-1"
                                      >
                                        <Handshake className="w-3 h-3" />
                                        <span>Đồng ý cho thuê</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {item.trangThai === 'XAC_NHAN' &&
                            (item.daNhanLaiCoc === true || (item.coc ?? 0) === 0) &&
                            canDecide && (
                              <div className="flex flex-col items-end gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  Khách hàng đã nhận lại cọc
                                </span>
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={decisionMutation.isPending}
                                    onClick={() => setDecisionDeclineTarget(item)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    Từ chối cho thuê
                                  </button>
                                  <button
                                    type="button"
                                    disabled={decisionMutation.isPending}
                                    onClick={() => setDecisionAgreeTarget(item)}
                                    className="px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Handshake className="w-3.5 h-3.5" />
                                    <span>Đồng ý cho thuê</span>
                                  </button>
                                </div>
                              </div>
                            )}

                          {item.trangThai === 'XAC_NHAN' &&
                            (item.daNhanLaiCoc === true || (item.coc ?? 0) === 0) &&
                            !canDecide && (
                              <div className="flex flex-col items-end gap-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  Khách hàng đã nhận lại cọc
                                </span>
                                <div className="flex items-center justify-end gap-2">
                                  {item.chuTroDongY === true ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Đã đồng ý · Chờ khách xác nhận
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                      <XCircle className="w-3 h-3" />
                                      Đã từ chối cho thuê
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                          {item.trangThai === 'HOAN_THANH' && (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[11px] text-emerald-600 font-semibold">
                                Thực nhận: {formatVND(Math.max(0, (item.coc ?? 0) - (item.phiThu ?? 0)))}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setChatTarget(item);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1"
                                title="Nhắn tin với khách"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>Nhắn tin</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedDetail(item)}
                                className="p-1 text-slate-400 hover:text-teal-600 cursor-pointer"
                                title="Xem chi tiết"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {item.trangThai === 'HUY' && (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[11px] text-slate-400 truncate max-w-[200px]" title={item.lyDoHuy || 'Đã hủy'}>
                                {item.lyDoHuy || 'Đã hủy'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedDetail(item)}
                                className="p-1 text-slate-400 hover:text-teal-600 cursor-pointer"
                                title="Xem chi tiết"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </Card.Content>
      </Card>

      {totalAppointments > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          <span className="font-medium">
            Hiển thị {filtered.length} / {totalAppointments} lịch hẹn (Trang {page + 1} / {totalPages})
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || isFetching}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trang trước
              </button>
              <span className="px-2 font-semibold text-slate-600">
                {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => (p + 1 < totalPages ? p + 1 : p))}
                disabled={page + 1 >= totalPages || isFetching}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      <AppointmentDetailModal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        appointment={appointments.find((item) => item.id === selectedDetail?.id) ?? selectedDetail}
        onApprove={(id) => {
          const app = appointments.find((a) => a.id === id);
          if (app) setSelectedApprove(app);
        }}
        onCancel={(id) => {
          const app = appointments.find((a) => a.id === id);
          if (app) setSelectedCancel(app);
        }}
      />

      {/* Approve Modal */}
      <ApproveAppointmentModal
        isOpen={Boolean(selectedApprove)}
        onClose={() => setSelectedApprove(null)}
        onConfirm={() => {
          if (selectedApprove) approveMutation.mutate(selectedApprove.id);
        }}
        appointment={selectedApprove}
        loading={approveMutation.isPending}
      />

      {/* Cancel Modal */}
      <CancelAppointmentModal
        isOpen={Boolean(selectedCancel)}
        onClose={() => setSelectedCancel(null)}
        onConfirm={(reason) => {
          if (selectedCancel) {
            cancelMutation.mutate({ id: selectedCancel.id, reason });
          }
        }}
        appointment={selectedCancel}
        loading={cancelMutation.isPending}
      />

      {/* Confirm Agree Decision Modal */}
      <Modal
        isOpen={Boolean(decisionAgreeTarget)}
        onClose={() => setDecisionAgreeTarget(null)}
        title="Xác nhận đồng ý cho thuê phòng"
        subtitle="Đối soát tiền cọc thế chân & phí hoa hồng môi giới theo Swimlane 2.3"
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDecisionAgreeTarget(null)}
              disabled={decisionMutation.isPending}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            >
              Quay lại
            </button>
            <button
              type="button"
              disabled={decisionMutation.isPending}
              onClick={() => {
                if (decisionAgreeTarget) {
                  decisionMutation.mutate({ id: decisionAgreeTarget.id, agreed: true });
                }
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Handshake className="w-4 h-4" />
              <span>{decisionMutation.isPending ? 'Đang xử lý…' : 'Xác nhận cho thuê'}</span>
            </button>
          </>
        }
      >
        {decisionAgreeTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Bạn đang xác nhận <strong className="text-slate-900">Đồng ý cho thuê</strong> phòng{' '}
              <strong>{decisionAgreeTarget.phongTen}</strong> cho khách hàng{' '}
              <strong>{decisionAgreeTarget.khachHangTen}</strong>.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Cọc giữ chân thế chân tại Sàn:</span>
                <span className="font-bold text-slate-800">{formatVND(agreeCoc)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phí hoa hồng môi giới (khi cả 2 bên đồng ý):</span>
                <span className="font-bold text-amber-700">-{formatVND(agreePhi)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-bold text-slate-700">Thực nhận về Ví Chủ trọ:</span>
                <span className="font-black text-emerald-700 text-sm">{formatVND(agreeNet)}</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-100 text-[11px] text-teal-800">
              Lưu ý: Nếu Khách hàng chọn Không thuê, Sàn sẽ thu phí hoa hồng = 0 ₫ và hoàn trả đủ 100% ({formatVND(agreeCoc)}) vào ví của bạn.
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Decline Decision Modal */}
      <DeclineReasonModal
        isOpen={Boolean(decisionDeclineTarget)}
        isLoading={decisionMutation.isPending}
        title="Từ chối cho thuê phòng?"
        description={`Hệ thống sẽ ghi nhận quyết định không cho thuê, thu phí hoa hồng = 0 ₫ và hoàn trả đủ 100% tiền cọc thế chân (${formatVND(declineCoc)}) vào ví của bạn.`}
        confirmButtonText="Xác nhận từ chối cho thuê"
        onClose={() => setDecisionDeclineTarget(null)}
        onConfirm={(reason) => {
          if (decisionDeclineTarget) {
            decisionMutation.mutate({
              id: decisionDeclineTarget.id,
              agreed: false,
              reason,
            });
          }
        }}
      />

      {/* Modal Báo cáo No-show */}
      <Modal
        isOpen={Boolean(selectedNoShowTarget)}
        onClose={() => setSelectedNoShowTarget(null)}
        title="Báo cáo khách không đến?"
        subtitle={
          selectedNoShowTarget
            ? `Lịch hẹn #${selectedNoShowTarget.id} - ${selectedNoShowTarget.phongTen}`
            : undefined
        }
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              disabled={noShowMutation.isPending}
              onClick={() => setSelectedNoShowTarget(null)}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              disabled={noShowMutation.isPending}
              onClick={() => {
                if (selectedNoShowTarget) {
                  noShowMutation.mutate(selectedNoShowTarget.id);
                }
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {noShowMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              <span>Xác nhận báo khách vắng mặt</span>
            </button>
          </div>
        }
      >
        {selectedNoShowTarget && (
          <div className="space-y-3 text-xs text-slate-600">
            <p>
              Bạn xác nhận khách hàng <strong>{selectedNoShowTarget.khachHangTen}</strong> đã không đến điểm hẹn xem phòng sau giờ hẹn quá 30 phút?
            </p>
            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-800 space-y-1.5 text-xs">
              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Quy trình đối soát cọc giữ chân:</span>
              </div>
              <p>
                Tiền cọc giữ chân{' '}
                <strong className="text-amber-950 font-black">
                  {formatVND(selectedNoShowTarget.coc)}
                </strong>{' '}
                sẽ được Sàn tạm giữ đối soát trong vòng 24 giờ.
              </p>
              <p className="text-[11px] text-amber-700">
                Sau 24 giờ nếu khách hàng không khiếu nại (hoặc khiếu nại không hợp lệ), tiền bồi thường sẽ được giải ngân vào Ví Chủ trọ của bạn.
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ChatDrawer
        open={Boolean(chatTarget)}
        channelType="BOOKING"
        contextId={chatTarget?.id || ''}
        onClose={() => setChatTarget(null)}
        fallbackTitle={chatTarget?.phongTen}
      />
    </div>
  );
};
