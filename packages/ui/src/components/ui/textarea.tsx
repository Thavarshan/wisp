import { forwardRef, type TextareaHTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      [
        'flex min-h-32 w-full resize-y rounded-md',
        'border border-input bg-background px-3 py-2',
        'text-sm ring-offset-background',
        'placeholder:text-muted-foreground',
        'focus-visible:outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring',
        'focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed',
        'disabled:opacity-50',
        'aria-[invalid=true]:border-destructive',
        'aria-[invalid=true]:ring-destructive',
      ].join(' '),
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
