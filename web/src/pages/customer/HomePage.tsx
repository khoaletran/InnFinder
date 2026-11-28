import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, MapPin, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/common/PageContainer';
import { PopularAreaCard } from '@/components/room/PopularAreaCard';
import { DepositMechanismSection } from '@/components/room/landing/DepositMechanismSection';
import { FaqSection } from '@/components/room/landing/FaqSection';
import { FeaturedRoomsSection } from '@/components/room/landing/FeaturedRoomsSection';
import { RoommateLanding } from '@/components/roommate/RoommateCards';
import { HeroSection } from '@/components/room/landing/HeroSection';
import { roomService } from '@/services/room.service';
import { useAuthStore } from '@/store/useAuthStore';
import { formatVNDShort } from '@/utils/formatters';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isChuTro } = useAuthStore();

  const {
    data: popularAreas = [],
    isLoading: areasLoading,
    isError: areasError,
    refetch: refetchAreas,
  } = useQuery({
    queryKey: ['rooms', 'popular-areas'],
    queryFn: roomService.getPopularAreas,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  const handleLandlordAction = () => {
    if (isAuthenticated && isChuTro) {
      navigate('/landlord/rooms/create');
      return;
    }
    if (isAuthenticated) {
      navigate('/profile');
      return;
    }
    navigate('/register');
  };

  const areasGridClass =
    popularAreas.length <= 1
      ? 'grid-cols-1 max-w-sm'
      : popularAreas.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : popularAreas.length <= 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';

  return (
    <div className="flex-1 bg-bg flex flex-col">
      {/* 1. Hero Section (bg-surface) */}
      <HeroSection />

      {/* 2. Khu vực phổ biến (bg-bg, co giãn theo số lượng dữ liệu) */}
      <PageContainer width="wide" className="py-9 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-text tracking-tight">
              Khu vực phổ biến
            </h2>
            <p className="text-sm text-text-muted mt-0.5">
              Khám phá nhanh các khu vực có nhiều phòng đang mở cho thuê.
            </p>
          </div>
          <Link
            to="/search/map"
            className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 shrink-0"
          >
            <span>Xem bản đồ</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {areasLoading ? (
          <div
            aria-label="Đang tải khu vực phổ biến"
            aria-busy="true"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="h-44 sm:h-48 rounded-[var(--radius-card)] bg-surface-muted animate-pulse"
              />
            ))}
          </div>
        ) : areasError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-card)] border border-border bg-surface p-6 text-sm text-text-secondary"
          >
            <p>Chưa tải được khu vực phổ biến.</p>
            <button
              type="button"
              onClick={() => void refetchAreas()}
              className="mt-2 font-semibold text-accent hover:underline cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : popularAreas.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-border bg-surface p-6 text-sm text-text-secondary">
            Chưa có khu vực đủ thông tin để hiển thị. Bạn có thể xem các phòng đang đăng trên bản đồ.
          </p>
        ) : (
          <div className={`grid ${areasGridClass} gap-4`}>
            {popularAreas.map((area) => (
              <PopularAreaCard
                key={area.keyword}
                name={area.name}
                roomCountText={
                  area.roomCount +
                  ' phòng' +
                  (area.minPrice !== null
                    ? ', từ ' + formatVNDShort(area.minPrice)
                    : '')
                }
                keyword={area.keyword}
                imageUrl={area.imageUrl}
              />
            ))}
            {popularAreas.length === 3 && (
              <Link
                to="/search/map"
                className="group relative h-48 sm:h-56 rounded-2xl border border-dashed border-border-strong bg-surface p-5 flex flex-col justify-between text-left hover:border-accent transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-text group-hover:text-accent transition-colors">
                    Khám phá trên bản đồ
                  </h3>
                  <p className="text-xs text-text-muted mt-1 flex items-center gap-1">
                    <span>Xem tất cả khu vực đang cho thuê</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </p>
                </div>
              </Link>
            )}
          </div>
        )}
      </PageContainer>

      {/* 3. Phòng nổi bật (bg-surface, đã tích hợp tab Dành cho bạn / Mới nhất / Giá tốt) */}
      <FeaturedRoomsSection />

      {/* 4. Tìm người ở ghép (bg-bg) */}
      {!isChuTro && <RoommateLanding />}

      {/* 5. Quy trình đặt lịch & Bảo chứng cọc 4 bước (bg-surface) */}
      <div id="deposit-mechanism" className="scroll-mt-20">
        <DepositMechanismSection />
      </div>

      {/* 6. Câu hỏi thường gặp (bg-bg) */}
      <FaqSection />

      {/* 6. Final Conversion CTA */}
      <section className="bg-sidebar-bg text-white py-12 border-t border-[var(--sidebar-border)]">
        <PageContainer width="wide">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Sẵn sàng tìm phòng ưng ý hoặc cho thuê phòng minh bạch?
              </h2>
              <p className="text-sm text-[var(--sidebar-text)]">
                Trải nghiệm tìm kiếm trên bản đồ, đặt lịch xem phòng an toàn và quản lý giao dịch rõ ràng ngay hôm nay.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/search')}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[var(--radius-control)] bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Tìm phòng ngay</span>
              </button>
              <button
                type="button"
                onClick={handleLandlordAction}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[var(--radius-control)] bg-white/10 hover:bg-white/15 text-white border border-white/20 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>Đăng tin cho thuê</span>
              </button>
            </div>
          </div>
        </PageContainer>
      </section>
    </div>
  );
};
