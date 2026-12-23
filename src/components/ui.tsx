import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { PaymentStatus, ServiceStatus, VehicleDueItem } from '../types.ts';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-lg',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${widthClass} max-h-[90vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900 leading-snug">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} widthClass="max-w-md">
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 shrink-0 rounded-md p-2 ${
            destructive ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded-md px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
            destructive
              ? 'bg-red-700 hover:bg-red-800'
              : 'bg-blue-700 hover:bg-blue-800'
          }`}
        >
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ServiceStatusText({ status }: { status: ServiceStatus }) {
  const styles: Record<ServiceStatus, string> = {
    Completed: 'text-emerald-700',
    'In Progress': 'text-blue-700',
    Scheduled: 'text-amber-700',
    Cancelled: 'text-slate-500 line-through',
  };
  return (
    <span className={`inline-flex items-center text-xs font-medium whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    Paid: 'text-emerald-700',
    Pending: 'text-amber-700',
    Overdue: 'text-red-700',
  };
  return (
    <span className={`inline-flex items-center text-xs font-medium whitespace-nowrap ${styles[status]}`}>
      {status}
    </span>
  );
}

export function DueStatusText({
  category,
  daysUntilDue,
}: {
  category: VehicleDueItem['dueCategory'];
  daysUntilDue: number | null;
}) {
  if (category === 'Overdue') {
    return (
      <span className="text-xs font-medium text-red-700 whitespace-nowrap tabular-nums">
        Overdue {daysUntilDue !== null ? `(${Math.abs(daysUntilDue)}d)` : ''}
      </span>
    );
  }
  if (category === 'Due Soon') {
    return (
      <span className="text-xs font-medium text-amber-700 whitespace-nowrap tabular-nums">
        Due in {daysUntilDue}d
      </span>
    );
  }
  if (category === 'Never Serviced') {
    return (
      <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
        No service yet
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-emerald-700 whitespace-nowrap tabular-nums">
      On track {daysUntilDue !== null ? `(${daysUntilDue}d)` : ''}
    </span>
  );
}

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export function ToastNotice({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const color =
    toast.kind === 'error'
      ? 'border-red-200 bg-red-50 text-red-800'
      : toast.kind === 'info'
      ? 'border-blue-200 bg-blue-50 text-blue-800'
      : 'border-emerald-200 bg-emerald-50 text-emerald-800';
  const Icon =
    toast.kind === 'error'
      ? AlertTriangle
      : toast.kind === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-md no-print ${color}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 transition-colors';

export const labelClass = 'block text-xs font-medium text-slate-700 mb-1.5';
