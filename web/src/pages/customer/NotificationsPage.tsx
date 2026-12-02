import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Bell,
  Calendar,
  CheckCheck,
  Clock,
  Info,
  Layers,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { PageContainer } from '@/components/common/PageContainer';
import { useNotificationStore } from '@/store/useNotificationStore';
import type { NotificationItem } from '@/types/auth-user.types';
import { formatDateTime } from '@/utils/formatters';

type CategoryTab = 'ALL' | 'APPOINTMENT' | 'TRANSACTION' | 'SYSTEM';
const PAGE_SIZE = 10;

const CUSTOMER_TABS: ReadonlyArray<{
  key: CategoryTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'ALL', label: 'Tất cả', icon: Layers },
  { key: 'APPOINTMENT', label: 'Lịch xem phòng', icon: Calendar },
  { key: 'TRANSACTION', label: 'Giao dịch cọc', icon: ArrowRightLeft },
  { key: 'SYSTEM', label: 'Hệ thống & Khiếu nại', icon: ShieldAlert },
];

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, isLoading, fetchNotifications, markAsRead, markAllAsRead } =
    useNotificationStore();
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('ALL');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    setPage(0);
  }, [categoryTab, onlyUnread, searchTerm]);

  const tabCounts = useMemo(() => {
    const counts: Record<CategoryTab, number> = {
      ALL: 0,
      APPOINTMENT: 0,
      TRANSACTION: 0,
      SYSTEM: 0,
    };
    const q = searchTerm.trim().toLowerCase();
    for (const item of notifications) {
      if (onlyUnread && item.read) continue;
      if (q && !item.title.toLowerCase().includes(q) && !item.content.toLowerCase().includes(q)) continue;
      counts.ALL++;
      if (item.type === 'APPOINTMENT') counts.APPOINTMENT++;
      else if (item.type === 'TRANSACTION') counts.TRANSACTION++;
      else counts.SYSTEM++;
    }
    return counts;
  }, [notifications, onlyUnread, searchTerm]);

  const filteredNotifications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return notifications.filter((item) => {
      if (onlyUnread && item.read) return false;
      if (categoryTab === 'APPOINTMENT' && item.type !== 'APPOINTMENT') return false;
      if (categoryTab === 'TRANSACTION' && item.type !== 'TRANSACTION') return false;
      if (categoryTab === 'SYSTEM' && item.type !== 'SYSTEM' && item.type !== 'COMPLAINT') return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.content.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [notifications, onlyUnread, categoryTab, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / PAGE_SIZE));
  const pagedNotifications = filteredNotifications.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const getIconForType = (type: NotificationItem['type']) => {
    switch (type) {
      case 'APPOINTMENT':
        return <Calendar className="w-5 h-5 text-teal-600" />;
      case 'TRANSACTION':
        return <ArrowRightLeft className="w-5 h-5 text-emerald-600" />;
      case 'COMPLAINT':
        return <ShieldAlert className="w-5 h-5 text-amber-600" />;
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  const getBadgeColor = (type: NotificationItem['type']) => {
    switch (type) {
      case 'APPOINTMENT':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'TRANSACTION':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'COMPLAINT':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-blue-50 text-blue-800 border-blue-200';
    }
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    markAsRead(notif.id);
    if (notif.linkUrl) {
      const normalized = notif.linkUrl.startsWith('/customer/')
        ? notif.linkUrl.replace('/customer/', '/')
        : notif.linkUrl;
      navigate(normalized);
    }
  };

  return (
    <PageContainer width="narrow" className="space-y-5">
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
              placeholder="Tìm theo tiêu đề, nội dung thông báo…"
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
              onClick={() => void fetchNotifications(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-teal-600' : ''}`} />
              <span>Làm mới</span>
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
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
          {CUSTOMER_TABS.map((tab) => {
            const isActive = categoryTab === tab.key;
            const Icon = tab.icon;
            const count = tabCounts[tab.key] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategoryTab(tab.key)}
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

      <div className="space-y-3">
        {pagedNotifications.length > 0 ? (
          pagedNotifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-4 rounded-2xl border transition-[background-color,border-color,color,box-shadow,transform] cursor-pointer flex items-start gap-4 ${
                notif.read
                  ? 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                  : 'bg-teal-50/40 border-teal-200 shadow-xs ring-1 ring-teal-200/50'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${getBadgeColor(
                  notif.type,
                )}`}
              >
                {getIconForType(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4
                    className={`text-sm font-bold truncate ${
                      notif.read ? 'text-slate-900' : 'text-teal-950'
                    }`}
                  >
                    {notif.title}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDateTime(notif.createdAt)}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3">
                  {notif.content}
                </p>

                <div className="flex items-center justify-between">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getBadgeColor(
                      notif.type,
                    )}`}
                  >
                    {notif.type === 'APPOINTMENT'
                      ? 'Lịch hẹn'
                      : notif.type === 'TRANSACTION'
                        ? 'Giao dịch'
                        : 'Hệ thống'}
                  </span>

                  {!notif.read && (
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
            description="Bạn đã xem hết các thông báo trong danh mục này."
            icon={<Bell className="w-7 h-7" />}
            action={
              categoryTab !== 'ALL' || onlyUnread || searchTerm ? (
                <AppButton
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setCategoryTab('ALL');
                    setOnlyUnread(false);
                    setSearchTerm('');
                  }}
                >
                  Xem tất cả thông báo
                </AppButton>
              ) : undefined
            }
          />
        )}
      </div>

      {filteredNotifications.length > PAGE_SIZE && (
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          <span className="font-medium">
            Hiển thị {pagedNotifications.length} / {filteredNotifications.length} thông báo (Trang {page + 1} / {totalPages})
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
    </PageContainer>
  );
};

export default NotificationsPage;
