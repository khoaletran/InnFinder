import { useEffect, useRef } from 'react';

interface UseInfiniteScrollSentinelOptions {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  itemCount: number;
  /** Ngưỡng 0..1 (mặc định 0.75 = 75% danh sách) để kích hoạt tải trang tiếp theo trước khi chạm đáy */
  triggerRatio?: number;
}

/**
 * Trả về index phần tử cần gắn sentinel ref (khoảng 75% danh sách hiện tại)
 * và ref để gắn vào phần tử đó hoặc phần tử cuối danh sách.
 */
export function useInfiniteScrollSentinel<T extends HTMLElement = HTMLDivElement>({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  itemCount,
  triggerRatio = 0.75,
}: UseInfiniteScrollSentinelOptions) {
  const sentinelRef = useRef<T | null>(null);
  const triggerIndex =
    itemCount > 0 ? Math.max(0, Math.min(itemCount - 1, Math.floor(itemCount * triggerRatio) - 1)) : -1;

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px 240px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, itemCount, triggerIndex]);

  return { sentinelRef, triggerIndex };
}
