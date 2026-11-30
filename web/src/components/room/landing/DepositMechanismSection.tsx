import React from 'react';
import { CalendarCheck, CheckSquare, Eye, Search } from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';

const STEPS = [
  { step: 'Bước 1', title: 'Chọn phòng phù hợp', description: 'Lọc theo vị trí, mức giá, diện tích và xem tọa độ thực tế.', icon: Search },
  { step: 'Bước 2', title: 'Đặt lịch & giữ chỗ', description: 'Chọn khung giờ hẹn, nộp cọc giữ chân theo loại phòng.', icon: CalendarCheck },
  { step: 'Bước 3', title: 'Xem phòng & nhận cọc', description: 'Chủ trọ dẫn xem thực tế và hoàn 100% cọc trực tiếp cho bạn.', icon: Eye },
  { step: 'Bước 4', title: 'Xác nhận quyết định', description: 'Hai bên bấm thuê hoặc không thuê độc lập ngay trên ứng dụng.', icon: CheckSquare },
];

export const DepositMechanismSection: React.FC = () => (
  <section aria-labelledby="viewing-process-title" className="border-y border-border bg-surface py-9 sm:py-10">
    <PageContainer width="wide" className="space-y-5">
      <div>
        <h2 id="viewing-process-title" className="text-xl font-extrabold tracking-tight text-text sm:text-2xl">
          Xem phòng trong 4 bước
        </h2>
        <p className="text-sm text-text-muted mt-0.5">
          Quy trình giữ chỗ minh bạch, bảo vệ cả người đi thuê và chủ trọ.
        </p>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border rounded-[var(--radius-card)] border border-border bg-surface overflow-hidden">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.step}
              className="p-5 flex flex-col gap-3 transition-colors duration-[var(--dur-fast)] hover:bg-surface-subtle"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-[var(--radius-badge)] bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                  {item.step}
                </span>
                <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-control)] border border-border bg-bg text-accent">
                  <Icon className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-text">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{item.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </PageContainer>
  </section>
);
