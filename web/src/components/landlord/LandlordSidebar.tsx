import React, { useEffect, useMemo } from 'react';
import { ArrowLeftRight, LogOut, Shield, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { InnFinderLogo } from '@/components/common/InnFinderLogo';
import { LANDLORD_NAV_ITEMS } from '@/constants/navigation';
import { useLandlordNotifications } from '@/components/landlord/useLandlordNotifications';
import { directChatService, type ChatConversationSummary } from '@/services/directChat.service';
import { landlordService } from '@/services/landlord.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useDirectChatStore } from '@/store/useDirectChatStore';

interface LandlordSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const LandlordSidebar: React.FC<LandlordSidebarProps> = ({
  isOpen = false,
  onClose,
}) => {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuthStore();

  const { data: appointmentsPage } = useQuery({
    queryKey: ['landlord', 'appointments-sidebar'],
    queryFn: () => landlordService.getAppointmentsPaged(0, 15),
    staleTime: 30_000,
  });
  const { data: complaints = [] } = useQuery({
    queryKey: ['landlord', 'complaints'],
    queryFn: () => landlordService.getComplaints(),
    staleTime: 30_000,
  });
  const { data: conversationPages } = useInfiniteQuery({
    queryKey: ['chat', 'conversations', 'LANDLORD'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => directChatService.getConversations('LANDLORD', 10, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    staleTime: 30_000,
    retry: false,
  });

  const currentUserDisplay = user?.hoVaTen || user?.tenDangNhap || '';
  const conversations = useMemo(() => {
    const pages = conversationPages?.pages ?? [];
    const seen = new Set<string>();
    const list: ChatConversationSummary[] = [];
    for (const page of pages) {
      for (const item of page.items) {
        if (!seen.has(item.channelId)) {
          seen.add(item.channelId);
          list.push(item);
        }
      }
    }
    return list;
  }, [conversationPages]);

  useEffect(() => {
    if (conversations.length > 0) {
      useDirectChatStore.getState().syncConversationsUnread(conversations, currentUserDisplay);
    }
  }, [conversations, currentUserDisplay]);

  const unreadByChannel = useDirectChatStore((s) => s.unreadByChannel);
  const appointments = appointmentsPage?.content ?? [];
  const unreadChatCount = Object.keys(unreadByChannel).length;
  const pendingAppointmentCount = appointments.filter(
    (a) => a.trangThai === 'CHO_XAC_NHAN',
  ).length;
  const pendingComplaintCount = complaints.filter(
    (c) => c.trangThai === 'CHO_DUYET' || c.trangThai === 'DANG_XU_LY',
  ).length;

  const { unreadCount: unreadNotifCount } = useLandlordNotifications(20);

  const badgeByPath: Record<string, number> = {
    '/landlord/chat': unreadChatCount,
    '/landlord/appointments': pendingAppointmentCount,
    '/landlord/complaints': pendingComplaintCount,
    '/landlord/notifications': unreadNotifCount,
  };

  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    onClose?.();
    logout();
    toast.success('Đã đăng xuất thành công');
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Đóng thanh điều hướng"
          onClick={onClose}
          className="lg:hidden fixed inset-0 z-30 bg-[var(--overlay-backdrop)] transition-opacity duration-[var(--dur-fast)]"
        />
      )}

      <aside
        aria-label="Điều hướng Chủ trọ"
        className={`fixed inset-y-0 left-0 w-64 bg-sidebar-bg text-[var(--sidebar-text)] border-r border-[var(--sidebar-border)] flex flex-col justify-between z-40 select-none shrink-0 transition-transform duration-[var(--dur-base)] ease-[var(--ease-standard)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="h-16 px-5 border-b border-[var(--sidebar-border)] flex items-center justify-between shrink-0">
            <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
              <InnFinderLogo variant="pin" size="sm" />
              <div>
                <span className="font-bold text-base text-white tracking-tight block leading-none">
                  InnFinder
                </span>
                <span className="text-[11px] font-semibold text-[var(--sidebar-label)]">
                  Kênh Chủ trọ
                </span>
              </div>
            </Link>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng menu"
                className="lg:hidden p-1.5 rounded-lg text-[var(--sidebar-text)] hover:text-white hover:bg-[var(--sidebar-hover-bg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {LANDLORD_NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const prevGroup = idx > 0 ? LANDLORD_NAV_ITEMS[idx - 1].group : undefined;
              const showGroupHeader = Boolean(item.group) && item.group !== prevGroup;
              const badgeCount = badgeByPath[item.path] ?? 0;

              return (
                <React.Fragment key={item.path}>
                  {showGroupHeader && (
                    <div className="px-3.5 pt-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--sidebar-text)]/60">
                      {item.group}
                    </div>
                  )}
                  <NavLink
                    to={item.path}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--radius-control)] text-[13px] transition-colors duration-[var(--dur-fast)] ${
                        isActive
                          ? 'bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)] font-semibold'
                          : 'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-text-hover)] font-normal'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-[var(--sidebar-active-indicator)] rounded-r-full" />
                        )}
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[var(--sidebar-active-icon)]' : ''
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                        {badgeCount > 0 && (
                          <span
                            className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                              item.path === '/landlord/complaints'
                                ? 'bg-tone-red-soft text-tone-red-strong'
                                : 'bg-tone-amber-soft text-tone-amber-strong'
                            }`}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 border-t border-[var(--sidebar-border)] space-y-2 shrink-0">
          <Link
            to="/profile"
            onClick={onClose}
            className="flex items-center gap-2 w-full py-1.5 px-2.5 rounded-[var(--radius-control)] text-[var(--sidebar-text)] hover:text-white hover:bg-[var(--sidebar-hover-bg)] text-xs font-normal transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span>Cổng Khách thuê</span>
          </Link>

          {isAdmin && (
            <Link
              to="/admin/dashboard"
              onClick={onClose}
              className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-[var(--radius-control)] bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-text)] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <Shield className="w-3.5 h-3.5 text-[var(--sidebar-active-icon)]" />
              <span>Trang Quản trị</span>
            </Link>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              to="/landlord/profile"
              onClick={onClose}
              title="Xem hồ sơ cá nhân"
              className="flex items-center gap-2.5 flex-1 min-w-0 group rounded-lg p-1 -ml-1 hover:bg-[var(--sidebar-hover-bg)] transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--sidebar-active-bg)] border border-[var(--sidebar-border)] text-[var(--sidebar-active-text)] font-semibold flex items-center justify-center overflow-hidden shrink-0 text-xs">
                {user?.hinhDaiDien || user?.avatarUrl ? (
                  <img
                    src={user.hinhDaiDien || user.avatarUrl}
                    alt={user.hoVaTen || user.tenDangNhap}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.hoVaTen || user?.tenDangNhap || 'CT').charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[var(--sidebar-active-text)] truncate">
                  {user?.hoVaTen || user?.tenDangNhap || 'Chủ trọ'}
                </p>
                <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium rounded bg-[var(--sidebar-role-bg)] text-[var(--sidebar-role-text)]">
                  Chủ trọ
                </span>
              </div>
            </Link>
            <button
              type="button"
              title="Đăng xuất"
              aria-label="Đăng xuất"
              onClick={handleLogout}
              className="p-1.5 text-[var(--sidebar-text)] hover:text-red-400 rounded-lg hover:bg-[var(--sidebar-hover-bg)] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
