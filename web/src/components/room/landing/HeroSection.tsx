import { useState } from 'react';
import type { FormEvent } from 'react';
import { BadgeCheck, CheckCircle2, Map, Search, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/common/PageContainer';
import { useRoomFilterStore } from '@/store/useRoomFilterStore';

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
    <section className="border-b border-border bg-surface py-10 sm:py-12">
      <PageContainer width="wide">
        <div className="mx-auto max-w-[820px] text-center space-y-5">
          <div className="space-y-2.5">
            <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-text leading-[1.15] sm:text-4xl">
              Tìm phòng trọ minh bạch, đặt lịch xem an toàn
            </h1>
            <p className="mx-auto max-w-[54ch] text-sm sm:text-base leading-relaxed text-text-secondary">
              Kiểm duyệt từng tin đăng, công khai giá điện nước và hoàn lại toàn bộ cọc giữ lịch nếu bạn không thuê.
            </p>
          </div>

          <form
            onSubmit={submit}
            className="mx-auto flex w-full max-w-3xl flex-col gap-2 rounded-[var(--radius-card)] border border-border-strong bg-bg p-1.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center focus-within:border-accent focus-within:bg-surface transition-colors duration-[var(--dur-fast)]"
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

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-[13px] text-text-secondary">
            <div className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="size-4 text-accent shrink-0" />
              <span className="font-medium text-text">Cọc hoàn 100% nếu không thuê</span>
            </div>
            <span aria-hidden="true" className="hidden sm:inline text-border-strong">·</span>
            <div className="inline-flex items-center gap-1.5">
              <CheckCircle2 aria-hidden="true" className="size-4 text-accent shrink-0" />
              <span className="font-medium text-text">Phí dịch vụ khách thuê 0 đ</span>
            </div>
            <span aria-hidden="true" className="hidden sm:inline text-border-strong">·</span>
            <div className="inline-flex items-center gap-1.5">
              <BadgeCheck aria-hidden="true" className="size-4 text-accent shrink-0" />
              <span className="font-medium text-text">Tin đăng được kiểm duyệt</span>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
