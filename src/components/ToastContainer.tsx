import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ToastItem, ToastVariant } from '../types/credit';

interface ToastContainerProps {
  toasts: ToastItem[];
  isMobileFrame: boolean;
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    border: 'border-[#C8DDD2] bg-[#FFFDF9]',
    iconColor: 'text-[#1B4D3E]',
    Icon: CheckCircle2,
  },
  info: {
    border: 'border-[#D8D0C1] bg-[#FFFDF9]',
    iconColor: 'text-[#256350]',
    Icon: Info,
  },
  warning: {
    border: 'border-[#E2D4BC] bg-[#FFFDF9]',
    iconColor: 'text-[#B96B2B]',
    Icon: AlertTriangle,
  },
};

export function ToastContainer({
  toasts,
  isMobileFrame,
  onDismiss,
}: ToastContainerProps) {
  const { t } = useTranslation();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className={
        isMobileFrame
          ? 'pointer-events-none absolute inset-x-3 bottom-3 z-50 flex flex-col gap-2'
          : 'pointer-events-none fixed right-5 bottom-5 z-50 flex w-full max-w-sm flex-col gap-2.5'
      }
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const { border, iconColor, Icon } = VARIANT_STYLES[toast.variant];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border p-3.5 shadow-[0_14px_30px_-18px_rgba(20,34,27,0.3)] ${border}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#14221B]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-[11px] leading-snug text-[#43554B]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label={t('common.dismissNotification')}
                className="rounded-lg p-1 text-[#6B7C72] transition-colors hover:bg-[#F4EFE6] hover:text-[#14221B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
