import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, BadgeCheck, CalendarCheck2, CheckCircle2, Map, Search, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/common/PageContainer';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';

const DEPOSIT_STEPS = [
  {
    step: '01',
    title: 'Đặt lịch & giữ chỗ',
    desc: 'Chọn khung giờ xem thực tế, cọc giữ lịch tạm giữ an toàn trên hệ thống.',
  },
  {
    step: '02',
    title: 'Xem phòng trực tiếp',
    desc: 'Gặp chủ trọ kiểm tra phòng, giá điện nước và hợp đồng rõ ràng.',
  },
  {
    step: '03',
    title: 'Hoàn 100% nếu không thuê',
    desc: 'Chủ trọ hoàn cọc trực tiếp tại buổi xem; sàn chỉ thu phí khi hai bên chốt thuê.',
  },
] as const;

export function HeroSection() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function goToSearch(useDescription: boolean) {
    const keyword = useDescription ? query.trim() : '';
    const filters = useRoomFilterStore.getState();
    filters.resetFilter();
    filters.setKeyword(keyword);
    if (!useDescription) {
      navigate('/search/map');
      return;
    }
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    navigate({ pathname: '/search', search: params.toString() });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    goToSearch(true);
  }

  return (
    <section className="border-b border-border bg-surface py-10 sm:py-14">
      <PageContainer width="wide">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Cột trái: Thông điệp & thanh tìm kiếm */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-[-0.025em] text-text leading-[1.14]">
                Tìm phòng trọ minh bạch, đặt lịch xem an toàn
              </h1>
              <p className="max-w-[54ch] text-sm sm:text-base leading-relaxed text-text-secondary">
                Kiểm duyệt từng tin đăng, công khai giá điện nước và hoàn lại toàn bộ cọc giữ lịch nếu bạn không thuê.
              </p>
            </div>

            <form
              onSubmit={submit}
              className="flex w-full max-w-2xl flex-col gap-2 rounded-[var(--radius-card)] border border-border-strong bg-bg p-1.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center focus-within:border-accent focus-within:bg-surface transition-colors duration-[var(--dur-fast)]"
            >
              <label className="flex min-w-0 flex-1 items-center gap-2.5 px-3">
                <Search aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                <span className="sr-only">Mô tả phòng bạn cần</span>
                <input
                  className="h-11 min-w-0 w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nhập tên đường, quận hoặc mô tả phòng cần tìm…"
                />
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="inline-flex flex-1 sm:flex-none h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover active:scale-[0.98] transition-[background-color,transform] duration-[var(--dur-instant)] cursor-pointer"
                >
                  Tìm phòng
                </button>
                <button
                  type="button"
                  onClick={() => goToSearch(false)}
                  className="inline-flex flex-1 sm:flex-none h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-border-strong bg-surface px-4 text-sm font-semibold text-text-secondary hover:border-accent hover:text-accent active:scale-[0.98] transition-[color,border-color,transform] duration-[var(--dur-instant)] cursor-pointer"
                >
                  <Map aria-hidden="true" className="size-4" />
                  <span>Xem bản đồ</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl pt-1">
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-bg px-3.5 py-2.5">
                <ShieldCheck aria-hidden="true" className="size-4 text-accent shrink-0" />
                <span className="text-xs font-semibold text-text">Cọc hoàn 100% nếu không thuê</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-bg px-3.5 py-2.5">
                <CheckCircle2 aria-hidden="true" className="size-4 text-accent shrink-0" />
                <span className="text-xs font-semibold text-text">Phí dịch vụ khách thuê 0 đ</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-bg px-3.5 py-2.5">
                <BadgeCheck aria-hidden="true" className="size-4 text-accent shrink-0" />
                <span className="text-xs font-semibold text-text">Tin đăng được kiểm duyệt</span>
              </div>
            </div>
          </div>

          {/* Cột phải: Thẻ minh họa cơ chế cọc giữ lịch */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-bg p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent shrink-0">
                    <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-text">Bảo chứng cọc giữ lịch</p>
                    <p className="text-xs text-text-muted">Quy trình đối soát minh bạch 2 chiều</p>
                  </div>
                </div>
                <a
                  href="#deposit-mechanism"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover shrink-0"
                >
                  <span>Chi tiết</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <ol className="space-y-3">
                {DEPOSIT_STEPS.map((item) => (
                  <li
                    key={item.step}
                    className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3"
                  >
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-accent/10 px-1.5 text-[11px] font-bold text-accent tabular-nums">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text">{item.title}</p>
                      <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
