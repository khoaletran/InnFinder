import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  X,
  CheckCheck,
  CalendarCheck,
  Wallet,
  ShieldAlert,
  Home,
  Clock,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import { useLandlordNotifications } from './useLandlordNotifications';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';
import type { NotificationItem } from '@/types/auth-user.types';
import { toast } from 'sonner';

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading, error, refetch } = useLandlordNotifications(10);
  const [filter, setFilter] = useState<'all' | 'unread' | 'APPOINTMENT' | 'TRANSACTION'>('all');

  if (!isOpen) return null;

  const filteredList = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'APPOINTMENT') return n.type === 'APPOINTMENT';
    if (filter === 'TRANSACTION') return n.type === 'TRANSACTION';
    return true;
  });
  const visibleList = filteredList.slice(0, 8);

  const getNotificationIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'APPOINTMENT':
        return <CalendarCheck className="w-4 h-4 text-teal-600" />;
      case 'TRANSACTION':
        return <Wallet className="w-4 h-4 text-emerald-600" />;
      case 'COMPLAINT':
        return <ShieldAlert className="w-4 h-4 text-rose-600" />;
      case 'POST':
        return <Home className="w-4 h-4 text-teal-600" />;
      default:
        return <Bell className="w-4 h-4 text-amber-600" />;
    }
  };

  const getTargetUrl = (item: NotificationItem): string => {
    if (item.linkUrl?.startsWith('/landlord')) return item.linkUrl;
    switch (item.type) {
      case 'APPOINTMENT':
        return '/landlord/appointments';
      case 'TRANSACTION':
        return '/landlord/wallet';
      case 'COMPLAINT':
        return '/landlord/reviews';
      case 'POST':
        return '/landlord/rooms';
      default:
        return '/landlord/dashboard';
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    const target = getTargetUrl(item);
    onClose();
    navigate(target);
  };

  const handleMarkAll = () => {
    markAllAsRead();
    toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
  };

  const formatTime = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMinutes < 1) return 'Vừa xong';
      if (diffMinutes < 60) return `${diffMinutes} phút trước`;
      if (diffHours < 24) return `${diffHours} giờ trước`;
      if (diffDays < 7) return `${diffDays} ngày trước`;
      return date.toLocaleDateString('vi-VN');
    } catch {
      return 'Gần đây';
    }
  };

  return (
    <div
      id="landlord-notifications"
      role="region"
      aria-label="Thông báo chủ trọ"
      className="absolute right-0 top-full mt-3 z-50 w-[400px] max-w-[calc(100vw-2rem)]"
    >
      <div
        className="w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[min(520px,calc(100dvh-6rem))]"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 truncate">Thông báo Chủ trọ</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white whitespace-nowrap shrink-0">
                    {unreadCount} mới
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate">Lịch xem, ví &amp; tin đăng</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:bg-teal-50 px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                title="Đánh dấu tất cả đã đọc"
              >
                <CheckCheck className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Đã đọc tất cả</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thông báo"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs gạch chân chia đều */}
        <div className="flex items-center border-b border-slate-100 bg-white overflow-x-auto no-scrollbar shrink-0">
          {[
            { key: 'all' as const, label: 'Tất cả' },
            { key: 'unread' as const, label: `Chưa đọc (${unreadCount})` },
            { key: 'APPOINTMENT' as const, label: 'Lịch hẹn' },
            { key: 'TRANSACTION' as const, label: 'Ví' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`flex-1 py-2.5 px-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.key
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <ReconnectErrorState
            error={error}
            title="Không tải được thông báo"
            onRetry={() => void refetch()}
            compact
            className="m-4"
          />
        )}
        {isLoading && <p className="p-4 text-xs text-slate-500">Đang tải thông báo…</p>}
        {/* Notification List */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
          {visibleList.length === 0 ? (
            <div className="py-10 text-center px-6">
              <div className="w-14 h-14 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Inbox className="w-7 h-7" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Không có thông báo nào</p>
              <p className="text-xs text-slate-400 mt-1">
                {filter === 'unread'
                  ? 'Bạn đã đọc toàn bộ các thông báo mới'
                  : 'Các cập nhật về lịch hẹn và ví sẽ hiển thị tại đây'}
              </p>
            </div>
          ) : (
            visibleList.map((item) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`p-4 flex items-start gap-3.5 transition-colors cursor-pointer hover:bg-slate-50/80 ${
                  !item.read ? 'bg-teal-50/30' : 'bg-white'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    !item.read ? 'bg-white shadow-xs border border-teal-100' : 'bg-slate-100'
                  }`}
                >
                  {getNotificationIcon(item.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className={`text-xs truncate ${
                        !item.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                      }`}
                    >
                      {item.title}
                    </h4>
                    <span className="text-[11px] text-slate-400 shrink-0 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                    {item.content}
                  </p>
                </div>

                {!item.read ? (
                  <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0 self-center" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 self-center" />
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/80 shrink-0">
          <Link
            to="/landlord/notifications"
            onClick={onClose}
            className="w-full h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-teal-700 text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-2xs"
          >
            <span>Xem tất cả thông báo</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
