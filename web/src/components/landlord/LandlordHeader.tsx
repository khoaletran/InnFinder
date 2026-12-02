import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Menu, ShieldCheck, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { landlordService } from '@/services/landlord.service';
import { useLandlordNotifications } from './useLandlordNotifications';
import { formatVND } from '@/utils/formatters';
import { NotificationPopover } from './NotificationModal';

interface LandlordHeaderProps {
  title?: string;
  subtitle?: string;
  onOpenMenu?: () => void;
}

export const LandlordHeader: React.FC<LandlordHeaderProps> = ({
  title = 'Tổng quan Chủ trọ',
  subtitle,
  onOpenMenu,
}) => {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const unreadCount = useLandlordNotifications().unreadCount;

  useEffect(() => {
    if (!showNotifications) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !notificationRef.current?.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNotifications(false);
        notificationButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifications]);

  const { data: walletInfo, isError: walletError } = useQuery({
    queryKey: ['landlord', 'wallet'],
    queryFn: landlordService.getWalletInfo,
  });

  const soDu = walletInfo?.soDu ?? 0;
  const diemUyTin = walletInfo?.diemUyTin ?? 100;

  return (
    <header className="h-16 bg-surface border-b border-border sticky top-0 z-[35] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2.5 min-w-0">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Mở menu Chủ trọ"
            className="lg:hidden p-2 -ml-1 rounded-[var(--radius-control)] text-text-secondary hover:bg-surface-muted cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-text tracking-tight truncate">{title}</h1>
          {subtitle && <p className="text-xs text-text-muted font-medium truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/landlord/wallet')}
          className="flex items-center gap-2 px-3 py-1.5 bg-accent-soft hover:bg-accent-soft/80 border border-accent-border rounded-[var(--radius-control)] transition-colors cursor-pointer"
        >
          <div className="w-6 h-6 rounded-[var(--radius-badge)] bg-accent text-white flex items-center justify-center shrink-0">
            <Wallet className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <span className="block text-[10px] font-medium text-accent leading-none">
              Số dư ví
            </span>
            <span className="text-xs font-bold text-text tabular-nums">
              {walletError ? 'Lỗi tải ví' : walletInfo ? formatVND(soDu) : 'Đang tải…'}
            </span>
          </div>
        </button>

        <div
          title="Điểm uy tín Chủ trọ"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-highlight-soft border border-highlight-border rounded-[var(--radius-control)]"
        >
          <ShieldCheck className="w-4 h-4 text-highlight" />
          <span className="text-xs font-bold text-highlight tabular-nums">{diemUyTin} điểm</span>
        </div>

        <div ref={notificationRef} className="relative">
          <button
            ref={notificationButtonRef}
            type="button"
            onClick={() => setShowNotifications((open) => !open)}
            title="Thông báo"
            aria-label="Thông báo"
            aria-expanded={showNotifications}
            aria-controls={showNotifications ? 'landlord-notifications' : undefined}
            className="w-9 h-9 rounded-[var(--radius-control)] flex items-center justify-center text-text-secondary hover:bg-surface-muted transition-colors relative cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-danger-text ring-2 ring-surface" />
            )}
          </button>
          <NotificationPopover
            isOpen={showNotifications}
            onClose={() => setShowNotifications(false)}
          />
        </div>
      </div>
    </header>
  );
};
