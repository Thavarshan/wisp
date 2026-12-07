import { X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from './toast';

type ToastOptions = {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
};

type ToastItem = ToastOptions & { id: number };
type ToastFunction = (options: ToastOptions) => void;

const ToastContext = createContext<ToastFunction | null>(null);

/**
 * Provides toast notifications to descendants through {@link useToast}.
 */
export function ToastContextProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const toast = useCallback((options: ToastOptions) => {
    const id = ++nextId.current;
    setItems((current) => [...current, { ...options, id }]);
  }, []);

  const dismiss = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  return (
    <ToastContext.Provider value={toast}>
      <ToastProvider swipeDirection="right">
        {children}
        {items.map((item) => (
          <Toast
            key={item.id}
            variant={item.variant ?? 'default'}
            onOpenChange={(open) => {
              if (!open) dismiss(item.id);
            }}
          >
            <div className="grid gap-1">
              <ToastTitle>{item.title}</ToastTitle>
              {item.description && (
                <ToastDescription>{item.description}</ToastDescription>
              )}
            </div>
            <ToastClose aria-label="Dismiss notification">
              <X className="size-4" aria-hidden="true" />
            </ToastClose>
          </Toast>
        ))}
        <ToastViewport />
      </ToastProvider>
    </ToastContext.Provider>
  );
}

/**
 * Returns the toast function from the nearest {@link ToastContextProvider}.
 *
 * @throws Error when called outside a toast provider.
 */
export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) {
    throw new Error('useToast must be used within ToastContextProvider.');
  }

  return { toast };
}
