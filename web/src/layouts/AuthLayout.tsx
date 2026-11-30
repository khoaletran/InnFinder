import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Card } from '@heroui/react';
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { InnFinderLogo } from '@/components/common/InnFinderLogo';

const VALUE_POINTS = [
  {
    icon: ShieldCheck,
    title: 'Tin đăng kiểm duyệt thực tế',
    description: 'Ảnh phòng, giá điện nước và thông tin chủ trọ được rà soát trước khi hiển thị.',
  },
  {
    icon: CheckCircle2,
    title: 'Cọc xem phòng hoàn 100% nếu không thuê',
    description: 'Chủ trọ trả lại tiền cọc ngay tại buổi xem phòng, không phát sinh phí ẩn.',
  },
  {
    icon: MapPin,
    title: 'Định vị chính xác trên bản đồ',
    description: 'Kiểm tra khoảng cách đi học, đi làm trước khi đặt lịch xem.',
  },
];

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="w-full bg-surface border-b border-border px-4 sm:px-6 h-16 flex items-center justify-between z-10 shrink-0">
        <Link to="/" className="flex items-center gap-2.5">
          <InnFinderLogo variant="horizontal" size="sm" />
        </Link>
        <div className="flex items-center gap-4 text-sm text-text-secondary">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-medium hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Về trang chủ
          </Link>
          <span className="hidden sm:inline text-border-strong">|</span>
          <span className="hidden sm:inline text-xs text-text-muted">
            Hỗ trợ: <strong className="text-accent font-semibold tabular-nums">1900 6868</strong>
          </span>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2">
        {/* Cột trái: Bối cảnh thương hiệu & bảo chứng (chỉ hiện trên desktop) */}
        <section className="hidden lg:flex flex-col justify-center bg-sidebar-bg text-white px-12 xl:px-16 py-12 border-r border-[var(--sidebar-border)]">
          <div className="max-w-md space-y-8">
            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
                Tìm trọ minh bạch, đặt lịch xem phòng an toàn.
              </h1>
              <p className="text-sm leading-relaxed text-[var(--sidebar-text)]">
                Quản lý lịch xem phòng, theo dõi trạng thái hoàn cọc và kết nối trực tiếp với chủ trọ uy tín tại một nơi.
              </p>
            </div>

            <ul className="space-y-4">
              {VALUE_POINTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-start gap-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-icon)] mt-0.5">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                      <p className="text-xs leading-relaxed text-[var(--sidebar-text)] mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Cột phải: Form Auth */}
        <section className="flex items-center justify-center p-4 sm:p-8 lg:p-12">
          <Card className="w-full max-w-md bg-surface rounded-[var(--radius-modal)] shadow-[var(--shadow-card-hover)] border border-border p-6 sm:p-8">
            <Card.Content className="p-0">
              <Outlet />
            </Card.Content>
          </Card>
        </section>
      </main>
    </div>
  );
};
