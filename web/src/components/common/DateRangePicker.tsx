import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface DateRangePickerProps {
  fromDate: string;
  toDate: string;
  onChange: (fromDate: string, toDate: string) => void;
  placeholder?: string;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplayDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function getMonthGrid(monthStart: Date): Array<Date | null> {
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const firstDayJs = new Date(year, month, 1).getDay(); // 0=CN..6=T7
  const leadingEmpty = (firstDayJs + 6) % 7; // Convert to T2=0..CN=6
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<Date | null> = [];
  for (let i = 0; i < leadingEmpty; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  fromDate,
  toDate,
  onChange,
  placeholder = 'Chọn khoảng ngày',
}) => {
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(fromDate);
  const [draftEnd, setDraftEnd] = useState(toDate);
  const [hoverDate, setHoverDate] = useState('');
  const [viewMonth, setViewMonth] = useState<Date>(() =>
    startOfMonth(parseIsoDate(fromDate) ?? new Date()),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open) {
      setDraftStart(fromDate);
      setDraftEnd(toDate);
      setHoverDate('');
      setViewMonth(startOfMonth(parseIsoDate(fromDate) ?? new Date()));
    }
    setOpen((prev) => !prev);
  };

  const handleDayClick = (iso: string) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(iso);
      setDraftEnd('');
      return;
    }
    const [start, end] = iso < draftStart ? [iso, draftStart] : [draftStart, iso];
    setDraftStart(start);
    setDraftEnd(end);
    setHoverDate('');
    onChange(start, end);
    setOpen(false);
  };

  const applyPreset = (start: string, end: string) => {
    setDraftStart(start);
    setDraftEnd(end);
    setHoverDate('');
    onChange(start, end);
    setOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDraftStart('');
    setDraftEnd('');
    setHoverDate('');
    onChange('', '');
    setOpen(false);
  };

  // Xác định dải ngày đang hiển thị (hoặc preview khi rê chuột)
  const [rangeStart, rangeEnd] = useMemo(() => {
    if (!draftStart) return ['', ''];
    if (draftEnd) return [draftStart, draftEnd];
    if (hoverDate) {
      return hoverDate < draftStart ? [hoverDate, draftStart] : [draftStart, hoverDate];
    }
    return [draftStart, draftStart];
  }, [draftStart, draftEnd, hoverDate]);

  const hasValue = Boolean(fromDate || toDate);
  const triggerLabel =
    fromDate && toDate
      ? fromDate === toDate
        ? formatDisplayDate(fromDate)
        : `${formatDisplayDate(fromDate)} – ${formatDisplayDate(toDate)}`
      : fromDate
        ? `Từ ${formatDisplayDate(fromDate)}`
        : toDate
          ? `Đến ${formatDisplayDate(toDate)}`
          : placeholder;

  const leftMonth = viewMonth;
  const rightMonth = useMemo(() => addMonths(viewMonth, 1), [viewMonth]);

  const presets = useMemo(() => {
    const now = new Date();
    const today = toIsoDate(now);
    const d7 = new Date(now);
    d7.setDate(now.getDate() - 6);
    const d30 = new Date(now);
    d30.setDate(now.getDate() - 29);
    const monthStart = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
    return [
      { label: 'Hôm nay', start: today, end: today },
      { label: '7 ngày qua', start: toIsoDate(d7), end: today },
      { label: '30 ngày qua', start: toIsoDate(d30), end: today },
      { label: 'Tháng này', start: monthStart, end: today },
    ];
  }, []);

  const renderMonth = (monthDate: Date, isRightPanel = false) => {
    const cells = getMonthGrid(monthDate);
    const title = `Tháng ${monthDate.getMonth() + 1}, ${monthDate.getFullYear()}`;
    return (
      <div className={isRightPanel ? 'hidden md:block' : ''}>
        <div className="flex items-center justify-between mb-3 px-1">
          {!isRightPanel ? (
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, -1))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
              aria-label="Tháng trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <span className="w-7" />
          )}
          <span className="text-xs font-bold text-slate-800">{title}</span>
          {isRightPanel ? (
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
              aria-label="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors md:invisible"
              aria-label="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 mb-1.5">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="h-7 flex items-center justify-center text-[11px] font-semibold text-slate-400"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((dateObj, idx) => {
            if (!dateObj) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }
            const iso = toIsoDate(dateObj);
            const isStart = Boolean(rangeStart && iso === rangeStart);
            const isEnd = Boolean(rangeEnd && iso === rangeEnd);
            const inRange = Boolean(rangeStart && rangeEnd && iso >= rangeStart && iso <= rangeEnd);
            const isSingle = isStart && isEnd;
            const isToday = iso === todayIso;

            const rangeBg =
              inRange && !isSingle
                ? isStart
                  ? 'bg-teal-50 rounded-l-full'
                  : isEnd
                    ? 'bg-teal-50 rounded-r-full'
                    : 'bg-teal-50'
                : '';

            return (
              <div
                key={iso}
                className={`h-9 flex items-center justify-center ${rangeBg}`}
                onMouseEnter={() => {
                  if (draftStart && !draftEnd) setHoverDate(iso);
                }}
              >
                <button
                  type="button"
                  onClick={() => handleDayClick(iso)}
                  className={`w-9 h-9 rounded-full text-xs flex items-center justify-center transition-colors cursor-pointer ${
                    isStart || isEnd
                      ? 'bg-teal-600 text-white font-bold shadow-xs'
                      : inRange
                        ? 'text-teal-900 font-semibold hover:bg-teal-100'
                        : 'text-slate-700 font-medium hover:bg-slate-100'
                  } ${isToday && !isStart && !isEnd ? 'ring-1 ring-inset ring-teal-500/60' : ''}`}
                >
                  {dateObj.getDate()}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
          hasValue || open
            ? 'bg-teal-50 text-teal-800 border-teal-500'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
        }`}
      >
        <Calendar className="w-3.5 h-3.5 shrink-0 text-teal-600" />
        <span>{triggerLabel}</span>
        {hasValue && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Xóa khoảng ngày"
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleClear();
            }}
            className="ml-0.5 p-0.5 rounded-full hover:bg-teal-100 text-teal-700"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:right-0 sm:w-[330px] md:w-[620px] bg-white rounded-2xl border border-slate-200 shadow-xl p-4 z-50"
          onMouseLeave={() => setHoverDate('')}
        >
          {/* Presets chọn nhanh */}
          <div className="flex flex-wrap items-center gap-1.5 pb-3 mb-3 border-b border-slate-100">
            {presets.map((preset) => {
              const active = fromDate === preset.start && toDate === preset.end;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.start, preset.end)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Lịch 2 tháng song song trên desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderMonth(leftMonth, false)}
            {renderMonth(rightMonth, true)}
          </div>

          {/* Footer trạng thái chọn điểm đầu - cuối */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500">
              {!draftStart
                ? 'Chọn ngày bắt đầu'
                : !draftEnd
                  ? `Bắt đầu: ${formatDisplayDate(draftStart)} — Chọn ngày kết thúc`
                  : `${formatDisplayDate(draftStart)} → ${formatDisplayDate(draftEnd)}`}
            </span>
            {(draftStart || hasValue) && (
              <button
                type="button"
                onClick={() => handleClear()}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                Xóa ngày
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
