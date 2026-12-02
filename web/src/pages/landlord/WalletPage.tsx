import { useEffect, useRef, useState } from 'react';
import { Card } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Landmark,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { DateRangePicker } from '@/components/common/DateRangePicker';
import { Modal } from '@/components/common/Modal';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';
import { AddBankAccountModal } from '@/components/landlord/AddBankAccountModal';
import { ConfirmWithdrawModal } from '@/components/landlord/ConfirmWithdrawModal';
import { TransactionReceiptModal } from '@/components/landlord/TransactionReceiptModal';
import { WithdrawModal } from '@/components/landlord/WithdrawModal';
import { transactionDirection, TRANSACTION_STATUSES, TRANSACTION_TYPES } from '@/components/landlord/walletTransactions';
import { landlordService } from '@/services/landlord.service';
import type { BankAccountItem } from '@/types/landlord.types';
import { formatDateTime, formatVND, sanitizeTransactionNote } from '@/utils/formatters';

const buttonClass = 'rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer';
const PAGE_SIZE = 10;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Không thể xử lý yêu cầu';

const TX_TYPE_TABS = [
  { key: '', label: 'Tất cả', icon: Layers },
  { key: 'COC', label: 'Cọc giữ chân', icon: ShieldCheck },
  { key: 'FEE', label: 'Hoa hồng sàn', icon: Coins },
  { key: 'WITHDRAW', label: 'Rút tiền', icon: ArrowUpRight },
  { key: 'REFUND', label: 'Hoàn tiền', icon: RotateCcw },
] as const;

export function WalletPage() {
  const queryClient = useQueryClient();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [addBankOpen, setAddBankOpen] = useState(false);
  const [withdrawal, setWithdrawal] = useState<{ amount: number; account: BankAccountItem } | null>(null);
  const [deleteAccount, setDeleteAccount] = useState<BankAccountItem | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const walletQuery = useQuery({ queryKey: ['landlord', 'wallet'], queryFn: landlordService.getWalletInfo, refetchInterval: 30000 });
  const dateInvalid = !!fromDate && !!toDate && fromDate > toDate;
  const txQuery = useQuery({
    queryKey: ['landlord', 'transactions', search, type, status, fromDate, toDate, page],
    queryFn: () => landlordService.getTransactionsPage({ search, type, status: status || undefined,
      fromDate: fromDate || undefined, toDate: toDate || undefined, page: page - 1, size: PAGE_SIZE }),
    enabled: !dateInvalid, refetchInterval: 30000,
  });
  const receiptQuery = useQuery({ queryKey: ['landlord', 'receipt', receiptId],
    queryFn: () => landlordService.getReceipt(receiptId!), enabled: !!receiptId, refetchInterval: 15000 });
  const wallet = walletQuery.data;
  const transactions = txQuery.data?.content ?? [];
  const accounts = [...(wallet?.dsTaiKhoanNganHang ?? [])].sort((a, b) => Number(!!b.macDinh) - Number(!!a.macDinh));

  const invalidateWallet = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['landlord', 'wallet'] }),
      queryClient.invalidateQueries({ queryKey: ['landlord', 'transactions'] }),
      queryClient.invalidateQueries({ queryKey: ['landlord', 'dashboard-stats'] }),
      queryClient.invalidateQueries({ queryKey: ['users', 'bank-accounts'] }),
    ]);
  };
  const withdrawMutation = useMutation({
    mutationFn: ({ amount, account }: { amount: number; account: BankAccountItem }) => {
      if (!account.id) throw new Error('Vui lòng tải lại danh sách ngân hàng');
      return landlordService.requestWithdraw(amount, account.id);
    },
    onSuccess: async (tx) => {
      setWithdrawal(null);
      await invalidateWallet();
      setReceiptId(tx.maGiaoDich);
      toast.success('Đã tạo yêu cầu rút tiền, đang chờ đối soát');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const addBankMutation = useMutation({
    mutationFn: ({ number, bank, holder }: { number: string; bank: string; holder?: string }) => landlordService.addBankAccount(number, bank, holder),
    onSuccess: async () => { await invalidateWallet(); toast.success('Đã liên kết ngân hàng'); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => landlordService.deleteBankAccount(id),
    onSuccess: async () => { setDeleteAccount(null); await invalidateWallet(); toast.success('Đã hủy liên kết ngân hàng'); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const defaultMutation = useMutation({
    mutationFn: (id: number) => landlordService.setDefaultBankAccount(id),
    onSuccess: async () => { await invalidateWallet(); toast.success('Đã đặt ngân hàng mặc định'); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const bankBusy = deleteMutation.isPending || defaultMutation.isPending || addBankMutation.isPending || withdrawMutation.isPending;
  const totalElements = dateInvalid ? 0 : txQuery.data?.totalElements ?? 0;
  const pageCount = Math.max(1, txQuery.data?.totalPages ?? 1);
  const currentPage = (txQuery.data?.number ?? 0) + 1;
  const visible = dateInvalid ? [] : transactions;
  const resetFilters = () => { setSearch(''); setType(''); setStatus(''); setFromDate(''); setToDate(''); setPage(1); };
  const refresh = async () => {
    try {
      await Promise.all([walletQuery.refetch({ throwOnError: true }), ...(dateInvalid ? [] : [txQuery.refetch({ throwOnError: true })])]);
      toast.success('Đã cập nhật ví và giao dịch');
    } catch (error) { toast.error(errorMessage(error)); }
  };

  return <div className="space-y-6">
    {walletQuery.isError && (
      <ReconnectErrorState
        error={walletQuery.error}
        title="Không tải được dữ liệu ví"
        onRetry={() => void walletQuery.refetch()}
        compact
      />
    )}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Thẻ 1: Số Dư Khả Dụng */}
      <Card className="p-5 rounded-[var(--radius-card)] bg-teal-50/35 border border-teal-200/80 shadow-[var(--shadow-card)] flex flex-col justify-between">
        <div>
          <Card.Header className="p-0 flex flex-row items-center justify-between">
            <Card.Title className="text-xs font-semibold text-teal-900">
              Số dư khả dụng
            </Card.Title>
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-teal-100 text-teal-700 flex items-center justify-center">
              <WalletIcon className="w-4 h-4" />
            </div>
          </Card.Header>
          <Card.Content className="p-0 mt-2">
            <p className="text-2xl font-black text-slate-900 tabular-nums whitespace-nowrap">
              {typeof wallet?.soDu === 'number' ? formatVND(wallet.soDu) : '—'}
            </p>
          </Card.Content>
        </div>
        <p className="mt-3 text-xs text-teal-800/80">Sẵn sàng rút về ngân hàng</p>
      </Card>

      {/* Thẻ 2: Tổng Đã Nhận */}
      <Card className="p-5 rounded-[var(--radius-card)] bg-surface border border-border shadow-[var(--shadow-card)] flex flex-col justify-between">
        <div>
          <Card.Header className="p-0 flex flex-row items-center justify-between">
            <Card.Title className="text-xs font-semibold text-text-muted">
              Tổng đã nhận
            </Card.Title>
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-surface-muted text-accent flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </Card.Header>
          <Card.Content className="p-0 mt-2">
            <p className="text-2xl font-black text-text tabular-nums whitespace-nowrap">
              {typeof wallet?.tongDaThu === 'number' ? formatVND(wallet.tongDaThu) : '—'}
            </p>
          </Card.Content>
        </div>
        <p className="mt-3 text-xs text-text-muted">Cọc giữ chân &amp; thu nhập đã nhận</p>
      </Card>

      {/* Thẻ 3: Tổng Đã Rút */}
      <Card className="p-5 rounded-[var(--radius-card)] bg-surface border border-border shadow-[var(--shadow-card)] flex flex-col justify-between">
        <div>
          <Card.Header className="p-0 flex flex-row items-center justify-between">
            <Card.Title className="text-xs font-semibold text-text-muted">
              Tổng đã rút
            </Card.Title>
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-surface-muted text-text-secondary flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </Card.Header>
          <Card.Content className="p-0 mt-2">
            <p className="text-2xl font-black text-text tabular-nums whitespace-nowrap">
              {typeof wallet?.tongDaRut === 'number' ? formatVND(wallet.tongDaRut) : '—'}
            </p>
          </Card.Content>
        </div>
        <p className="mt-3 text-xs text-text-muted">Đã chuyển về ngân hàng</p>
      </Card>

      {/* Thẻ 4: Đang Chờ Rút */}
      <Card className="p-5 rounded-[var(--radius-card)] bg-surface border border-border shadow-[var(--shadow-card)] flex flex-col justify-between">
        <div>
          <Card.Header className="p-0 flex flex-row items-center justify-between">
            <Card.Title className="text-xs font-semibold text-text-muted">
              Đang chờ rút
            </Card.Title>
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-surface-muted text-amber-500 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </Card.Header>
          <Card.Content className="p-0 mt-2">
            <p className="text-2xl font-black text-text tabular-nums whitespace-nowrap">
              {typeof wallet?.dangChoRut === 'number' ? formatVND(wallet.dangChoRut) : '—'}
            </p>
          </Card.Content>
        </div>
        <p className="mt-3 text-xs text-text-muted">Đang chờ đối soát chuyển khoản</p>
      </Card>
    </div>

    <Card className="p-5 rounded-2xl bg-white border border-slate-200">
      <Card.Header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Card.Title>Tài khoản ngân hàng liên kết</Card.Title>
          <Card.Description>Chọn ngân hàng mặc định để nhận tiền rút.</Card.Description>
        </div>
        <div className="flex items-center gap-2">
          <button className={buttonClass} disabled={bankBusy} onClick={() => setAddBankOpen(true)}>
            <Plus className="mr-1 inline h-4 w-4" />
            <span>Thêm tài khoản</span>
          </button>
          <button
            onClick={() => setWithdrawOpen(true)}
            disabled={!wallet || walletQuery.isError || walletQuery.isLoading || bankBusy || (wallet?.soDu ?? 0) <= 0 || accounts.length === 0}
            className="rounded-xl bg-teal-600 hover:bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors shadow-2xs flex items-center gap-1.5"
            title={accounts.length === 0 ? 'Vui lòng liên kết tài khoản ngân hàng trước' : (wallet?.soDu ?? 0) <= 0 ? 'Số dư khả dụng bằng 0 ₫' : 'Tạo yêu cầu rút tiền về ngân hàng'}
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>Rút tiền về ngân hàng</span>
          </button>
        </div>
      </Card.Header>
      <Card.Content>
        {walletQuery.isLoading ? <p className="text-sm text-slate-500">Đang tải ngân hàng…</p> : walletQuery.isError ? <p className="text-sm text-red-600">Chưa tải được danh sách ngân hàng.</p> : accounts.length === 0 ? <p className="text-sm text-slate-500">Chưa liên kết ngân hàng. Thêm tài khoản để rút tiền.</p> :
          <div className="space-y-2.5">{accounts.map((account) => <div key={account.id ?? `${account.tenNganHang}-${account.soTaiKhoan}`} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0"><Landmark className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" /><div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-slate-900">{account.tenNganHang}</p>{account.macDinh && <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-semibold">Mặc định</span>}</div>
              <p className="font-mono text-sm text-slate-700 break-all mt-0.5">{account.soTaiKhoan}</p><p className="text-xs text-slate-500">{account.tenChuTaiKhoan || 'Chưa cung cấp tên chủ tài khoản'}</p>
            </div></div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!account.macDinh && <button className={buttonClass} disabled={!account.id || bankBusy} onClick={() => defaultMutation.mutate(account.id!)}><Star className="inline h-3.5 w-3.5 mr-1" />Đặt mặc định</button>}
              <button className={`${buttonClass} text-red-600`} disabled={!account.id || bankBusy} onClick={() => setDeleteAccount(account)}><Trash2 className="inline h-3.5 w-3.5 mr-1" />Hủy liên kết</button>
            </div>
          </div>)}</div>}
      </Card.Content>
    </Card>

    <Card className="p-0 rounded-xl bg-white border border-slate-200 overflow-x-clip">
      <Card.Header className="p-0 border-b border-slate-200 bg-white rounded-t-xl">
        {/* Hàng 1: Tìm kiếm + Trạng thái + Khoảng ngày + Đặt lại + Làm mới */}
        <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="relative w-full xl:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã giao dịch, phòng, nội dung…"
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-white focus:border-teal-600 text-slate-800 placeholder-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Custom Dropdown Trạng thái */}
            <div className="relative" ref={statusMenuRef}>
              <button
                type="button"
                onClick={() => setStatusMenuOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  status || statusMenuOpen
                    ? 'bg-teal-50 text-teal-800 border-teal-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{status ? TRANSACTION_STATUSES[status] ?? status : 'Tất cả trạng thái'}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
              {statusMenuOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 z-40 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('');
                      setPage(1);
                      setStatusMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                      !status ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>Tất cả trạng thái</span>
                    {!status && <Check className="w-3.5 h-3.5 text-teal-700" />}
                  </button>
                  {Object.entries(TRANSACTION_STATUSES).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setStatus(value);
                        setPage(1);
                        setStatusMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                        status === value ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{label}</span>
                      {status === value && <Check className="w-3.5 h-3.5 text-teal-700" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chọn khoảng ngày kiểu Agoda */}
            <DateRangePicker
              fromDate={fromDate}
              toDate={toDate}
              onChange={(from, to) => {
                setFromDate(from);
                setToDate(to);
                setPage(1);
              }}
            />

            {(search || type || status || fromDate || toDate) && (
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
              title="Làm mới"
              aria-label="Làm mới ví và giao dịch"
              disabled={walletQuery.isFetching || txQuery.isFetching}
              onClick={() => void refresh()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${walletQuery.isFetching || txQuery.isFetching ? 'animate-spin text-teal-600' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {dateInvalid && (
          <p role="alert" className="px-4 pb-2.5 text-xs font-medium text-red-600">
            Ngày kết thúc phải từ ngày bắt đầu trở đi.
          </p>
        )}

        {/* Hàng 2: Thanh tab Loại giao dịch gạch chân chia đều */}
        <div className="flex items-center border-t border-slate-100 overflow-x-auto bg-white">
          {TX_TYPE_TABS.map((tab) => {
            const isActive = type === tab.key;
            const Icon = tab.icon;
            return (
              <button
                key={tab.key || 'ALL'}
                type="button"
                onClick={() => {
                  setType(tab.key);
                  setPage(1);
                }}
                className={`flex-1 min-w-[125px] flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </Card.Header>
      <Card.Content className="p-0">
        {type === 'FEE' && <p className="px-5 pt-4 text-xs text-slate-500">Bao gồm khoản nhận cọc đã khấu trừ hoa hồng; số tiền trong bảng là tiền ghi nhận vào ví. Xem biên nhận để biết phí đã trừ.</p>}
        {txQuery.isError && (
          <ReconnectErrorState
            error={txQuery.error}
            title="Không tải được danh sách giao dịch"
            onRetry={() => void txQuery.refetch()}
            compact
            className="m-4"
          />
        )}
        {txQuery.isLoading ? <p className="p-8 text-center text-sm text-slate-500">Đang tải giao dịch…</p> : !txQuery.isError && totalElements === 0 ? <p className="p-8 text-center text-sm text-slate-500">{search || type || status || fromDate || toDate ? 'Không có giao dịch phù hợp bộ lọc.' : 'Chưa phát sinh giao dịch.'}</p> :
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr>{['Giao dịch', 'Loại', 'Số tiền', 'Trạng thái', 'Thời gian'].map((label) => <th key={label} className="px-5 py-3">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map((tx) => {
              const direction = transactionDirection(tx);
              const failed = tx.trangThai === 'THAT_BAI';
              return <tr key={tx.maGiaoDich} onClick={() => setReceiptId(tx.maGiaoDich)} className="cursor-pointer hover:bg-teal-50/40">
                <td className="px-5 py-4 min-w-56"><button className="font-mono text-teal-700 hover:underline text-left" onClick={() => setReceiptId(tx.maGiaoDich)}>#{tx.maGiaoDich}</button><p className="mt-1 text-xs text-slate-500 max-w-sm line-clamp-2">{sanitizeTransactionNote(tx.noiDung)}</p></td>
                <td className="px-5 py-4"><span>{TRANSACTION_TYPES[tx.loaiGiaoDich] ?? tx.loaiGiaoDich}</span>{(tx.phiHoaHong ?? 0) > 0 && <p className="text-xs text-amber-700 mt-1">Đã trừ phí {formatVND(tx.phiHoaHong!)}</p>}</td>
                <td className={`px-5 py-4 font-semibold whitespace-nowrap ${failed ? 'text-slate-400' : direction === 'in' ? 'text-emerald-700' : direction === 'out' ? 'text-amber-700' : 'text-slate-700'}`}>
                  {failed ? '' : direction === 'in' ? '+' : direction === 'out' ? '−' : ''}{formatVND(tx.soTien)}{failed && <p className="text-xs font-normal">Không quyết toán</p>}
                </td>
                <td className="px-5 py-4"><span className={`rounded-lg px-2 py-1 text-xs whitespace-nowrap ${failed ? 'bg-red-50 text-red-700' : tx.trangThai === 'CHO_THANH_TOAN' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{TRANSACTION_STATUSES[tx.trangThai]}</span></td>
                <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(tx.ngayGiaoDich)}</td>
              </tr>;
            })}</tbody>
          </table></div>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-sm">
          <span>{totalElements} giao dịch · Trang {currentPage}/{pageCount}</span><div className="flex gap-2"><button className={buttonClass} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Trước</button><button className={buttonClass} disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Sau</button></div>
        </div>
      </Card.Content>
    </Card>

    {addBankOpen && <AddBankAccountModal onClose={() => setAddBankOpen(false)} loading={addBankMutation.isPending} onSave={async (number, bank, holder) => { await addBankMutation.mutateAsync({ number, bank, holder }); }} />}
    <WithdrawModal isOpen={withdrawOpen} onClose={() => setWithdrawOpen(false)} availableBalance={wallet?.soDu ?? 0} bankAccounts={accounts}
      onConfirm={(amount, account) => { setWithdrawOpen(false); setWithdrawal({ amount, account }); }}
      onAddAccount={async (number, bank, holder) => { await addBankMutation.mutateAsync({ number, bank, holder }); }} loading={addBankMutation.isPending} />
    <ConfirmWithdrawModal isOpen={!!withdrawal} onClose={() => { if (!withdrawMutation.isPending) setWithdrawal(null); }} onConfirm={() => { if (withdrawal && !withdrawMutation.isPending) withdrawMutation.mutate(withdrawal); }} amount={withdrawal?.amount ?? 0} account={withdrawal?.account ?? null} loading={withdrawMutation.isPending} />
    {receiptId && receiptQuery.isLoading && <p role="status" className="text-sm">Đang tải biên nhận…</p>}
    {receiptId && receiptQuery.error && (
      <ReconnectErrorState
        error={receiptQuery.error}
        title="Không tải được biên nhận"
        onRetry={() => void receiptQuery.refetch()}
        compact
      />
    )}
    <TransactionReceiptModal transaction={receiptQuery.data ?? null} onClose={() => setReceiptId(null)} />
    {deleteAccount && <Modal isOpen onClose={() => { if (!deleteMutation.isPending) setDeleteAccount(null); }} title="Hủy liên kết ngân hàng" footer={<button className={`${buttonClass} text-red-600`} disabled={deleteMutation.isPending || !deleteAccount.id} onClick={() => deleteMutation.mutate(deleteAccount.id!)}>{deleteMutation.isPending ? 'Đang xử lý…' : 'Xác nhận hủy liên kết'}</button>}>
      <p className="text-sm">Hủy liên kết {deleteAccount.tenNganHang} · {deleteAccount.soTaiKhoan}?</p>
      <p className="mt-2 text-xs text-slate-500">Các giao dịch và yêu cầu rút tiền đã tạo vẫn giữ thông tin người nhận. Khi xóa ngân hàng mặc định, tài khoản còn lại đầu tiên sẽ được chọn thay thế.</p>
    </Modal>}
  </div>;
}
