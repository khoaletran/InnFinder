import { flushSync } from 'react-dom';
import type { NavigateFunction, NavigateOptions, To } from 'react-router-dom';

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function navigateWithViewTransition(
  navigate: NavigateFunction,
  to: To,
  options?: NavigateOptions,
  sourceEl?: HTMLElement | null,
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    navigate(to, options);
    return;
  }

  const doc = document as DocumentWithViewTransition;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (!doc.startViewTransition || prefersReducedMotion) {
    navigate(to, options);
    return;
  }

  if (sourceEl) {
    sourceEl.style.viewTransitionName = 'room-hero-image';
  }

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        navigate(to, options);
      });
    });

    void transition.finished.finally(() => {
      if (sourceEl) {
        sourceEl.style.viewTransitionName = '';
      }
    });
  } catch {
    if (sourceEl) {
      sourceEl.style.viewTransitionName = '';
    }
    navigate(to, options);
  }
}
