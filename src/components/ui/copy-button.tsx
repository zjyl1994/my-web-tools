import { Button } from '@/components/ui';
import ToolIcon from '@/components/layout/tool-icon';
import { useCopy } from '@/hooks/use-basic';

type CopyButtonProps = {
  text: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  className?: string;
  variant?: 'light' | 'primary' | 'danger';
  disabled?: boolean;
  iconOnly?: boolean;
};

export default function CopyButton({
  text,
  label = '复制',
  copiedLabel = '已复制',
  ariaLabel,
  className,
  variant,
  disabled,
  iconOnly = false,
}: CopyButtonProps) {
  const { copy, copied } = useCopy(text);
  const name = ariaLabel || (iconOnly ? label : undefined);
  const accessibleName = name && copied ? `${name}，${copiedLabel}` : name;

  return (
    <>
      <Button className={[className, copied && 'is-copied'].filter(Boolean).join(' ')} variant={variant} disabled={disabled} onClick={copy}
        aria-label={accessibleName} title={iconOnly ? accessibleName : undefined}>
        {iconOnly ? <ToolIcon name={copied ? 'check' : 'copy'} /> : (copied ? copiedLabel : label)}
      </Button>
      <span className="app-visually-hidden" role="status">{copied ? `${label}成功，已复制到剪贴板` : ''}</span>
    </>
  );
}
