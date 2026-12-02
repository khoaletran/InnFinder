import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CreditCard,
  Layers,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { PageContainer } from '@/components/common/PageContainer';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';
import { SkeletonList } from '@/components/common/SkeletonList';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useInfiniteScrollSentinel } from '@/hooks/useInfiniteScrollSentinel';
import { transactionService } from '@/services/transaction.service';
import {
  formatDateTime,
  formatTransactionType,
  formatVND,
  resolveRoomInfo,
  sanitizeTransactionNote,
} from '@/utils/formatters';

function extractAppointmentRef(noiDung?: string): string | null {
  if (!noiDung) return null;
  const match = noiDung.match(/(DL\d{8}\d{3,4}|PT\d{10,12})/i);
  return match ? match[1].toUpperCase() : null;
}

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'THANH_CONG', label: 'Thành công' },
  { value: 'CHO_THANH_TOAN', label: 'Chờ thanh toán' },
  { value: 'HOAN_TIEN', label: 'Hoàn tiền' },
  { value: 'THAT_BAI', label: 'Thất bại' },
] as const;

const TYPE_TABS = [
  { key: 'ALL', label: 'Tất cả', icon: Layers },
  { key: 'COC_XEM_PHONG', label: 'Cọc xem phòng', icon: ShieldCheck },
  { key: 'HOAN_COC', label: 'Hoàn cọc', icon: RotateCcw },
  { key: 'CONG_TIEN_COC', label: 'Cộng cọc chủ trọ', icon: ArrowDownLeft },
  { key: 'RUT_TIEN', label: 'Rút tiền', icon: ArrowUpRight },
] as const;

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['transactions', 'my-history-paged'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => transactionService.getMyTransactionsPaged(pageParam, 15),
    getNextPageParam: (lastPage) => (lastPage.last ? undefined : lastPage.number + 1),
  });

  const transactions = useMemo(
    () => data?.pages.flatMap((p) => p.content || []) ?? [],
    [data],
  );
  const totalElements = data?.pages[0]?.totalElements ?? transactions.length;

  const { totalPaid, successCount, pendingCount, totalRefunded } = useMemo(() => {
    let paid = 0;
    let sCount = 0;
    let pCount = 0;
    let refunded = 0;

    transactions.forEach((tx) => {
      if (tx.trangThai === 'THANH_CONG') {
        sCount += 1;
        if (tx.loaiGiaoDich === 'HOAN_COC') {
          refunded += tx.soTien;
        } else {
          paid += tx.soTien;
        }
      } else if (tx.trangThai === 'CHO_THANH_TOAN') {
        pCount += 1;
      } else if (tx.trangThai === 'HOAN_TIEN') {
        refunded += tx.soTien;
      }
    });

    return {
      totalPaid: paid,
      successCount: sCount,
      pendingCount: pCount,
      totalRefunded: refunded,
    };
  }, [transactions]);

  const filteredList = useMemo(() => {
    return transactions.filter((tx) => {
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchCode = tx.maGiaoDich.toLowerCase().includes(query);
        const matchContent = (tx.noiDung || '').toLowerCase().includes(query);
        if (!matchCode && !matchContent) return false;
      }
      if (selectedStatus !== 'ALL' && tx.trangThai !== selectedStatus) return false;
      if (selectedType !== 'ALL' && tx.loaiGiaoDich !== selectedType) return false;
      return true;
    });
  }, [transactions, searchTerm, selectedStatus, selectedType]);

  const { sentinelRef, triggerIndex } = useInfiniteScrollSentinel<HTMLDivElement>({
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    fetchNextPage,
    itemCount: filteredList.length,
  });

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedStatus('ALL');
    setSelectedType('ALL');
  };

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: transactions.length,
      COC_XEM_PHONG: 0,
      HOAN_COC: 0,
      CONG_TIEN_COC: 0,
      RUT_TIEN: 0,
    };
    for (const tx of transactions) {
      if (tx.loaiGiaoDich && tx.loaiGiaoDich in counts) {
        counts[tx.loaiGiaoDich]++;
      }
    }
    return counts;
  }, [transactions]);

  const activeStatusLabel =
    STATUS_OPTIONS.find((opt) => opt.value === selectedStatus)?.label ?? 'Tất cả trạng thái';

  return (
    <PageContainer width="wide" className="space-y-6">
      {/* 1 dải số liệu mỏng thay cho 4 thẻ KPI lớn */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-5 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
        <div className="lg:pr-4">
          <span className="text-xs font-semibold text-slate-600 block">
            Tổng tiền đã cọc
          </span>
          <span className="text-lg font-extrabold text-slate-900">{formatVND(totalPaid)}</span>
        </div>
        <div className="lg:px-4">
          <span className="text-xs font-semibold text-slate-600 block">Đã hoàn lại</span>
          <span className="text-lg font-extrabold text-emerald-700">
            {formatVND(totalRefunded)}
          </span>
        </div>
        <div className="lg:px-4">
          <span className="text-xs font-semibold text-slate-600 block">Số lệnh hoàn tất</span>
          <span className="text-lg font-extrabold text-slate-900">
            {successCount} giao dịch
          </span>
        </div>
        <div className="lg:pl-4">
          <span className="text-xs font-semibold text-slate-600 block">Chờ thanh toán</span>
          <span className="text-lg font-extrabold text-amber-700">{pendingCount} giao dịch</span>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm 2 hàng đồng bộ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-clip">
        <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="relative flex-1 md:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
              }}
              placeholder="Tìm mã giao dịch, tên phòng hoặc nội dung…"
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:border-teal-600 bg-slate-50 focus:bg-white text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Custom Popover Trạng thái */}
            <div className="relative" ref={statusMenuRef}>
              <button
                type="button"
                onClick={() => setStatusMenuOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedStatus !== 'ALL' || statusMenuOpen
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{activeStatusLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
              {statusMenuOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 z-40 space-y-0.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = selectedStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSelectedStatus(opt.value);
                          setStatusMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                          active
                            ? 'bg-teal-50 text-teal-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="w-3.5 h-3.5 text-teal-700" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {(searchTerm || selectedStatus !== 'ALL' || selectedType !== 'ALL') && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
              >
                Đặt lại
              </button>
            )}

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-teal-600' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Hàng 2: Thanh tab Loại giao dịch gạch chân chia đều */}
        <div className="flex items-center border-t border-slate-100 overflow-x-auto bg-white">
          {TYPE_TABS.map((tab) => {
            const isActive = selectedType === tab.key;
            const Icon = tab.icon;
            const count = typeCounts[tab.key] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedType(tab.key)}
                className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                    isActive ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {error instanceof Error && (
        <ReconnectErrorState
          error={error}
          title="Không thể tải lịch sử giao dịch"
          onRetry={() => void refetch()}
          compact
        />
      )}

      {/* Content: Loading / Empty / Desktop Table + Mobile List */}
      {isLoading && transactions.length === 0 ? (
        <SkeletonList variant="rows" count={4} />
      ) : filteredList.length === 0 ? (
        <EmptyState
          title="Chưa có giao dịch nào"
          description={
            searchTerm || selectedStatus !== 'ALL' || selectedType !== 'ALL'
              ? 'Không có giao dịch nào khớp với bộ lọc hiện tại.'
              : 'Lịch sử cọc giữ chân xem phòng và hoàn cọc của bạn sẽ hiển thị tại đây.'
          }
          icon={<CreditCard className="w-6 h-6" />}
          action={
            searchTerm || selectedStatus !== 'ALL' || selectedType !== 'ALL' ? (
              <AppButton variant="primary" size="md" onClick={resetFilters}>
                Xóa bộ lọc
              </AppButton>
            ) : (
              <AppButton variant="primary" size="md" onClick={() => navigate('/search')}>
                Tìm phòng ngay
              </AppButton>
            )
          }
        />
      ) : (
        <>
          {/* MOBILE LIST VIEW (< md) */}
          <div className="md:hidden space-y-3">
            {filteredList.map((tx, idx) => {
              const typeInfo = formatTransactionType(tx.loaiGiaoDich);
              const room = resolveRoomInfo(tx.noiDung);
              const refCode = extractAppointmentRef(tx.noiDung);

              return (
                <div key={tx.maGiaoDich} ref={idx === triggerIndex ? sentinelRef : undefined}>
                <Link
                  to={`/transactions/${tx.maGiaoDich}`}
                  className="block bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-semibold text-teal-700 block">
                        #{tx.maGiaoDich}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-1">
                        {room ? room.title : sanitizeTransactionNote(tx.noiDung) || typeInfo.label}
                      </h3>
                      {refCode && (
                        <span className="text-xs text-slate-600 block mt-0.5">
                          Liên quan: #{refCode}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-extrabold whitespace-nowrap text-slate-900">
                      {formatVND(tx.soTien)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-600">{formatDateTime(tx.ngayGiaoDich)}</span>
                    <StatusBadge status={tx.trangThai} type={tx.loaiGiaoDich} />
                  </div>
                </Link>
                </div>
              );
            })}
          </div>

          {/* DESKTOP TABLE VIEW (md+) */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table aria-label="Lịch sử giao dịch" className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                    <th scope="col" className="py-3.5 px-4">Mã giao dịch</th>
                    <th scope="col" className="py-3.5 px-4">Phòng &amp; Lịch liên quan</th>
                    <th scope="col" className="py-3.5 px-4">Số tiền</th>
                    <th scope="col" className="py-3.5 px-4">Thời gian</th>
                    <th scope="col" className="py-3.5 px-4">Trạng thái</th>
                    <th scope="col" className="py-3.5 px-4 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredList.map((tx, idx) => {
                    const typeInfo = formatTransactionType(tx.loaiGiaoDich);
                    const room = resolveRoomInfo(tx.noiDung);
                    const refCode = extractAppointmentRef(tx.noiDung);

                    return (
                      <tr
                        key={tx.maGiaoDich}
                        ref={idx === triggerIndex ? (sentinelRef as React.RefObject<HTMLTableRowElement>) : undefined}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-4 px-4 font-mono text-xs font-bold text-teal-700 whitespace-nowrap">
                          <Link to={`/transactions/${tx.maGiaoDich}`} className="hover:underline">
                            {tx.maGiaoDich}
                          </Link>
                        </td>

                        <td className="py-4 px-4 max-w-sm">
                          <div className="font-semibold text-slate-900 line-clamp-1">
                            {room ? room.title : sanitizeTransactionNote(tx.noiDung) || typeInfo.label}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                            <span>{typeInfo.label}</span>
                            {refCode && (
                              <span className="font-mono font-semibold text-slate-700">
                                · #{refCode}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-4 font-extrabold whitespace-nowrap text-slate-900">
                          {formatVND(tx.soTien)}
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateTime(tx.ngayGiaoDich)}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <StatusBadge status={tx.trangThai} type={tx.loaiGiaoDich} />
                        </td>

                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <Link
                            to={`/transactions/${tx.maGiaoDich}`}
                            className="text-sm font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
                          >
                            <span>Chi tiết</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Trạng thái tải thêm ở ngưỡng 75% */}
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between text-xs text-slate-700 shadow-xs">
            <span className="font-medium">
              Đang hiển thị {filteredList.length} / {totalElements} giao dịch (mới nhất trước)
            </span>
            {hasNextPage && (
              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? 'Đang tải thêm…' : 'Tải thêm…'}
              </AppButton>
            )}
          </div>
        </>
      )}
    </PageContainer>
  );
};

export default TransactionsPage;
