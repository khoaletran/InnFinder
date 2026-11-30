import React from 'react';
import { X } from 'lucide-react';
import { AppButton } from '@/components/common/AppButton';

export interface BookingSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewAppointments: () => void;
  title?: string;
  dateTimeText?: string;
  landlordName?: string;
  message?: string;
}

export const BookingSuccessModal: React.FC<BookingSuccessModalProps> = ({
  isOpen,
  onClose,
  onViewAppointments,
  title = 'Đặt lịch thành công',
  dateTimeText = 'đã chọn',
  landlordName = 'Chủ trọ',
  message,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay-backdrop)] backdrop-blur-xs">
      <div className="animate-sheet-up relative w-full max-w-md bg-surface rounded-[var(--radius-modal)] p-7 sm:p-8 shadow-[var(--shadow-modal)] border border-border text-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-surface-muted hover:bg-border text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
          title="Đóng"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 rounded-full bg-success-bg border border-success-border flex items-center justify-center mx-auto mb-4 text-success-text">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-8 h-8"
            aria-hidden="true"
          >
            <path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-checkmark-draw"
            />
          </svg>
        </div>

        <h3 className="text-xl font-bold text-text mb-2 tracking-tight">
          {title}
        </h3>

        <p className="text-sm text-text-secondary leading-relaxed max-w-xs mx-auto mb-7">
          {message || (
            <>
              Lịch hẹn {dateTimeText} đã được gửi đến {landlordName}.
            </>
          )}
        </p>

        <div className="flex justify-end">
          <AppButton variant="primary" size="md" onClick={onViewAppointments}>
            Xem lịch hẹn
          </AppButton>
        </div>
      </div>
    </div>
  );
};

export default BookingSuccessModal;
