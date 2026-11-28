import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@heroui/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Edit,
  ExternalLink,
  Home,
  Loader2,
  MapPin,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { landlordService } from '@/services/landlord.service';
import type { TrangThaiDatLich } from '@/types/booking.types';
import type { TrangThaiPhongTro } from '@/types/landlord.types';
import { formatDate, formatVND } from '@/utils/formatters';

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80';

const renderRoomStatusBadge = (status: TrangThaiPhongTro) => {
  switch (status) {
    case 'DA_DUYET':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã duyệt
        </span>
      );
    case 'CHO_DUYET':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
          <Clock className="w-3.5 h-3.5" />
          Chờ duyệt
        </span>
      );
    case 'HOAN_THANH':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Đã cho thuê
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

const renderAppointmentBadge = (status: TrangThaiDatLich) => {
  switch (status) {
    case 'CHO_XAC_NHAN':
      return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Chờ xác nhận</span>;
    case 'XAC_NHAN':
      return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800">Đã xác nhận</span>;
    case 'HOAN_THANH':
      return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">Thuê thành công</span>;
    case 'HUY':
    default:
      return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700">Đã hủy</span>;
  }
};

export const LandlordRoomDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const {
    data: room,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['landlord', 'room', id],
    queryFn: () => landlordService.getRoomById(id!),
    enabled: Boolean(id),
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ['landlord', 'appointments'],
    queryFn: landlordService.getAppointments,
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
        <p className="text-sm">Đang tải thông tin phòng trọ…</p>
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <Card className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">Không tìm thấy thông tin phòng trọ.</p>
          <button
            type="button"
            onClick={() => navigate('/landlord/rooms')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách phòng</span>
          </button>
        </Card>
      </div>
    );
  }

  const images = room.danhSachAnh && room.danhSachAnh.length > 0 ? room.danhSachAnh : [room.hinhAnhUrl || DEFAULT_IMG];
  const currentImage = images[selectedImageIndex] || images[0];
  const roomAppointments = appointments.filter((a) => a.maPhongTro === room.maPhongTro);

  return (
    <div className="max-w-5xl w-full mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/landlord/rooms')}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="Quay lại danh sách phòng"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">
                {room.tenPhong}
              </h1>
              {renderRoomStatusBadge(room.trangThai)}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
              <span>Mã phòng: #{room.maPhongTro}</span>
              {room.thoiGianDang && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Đăng ngày {formatDate(room.thoiGianDang)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {room.trangThai === 'DA_DUYET' && (
            <Link
              to={`/room/${room.maPhongTro}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Xem trên sàn</span>
            </Link>
          )}
          <Link
            to={`/landlord/rooms/edit/${room.maPhongTro}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors shadow-xs"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Chỉnh sửa phòng</span>
          </Link>
        </div>
      </div>

      {/* Main 2-column detail */}
      <Card className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Images */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="w-full h-64 sm:h-72 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
              <img src={currentImage} alt={room.tenPhong} className="w-full h-full object-cover" />
            </div>
            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                      selectedImageIndex === idx
                        ? 'border-teal-700 ring-2 ring-teal-500/20'
                        : 'border-slate-200 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`Ảnh ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Specs & Address */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-teal-50/50 border border-teal-200/70 rounded-xl">
                <span className="text-[11px] font-medium text-teal-800 block">Giá thuê / tháng</span>
                <span className="text-base font-bold text-teal-800 block mt-0.5 whitespace-nowrap tabular-nums">
                  {formatVND(room.giaThue)}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 block">Cọc hợp đồng</span>
                <span className="text-base font-bold text-slate-800 block mt-0.5 whitespace-nowrap tabular-nums">
                  {formatVND(room.cocPhong ?? room.giaThue)}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 block">Diện tích</span>
                <span className="text-base font-bold text-slate-800 block mt-0.5 whitespace-nowrap tabular-nums">
                  {room.dienTich} m²
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 block">Số người tối đa</span>
                <span className="text-sm font-bold text-slate-800 flex items-center gap-1 mt-0.5 whitespace-nowrap tabular-nums">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  {room.soNguoi || 1} người
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 block">Giá điện</span>
                <span className="text-sm font-bold text-slate-800 block mt-0.5 whitespace-nowrap tabular-nums">
                  {room.giaDien && room.giaDien > 0 ? `${formatVND(room.giaDien)}/kWh` : 'Thỏa thuận'}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[11px] font-medium text-slate-500 block">Giá nước</span>
                <span className="text-sm font-bold text-slate-800 block mt-0.5 whitespace-nowrap tabular-nums">
                  {room.giaNuoc && room.giaNuoc.gia > 0
                    ? `${formatVND(room.giaNuoc.gia)}/${room.giaNuoc.theoNguoi ? 'người' : 'm³'}`
                    : 'Thỏa thuận'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl text-xs space-y-2.5">
              <div className="flex items-start gap-2.5 text-slate-700">
                <Home className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Loại hình phòng: </strong>
                  {room.loaiPhong || 'Phòng trọ'}
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">Địa chỉ: </strong>
                  {room.diaChi}
                </span>
              </div>
              {(room.kinhDo || room.viDo) && (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Compass className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>
                    Tọa độ ghim bản đồ:{' '}
                    <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {room.viDo}, {room.kinhDo}
                    </code>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-100">
          <div className="lg:col-span-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Tiện ích có sẵn</span>
            </h2>
            {room.dsTienIch && room.dsTienIch.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {room.dsTienIch.map((ti, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-medium rounded-lg inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3 text-teal-700" />
                    {ti}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Chưa cập nhật danh sách tiện ích.</p>
            )}
          </div>

          <div className="lg:col-span-7 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900">Mô tả &amp; Nội quy phòng</h2>
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {room.moTa || 'Chưa có thông tin mô tả chi tiết cho phòng trọ này.'}
            </div>
          </div>
        </div>
      </Card>

      {/* Lịch hẹn liên quan đến phòng này */}
      <Card className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
          <h2 className="text-[15px] font-semibold text-slate-900">
            Lịch hẹn xem phòng này ({roomAppointments.length})
          </h2>
          <Link
            to="/landlord/appointments"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Xem tất cả lịch hẹn
          </Link>
        </div>

        {roomAppointments.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Chưa có lịch hẹn xem phòng nào cho bài đăng này.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {roomAppointments.map((apt) => (
              <Link
                key={apt.id}
                to={`/landlord/appointments/${apt.id}`}
                className="py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{apt.khachHangTen}</span>
                    {renderAppointmentBadge(apt.trangThai)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mã #{apt.id} · Hẹn xem {apt.thoiGian} {apt.ngayHen}
                  </p>
                </div>
                <span className="text-xs font-semibold text-teal-700 shrink-0">
                  Xem chi tiết →
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
