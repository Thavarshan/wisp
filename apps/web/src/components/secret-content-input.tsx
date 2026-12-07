import { Info } from 'lucide-react';

import {
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Textarea,
} from '@wisp/ui';
import { MAX_CONTENT_LENGTH } from '@wisp/validation';

type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  id?: string;
  label?: string;
  helperText?: string;
  infoText?: string;
  readOnly?: boolean;
  required?: boolean;
};

export function SecretContentInput({
  value,
  onChange,
  error,
  id = 'secret-content',
  label = 'Secret content',
  helperText = 'Deleted after one successful reveal or when it expires.',
  infoText = 'Only share information you are authorized to ' +
    'send. Wisp never logs the secret content.',
  readOnly = false,
  required = true,
}: Props) {
  const length = Array.from(value).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor={id}>{label}</Label>
          {infoText && (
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
                  aria-label="More about secret content"
                >
                  <Info className="size-4" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="leading-5">{infoText}</PopoverContent>
            </Popover>
          )}
        </div>
        <span
          className="text-xs tabular-nums text-muted-foreground"
          aria-live="polite"
        >
          {length.toLocaleString()} / {MAX_CONTENT_LENGTH.toLocaleString()}
        </span>
      </div>

      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        readOnly={readOnly}
        required={required}
        maxLength={MAX_CONTENT_LENGTH}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help ${id}-error`}
        placeholder="Write something confidential…"
        rows={9}
        className="min-h-52 resize-y"
      />

      <div className="flex flex-col gap-1">
        <p id={`${id}-help`} className="text-xs text-muted-foreground">
          {helperText}
        </p>
        {error && (
          <p
            id={`${id}-error`}
            className="text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
