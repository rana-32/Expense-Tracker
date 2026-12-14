import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const TONES = {
  success: 'text-success',
  error: 'text-danger',
  warning: 'text-warning',
  info: 'text-primary',
};

let counter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback(
    (message, options = {}) => {
      const id = ++counter;
      const tone = options.tone || 'success';
      const duration = options.duration ?? (tone === 'error' ? 6000 : 3500);

      setToasts((current) => [...current.slice(-3), { id, message, tone, title: options.title }]);

      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast,
      success: (message, options) => toast(message, { ...options, tone: 'success' }),
      error: (message, options) => toast(message, { ...options, tone: 'error' }),
      info: (message, options) => toast(message, { ...options, tone: 'info' }),
      warning: (message, options) => toast(message, { ...options, tone: 'warning' }),
      dismiss,
    }),
    [toast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end"
              role="region"
              aria-label="Notifications"
            >
              {toasts.map((item) => {
                const Icon = ICONS[item.tone] || Info;
                return (
                  <div
                    key={item.id}
                    role="status"
                    aria-live="polite"
                    className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-card border border-border bg-surface px-3.5 py-3 shadow-popover animate-toast-in"
                  >
                    <Icon size={17} className={['mt-px shrink-0', TONES[item.tone] || TONES.info].join(' ')} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      {item.title ? (
                        <p className="text-sm font-semibold text-text">{item.title}</p>
                      ) : null}
                      <p className="text-sm text-text">{item.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismiss(item.id)}
                      className="-mr-1 -mt-1 rounded p-1 text-text-subtle transition-colors hover:bg-surface-hover hover:text-text"
                      aria-label="Dismiss notification"
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastProvider');
  return context;
}