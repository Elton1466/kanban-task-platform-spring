import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = nextToastId++;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 3600);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="kb-toast-stack" role="region" aria-live="polite" aria-label="Notificações">
        {toasts.map((toast) => (
          <div key={toast.id} className={`kb-toast kb-toast-${toast.variant}`}>
            {toast.variant === 'success' && (
              <CheckCircle2 size={18} style={{ color: 'var(--status-done)', flexShrink: 0 }} />
            )}
            {toast.variant === 'error' && (
              <AlertCircle size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} />
            )}
            {toast.variant === 'info' && (
              <Info size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
            )}
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              className="kb-btn-icon"
              style={{ width: 26, height: 26 }}
              onClick={() => dismiss(toast.id)}
              aria-label="Fechar notificação"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
