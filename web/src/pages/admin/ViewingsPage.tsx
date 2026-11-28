import React, { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Card, Chip, Spinner } from '@heroui/react';
import { Eye, Clock, MapPin, CalendarCheck, Search, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Modal } from '@/components/common/Modal';
import { StatusTabBar } from '@/components/common/StatusTabBar';
import { formatVND, formatDateTime } from '@/utils/formatters';
import type { AdminAppointmentItem } from '@/types/admin.types';
import type { TrangThaiDatLich } from '@/types/booking.types';

export const ViewingsPage: React.FC = () => {
  const [selectedViewing, setSelectedViewing] = useState<AdminAppointmentItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | TrangThaiDatLich>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [submittedKeyword, setSubmittedKeyword] = useState('');
  const [page, setPage] = useState(0);

  const {
    data: appointmentsPage,
    isLoading,
  } = useQuery({
    queryKey: ['admin', 'monitored-viewings-paged', submittedKeyword, statusFilter, page],
    queryFn: () =>
      adminService.getMonitoredViewingsPaged({
        keyword: submittedKeyword,
        trangThai: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        size: 20,
      }),
    placeholderData: keepPreviousData,
  });

  const appointments = appointmentsPage?.content ?? [];
  const totalPages = Math.max(1, appointmentsPage?.totalPages ?? 1);
  const totalElements = appointmentsPage?.totalElements ?? 0;

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed.length > 0 && trimmed.length < 3) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (trimmed !== submittedKeyword) {
        setPage(0);
        setSubmittedKeyword(trimmed);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, submittedKeyword]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed.length > 0 && trimmed.length < 3) {
      toast.info('Vui lòng nhập ít nhất 3 ký tự để tìm kiếm');
      return;
    }
    setPage(0);
    setSubmittedKeyword(trimmed);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setPage(0);
    setSubmittedKeyword('');
  };

  const filtered = appointments.filter((a) => {
    if (statusFilter !== 'ALL' && a.trangThai !== statusFilter) return false;
    return true;
  });

  const renderStatusChip = (status: TrangThaiDatLich) => {
    switch (status) {
      case 'CHO_XAC_NHAN':
        return (
          <Chip size="sm" variant="soft" color="warning" className="font-bold whitespace-nowrap">
            Chờ xác nhận
          </Chip>
        );
      case 'XAC_NHAN':
        return (
          <Chip size="sm" variant="soft" color="accent" className="font-bold whitespace-nowrap">
            Đã xác nhận hẹn
          </Chip>
        );
      case 'HOAN_THANH':
        return (
          <Chip size="sm" variant="soft" color="success" className="font-bold whitespace-nowrap">
            Hoàn tất xem &amp; thuê
          </Chip>
        );
      case 'HUY':
        return (
          <Chip size="sm" variant="soft" color="danger" className="font-bold whitespace-nowrap">
            Đã hủy
          </Chip>
        );
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabBar
        ariaLabel="Lọc lịch xem phòng theo trạng thái"
        activeKey={statusFilter}
        onChange={(next) => {
          setPage(0);
          setStatusFilter(next);
        }}
        tabs={[
          { key: 'ALL', label: 'Tất cả', count: statusFilter === 'ALL' ? totalElements : undefined, icon: CalendarCheck },
          { key: 'CHO_XAC_NHAN', label: 'Chờ xác nhận', count: statusFilter === 'CHO_XAC_NHAN' ? totalElements : undefined, icon: Clock },
          { key: 'XAC_NHAN', label: 'Đã xác nhận', count: statusFilter === 'XAC_NHAN' ? totalElements : undefined, icon: CheckCircle2 },
          { key: 'HOAN_THANH', label: 'Đã thuê', count: statusFilter === 'HOAN_THANH' ? totalElements : undefined, icon: ShieldCheck },
          { key: 'HUY', label: 'Đã hủy', count: statusFilter === 'HUY' ? totalElements : undefined, icon: XCircle },
        ]}
      />

      {/* Main Table Card */}
      <Card className="bg-surface rounded-xl border border-border overflow-hidden p-0">
        <Card.Header className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 w-full sm:max-w-lg">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Nhập mã hẹn, mã phòng, mã người dùng hoặc SĐT (tối thiểu 3 ký tự)…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface-subtle border border-border text-xs text-text placeholder:text-text-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-surface focus:border-accent"
              />
              {searchInput.trim().length > 0 && searchInput.trim().length < 3 && (
                <p className="mt-1 text-[11px] text-amber-600">Nhập ít nhất 3 ký tự để tìm kiếm</p>
              )}
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Tìm kiếm
            </button>
            {(searchInput || submittedKeyword.trim().length > 0) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3 py-2 rounded-lg border border-border bg-surface text-xs font-medium text-text-secondary hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              >
                Xóa
              </button>
            )}
          </form>
          <span className="text-xs text-text-muted shrink-0 tabular-nums">
            Hiển thị <strong className="text-text">{filtered.length}</strong> / {totalElements} lịch xem
          </span>
        </Card.Header>
        <Card.Content className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-border text-[11px] font-medium text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Mã lịch hẹn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Phòng trọ</th>
                  <th className="py-3 px-4 whitespace-nowrap">Khách thuê</th>
                  <th className="py-3 px-4 whitespace-nowrap">Chủ trọ</th>
                  <th className="py-3 px-4 whitespace-nowrap">Thời gian hẹn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cọc giữ chân</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Spinner size="md" className="mx-auto mb-2" />
                      <div className="mt-2">Đang tra cứu lịch hẹn xem phòng…</div>
                    </td>
                  </tr>
                ) : filtered.length > 0 ? (
                  filtered.map((item) => (
                    <tr key={item.maDatLich} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">
                        {item.maDatLich}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-slate-800 truncate">{item.tenPhongTro}</div>
                        {item.maPhongTro && (
                          <div className="text-[10px] font-mono text-slate-400">{item.maPhongTro}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{item.tenKhachHang}</div>
                        <div className="text-[10px] text-slate-400">
                          {item.maKhachHang ? `${item.maKhachHang} • ` : ''}
                          {item.sdtKhachHang}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{item.tenChuTro}</div>
                        <div className="text-[10px] text-slate-400">
                          {item.maChuTro ? `${item.maChuTro} • ` : ''}
                          {item.sdtChuTro}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {formatDateTime(item.ngayHen)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900">{formatVND(item.tienCoc)}</span>
                        {item.phiThu !== undefined && (
                          <span className="block text-[10px] text-blue-600">
                            Hoa hồng: {formatVND(item.phiThu)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">{renderStatusChip(item.trangThai)}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedViewing(item)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <CalendarCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      {submittedKeyword
                        ? `Không tìm thấy phiếu đặt lịch nào khớp với "${submittedKeyword}".`
                        : 'Chưa có phiếu đặt lịch nào.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
        </Card.Content>
      </Card>

      <div className="flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-700">
        <span>
          Trang <strong>{page + 1}</strong> / {totalPages} · Tổng {totalElements} lịch xem (20 dòng/trang)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
          >
            Trước
          </button>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
          >
            Sau
          </button>
        </div>
      </div>

      {/* MODAL CHI TIẾT LỊCH XEM */}
      <Modal
        isOpen={!!selectedViewing}
        onClose={() => setSelectedViewing(null)}
        title={selectedViewing ? selectedViewing.tenPhongTro : 'Chi tiết lịch xem'}
        subtitle={
          selectedViewing
            ? `Phiếu lịch hẹn #${selectedViewing.maDatLich}${selectedViewing.maPhongTro ? ` • Phòng ${selectedViewing.maPhongTro}` : ''}`
            : undefined
        }
        maxWidth="lg"
        footer={
          <button
            type="button"
            onClick={() => setSelectedViewing(null)}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Đóng
          </button>
        }
      >
        {selectedViewing && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                <span>{selectedViewing.diaChiPhong}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                  <span>
                    Thời gian xem: <strong>{formatDateTime(selectedViewing.ngayHen)}</strong>
                  </span>
                </div>
                {renderStatusChip(selectedViewing.trangThai)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                <span className="text-[10px] text-blue-600 font-bold block mb-1">
                  Khách thuê hẹn xem
                </span>
                <div className="font-bold text-slate-900">{selectedViewing.tenKhachHang}</div>
                {selectedViewing.maKhachHang && (
                  <div className="text-[11px] font-mono text-slate-500">{selectedViewing.maKhachHang}</div>
                )}
                <div className="text-slate-500">{selectedViewing.sdtKhachHang}</div>
              </div>

              <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                <span className="text-[10px] text-blue-600 font-bold block mb-1">
                  Chủ trọ dẫn xem
                </span>
                <div className="font-bold text-slate-900">{selectedViewing.tenChuTro}</div>
                {selectedViewing.maChuTro && (
                  <div className="text-[11px] font-mono text-slate-500">{selectedViewing.maChuTro}</div>
                )}
                <div className="text-slate-500">{selectedViewing.sdtChuTro}</div>
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1.5">
              <div className="flex justify-between font-bold text-emerald-950">
                <span>Tiền cọc giữ chân tạm giữ trên sàn:</span>
                <span>{formatVND(selectedViewing.tienCoc)}</span>
              </div>
              <div className="flex justify-between text-emerald-800 text-[11px]">
                <span>Phí hoa hồng trích thu khi thuê thành công:</span>
                <span>{formatVND(selectedViewing.phiThu)}</span>
              </div>
              <p className="text-[10px] text-emerald-700 pt-1.5 border-t border-emerald-200/60 leading-relaxed">
                Quy trình chuẩn: Chủ trọ trực tiếp trả 100% cọc cho khách tại buổi gặp. Sàn trích thu hoa hồng và hoàn phần còn lại vào ví Chủ trọ nếu cả 2 bên xác nhận thuê, hoặc hoàn đủ 100% cọc cho Chủ trọ nếu không thuê.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
