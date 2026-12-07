import * as ToastPrimitive from '@radix-ui/react-toast';
import { forwardRef } from 'react';

import { cn } from '../../lib/utils';

export const ToastProvider = ToastPrimitive.Provider;

export const Toast = forwardRef<
  React.ElementRef<typeof ToastPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & {
    variant?: 'default' | 'destructive';
  }
>(({ className, variant = 'default', ...props }, ref) => (
  <ToastPrimitive.Root
    ref={ref}
    className={cn(
      [
        'data-[state=closed]:animate-out',
        'data-[state=open]:animate-in group',
        'pointer-events-auto relative flex w-full',
        'items-start justify-between gap-4',
        'overflow-hidden rounded-lg border',
        'bg-background p-4 text-foreground shadow-lg',
      ].join(' '),
      variant === 'destructive' &&
        'border-destructive bg-destructive text-destructive-foreground',
      className,
    )}
    {...props}
  />
));
Toast.displayName = ToastPrimitive.Root.displayName;

export const ToastTitle = forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn('text-sm font-semibold', className)}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

export const ToastDescription = forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn('text-sm opacity-90', className)}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

export const ToastAction = ToastPrimitive.Action;
export const ToastClose = ToastPrimitive.Close;

export const ToastViewport = forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      [
        'fixed bottom-0 right-0 z-[100] flex',
        'max-h-screen w-full flex-col-reverse gap-2',
        'p-4 sm:bottom-4 sm:right-4 sm:w-[420px]',
        'sm:flex-col',
      ].join(' '),
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;
