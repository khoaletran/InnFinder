import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/useAuthStore';
import { Outlet, useLocation } from 'react-router-dom';
import { LandlordHeader } from '@/components/landlord/LandlordHeader';
import { LandlordSidebar } from '@/components/landlord/LandlordSidebar';
import { RouteLoadingOverlay } from '@/components/common/RouteLoadingOverlay';

const LandlordContent: React.FC = () => {
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const getPageTitle = (pathname: string) => {
    if (pathname.includes('/rooms/create')) {
      return { title: 'Đăng phòng trọ mới' };
    }
    if (pathname.includes('/rooms/edit')) {
      return { title: 'Chỉnh sửa phòng trọ' };
    }
    if (pathname.includes('/rooms')) {
      return { title: 'Quản lý phòng trọ' };
    }
    if (pathname.includes('/appointments')) {
      return { title: 'Lịch hẹn xem phòng' };
    }
    if (pathname.includes('/wallet')) {
      return { title: 'Ví & Quản lý dòng tiền' };
    }
    if (pathname.includes('/reviews')) {
      return { title: 'Đánh giá từ khách thuê' };
    }
    if (pathname.includes('/complaints')) {
      return { title: 'Khiếu nại & Tranh chấp' };
    }
    if (pathname.includes('/profile')) {
      return { title: 'Hồ sơ Chủ trọ' };
    }
    return { title: 'Tổng quan Chủ trọ' };
  };

  const { title } = getPageTitle(location.pathname);

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <LandlordSidebar
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        <LandlordHeader
          title={title}
          onOpenMenu={() => setMobileNavOpen(true)}
        />
        <main className="relative flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto overflow-x-clip">
          <Outlet />
          <RouteLoadingOverlay />
        </main>
      </div>
    </div>
  );
};

function LandlordSession() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: {
    staleTime: 15000, refetchOnWindowFocus: true, retry: 1,
  } } }));
  return <QueryClientProvider client={client}><LandlordContent /></QueryClientProvider>;
}

export const LandlordLayout: React.FC = () => {
  const userId = useAuthStore((state) => state.user?.maNguoiDung);
  const token = useAuthStore((state) => state.token);
  return <LandlordSession key={`${userId}:${token}`} />;
};
