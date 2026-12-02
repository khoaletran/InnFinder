import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardList,
  Heart,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  PlusCircle,
  Receipt,
  Search,
  Shield,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AppBreadcrumb } from '@/components/common/AppBreadcrumb';
import { BottomTabBar } from '@/components/common/BottomTabBar';
import { RoomChatbot } from '@/components/chat/RoomChatbot';
import { Footer } from '@/components/common/Footer';
import { InnFinderLogo } from '@/components/common/InnFinderLogo';
import { RouteLoadingOverlay } from '@/components/common/RouteLoadingOverlay';
import { NotificationModal } from '@/components/notification/NotificationModal';
import { ChatDrawer } from '@/components/chat/ChatDrawer';
import { ChatInboxModal } from '@/components/chat/ChatInboxModal';
import type { ChatConversationSummary } from '@/services/directChat.service';
import { useAuthStore } from '@/store/useAuthStore';
import { useDirectChatStore } from '@/store/useDirectChatStore';
import { useFavoriteStore } from '@/store/useFavoriteStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';

export const CustomerLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, isAdmin, isChuTro, logout } = useAuthStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const unreadChatCount = Object.keys(useDirectChatStore((s) => s.unreadByChannel)).length;
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const favoriteIds = useFavoriteStore((s) => s.favoriteIds);
  const lastSearchMode = useRoomFilterStore((s) => s.lastSearchMode);

  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [isChatInboxOpen, setIsChatInboxOpen] = useState(false);
  const [activeHeaderChat, setActiveHeaderChat] = useState<ChatConversationSummary | null>(null);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated && user?.maNguoiDung) {
      void fetchNotifications();
    }
  }, [isAuthenticated, user?.maNguoiDung, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(target)) {
        setIsAvatarMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setIsAvatarMenuOpen(false);
    useDirectChatStore.getState().reset();
    logout();
    toast.success('Đã đăng xuất khỏi tài khoản');
    navigate('/');
  };

  const isHomePage = location.pathname === '/';
  const isSearchPage = location.pathname.startsWith('/search');
  const isMapSearchPage = location.pathname.startsWith('/search/map');
  const isDiscoveryRoute =
    isHomePage ||
    isSearchPage ||
    location.pathname.startsWith('/room/') ||
    location.pathname === '/roommates';

  const initials = (user?.hoVaTen || user?.tenDangNhap || 'KH')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const searchPath = lastSearchMode === 'map' ? '/search/map' : '/search';

  const mainNavLinks = isAdmin
    ? [
        { label: 'Trang chủ', path: '/', icon: Home, end: true },
        { label: 'Tìm phòng', path: searchPath, icon: Search },
        { label: 'Tìm người ở ghép', path: '/roommates', icon: Users },
        { label: 'Yêu thích', path: '/favorites', icon: Heart },
      ]
    : [
        { label: 'Trang chủ', path: '/', icon: Home, end: true },
        { label: 'Tìm phòng', path: searchPath, icon: Search },
        ...(!isChuTro ? [{ label: 'Tìm người ở ghép', path: '/roommates', icon: Users }] : []),
        { label: 'Yêu thích', path: '/favorites', icon: Heart },
        { label: 'Lịch xem phòng', path: '/appointments', icon: Calendar },
      ];

  return (
    <div
      className={`bg-bg flex flex-col ${
        isMapSearchPage ? 'h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* TOP NAVBAR CỐ ĐỊNH */}
      <header className="h-16 shrink-0 backdrop-blur-md border-b border-border bg-surface/95 sticky top-0 z-40">
        <div className="max-w-[1440px] w-full h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 xl:gap-3">
          {/* Trái: Logo */}
          <div className="flex items-center shrink-0">
            <Link to="/" className="shrink-0 flex items-center">
              <InnFinderLogo variant="horizontal" size="sm" />
            </Link>
          </div>

          {/* Giữa: Điều hướng chính */}
          <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-1 shrink-0">
            {mainNavLinks.map((item) => {
              const Icon = item.icon;
              const isFav = item.path === '/favorites';
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 rounded-full text-[13px] xl:text-sm font-semibold transition-colors duration-[var(--dur-fast)] whitespace-nowrap ${
                      isActive
                        ? 'bg-accent-soft text-accent'
                        : 'text-text-secondary hover:text-text hover:bg-surface-muted'
                    }`
                  }
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isFav && favoriteIds.length > 0 ? 'fill-danger-text text-danger-text' : ''
                    }`}
                  />
                  <span>{item.label}</span>
                  {isFav && favoriteIds.length > 0 && (
                    <span
                      key={favoriteIds.length}
                      className="animate-heart-pop px-1.5 py-0.5 rounded-full bg-text text-white text-xs font-bold leading-none tabular-nums"
                    >
                      {favoriteIds.length}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Phải: CTA theo vai trò + Thông báo + Avatar dropdown (hoặc Đăng nhập/Đăng ký) */}
          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <Link
                    to="/admin/dashboard"
                    className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Shield className="w-3.5 h-3.5 text-teal-400" />
                    <span>Trang Quản trị</span>
                  </Link>
                ) : isChuTro ? (
                  <div className="hidden sm:flex items-center gap-2">
                    <Link
                      to="/landlord/dashboard"
                      className="hidden 2xl:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface hover:bg-surface-subtle border border-border text-text-secondary text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <Building2 className="w-3.5 h-3.5 text-accent" />
                      <span>Cổng Chủ trọ</span>
                    </Link>
                    <Link
                      to="/landlord/rooms/create"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Đăng phòng</span>
                    </Link>
                  </div>
                ) : null}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsNotificationModalOpen((prev) => !prev)}
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isNotificationModalOpen
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-slate-600 hover:text-teal-700 hover:bg-slate-100'
                    }`}
                    title="Thông báo"
                    aria-label="Xem thông báo"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-600 ring-2 ring-white" />
                    )}
                  </button>

                  <NotificationModal
                    isOpen={isNotificationModalOpen}
                    onClose={() => setIsNotificationModalOpen(false)}
                  />
                </div>

                {/* Icon Chat giữa Thông báo và Avatar */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationModalOpen(false);
                      setIsChatInboxOpen((prev) => !prev);
                    }}
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isChatInboxOpen
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-slate-600 hover:text-teal-700 hover:bg-slate-100'
                    }`}
                    title="Tin nhắn"
                    aria-label="Xem tin nhắn mới nhất"
                  >
                    <MessageCircle className="w-5 h-5" />
                    {unreadChatCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                        {unreadChatCount > 9 ? '9+' : unreadChatCount}
                      </span>
                    )}
                  </button>

                  <ChatInboxModal
                    isOpen={isChatInboxOpen}
                    onClose={() => setIsChatInboxOpen(false)}
                    onSelectConversation={(conv) => setActiveHeaderChat(conv)}
                  />
                </div>

                <div className="relative" ref={avatarMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsAvatarMenuOpen((prev) => !prev)}
                    aria-expanded={isAvatarMenuOpen}
                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
                      {user?.hinhDaiDien || user?.avatarUrl ? (
                        <img
                          src={user.hinhDaiDien || user.avatarUrl}
                          alt={user.hoVaTen || user.tenDangNhap}
                          width={32}
                          height={32}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </div>
                    <span className="hidden sm:inline text-sm font-semibold text-slate-800 max-w-[140px] truncate">
                      {user?.hoVaTen || user?.tenDangNhap}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  </button>

                  {isAvatarMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {user?.hoVaTen || user?.tenDangNhap}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {user?.email ||
                            (isAdmin
                              ? 'Quản trị viên'
                              : isChuTro
                                ? 'Chủ trọ đã xác thực'
                                : 'Khách thuê')}
                        </p>
                      </div>

                      {isAdmin ? (
                        <div className="py-1">
                          <Link
                            to="/admin/profile"
                            onClick={() => setIsAvatarMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                          >
                            <User className="w-4 h-4 text-teal-600" />
                            <span>Hồ sơ Quản trị</span>
                          </Link>
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setIsAvatarMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <Shield className="w-4 h-4" />
                            <span>Trang Quản trị</span>
                          </Link>
                        </div>
                      ) : (
                        <>
                          <div className="py-1">
                            <Link
                              to="/transactions"
                              onClick={() => setIsAvatarMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Receipt className="w-4 h-4 text-slate-500" />
                              <span>Lịch sử giao dịch</span>
                            </Link>
                            {!isChuTro && (
                              <Link
                                to="/roommates/my-applications"
                                onClick={() => setIsAvatarMenuOpen(false)}
                                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                              >
                                <ClipboardList className="w-4 h-4 text-slate-500" />
                                <span>Đơn ở ghép của tôi</span>
                              </Link>
                            )}
                            <Link
                              to="/profile"
                              onClick={() => setIsAvatarMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <User className="w-4 h-4 text-slate-500" />
                              <span>Hồ sơ</span>
                            </Link>
                            <Link
                              to="/notifications"
                              onClick={() => setIsAvatarMenuOpen(false)}
                              className="flex items-center justify-between gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <span className="flex items-center gap-2.5">
                                <Bell className="w-4 h-4 text-slate-500" />
                                <span>Thông báo</span>
                              </span>
                              {unreadCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white leading-none">
                                  {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                              )}
                            </Link>
                            <Link
                              to="/complaints"
                              onClick={() => setIsAvatarMenuOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <AlertTriangle className="w-4 h-4 text-slate-500" />
                              <span>Khiếu nại &amp; Hỗ trợ</span>
                            </Link>
                          </div>

                          <div className="border-t border-slate-100 py-1">
                            {isChuTro ? (
                              <>
                                <Link
                                  to="/landlord/dashboard"
                                  onClick={() => setIsAvatarMenuOpen(false)}
                                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                                >
                                  <Building2 className="w-4 h-4" />
                                  <span>Cổng Chủ trọ</span>
                                </Link>
                                <Link
                                  to="/landlord/rooms/create"
                                  onClick={() => setIsAvatarMenuOpen(false)}
                                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                                >
                                  <PlusCircle className="w-4 h-4" />
                                  <span>Đăng phòng mới</span>
                                </Link>
                              </>
                            ) : (
                              <Link
                                to="/profile?tab=upgrade"
                                onClick={() => setIsAvatarMenuOpen(false)}
                                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                              >
                                <Building2 className="w-4 h-4" />
                                <span>Đăng ký làm Chủ trọ</span>
                              </Link>
                            )}
                          </div>
                        </>
                      )}

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/register"
                  state={{ authBackground: location }}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Đăng ký</span>
                </Link>
                <Link
                  to="/login"
                  state={{ authBackground: location }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* THANH ĐỊA CHỈ (BREADCRUMB) CHO MỌI TRANG CON */}
      {!isHomePage && !location.pathname.startsWith('/room/') && <AppBreadcrumb />}

      {/* NỘI DUNG MÀN HÌNH (padding đáy cho bottom tab bar mobile) */}
      <main
        className={`relative flex-1 flex flex-col ${
          isMapSearchPage
            ? 'min-h-0 overflow-hidden pb-16 lg:pb-0'
            : !isDiscoveryRoute
              ? 'py-6 sm:py-8 pb-24 lg:pb-10'
              : 'pb-20 lg:pb-0'
        }`}
      >
        <Outlet />
        <RouteLoadingOverlay />
      </main>

      {/* Footer hiển thị ở Trang chủ, Tìm kiếm danh sách & Chi tiết phòng (không chèn ở Map split view) */}
      {isDiscoveryRoute && !isMapSearchPage && <Footer />}

      {/* Mobile Bottom Tab Bar (4 mục) */}
      <BottomTabBar />
      {(location.pathname === '/' || location.pathname === '/search' ||
        location.pathname === '/search/map' ||
        /^\/room\/[^/]+\/?$/.test(location.pathname) || location.pathname === '/favorites') && <RoomChatbot />}

      <ChatDrawer
        open={Boolean(activeHeaderChat)}
        channelType={activeHeaderChat?.contextType || 'BOOKING'}
        contextId={activeHeaderChat?.contextId || ''}
        onClose={() => setActiveHeaderChat(null)}
        fallbackTitle={activeHeaderChat?.title}
      />
    </div>
  );
};
