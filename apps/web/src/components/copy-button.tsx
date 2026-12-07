import { Copy } from 'lucide-react';

import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useToast,
} from '@wisp/ui';

type Props = {
  text: string;
  label: string;
  disabled?: boolean;
};

export function CopyButton({ text, label, disabled = false }: Props) {
  const { toast } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: `${label} copied`,
        description: 'The value is ready to paste.',
      });
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Select the value manually and copy it instead.',
        variant: 'destructive',
      });
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={label}
          disabled={disabled || !text}
          onClick={() => void copy()}
        >
          <Copy aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
