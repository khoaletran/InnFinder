import React, { useEffect, useRef, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { LogOut, Home, Menu, UserCircle, X } from 'lucide-react';
import { useQuery, useQueryClient, useIsFetching } from '@tanstack/react-query';
import { InnFinderLogo } from '@/components/common/InnFinderLogo';
import { RouteLoadingOverlay } from '@/components/common/RouteLoadingOverlay';
import { AdminNotificationBell } from '@/components/admin/AdminNotificationBell';
import { useAdminNotifications } from '@/components/admin/useAdminNotifications';
import { AdminRefreshButton } from '@/components/common/AdminStates';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { adminService } from '@/services/admin.service';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const { data: dashboard } = useQuery({
    queryKey: ['admin', 'dashboard-stats'],
    queryFn: () => adminService.getDashboardStats(),
  });
  const { data: treasury } = useQuery({
    queryKey: ['admin', 'treasury-stats'],
    queryFn: () => adminService.getTreasuryStats(),
  });
  const { data: txCounts } = useQuery({
    queryKey: ['admin', 'transactions', 'counts', '', 'ALL'],
    queryFn: () => adminService.getTransactionStatusCounts({ filterType: 'ALL' }),
  });
  const { unreadCount: unreadNotifCount } = useAdminNotifications(5);
  const pendingByPath: Record<string, number> = {
    '/admin/notifications': unreadNotifCount,
    '/admin/users': dashboard?.hangDoi.xacMinhChuTro ?? 0,
    '/admin/posts': dashboard?.hangDoi.tinMoi ?? 0,
    '/admin/transactions': txCounts?.CHO_THANH_TOAN ?? treasury?.soLenhRutChoDuyet ?? 0,
    '/admin/complaints': dashboard?.hangDoi.baoCaoViPham ?? 0,
  };

  const isProfileRoute = location.pathname.startsWith('/admin/profile');
  const currentNav =
    ADMIN_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.path : location.pathname.startsWith(item.path),
    ) || ADMIN_NAV_ITEMS[0];
  const HeaderIcon = isProfileRoute ? UserCircle : currentNav.icon;
  const headerTitle = isProfileRoute ? 'Hồ sơ Quản trị viên' : currentNav.label;

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileMenuOpen]);

  const handleLogout = () => {
    setMobileNavOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell min-h-screen bg-bg flex text-text">
      {/* Backdrop mobile */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Đóng thanh điều hướng"
          onClick={() => setMobileNavOpen(false)}
          className="md:hidden fixed inset-0 z-30 bg-[var(--overlay-backdrop)] transition-opacity duration-[var(--dur-fast)]"
        />
      )}

      {/* Admin Sidebar (Drawer trên mobile, cố định trên md+) */}
      <aside
        aria-label="Điều hướng Quản trị"
        className={`fixed inset-y-0 left-0 w-64 bg-sidebar-bg text-[var(--sidebar-text)] flex flex-col justify-between shrink-0 z-40 border-r border-[var(--sidebar-border)] transition-transform duration-[var(--dur-base)] ease-[var(--ease-standard)] ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Brand Header */}
          <div className="h-14 px-4 border-b border-[var(--sidebar-border)] flex items-center justify-between shrink-0">
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-2.5"
            >
              <InnFinderLogo variant="pin" size="sm" />
              <div>
                <span className="font-bold text-base text-white tracking-tight block leading-none">
                  InnFinder
                </span>
                <span className="text-[11px] text-[var(--sidebar-label)] font-semibold">
                  Quản trị hệ thống
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Đóng menu"
              className="md:hidden p-1.5 rounded-lg text-[var(--sidebar-text)] hover:text-white hover:bg-[var(--sidebar-hover-bg)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Centralized Navigation Links from @/constants/navigation */}
          <nav className="px-3 py-2.5 space-y-0.5 overflow-y-auto flex-1">
            {ADMIN_NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const prevGroup = idx > 0 ? ADMIN_NAV_ITEMS[idx - 1].group : undefined;
              const showGroupHeader = Boolean(item.group) && item.group !== prevGroup;
              return (
                <React.Fragment key={item.path}>
                  {showGroupHeader && (
                    <div className="px-3.5 pt-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--sidebar-text)]/60">
                      {item.group}
                    </div>
                  )}
                  <NavLink
                    to={item.path}
                    end={item.end}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-3.5 py-2 rounded-[var(--radius-control)] text-[14px] transition-colors duration-[var(--dur-fast)] ${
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
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--sidebar-active-icon)]' : ''}`} />
                        <span className="truncate">{item.label}</span>
                        {(pendingByPath[item.path] ?? 0) > 0 && (
                          <span
                            className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                              item.path === '/admin/complaints'
                                ? 'bg-tone-red-soft text-tone-red-strong'
                                : 'bg-tone-amber-soft text-tone-amber-strong'
                            }`}
                          >
                            {pendingByPath[item.path]}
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

        {/* Bottom Section: Portal Switchers & Admin User Info */}
        <div className="px-3.5 py-2.5 border-t border-[var(--sidebar-border)] space-y-1 shrink-0">
          <Link
            to="/"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-[var(--radius-control)] text-[var(--sidebar-text)] hover:text-white hover:bg-[var(--sidebar-hover-bg)] text-xs font-normal transition-colors"
          >
            <Home className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span>Trang chủ</span>
          </Link>

          <div ref={profileMenuRef} className="relative flex items-center justify-between gap-2 pt-1">
            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute bottom-full left-0 right-0 mb-2 rounded-[var(--radius-control)] bg-surface border border-border shadow-lg py-1 z-50 text-text"
              >
                <Link
                  to="/admin/profile"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setMobileNavOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-surface-muted transition-colors"
                >
                  <UserCircle className="w-3.5 h-3.5 text-tone-teal-base shrink-0" />
                  <span>Hồ sơ Admin</span>
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-tone-red-base hover:bg-surface-muted transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              title="Tùy chọn tài khoản Admin"
              className="flex items-center gap-2.5 flex-1 min-w-0 overflow-hidden rounded-lg p-1 -ml-1 hover:bg-[var(--sidebar-hover-bg)] transition-colors cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--sidebar-active-bg)] border border-[var(--sidebar-border)] text-[var(--sidebar-active-text)] font-semibold flex items-center justify-center shrink-0 text-xs overflow-hidden">
                {user?.hinhDaiDien || user?.avatarUrl ? (
                  <img
                    src={user.hinhDaiDien || user.avatarUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  'AD'
                )}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-[var(--sidebar-active-text)] truncate">
                  {user?.hoVaTen || user?.tenDangNhap || 'Quản trị viên'}
                </p>
                <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium rounded bg-[var(--sidebar-role-bg)] text-[var(--sidebar-role-text)]">
                  Quản trị viên
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất khỏi Admin"
              aria-label="Đăng xuất khỏi Admin"
              className="p-1.5 text-[var(--sidebar-text)] hover:text-red-400 hover:bg-[var(--sidebar-hover-bg)] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen md:ml-64">
        {/* Top Header Bar */}
        <header className="h-14 bg-surface border-b border-border flex items-center justify-between sticky top-0 z-[35] gap-2 px-4 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu quản trị"
              className="md:hidden p-2 -ml-1 rounded-[var(--radius-control)] text-text-secondary hover:bg-surface-muted cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-tone-teal-soft text-tone-teal-base flex items-center justify-center shrink-0">
              <HeaderIcon className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-text leading-tight tracking-[-0.01em] truncate">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <AdminRefreshButton
              onClick={() => void queryClient.invalidateQueries({ type: 'active' })}
              isRefreshing={isFetching > 0}
            />
            <AdminNotificationBell />
          </div>
        </header>

        {/* Content Body */}
        <main className="relative flex-1 overflow-x-clip p-4 sm:p-5 lg:p-6">
          <Outlet />
          <RouteLoadingOverlay />
        </main>
      </div>
    </div>
  );
};
