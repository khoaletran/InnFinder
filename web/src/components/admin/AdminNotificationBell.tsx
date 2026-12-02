import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  CheckCheck,
  Inbox,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAdminNotifications,
  type AdminNotifCategory,
  type AdminNotifKind,
} from '@/components/admin/useAdminNotifications';
import { formatRelativeTime } from '@/utils/formatters';

type AdminNotifFilter = 'ALL' | 'UNREAD' | AdminNotifCategory;

export const AdminNotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<AdminNotifFilter>('ALL');

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } =
    useAdminNotifications(5);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredItems = useMemo(
    () =>
      notifications.filter((item) => {
        if (filter === 'UNREAD') return !item.read;
        if (filter === 'ALL') return true;
        return item.category === filter;
      }),
    [notifications, filter],
  );

  const visibleItems = filteredItems.slice(0, 8);

  const getIcon = (kind: AdminNotifKind) => {
    switch (kind) {
      case 'ROOM':
        return <Building2 className="w-4 h-4 text-teal-600" />;
      case 'LANDLORD':
        return <ShieldCheck className="w-4 h-4 text-sky-600" />;
      case 'COMPLAINT':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      case 'WITHDRAWAL':
        return <Wallet className="w-4 h-4 text-amber-600" />;
    }
  };

  const getIconBg = (kind: AdminNotifKind) => {
    switch (kind) {
      case 'ROOM':
        return 'bg-teal-50 border-teal-200';
      case 'LANDLORD':
        return 'bg-sky-50 border-sky-200';
      case 'COMPLAINT':
        return 'bg-rose-50 border-rose-200';
      case 'WITHDRAWAL':
        return 'bg-amber-50 border-amber-200';
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Thông báo quản trị"
        aria-expanded={isOpen}
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-2xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Thông báo quản trị"
          className="fixed sm:absolute top-16 sm:top-full sm:mt-2 left-3 right-3 sm:left-auto sm:right-0 sm:w-[420px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 truncate">Thông báo Quản trị</h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white whitespace-nowrap shrink-0">
                      {unreadCount} mới
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate">Kiểm duyệt, khiếu nại &amp; rút tiền</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    markAllAsRead();
                    toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
                  }}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800 hover:bg-teal-50 px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCheck className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Đã đọc tất cả</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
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
              { key: 'ALL' as AdminNotifFilter, label: 'Tất cả' },
              { key: 'UNREAD' as AdminNotifFilter, label: `Chưa đọc (${unreadCount})` },
              { key: 'MODERATION' as AdminNotifFilter, label: 'Duyệt' },
              { key: 'COMPLAINT' as AdminNotifFilter, label: 'Khiếu nại' },
              { key: 'WITHDRAWAL' as AdminNotifFilter, label: 'Rút tiền' },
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

          {/* Danh sách tối đa 8 thông báo mới nhất */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <p className="p-6 text-center text-xs text-slate-500">Đang tổng hợp thông báo…</p>
            ) : visibleItems.length === 0 ? (
              <div className="py-10 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Inbox className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">Không có thông báo mới</p>
                <p className="text-xs text-slate-500 mt-1">
                  Các yêu cầu kiểm duyệt, khiếu nại và rút tiền sẽ hiện tại đây
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.read) markAsRead(item.id);
                    setIsOpen(false);
                    navigate(item.linkUrl);
                  }}
                  className={`w-full p-4 flex items-start gap-3 text-left transition-colors cursor-pointer group ${
                    !item.read ? 'bg-teal-50/30 hover:bg-teal-50/60' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${getIconBg(
                      item.kind,
                    )}`}
                  >
                    {getIcon(item.kind)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className={`text-xs truncate group-hover:text-teal-800 ${
                          !item.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                        }`}
                      >
                        {item.title}
                      </h4>
                      {!item.read && <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0 mt-1" />}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">{item.content}</p>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      {item.createdAt ? formatRelativeTime(item.createdAt) : 'Mới'}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/80 shrink-0">
            <Link
              to="/admin/notifications"
              onClick={() => setIsOpen(false)}
              className="w-full h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-teal-700 text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-2xs"
            >
              <span>
                {filteredItems.length > 8
                  ? `Xem tất cả thông báo (${filteredItems.length})`
                  : 'Xem tất cả thông báo'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
