import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@heroui/react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  Camera,
  Eye,
  Heart,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LandlordQueryError } from '@/components/landlord/LandlordQueryError';
import { InfoHint } from '@/components/common/InfoHint';
import { landlordService } from '@/services/landlord.service';
import type { LandlordRoomHealth } from '@/types/landlord.types';
import { formatVND } from '@/utils/formatters';

const HEALTH_BADGES: Record<LandlordRoomHealth, { label: string; className: string }> = {
  HUT_KHACH: { label: 'Hút khách', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  XEM_NHIEU_IT_COC: { label: 'Xem nhiều · Ít cọc', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  CTR_THAP: { label: 'Ít lượt bấm gợi ý', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  DA_THUE: { label: 'Đã cho thuê', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  CHO_DUYET: { label: 'Chờ duyệt', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  ON_DINH: { label: 'Ổn định', className: 'bg-teal-50 text-teal-700 border-teal-200' },
};

const PRIORITY_BADGES: Record<'CAO' | 'TRUNG_BINH' | 'GOI_Y', { label: string; className: string }> = {
  CAO: { label: 'Ưu tiên cao', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  TRUNG_BINH: { label: 'Nên tối ưu', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  GOI_Y: { label: 'Gợi ý', className: 'bg-teal-50 text-teal-700 border-teal-200' },
};

function getMaxDaysInMonth(month: number | null, year: number | null): number {
  if (month !== null && year !== null) {
    return new Date(year, month, 0).getDate();
  }
  if (month === 2) return 29;
  if (month !== null && [4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

function pad2(val: number): string {
  return String(val).padStart(2, '0');
}

function formatPeriodLabel(
  day: number | null,
  month: number | null,
  year: number | null,
  months: number,
): string {
  if (day !== null && month !== null && year !== null) {
    return `Ngày ${pad2(day)}/${pad2(month)}/${year}`;
  }
  if (day === null && month !== null && year !== null) {
    return `Tháng ${pad2(month)}/${year}`;
  }
  if (day === null && month === null && year !== null) {
    return `Năm ${year}`;
  }
  if (day !== null && month !== null && year === null) {
    return `Ngày ${pad2(day)}/${pad2(month)} (tất cả năm)`;
  }
  if (day !== null && month === null && year !== null) {
    return `Ngày ${pad2(day)} hàng tháng · Năm ${year}`;
  }
  if (day === null && month !== null && year === null) {
    return `Tháng ${pad2(month)} (tất cả năm)`;
  }
  if (day !== null && month === null && year === null) {
    return `Ngày ${pad2(day)} hàng tháng (tất cả năm)`;
  }
  return `${months} tháng gần nhất`;
}

const DEFAULT_MONTHS = 6;

export const StatisticsPage: React.FC = () => {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [healthFilter, setHealthFilter] = useState<string>('ALL');

  const hasDateFilter = selectedDay !== null || selectedMonth !== null || selectedYear !== null;

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['landlord', 'analytics', DEFAULT_MONTHS, selectedDay, selectedMonth, selectedYear],
    queryFn: () =>
      landlordService.getAnalytics(DEFAULT_MONTHS, {
        day: selectedDay,
        month: selectedMonth,
        year: selectedYear,
      }),
    placeholderData: (prev) => prev,
  });

  const maxDays = getMaxDaysInMonth(selectedMonth, selectedYear);
  const dayOptions = useMemo(() => Array.from({ length: maxDays }, (_, idx) => idx + 1), [maxDays]);
  const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, idx) => idx + 1), []);
  const yearOptions = useMemo(() => {
    const years = data?.cacNamCoDuLieu ?? [];
    const currentYear = new Date().getFullYear();
    return years.length > 0 ? years : [currentYear, currentYear - 1];
  }, [data?.cacNamCoDuLieu]);

  const handleDayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDay(e.target.value ? Number(e.target.value) : null);
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextMonth = e.target.value ? Number(e.target.value) : null;
    setSelectedMonth(nextMonth);
    const nextMax = getMaxDaysInMonth(nextMonth, selectedYear);
    if (selectedDay !== null && selectedDay > nextMax) {
      setSelectedDay(nextMax);
    }
  };

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextYear = e.target.value ? Number(e.target.value) : null;
    setSelectedYear(nextYear);
    const nextMax = getMaxDaysInMonth(selectedMonth, nextYear);
    if (selectedDay !== null && selectedDay > nextMax) {
      setSelectedDay(nextMax);
    }
  };

  const handleResetDateFilters = () => {
    setSelectedDay(null);
    setSelectedMonth(null);
    setSelectedYear(null);
  };

  const periodLabel = formatPeriodLabel(selectedDay, selectedMonth, selectedYear, DEFAULT_MONTHS);

  const filteredRooms = useMemo(() => {
    const list = data?.hieuQuaTungPhong ?? [];
    if (healthFilter === 'ALL') return list;
    return list.filter((r) => r.nhanSucKhoe === healthFilter);
  }, [data?.hieuQuaTungPhong, healthFilter]);

  const funnelSteps = useMemo(() => {
    const f = data?.pheuKhachHang;
    if (!f) return [];
    return [
      {
        label: 'Hiển thị gợi ý',
        count: f.luotHienThi,
        hint: 'Số lần phòng của bạn xuất hiện trong mục Gợi ý thông minh trên màn hình khách thuê.',
      },
      {
        label: 'Click từ gợi ý',
        count: f.luotClick,
        hint: 'Số lượt khách bấm mở phòng trực tiếp từ mục Gợi ý thông minh (dùng để tính tỷ lệ bấm gợi ý).',
      },
      {
        label: 'Xem chi tiết phòng',
        count: f.luotXem,
        hint: 'Tổng lượt mở trang chi tiết phòng của bạn (bao gồm cả từ Tìm kiếm, Bản đồ và Gợi ý, nên có thể lớn hơn bước 2).',
      },
      {
        label: 'Xem Tour 360°',
        count: f.luotXemTour360,
        hint: 'Số lượt khách mở không gian ảnh 360° của phòng trọ.',
      },
      {
        label: 'Lưu yêu thích',
        count: f.luotYeuThich,
        hint: 'Tổng số lượt khách bấm lưu phòng vào danh sách Yêu thích.',
      },
      {
        label: 'Đặt lịch xem',
        count: f.lichDatXem,
        hint: 'Tổng số phiếu hẹn xem phòng đã được khách tạo trong kỳ.',
      },
      {
        label: 'Chốt thuê thành công',
        count: f.chotThue,
        hint: 'Số giao dịch mà cả bạn và khách đều xác nhận thuê thành công (trạng thái Hoàn thành).',
      },
    ];
  }, [data?.pheuKhachHang]);

  const funnelMax = useMemo(
    () => Math.max(1, ...funnelSteps.map((s) => s.count)),
    [funnelSteps],
  );

  if (error) {
    return <LandlordQueryError error={error} onRetry={() => void refetch()} />;
  }

  if (isLoading && !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-12 rounded-2xl bg-slate-200/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  const summary = data?.tongQuan;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-surface px-4 py-3.5 rounded-[var(--radius-card)] border border-border shadow-[var(--shadow-card)]">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold text-text">Thống kê Hiệu quả &amp; Tối ưu Phòng trọ</h1>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
              <Calendar className="w-3 h-3" />
              {periodLabel}
            </span>
          </div>
          <p className="text-xs text-text-muted">
            Theo dõi dòng tiền thế chân, phễu thu hút khách và gợi ý tăng tỷ lệ chốt thuê
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc theo ngày"
            value={selectedDay ?? ''}
            onChange={handleDayChange}
            className="h-8 px-2.5 rounded-[var(--radius-control)] bg-bg border border-border text-xs font-medium text-text outline-none focus-visible:ring-2 focus-visible:ring-accent/25 focus:bg-surface focus:border-accent cursor-pointer transition-colors"
          >
            <option value="">Tất cả ngày</option>
            {dayOptions.map((d) => (
              <option key={d} value={d}>
                Ngày {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo tháng"
            value={selectedMonth ?? ''}
            onChange={handleMonthChange}
            className="h-8 px-2.5 rounded-[var(--radius-control)] bg-bg border border-border text-xs font-medium text-text outline-none focus-visible:ring-2 focus-visible:ring-accent/25 focus:bg-surface focus:border-accent cursor-pointer transition-colors"
          >
            <option value="">Tất cả tháng</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                Tháng {m}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo năm"
            value={selectedYear ?? ''}
            onChange={handleYearChange}
            className="h-8 px-2.5 rounded-[var(--radius-control)] bg-bg border border-border text-xs font-medium text-text outline-none focus-visible:ring-2 focus-visible:ring-accent/25 focus:bg-surface focus:border-accent cursor-pointer transition-colors"
          >
            <option value="">Tất cả năm</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>

          {hasDateFilter && (
            <button
              type="button"
              onClick={handleResetDateFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[var(--radius-control)] border border-border bg-bg hover:bg-surface-muted text-xs font-semibold text-text-secondary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Làm mới thống kê"
            className="h-8 w-8 flex items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface hover:bg-surface-subtle text-text-secondary cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5 rounded-2xl bg-white border border-teal-200/80 shadow-xs">
          <Card.Content className="p-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>Tiền thế chân thực nhận</span>
                <InfoHint text="Tổng tiền thực nhận cộng vào ví chủ trọ trong kỳ (hoàn cọc xem phòng, nhận cọc sau trừ hoa hồng, và bồi thường khi khách không đến)." />
              </span>
              <Wallet className="w-4 h-4 text-teal-600 shrink-0" />
            </div>
            <div className="text-2xl font-black text-teal-700 tabular-nums">
              {formatVND(summary?.tongTienCocThucNhan ?? 0)}
            </div>
            <p className="text-[11px] text-slate-500">
              Số dư ví: <strong className="text-slate-700">{formatVND(summary?.soDuHienTai ?? 0)}</strong> · Bồi thường:{' '}
              {formatVND(summary?.tongBoiThuongNoShow ?? 0)}
            </p>
          </Card.Content>
        </Card>

        <Card className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <Card.Content className="p-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>Hoa hồng trích sàn</span>
                <InfoHint text="Tổng phí hoa hồng hệ thống đã trích lại từ tiền cọc giữ chân của các giao dịch chốt thuê thành công." />
              </span>
              <TrendingUp className="w-4 h-4 text-slate-600 shrink-0" />
            </div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">
              {formatVND(summary?.tongPhiHoaHongDaTra ?? 0)}
            </div>
            <p className="text-[11px] text-slate-500">
              Từ {summary?.lichHoanThanh ?? 0} giao dịch thuê phòng thành công
            </p>
          </Card.Content>
        </Card>

        <Card className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <Card.Content className="p-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>Tỷ lệ chốt lịch xem</span>
                <InfoHint text="Công thức: (Số lịch chốt thuê thành công / Tổng lịch hẹn đã đặt trong kỳ) × 100%." />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold shrink-0">
                {summary?.tongLichHen ?? 0} lịch hẹn
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">
              {(summary?.tyLeChotPercent ?? 0).toFixed(1)}%
            </div>
            <p className="text-[11px] text-slate-500">
              Chờ duyệt: {summary?.lichChoDuyet ?? 0} · Đã xem: {summary?.lichDaXem ?? 0} · Hủy: {summary?.lichHuy ?? 0}
            </p>
          </Card.Content>
        </Card>

        <Card className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <Card.Content className="p-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>Lượt xem &amp; Tỷ lệ bấm gợi ý</span>
                <InfoHint text="Lượt xem là tổng lần mở chi tiết phòng. Tỷ lệ bấm gợi ý = (Lượt bấm từ mục Gợi ý / Lượt hiển thị ở mục Gợi ý) × 100%." />
              </span>
              <Eye className="w-4 h-4 text-teal-600 shrink-0" />
            </div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">
              {(summary?.tongLuotXemPhong ?? 0).toLocaleString('vi-VN')}{' '}
              <span className="text-sm font-semibold text-slate-400">lượt xem</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Tỷ lệ bấm gợi ý: <strong className="text-teal-700">{(summary?.ctrPercent ?? 0).toFixed(1)}%</strong> · Tour 360°:{' '}
              {summary?.tongLuotXemTour360 ?? 0} · Yêu thích: {summary?.tongYeuThich ?? 0}
            </p>
          </Card.Content>
        </Card>
      </div>

      {/* Charts Row: Cashflow + Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <Card.Header className="p-0 pb-4">
            <Card.Title className="text-sm font-bold text-slate-900">
              Dòng tiền Thế chân thực nhận &amp; Phí hoa hồng ({periodLabel})
            </Card.Title>
            <Card.Description className="text-xs text-slate-500 mt-0.5">
              Tiền nhận về ví sàn (hoàn cọc/thế chân/bồi thường) so với phí hoa hồng đã khấu trừ
            </Card.Description>
          </Card.Header>
          <Card.Content className="p-0">
            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height={270} minWidth={0}>
                <ComposedChart
                  data={data?.bieuDoDongTien ?? []}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="thang" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis
                    yAxisId="left"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(val: number) =>
                      val >= 1_000_000 ? `${(val / 1_000_000).toFixed(1)}M` : `${val.toLocaleString('vi-VN')}`
                    }
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    allowDecimals={false}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => {
                      const label = String(name ?? '');
                      if (label === 'Lịch chốt thuê') return [`${Number(val ?? 0)} lịch`, label];
                      return [formatVND(Number(val ?? 0)), label];
                    }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="tienThucNhan"
                    name="Tiền thực nhận về ví"
                    fill="#0d9488"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="phiHoaHong"
                    name="Phí hoa hồng sàn"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="soLichHoanThanh"
                    name="Lịch chốt thuê"
                    stroke="#0284c7"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card.Content>
        </Card>

        <Card className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <Card.Header className="p-0 pb-4">
            <Card.Title className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
              <span>Phễu Thu hút Khách hàng của Bạn</span>
              <InfoHint text="Độ dài thanh thể hiện tỷ lệ so với bước có số lượng cao nhất trong kỳ. Rê chuột vào biểu tượng ! cạnh từng bước để xem cách đo." />
            </Card.Title>
            <Card.Description className="text-xs text-slate-500 mt-0.5">
              Theo dõi điểm rơi từ lúc hiển thị đến khi chốt cho thuê
            </Card.Description>
          </Card.Header>
          <Card.Content className="p-0 space-y-3">
            {funnelSteps.map((step, idx) => {
              const widthPct = step.count === 0 ? 0 : Math.max(8, Math.round((step.count * 100) / funnelMax));
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                      <span>{idx + 1}. {step.label}</span>
                      <InfoHint text={step.hint} />
                    </span>
                    <span className="font-black text-slate-900 tabular-nums">
                      {step.count.toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </Card.Content>
        </Card>
      </div>

      {/* Actionable Recommendations */}
      <Card className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <Card.Header className="p-0 pb-4 flex flex-row items-center justify-between gap-2">
          <div>
            <Card.Title className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Đề xuất Hành động Tối ưu cho Chủ trọ</span>
            </Card.Title>
            <Card.Description className="text-xs text-slate-500 mt-0.5">
              Hệ thống tự động phát hiện cơ hội tăng lượt xem, đặt lịch và tỷ lệ chốt từ dữ liệu thực tế
            </Card.Description>
          </div>
        </Card.Header>
        <Card.Content className="p-0">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {(data?.deXuatCaiThien ?? []).map((rec) => {
              const pStyle = PRIORITY_BADGES[rec.mucDoUuTien] ?? PRIORITY_BADGES.GOI_Y;
              return (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 leading-snug">{rec.tieuDe}</h3>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-bold ${pStyle.className}`}
                      >
                        {pStyle.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rec.moTa}</p>
                  </div>
                  <div className="flex justify-end">
                    <Link
                      to={rec.duongDan}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                    >
                      <span>{rec.hanhDongLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Card.Content>
      </Card>

      {/* Room-by-Room Performance Table */}
      <Card className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <Card.Header className="p-0 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Card.Title className="text-sm font-bold text-slate-900">
              Chẩn đoán Hiệu quả Từng Phòng Trọ
            </Card.Title>
            <Card.Description className="text-xs text-slate-500 mt-0.5">
              So sánh giá với mặt bằng cùng loại phòng và đo phễu từng bài đăng
            </Card.Description>
          </div>
          <select
            aria-label="Lọc theo sức khỏe phòng"
            value={healthFilter}
            onChange={(e) => setHealthFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:border-teal-500 cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái ({data?.hieuQuaTungPhong.length ?? 0})</option>
            <option value="HUT_KHACH">Hút khách</option>
            <option value="XEM_NHIEU_IT_COC">Xem nhiều · Ít cọc</option>
            <option value="CTR_THAP">Ít lượt bấm gợi ý</option>
            <option value="ON_DINH">Ổn định</option>
            <option value="DA_THUE">Đã cho thuê</option>
            <option value="CHO_DUYET">Chờ duyệt</option>
          </select>
        </Card.Header>

        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-500 border-y border-slate-100">
                <tr>
                  <th className="py-3 px-3 font-semibold">Phòng trọ</th>
                  <th className="py-3 px-2 text-right font-semibold">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Giá vs Mặt bằng</span>
                      <InfoHint text="So sánh giá thuê phòng với mức giá trung bình của các phòng cùng loại đang mở trên toàn sàn." />
                    </span>
                  </th>
                  <th className="py-3 px-2 text-center font-semibold">Tour 360°</th>
                  <th className="py-3 px-2 text-right font-semibold">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Xem / 360°</span>
                      <InfoHint text="Tổng lượt mở xem chi tiết phòng / tổng lượt mở xem ảnh Tour 360° trong kỳ." />
                    </span>
                  </th>
                  <th className="py-3 px-2 text-right font-semibold">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Tỷ lệ bấm gợi ý</span>
                      <InfoHint text="Tỷ lệ bấm từ mục Gợi ý = (Lượt bấm / Lượt hiển thị) × 100%. Chỉ đo các lượt hiển thị trong mục Gợi ý thông minh." />
                    </span>
                  </th>
                  <th className="py-3 px-2 text-right font-semibold">Yêu thích</th>
                  <th className="py-3 px-2 text-right font-semibold">
                    <span className="inline-flex items-center justify-end gap-1">
                      <span>Lịch / Chốt</span>
                      <InfoHint text="Tổng số lịch hẹn đặt xem / số lịch chốt thuê thành công, kèm tỷ lệ chốt (%)." />
                    </span>
                  </th>
                  <th className="py-3 px-2 text-right font-semibold">Đánh giá</th>
                  <th className="py-3 px-2 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <span>Chẩn đoán</span>
                      <InfoHint text="Hút khách: đã chốt hoặc >= 2 lịch; Xem nhiều · Ít cọc: >= 8 lượt xem nhưng 0 lịch; Ít lượt bấm gợi ý: >= 15 hiển thị gợi ý nhưng tỷ lệ bấm < 3%." />
                    </span>
                  </th>
                  <th className="py-3 px-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRooms.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-400">
                      Không có phòng phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredRooms.map((r) => {
                    const hBadge = HEALTH_BADGES[r.nhanSucKhoe] ?? HEALTH_BADGES.ON_DINH;
                    return (
                      <tr key={r.maPhongTro} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 min-w-[200px]">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={
                                r.hinhAnhUrl ||
                                'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=120'
                              }
                              alt={r.tenPhong}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate max-w-[180px]">
                                {r.tenPhong}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                                #{r.maPhongTro} · {r.tenLoaiPhong}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap">
                          <div className="font-bold text-slate-900">{formatVND(r.giaThue)}</div>
                          {r.giaTrungBinhCungLoai > 0 && (
                            <div
                              className={`text-[10px] font-semibold ${
                                r.chenhLechGiaPercent > 15
                                  ? 'text-rose-600'
                                  : r.chenhLechGiaPercent < -10
                                    ? 'text-emerald-600'
                                    : 'text-slate-400'
                              }`}
                            >
                              {r.chenhLechGiaPercent > 0 ? '+' : ''}
                              {r.chenhLechGiaPercent}% vs TB
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 text-center">
                          {r.coTour360 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold">
                              <Camera className="w-3 h-3" /> Có
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Chưa có</span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-slate-700">
                          {r.luotXem} / {r.luotXemTour360}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-slate-700">
                          {r.ctrPercent.toFixed(1)}%
                          <span className="block text-[10px] text-slate-400">
                            {r.luotClick}/{r.luotHienThi}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 text-rose-500" />
                            {r.luotYeuThich}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-slate-700">
                          {r.soLichHen} / <strong className="text-slate-900">{r.soLichHoanThanh}</strong>
                          <span className="block text-[10px] text-slate-400">
                            Chốt {r.tyLeChotPercent.toFixed(0)}%
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums">
                          {r.soDanhGia > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {r.diemDanhGiaTrungBinh.toFixed(1)} ({r.soDanhGia})
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${hBadge.className}`}
                          >
                            {hBadge.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <Link
                            to={`/landlord/rooms/edit/${r.maPhongTro}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 font-bold text-[11px] transition-colors"
                          >
                            Tối ưu
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card.Content>
      </Card>
    </div>
  );
};
