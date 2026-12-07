import { Monitor, Moon, Sun } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@wisp/ui';

import { useAppearance, type Appearance } from './appearance-provider';

const options: Array<{ value: Appearance; label: string; Icon: typeof Sun }> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export function ThemeMenu() {
  const { appearance, updateAppearance } = useAppearance();

  return (
    <div
      className={[
        'flex items-center gap-1 rounded-full border',
        'border-border/80 bg-background/80 p-1.5 shadow-sm',
        'backdrop-blur-md',
      ].join(' ')}
      role="group"
      aria-label="Choose appearance"
    >
      {options.map(({ value, label, Icon }) => (
        <Tooltip key={value}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant={appearance === value ? 'default' : 'ghost'}
              className={`size-10 rounded-full ${
                appearance === value
                  ? 'bg-primary text-primary-foreground shadow-sm ' +
                    'hover:bg-primary/90'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              aria-label={`Use ${label} appearance`}
              aria-pressed={appearance === value}
              onClick={() => updateAppearance(value)}
            >
              <Icon className="size-5" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{label} appearance</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
