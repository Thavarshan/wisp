import { Eye, EyeOff, KeyRound, RefreshCw } from 'lucide-react';
import { useState } from 'react';

import {
  Button,
  Checkbox,
  Input,
  Label,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useToast,
} from '@wisp/ui';
import { MAX_PASSWORD_BYTES } from '@wisp/validation';

import { CopyButton } from './copy-button';

import { generateSecurePassword } from '@/lib/password';

type Props = {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  password: string;
  onPasswordChange: (password: string) => void;
  error?: string | undefined;
};

export function PasswordProtection({
  enabled,
  onEnabledChange,
  password,
  onPasswordChange,
  error,
}: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const passwordToggleClasses = [
    'absolute right-1 top-1/2 flex size-8',
    '-translate-y-1/2 items-center justify-center rounded',
    'text-muted-foreground hover:text-foreground',
    'focus-visible:outline-none focus-visible:ring-2',
    'focus-visible:ring-ring',
  ].join(' ');
  const { toast } = useToast();

  function changeEnabled(nextEnabled: boolean) {
    onEnabledChange(nextEnabled);
    if (!nextEnabled) {
      onPasswordChange('');
      setShowPassword(false);
      return;
    }

    if (!password) {
      try {
        onPasswordChange(generateSecurePassword());
        toast({
          title: 'Password generated',
          description: 'A secure password is ready to share separately.',
        });
      } catch {
        toast({
          title: 'Password generation failed',
          description: 'Enter a password manually to continue.',
          variant: 'destructive',
        });
      }
    }
  }

  function regeneratePassword() {
    try {
      onPasswordChange(generateSecurePassword());
      toast({
        title: 'Password regenerated',
        description: 'Share the new password through a separate channel.',
      });
    } catch {
      toast({
        title: 'Password generation failed',
        description: 'Enter a password manually to continue.',
        variant: 'destructive',
      });
    }
  }

  return (
    <div
      className={[
        'space-y-3 rounded-lg border border-border/80',
        'bg-muted/30 p-4',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          id="password-protect"
          checked={enabled}
          className="mt-0.5"
          onCheckedChange={(checked) => changeEnabled(checked === true)}
        />
        <div className="space-y-1">
          <Label htmlFor="password-protect" className="cursor-pointer">
            Password protect this secret
          </Label>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Add a second factor and send the password through a separate
            channel.
          </p>
        </div>
      </div>

      <div
        className={[
          'grid transition-[grid-template-rows,opacity,transform]',
          'duration-150 ease-out motion-reduce:transition-none',
          enabled ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        ].join(' ')}
        aria-hidden={!enabled}
      >
        <div className="min-h-0 overflow-hidden">
          {enabled && (
            <div className="space-y-2 pt-1">
              <Label htmlFor="secret-password">Secret password</Label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <KeyRound
                    className={[
                      'pointer-events-none absolute left-3 top-1/2 size-4',
                      '-translate-y-1/2 text-muted-foreground',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  <Input
                    id="secret-password"
                    value={password}
                    onChange={(event) =>
                      onPasswordChange(event.currentTarget.value)
                    }
                    type={showPassword ? 'text' : 'password'}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      'secret-password-help secret-password-error'
                    }
                    autoComplete="new-password"
                    maxLength={MAX_PASSWORD_BYTES}
                    className="pl-9 pr-10"
                    placeholder="Enter or use the generated password"
                    required
                  />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className={passwordToggleClasses}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        aria-controls="secret-password"
                        onClick={() => setShowPassword((current) => !current)}
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {showPassword ? 'Hide password' : 'Show password'}
                    </TooltipContent>
                  </Tooltip>
                </div>
                <CopyButton text={password} label="Copy password" />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Regenerate password"
                      onClick={regeneratePassword}
                    >
                      <RefreshCw aria-hidden="true" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Regenerate password</TooltipContent>
                </Tooltip>
              </div>
              <p
                id="secret-password-help"
                className="text-xs text-muted-foreground"
              >
                Wisp never stores the password in plain text or returns it after
                creation.
              </p>
              {error && (
                <p
                  id="secret-password-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
