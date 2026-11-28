import React from 'react';
import { ArrowRight, CreditCard, X } from 'lucide-react';
import { AppButton } from '@/components/common/AppButton';
import { formatVND } from '@/utils/formatters';

export interface RefundSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewTransactions: () => void;
  maDatLich?: string;
  depositAmount?: number;
  bankName?: string;
  accountNumber?: string;
  message?: string;
}

export const RefundSuccessModal: React.FC<RefundSuccessModalProps> = ({
  isOpen,
  onClose,
  onViewTransactions,
  maDatLich,
  depositAmount,
  bankName,
  accountNumber,
  message,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay-backdrop)] backdrop-blur-xs">
      <div className="animate-sheet-up relative w-full max-w-md bg-surface rounded-[var(--radius-modal)] p-6 sm:p-8 shadow-[var(--shadow-modal)] border border-border text-center">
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
          <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8" aria-hidden="true">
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
          Yêu cầu hoàn tiền đã được gửi đi
        </h3>

        {depositAmount && depositAmount > 0 ? (
          <div className="my-3 py-2 px-4 bg-success-bg border border-success-border rounded-[var(--radius-card)] inline-block">
            <span className="text-xs text-success-text block font-medium">Số tiền hoàn cọc dự kiến</span>
            <span className="text-xl font-extrabold text-success-text tabular-nums">
              {formatVND(depositAmount)}
            </span>
          </div>
        ) : null}

        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-sm mx-auto mb-4">
          {message || (
            <>
              Lịch hẹn xem phòng{maDatLich ? ` (${maDatLich})` : ''} đã được hủy hợp lệ. Yêu cầu hoàn cọc đã được chuyển tới Ban quản trị InnFinder để đối soát và chuyển khoản về tài khoản của bạn.
            </>
          )}
        </p>

        {bankName && accountNumber && (
          <div className="p-3 bg-surface-subtle border border-border rounded-[var(--radius-control)] text-xs text-text-secondary mb-4 text-left flex items-start gap-2.5">
            <CreditCard className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-text block">Tài khoản thụ hưởng:</span>
              <span>
                {bankName} - <strong className="font-mono text-text">{accountNumber}</strong>
              </span>
            </div>
          </div>
        )}

        <div className="p-3 rounded-[var(--radius-control)] bg-warning-bg border border-warning-border text-left text-xs text-warning-text mb-6 leading-relaxed">
          <p>
            <strong>Lưu ý:</strong> Theo dõi trạng thái tại mục <strong>Sổ cái giao dịch</strong> để nhận thông báo ngay khi tiền về tài khoản ngân hàng của bạn.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 justify-end">
          <AppButton variant="secondary" size="sm" onClick={onClose} className="w-full sm:w-auto">
            Đóng
          </AppButton>
          <AppButton variant="primary" size="sm" onClick={onViewTransactions} className="w-full sm:w-auto">
            <span>Đến Sổ cái giao dịch</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </AppButton>
        </div>
      </div>
    </div>
  );
};

export default RefundSuccessModal;
