import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCheck,
  Clock,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAdminNotifications,
  type AdminNotifCategory,
  type AdminNotifKind,
} from '@/components/admin/useAdminNotifications';
import { EmptyState } from '@/components/common/EmptyState';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';
import { formatDateTime } from '@/utils/formatters';

type CategoryFilter = 'ALL' | AdminNotifCategory;
const PAGE_SIZE = 10;

const ADMIN_TABS: ReadonlyArray<{
  key: CategoryFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'ALL', label: 'Tất cả', icon: Layers },
  { key: 'MODERATION', label: 'Kiểm duyệt', icon: ShieldCheck },
  { key: 'COMPLAINT', label: 'Khiếu nại', icon: AlertTriangle },
  { key: 'WITHDRAWAL', label: 'Rút tiền', icon: Wallet },
];

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, isLoading, isFetching, error, refetch, markAsRead, markAllAsRead } =
    useAdminNotifications(15);

  const [categoryTab, setCategoryTab] = useState<CategoryFilter>('ALL');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [categoryTab, onlyUnread, searchTerm]);

  const tabCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      ALL: 0,
      MODERATION: 0,
      COMPLAINT: 0,
      WITHDRAWAL: 0,
    };
    const q = searchTerm.trim().toLowerCase();
    for (const item of notifications) {
      if (onlyUnread && item.read) continue;
      if (q && !item.title.toLowerCase().includes(q) && !item.content.toLowerCase().includes(q)) continue;
      counts.ALL++;
      counts[item.category]++;
    }
    return counts;
  }, [notifications, onlyUnread, searchTerm]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return notifications.filter((item) => {
      if (onlyUnread && item.read) return false;
      if (categoryTab !== 'ALL' && item.category !== categoryTab) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.content.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [notifications, onlyUnread, categoryTab, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = useMemo(
    () => filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [filtered, page],
  );

  const getIcon = (kind: AdminNotifKind) => {
    switch (kind) {
      case 'ROOM':
        return <Building2 className="w-5 h-5 text-teal-600" />;
      case 'LANDLORD':
        return <ShieldCheck className="w-5 h-5 text-sky-600" />;
      case 'COMPLAINT':
        return <AlertTriangle className="w-5 h-5 text-rose-600" />;
      case 'WITHDRAWAL':
        return <Wallet className="w-5 h-5 text-amber-600" />;
    }
  };

  const getBadgeStyle = (category: AdminNotifCategory) => {
    switch (category) {
      case 'MODERATION':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'COMPLAINT':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'WITHDRAWAL':
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  const getCategoryLabel = (category: AdminNotifCategory) => {
    switch (category) {
      case 'MODERATION':
        return 'Kiểm duyệt';
      case 'COMPLAINT':
        return 'Khiếu nại';
      case 'WITHDRAWAL':
        return 'Rút tiền';
    }
  };

  const handleMarkAll = () => {
    markAllAsRead();
    toast.success('Đã đánh dấu tất cả thông báo quản trị là đã đọc');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Card lọc 2 hàng đồng bộ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Hàng 1: Tìm kiếm + Toggle Chưa đọc + Làm mới + Đã đọc tất cả */}
        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm thông báo kiểm duyệt, khiếu nại, rút tiền…"
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 focus:bg-white focus:border-teal-600 text-slate-800 placeholder-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setOnlyUnread(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  !onlyUnread ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setOnlyUnread(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  onlyUnread ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chưa đọc ({unreadCount})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-teal-600' : ''}`} />
              <span>Làm mới</span>
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shadow-2xs transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Đã đọc tất cả ({unreadCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Hàng 2: Thanh tab danh mục gạch chân chia đều */}
        <div className="flex items-center border-t border-slate-100 overflow-x-auto bg-white">
          {ADMIN_TABS.map((tab) => {
            const isActive = categoryTab === tab.key;
            const Icon = tab.icon;
            const count = tabCounts[tab.key] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategoryTab(tab.key)}
                className={`flex-1 min-w-[125px] flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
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

      {error && (
        <ReconnectErrorState
          error={error}
          title="Không tải được thông báo quản trị"
          onRetry={() => void refetch()}
          compact
        />
      )}

      {/* Danh sách thông báo */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Đang tổng hợp thông báo cần xử lý…
          </div>
        ) : paged.length > 0 ? (
          paged.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                if (!item.read) markAsRead(item.id);
                navigate(item.linkUrl);
              }}
              className={`p-4 rounded-2xl border transition-colors cursor-pointer flex items-start gap-4 ${
                item.read
                  ? 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                  : 'bg-teal-50/40 border-teal-200 shadow-xs ring-1 ring-teal-200/50'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${getBadgeStyle(
                  item.category,
                )}`}
              >
                {getIcon(item.kind)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4
                    className={`text-sm font-bold truncate ${
                      item.read ? 'text-slate-900' : 'text-teal-950'
                    }`}
                  >
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{item.createdAt ? formatDateTime(item.createdAt) : 'Mới'}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3">
                  {item.content}
                </p>

                <div className="flex items-center justify-between">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getBadgeStyle(
                      item.category,
                    )}`}
                  >
                    {getCategoryLabel(item.category)}
                  </span>

                  {!item.read && (
                    <span className="text-xs text-teal-700 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
                      Mới
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="Không có thông báo nào"
            description="Mọi tác vụ chờ duyệt hoặc khiếu nại trong mục này đã được xử lý."
            icon={<Bell className="w-7 h-7" />}
          />
        )}
      </div>

      {filtered.length > PAGE_SIZE && (
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          <span className="font-medium">
            Hiển thị {paged.length} / {filtered.length} thông báo (Trang {page + 1} / {totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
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
              disabled={page + 1 >= totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Trang sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
