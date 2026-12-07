import { Check, Info } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@wisp/ui';
import { expirationOptions } from '@wisp/validation';

type ExpirationValue = (typeof expirationOptions)[number]['value'];

type Props = {
  value: ExpirationValue;
  onChange: (value: ExpirationValue) => void;
  error?: string | undefined;
};

export function ExpirationOptions({ value, onChange, error }: Props) {
  return (
    <fieldset className="space-y-3" aria-invalid={Boolean(error)}>
      <legend className="flex items-center gap-2 text-sm font-medium">
        Expires after
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={[
                'inline-flex size-7 items-center justify-center',
                'rounded-full text-muted-foreground transition-colors',
                'hover:bg-accent hover:text-foreground',
                'focus-visible:outline-none focus-visible:ring-2',
                'focus-visible:ring-ring',
              ].join(' ')}
              aria-label="Learn about expiration"
            >
              <Info className="size-4" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="leading-5">
            The secret is permanently deleted after its first successful reveal
            or when this time expires.
          </PopoverContent>
        </Popover>
      </legend>
      <p className="text-xs text-muted-foreground">
        Choose how long the link should remain available.
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {expirationOptions.map((option) => (
          <label
            key={option.value}
            className={[
              'relative cursor-pointer rounded-lg border p-3 transition-colors',
              'focus-within:ring-2 focus-within:ring-ring',
              'focus-within:ring-offset-2',
              value === option.value
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-border bg-background/60 text-muted-foreground',
              value === option.value
                ? ''
                : 'hover:border-primary/50 hover:text-foreground',
            ].join(' ')}
          >
            <input
              className="sr-only"
              type="radio"
              name="expiration"
              value={option.value}
              checked={value === option.value}
              aria-checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span
              className={[
                'flex items-center justify-between gap-2 text-sm',
                'font-medium',
              ].join(' ')}
            >
              {option.label}
              {value === option.value && (
                <Check className="size-4 text-primary" aria-hidden="true" />
              )}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {value === option.value ? 'Selected' : 'Select'}
            </span>
          </label>
        ))}
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
