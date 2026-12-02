import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarCheck,
  CreditCard,
  Heart,
  Home,
  LayoutDashboard,
  Layers,
  MessageCircle,
  Receipt,
  Search,
  Star,
  User,
  Users,
  Wallet,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: LucideIcon;
  end?: boolean;
  group?: string;
}

export const PUBLIC_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Trang chủ', path: '/', icon: Home, end: true },
  { label: 'Tìm phòng', path: '/search', icon: Search },
  { label: 'Ở ghép', path: '/roommates', icon: Users },
  { label: 'Yêu thích', path: '/favorites', icon: Heart },
];

export const CUSTOMER_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Trang chủ', path: '/', icon: Home, end: true, group: 'Khám phá & Đặt lịch' },
  { label: 'Tìm phòng & Bản đồ', path: '/search', icon: Search, group: 'Khám phá & Đặt lịch' },
  { label: 'Ở ghép', path: '/roommates', icon: Users, group: 'Khám phá & Đặt lịch' },
  { label: 'Phòng yêu thích', path: '/favorites', icon: Heart, group: 'Khám phá & Đặt lịch' },
  { label: 'Lịch xem phòng', path: '/appointments', icon: Calendar, group: 'Khám phá & Đặt lịch' },
  { label: 'Lịch sử giao dịch', path: '/transactions', icon: Receipt, group: 'Tài khoản & Giao dịch' },
  { label: 'Thông báo', path: '/notifications', icon: Bell, group: 'Tài khoản & Giao dịch' },
  { label: 'Hồ sơ cá nhân', path: '/profile', icon: User, group: 'Tài khoản & Giao dịch' },
  { label: 'Khiếu nại & Hỗ trợ', path: '/complaints', icon: AlertTriangle, group: 'Tài khoản & Giao dịch' },
];

export const LANDLORD_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Tổng quan Chủ trọ', path: '/landlord/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Tin nhắn', path: '/landlord/chat', icon: MessageCircle, group: 'Vận hành hằng ngày' },
  { label: 'Lịch hẹn xem phòng', path: '/landlord/appointments', icon: CalendarCheck, group: 'Vận hành hằng ngày' },
  { label: 'Quản lý phòng trọ', path: '/landlord/rooms', icon: Building2, group: 'Vận hành hằng ngày' },
  { label: 'Ví & Rút tiền', path: '/landlord/wallet', icon: Wallet, group: 'Tài chính & Hiệu quả' },
  { label: 'Thống kê & Tối ưu', path: '/landlord/statistics', icon: BarChart3, group: 'Tài chính & Hiệu quả' },
  { label: 'Đánh giá', path: '/landlord/reviews', icon: Star, group: 'Phản hồi' },
  { label: 'Khiếu nại', path: '/landlord/complaints', icon: AlertTriangle, group: 'Phản hồi' },
  { label: 'Thông báo', path: '/landlord/notifications', icon: Bell, group: 'Phản hồi' },
];

export const ADMIN_NAV_ITEMS: NavItemConfig[] = [
  { label: 'Tổng quan sàn', path: '/admin/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Thông báo', path: '/admin/notifications', icon: Bell, group: 'Cần xử lý' },
  { label: 'Xử lý khiếu nại', path: '/admin/complaints', icon: AlertTriangle, group: 'Cần xử lý' },
  { label: 'Kiểm duyệt phòng', path: '/admin/posts', icon: Building2, group: 'Cần xử lý' },
  { label: 'Bài đăng ở ghép', path: '/admin/roommates', icon: Users, group: 'Cần xử lý' },
  { label: 'Kiểm duyệt đánh giá', path: '/admin/reviews', icon: Star, group: 'Cần xử lý' },
  { label: 'Người dùng & CCCD', path: '/admin/users', icon: Users, group: 'Cần xử lý' },
  { label: 'Giám sát lịch xem', path: '/admin/viewings', icon: CalendarCheck, group: 'Giám sát' },
  { label: 'Sổ cái giao dịch', path: '/admin/transactions', icon: CreditCard, group: 'Giám sát' },
  { label: 'Thống kê doanh thu', path: '/admin/statistics', icon: BarChart3, group: 'Báo cáo' },
  { label: 'Danh mục & Phí sàn', path: '/admin/categories', icon: Layers, group: 'Cấu hình' },
];
