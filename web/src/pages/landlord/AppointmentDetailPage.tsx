import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@heroui/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Handshake,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  User,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DeclineReasonModal } from '@/components/booking/DeclineReasonModal';
import { ChatDrawer } from '@/components/chat/ChatDrawer';
import { Modal } from '@/components/common/Modal';
import { ApproveAppointmentModal } from '@/components/landlord/ApproveAppointmentModal';
import { CancelAppointmentModal } from '@/components/landlord/CancelAppointmentModal';
import { landlordService } from '@/services/landlord.service';
import type { TrangThaiDatLich } from '@/types/booking.types';
import { formatPhoneNumber, formatVND } from '@/utils/formatters';

const renderStatusPill = (status: TrangThaiDatLich) => {
  switch (status) {
    case 'CHO_XAC_NHAN':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
          <Clock className="w-3.5 h-3.5" />
          Chờ xác nhận
        </span>
      );
    case 'XAC_NHAN':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã xác nhận
        </span>
      );
    case 'HOAN_THANH':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Thuê thành công
        </span>
      );
    case 'HUY':
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
          <XCircle className="w-3.5 h-3.5" />
          Đã hủy
        </span>
      );
  }
};

const renderDecisionText = (val: boolean | null | undefined, yesText: string, noText: string) => {
  if (val === true) return <span className="font-semibold text-emerald-700">✓ {yesText}</span>;
  if (val === false) return <span className="font-semibold text-rose-600">✗ {noText}</span>;
  return <span className="font-semibold text-amber-600">Chờ xác nhận</span>;
};

export const LandlordAppointmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [chatOpen, setChatOpen] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showAgreeModal, setShowAgreeModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [showNoShowModal, setShowNoShowModal] = useState(false);

  const {
    data: appointments = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['landlord', 'appointments'],
    queryFn: landlordService.getAppointments,
    enabled: Boolean(id),
  });

  const appointment = appointments.find((item) => item.id === id);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'appointments'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'appointments-paged'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'wallet'] });
    void queryClient.invalidateQueries({ queryKey: ['landlord', 'dashboard-stats'] });
  };

  const approveMutation = useMutation({
    mutationFn: () => landlordService.approveAppointment(id!),
    onSuccess: () => {
      toast.success('Đã xác nhận lịch hẹn xem phòng!');
      setShowApproveModal(false);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi xác nhận lịch hẹn'),
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => landlordService.cancelAppointment(id!, reason),
    onSuccess: () => {
      toast.success('Đã hủy lịch hẹn!');
      setShowCancelModal(false);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi hủy lịch hẹn'),
  });

  const decisionMutation = useMutation({
    mutationFn: ({ dongY, liDoTuChoi }: { dongY: boolean; liDoTuChoi?: string }) =>
      landlordService.submitDecision(id!, dongY, liDoTuChoi),
    onSuccess: (updated) => {
      if (updated.trangThai === 'HOAN_THANH') {
        toast.success('Chốt thuê thành công! Tiền đã được giải ngân vào ví của bạn.');
      } else if (updated.trangThai === 'HUY') {
        toast.info('Đã ghi nhận không cho thuê và hoàn cọc thế chân vào ví.');
      } else {
        toast.success('Đã ghi nhận quyết định đồng ý cho thuê. Đang chờ khách xác nhận.');
      }
      setShowAgreeModal(false);
      setShowDeclineModal(false);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi gửi quyết định thuê'),
  });

  const noShowMutation = useMutation({
    mutationFn: () => landlordService.reportNoShow(id!),
    onSuccess: () => {
      toast.success(
        'Đã ghi nhận báo cáo khách vắng mặt. Sàn đang tạm giữ cọc đối soát 24h trước khi giải ngân vào ví của bạn.',
      );
      setShowNoShowModal(false);
      invalidateAll();
    },
    onError: (err: Error) => toast.error(err.message || 'Lỗi báo cáo khách vắng mặt'),
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
        <p className="text-sm">Đang tải chi tiết lịch hẹn…</p>
      </div>
    );
  }

  if (isError || !appointment) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <Card className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">Không tìm thấy thông tin lịch hẹn.</p>
          <button
            type="button"
            onClick={() => navigate('/landlord/appointments')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách lịch hẹn</span>
          </button>
        </Card>
      </div>
    );
  }

  const cocAmount = appointment.coc ?? 0;
  const phiThuAmount = appointment.phiThu ?? 0;
  const thucNhan = Math.max(0, cocAmount - phiThuAmount);
  const canReportNoShow =
    appointment.trangThai === 'XAC_NHAN' &&
    !appointment.daNhanLaiCoc &&
    appointment.ngayHen &&
    new Date().getTime() >= new Date(`${appointment.ngayHen}T${appointment.thoiGian}:00`).getTime() + 30 * 60 * 1000;

  return (
    <div className="max-w-5xl w-full mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/landlord/appointments')}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="Quay lại danh sách lịch hẹn"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                Lịch hẹn #{appointment.id}
              </h1>
              {renderStatusPill(appointment.trangThai)}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hẹn xem lúc{' '}
              <strong className="text-slate-800 tabular-nums">
                {appointment.thoiGian} · {appointment.ngayHen}
              </strong>
            </p>
          </div>
        </div>

        {(appointment.trangThai === 'XAC_NHAN' || appointment.trangThai === 'HOAN_THANH') && (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 px-3.5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Nhắn tin với khách</span>
          </button>
        )}
      </div>

      <ChatDrawer
        open={chatOpen}
        channelType="BOOKING"
        contextId={appointment.id}
        onClose={() => setChatOpen(false)}
        fallbackTitle={appointment.phongTen}
      />

      {/* Hero summary */}
      <Card className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0 flex-1">
            <Link
              to={`/landlord/rooms/${appointment.maPhongTro}`}
              className="text-base font-bold text-slate-900 hover:text-teal-700 block transition-colors"
            >
              {appointment.phongTen}
            </Link>
            <p className="text-xs text-slate-500 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{appointment.diaChiPhong || 'Đang cập nhật địa chỉ'}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <User className="w-3.5 h-3.5 text-teal-700" />
                {appointment.khachHangTen}
              </span>
              <a
                href={`tel:${appointment.sdt}`}
                className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                {formatPhoneNumber(appointment.sdt)}
              </a>
              {appointment.emailKhachHang && (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Mail className="w-3.5 h-3.5" />
                  {appointment.emailKhachHang}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:min-w-[300px] pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-5">
            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/70">
              <p className="text-[11px] font-medium text-slate-500">Cọc giữ chân</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums whitespace-nowrap">
                {formatVND(cocAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-teal-50/70 px-3.5 py-2.5 border border-teal-200/70">
              <p className="text-[11px] font-medium text-teal-800">Thực nhận nếu chốt</p>
              <p className="text-sm font-bold text-teal-900 mt-0.5 tabular-nums whitespace-nowrap">
                {formatVND(thucNhan)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <Card className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
            <h2 className="text-[15px] font-semibold text-slate-900 pb-2.5 border-b border-slate-100">
              Chi tiết cọc &amp; đối soát
            </h2>

            <div className="p-3.5 bg-teal-50/50 rounded-xl border border-teal-100 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-teal-900">
                  <CircleDollarSign className="w-4 h-4 text-teal-700" />
                  Cọc giữ chân lịch xem:
                </span>
                <span className="font-bold text-teal-900 tabular-nums whitespace-nowrap">
                  {formatVND(cocAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-slate-600 pt-1.5 border-t border-teal-100/80">
                <span>Phí hoa hồng sàn (nếu chốt thuê):</span>
                <span className="font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                  {formatVND(phiThuAmount)}
                </span>
              </div>
              {appointment.trangThai !== 'HUY' && (
                <div className="flex items-center justify-between gap-3 text-slate-600">
                  <span>Hoàn cọc trực tiếp cho khách:</span>
                  {appointment.daNhanLaiCoc ? (
                    <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Khách đã nhận lại cọc
                    </span>
                  ) : (
                    <span className="font-semibold text-amber-700">
                      Chờ khách xác nhận đã nhận cọc
                    </span>
                  )}
                </div>
              )}
            </div>

            {(appointment.trangThai !== 'HUY' ||
              appointment.khachHangDongY !== null ||
              appointment.chuTroDongY !== null) && (
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1.5 text-xs">
                <span className="font-semibold text-slate-800 block mb-1">
                  Quyết định độc lập hai bên:
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Khách hàng:</span>
                  {renderDecisionText(appointment.khachHangDongY, 'Đồng ý thuê', 'Không thuê')}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Chủ trọ:</span>
                  {renderDecisionText(appointment.chuTroDongY, 'Đồng ý cho thuê', 'Từ chối cho thuê')}
                </div>
              </div>
            )}

            <div className="text-xs space-y-2 text-slate-600">
              <div className="flex items-center justify-between">
                <span>Ngày xem phòng:</span>
                <span className="font-semibold text-slate-800 inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-teal-700" />
                  {appointment.ngayHen} · {appointment.thoiGian}
                </span>
              </div>
            </div>

            {appointment.ghiChu && (
              <div className="text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                <span className="font-semibold text-slate-800 block mb-1">Ghi chú của khách:</span>
                <p className="text-slate-600 leading-relaxed">{appointment.ghiChu}</p>
              </div>
            )}
          </Card>
        </div>

        {/* Sticky action box */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <Card className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
            <h2 className="text-[15px] font-semibold text-slate-900 pb-2.5 border-b border-slate-100">
              Việc cần làm tiếp theo
            </h2>

            {appointment.trangThai === 'CHO_XAC_NHAN' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Khách đã gửi yêu cầu xem phòng. Vui lòng duyệt sớm để tránh quá hạn phản hồi (bị trừ điểm uy tín).
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowApproveModal(true)}
                    className="py-2.5 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    Duyệt lịch hẹn
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(true)}
                    className="py-2.5 px-4 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            )}

            {appointment.trangThai === 'XAC_NHAN' && !appointment.daNhanLaiCoc && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Đến giờ hẹn, hãy dẫn khách xem phòng và hoàn trả trực tiếp{' '}
                  <strong className="text-slate-900 tabular-nums">{formatVND(cocAmount)}</strong>{' '}
                  cho khách để khách bấm xác nhận trên ứng dụng.
                </p>
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                  {canReportNoShow && (
                    <button
                      type="button"
                      onClick={() => setShowNoShowModal(true)}
                      className="flex-1 py-2 px-3 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Báo khách vắng mặt</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(true)}
                    className="flex-1 py-2 px-3 text-xs font-semibold text-slate-600 hover:text-rose-700 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Hủy lịch
                  </button>
                </div>
              </div>
            )}

            {appointment.trangThai === 'XAC_NHAN' &&
              appointment.daNhanLaiCoc &&
              appointment.chuTroDongY === null && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Khách đã xác nhận nhận lại cọc. Vui lòng chọn quyết định cho thuê sau buổi xem phòng:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAgreeModal(true)}
                      className="py-2.5 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer shadow-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      <span>Xác nhận thuê</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeclineModal(true)}
                      className="py-2.5 px-4 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                    >
                      Không cho thuê
                    </button>
                  </div>
                </div>
              )}

            {appointment.trangThai === 'XAC_NHAN' &&
              appointment.daNhanLaiCoc &&
              appointment.chuTroDongY === true && (
                <p className="text-xs text-teal-800 bg-teal-50 p-3.5 rounded-xl border border-teal-200 font-medium leading-relaxed">
                  ✓ Bạn đã đồng ý cho thuê. Đang chờ khách xác nhận để hoàn tất và giải ngân vào ví.
                </p>
              )}

            {appointment.trangThai === 'HOAN_THANH' && (
              <div className="space-y-3">
                <p className="text-xs text-emerald-800 bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 font-medium leading-relaxed">
                  ✓ Giao dịch chốt thuê thành công! Đã giải ngân{' '}
                  <strong className="tabular-nums">{formatVND(thucNhan)}</strong> vào ví của bạn.
                </p>
                <Link
                  to="/landlord/wallet"
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors text-center block shadow-xs"
                >
                  Xem ví &amp; lịch sử giao dịch
                </Link>
              </div>
            )}

            {appointment.trangThai === 'HUY' && (
              <div className="space-y-3">
                {appointment.lyDoHuy && (
                  <div className="text-xs bg-rose-50 p-3.5 rounded-xl border border-rose-100 text-rose-700">
                    <span className="font-semibold block mb-1">Lý do hủy / từ chối:</span>
                    <p className="leading-relaxed">{appointment.lyDoHuy}</p>
                  </div>
                )}
                <Link
                  to="/landlord/appointments"
                  className="w-full py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-center block"
                >
                  Quay lại danh sách lịch hẹn
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Modals */}
      <ApproveAppointmentModal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        onConfirm={() => approveMutation.mutate()}
        loading={approveMutation.isPending}
        appointment={appointment}
      />

      <CancelAppointmentModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={(reason) => cancelMutation.mutate(reason)}
        loading={cancelMutation.isPending}
        appointment={appointment}
      />

      <Modal
        isOpen={showAgreeModal}
        onClose={() => setShowAgreeModal(false)}
        title="Xác nhận đồng ý cho thuê?"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAgreeModal(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={decisionMutation.isPending}
              onClick={() => decisionMutation.mutate({ dongY: true })}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
            >
              {decisionMutation.isPending ? 'Đang gửi…' : 'Xác nhận cho thuê'}
            </button>
          </div>
        }
      >
        <p className="text-xs text-slate-600 leading-relaxed">
          Khi cả bạn và khách cùng đồng ý thuê, sàn sẽ thu hoa hồng{' '}
          <strong className="tabular-nums">{formatVND(phiThuAmount)}</strong> và giải ngân{' '}
          <strong className="tabular-nums">{formatVND(thucNhan)}</strong> vào ví của bạn.
        </p>
      </Modal>

      <DeclineReasonModal
        isOpen={showDeclineModal}
        isLoading={decisionMutation.isPending}
        title="Xác nhận không cho thuê?"
        description="Vui lòng nhập lý do từ chối cho thuê:"
        confirmButtonText="Xác nhận không cho thuê"
        onClose={() => setShowDeclineModal(false)}
        onConfirm={(reason) => decisionMutation.mutate({ dongY: false, liDoTuChoi: reason })}
      />

      <Modal
        isOpen={showNoShowModal}
        onClose={() => setShowNoShowModal(false)}
        title="Báo cáo khách không đến?"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNoShowModal(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={noShowMutation.isPending}
              onClick={() => noShowMutation.mutate()}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
            >
              {noShowMutation.isPending ? 'Đang gửi…' : 'Xác nhận báo vắng mặt'}
            </button>
          </div>
        }
      >
        <p className="text-xs text-slate-600 leading-relaxed">
          Lịch hẹn sẽ hủy và sàn tạm giữ tiền cọc đối soát 24h trước khi giải ngân vào ví của bạn.
        </p>
      </Modal>
    </div>
  );
};
