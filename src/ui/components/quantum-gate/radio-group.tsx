import * as React from 'react';
import { RadioGroupPrimitive } from '../_base/radio-group';
import { overlayFocus, overlayFrame } from '../_shared/overlay-frame';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn(quantumGateEffectsClass(effects), 'grid gap-2', className)}
      {...props}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

// Quantum's two opposed folds are a complete ring, not a clipped rectangular border.
const radioFold = '[--cyber-cut-tl:3px] [--cyber-cut-tr:0px] [--cyber-cut-br:3px] [--cyber-cut-bl:0px] [--cyber-focus-width:3px]';
const radioEdge = '[--cyber-border-color:color-mix(in_srgb,var(--qg-iris-1,#6600ff)_40%,var(--qg-iris-2,#00ccff))]';
const radioFocus = '[--cyber-focus-color:var(--qg-iris-2,#00ccff)]';
const radioMark = 'block h-2 w-2 bg-current [clip-path:polygon(2px_0,100%_0,100%_calc(100%_-_2px),calc(100%_-_2px)_100%,0_100%,0_2px)] forced-colors:bg-[ButtonText] forced-colors:[forced-color-adjust:none]';


/** Recognize the common direct and positively scoped host-owner forms only. */
function topLevel(token: string, visit: (char: string, index: number) => void) {
  let square = 0, round = 0, quote = '';
  for (let i = 0; i < token.length; i++) {
    const c = token[i];
    if (c === '\\') { i++; continue; }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '[') { square++; continue; }
    if (c === ']') { square--; continue; }
    if (c === '(') { round++; continue; }
    if (c === ')') { round--; continue; }
    if (!square && !round) visit(c, i);
  }
}

function radioVariantTarget(variant: string) {
  if (variant === 'before') return { before: true, other: false, retarget: false };
  if (variant === '*' || variant === '**') return { before: false, other: false, retarget: true };
  if (/^(after|placeholder|file|marker|first-letter|first-line|selection|backdrop)$/.test(variant))
    return { before: false, other: true, retarget: false };
  if (!variant.startsWith('[') || !variant.endsWith(']') || variant.startsWith('[@'))
    return { before: false, other: false, retarget: false };
  const selector = variant.slice(1, -1);
  let host = false, pseudo = '', before = false, other = false, anyHost = false, branch = 0;
  const finish = (end: number) => {
    const part = selector.slice(branch, end);
    const positive = host || (!part.includes('&') && !/^[\s_]*[>+~]/.test(part));
    anyHost ||= positive;
    before ||= positive && pseudo === 'before';
    other ||= positive && !!pseudo && pseudo !== 'before';
    host = false; pseudo = ''; branch = end + 1;
  };
  topLevel(selector, (c, i) => {
    if (c === ',') finish(i);
    else if (/[_\s>+~]/.test(c) || (c === '|' && (selector[i - 1] === '|' || selector[i + 1] === '|'))) {
      host = false; pseudo = '';
    } else if (c === '&' || (c === ':' && /^:(?:is|where)\(&\)/i.test(selector.slice(i)))) {
      host = true;
    } else if (c === ':') {
      const match = /^::([\w-]+)|^:(before|after|first-letter|first-line)(?![\w\\-])/i.exec(selector.slice(i));
      if (match) pseudo = (match[1] ?? match[2]).toLowerCase();
    }
  });
  finish(selector.length);
  return { before, other, retarget: !anyHost };
}

function callerOwnsRadioFrame(token: string) {
  const targets: ReturnType<typeof radioVariantTarget>[] = [];
  let start = 0;
  topLevel(token, (c, i) => {
    if (c === ':') { targets.push(radioVariantTarget(token.slice(start, i))); start = i + 1; }
  });
  if (targets.some(row => row.retarget || (row.other && !row.before))) return false;
  if (targets.some(row => row.before)) return true;
  const utility = token.slice(start).replace(/^!|!$/g, '');
  return /^(?:border(?:$|-(?!(?:spacing|collapse|separate)(?:-|$)))|clip-path-|\[(?:(?:-webkit-)?clip-path|border(?:-(?!spacing:|collapse:)[\w-]+)?):)/.test(utility);
}

const nativeCallerFrame = '[:where(&)]:[border-style:solid] [:where(&)]:[border-width:var(--cyber-border-width,0px)] [:where(&)]:[border-color:var(--cyber-border-color,transparent)]';

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => {
  const callerFrame = className?.split(/\s+/).some(callerOwnsRadioFrame);
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        quantumGateEffectsClass(effects),
        callerFrame ? overlayFrame({}, className, radioEdge, 1, nativeCallerFrame) : overlayFrame(props, className, radioEdge),
        overlayFocus(callerFrame ? { asChild: true } : props, radioFocus),
        radioFold,
        'aspect-square h-4 w-4 [:where(&)]:text-[var(--qg-iris-2,#00ccff)] disabled:cursor-not-allowed disabled:opacity-50',
        !props.asChild && 'inline-grid place-items-center',
        className
      )}
      style={{ '--corner': '3px' } as React.CSSProperties}
      {...props}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator aria-hidden="true" className="pointer-events-none">
        <span className={radioMark} data-quantum-radio-mark="" />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
