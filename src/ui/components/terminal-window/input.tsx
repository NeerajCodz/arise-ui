import * as React from 'react';
import { InputBase, type InputBaseProps } from '../_base/input';
import { cn } from '@/lib/utils';
import { terminalWindowEffectsClass, type TerminalWindowEffects } from './_effects';

export interface InputProps extends InputBaseProps {
  effects?: TerminalWindowEffects;
}

const textTypes = new Set(['text', 'password', 'email', 'number', 'tel', 'url', 'search']);
const stockVisualTypes = new Set(['default', 'filled', 'outline', 'underlined']);
const legacyInputSkin = 'flex h-10 w-full rounded-none border border-b-2 border-t-0 border-r-0 border-l-0 border-[var(--tm-phosphor)]/50 bg-transparent px-3 py-2 text-sm text-[var(--tm-phosphor)] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[var(--tm-phosphor-dim)] arise-forced-focus focus-visible:outline-none focus-visible:border-b-[var(--tm-phosphor)] focus-visible:bg-[var(--tm-phosphor)]/5 disabled:cursor-not-allowed disabled:opacity-50 font-mono tracking-widest';

// The native stock input owns its original transparent underline and typed
// phosphor ink. Use the existing readable muted phosphor for placeholder
// text, independent keyboard focus and true system roles. Do not place
// decorative pseudo content on a replaced native input.
const stockInputSkin = cn(
  '[:where(&)]:flex [:where(&)]:h-10 [:where(&)]:w-full [:where(&)]:rounded-none [:where(&)]:border-b-2 [:where(&)]:border-t-0 [:where(&)]:border-r-0 [:where(&)]:border-l-0 [:where(&)]:border-[var(--tm-phosphor)]/50',
  '[:where(&)]:bg-transparent [:where(&)]:px-3 [:where(&)]:py-2 [:where(&)]:text-sm [:where(&)]:text-[var(--tm-phosphor)] [:where(&)]:font-mono [:where(&)]:tracking-widest',
  '[:where(&)::placeholder]:[color:var(--tm-phosphor-muted-foreground)] [:where(&)::placeholder]:opacity-100',
  '[:where(&:focus-visible)]:border-b-[var(--tm-phosphor)] [:where(&:focus-visible)]:bg-[var(--tm-phosphor)]/5 [:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-2 [:where(&:focus-visible)]:outline-[color:var(--tm-phosphor)]',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'forced-colors:[:where(&)]:[forced-color-adjust:none] forced-colors:[:where(&)]:border-b-[FieldText] forced-colors:[:where(&)]:bg-[Field] forced-colors:[:where(&)]:text-[FieldText] forced-colors:[:where(&)::placeholder]:[color:FieldText]',
  'forced-colors:[:where(&:focus-visible)]:border-b-[FieldText] forced-colors:[:where(&:focus-visible)]:bg-[Field] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]'
);

const stockGlow = '[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&)]:shadow-[0_0_10px_rgba(51,255,102,0.1)]';

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, effects = 'on', type, ...props }, ref) => {
    const { uiType, version: _version, size: _size, ...native } = props as typeof props & {
      uiType?: string;
      version?: string;
      size?: string;
    };
    const stock = textTypes.has(type ?? 'text') && stockVisualTypes.has(props.visualType ?? uiType ?? 'default');
    return (
      <InputBase
        type={type}
        className={stock
          ? cn(stockInputSkin, effects !== 'off' && stockGlow, className)
          : cn(terminalWindowEffectsClass(effects), legacyInputSkin, className)}
        ref={ref}
        {...(stock ? native : props)}
      />
    );
  }
);

Input.displayName = 'Input';

export { Input };
