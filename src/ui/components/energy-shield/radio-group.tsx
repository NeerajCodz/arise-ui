import { cn } from '@/lib/utils';
import * as React from 'react';
import { RadioGroupPrimitive } from '../_base/radio-group';
import { isNativeButtonType } from '../_base/button-native-type';
import { energyShieldEffectsClass, type EnergyShieldEffects } from './_effects';

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & { effects?: EnergyShieldEffects }
>(({ className, effects = 'on', ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn(energyShieldEffectsClass(effects), 'grid gap-2', className)}
      {...props}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

// The stock square and ordinary focus ring are unchanged. In forced colors a
// box-shadow ring is unavailable, and the selected background mark needs
// an explicit system ink. Caller-owned paint stays on its original path.
const legacyRadioSkin = 'aspect-square h-4 w-4 border border-[var(--es-plasma-1)] text-[var(--es-plasma-1)] ring-offset-[var(--es-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--es-plasma-1)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const stockRadioSkin = cn(
  legacyRadioSkin.replace('focus:outline-none', '[@media(forced-colors:none)]:focus:outline-none'),
  'forced-colors:[:where(&:focus-visible)]:[outline-style:solid] forced-colors:[:where(&:focus-visible)]:[outline-width:2px] forced-colors:[:where(&:focus-visible)]:[outline-offset:2px] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]'
);
const stockMark = 'forced-colors:bg-[ButtonText] forced-colors:[forced-color-adjust:none]';
const stockVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);

// The terminal paint utility can own the host or the existing inner mark.
// Only the exact, unambiguous before/after targets are unrelated; unknown
// arbitrary selector targets remain caller-owned. Ordinary layout is not paint.
function ownsRadioPaintClass(className?: string) {
  return (className ?? '').split(/\s+/).some(token => {
    const match = /(?:^|:)(!?(-?(?:outline|ring|inset-ring|shadow|inset-shadow|border|bg|text|opacity|forced-color-adjust|filter|blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|saturate|sepia|mix-blend|bg-blend|backdrop-(?:filter|blur|brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia))(?:-[^\s]+)?|\[(?:(?:outline|border|background|box-shadow|color|opacity|forced-color-adjust|(?:-webkit-)?(?:filter|backdrop-filter)|mix-blend-mode|--es-plasma-1|--es-bg|--tw-(?:ring|shadow|filter|blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|opacity|saturate|sepia|backdrop))[\w-]*):[^\]]+\])!?)$/.exec(token);
    if (!match) return false;
    const prefix = token.slice(0, match.index);
    if (/(?:^|:)(?:before|after)$/.test(prefix)) return false;
    const utility = match[2].replace(/!$/, '');
    if (/^text-(?:xs|sm|base|lg|xl|[2-9]xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)(?:\/[\w.[\]-]+)?$/.test(utility)) return false;
    if (/^text-\[(?:length:)?[\d.]+(?:px|rem|em|vw|vh|%)\]$/.test(utility)) return false;
    if (/^border-(?:collapse|separate|spacing(?:-|$))/.test(utility)) return false;
    return true;
  });
}
function ownsRadioPaint(style?: React.CSSProperties) {
  return Object.keys(style ?? {}).some(key => /^(?:outline|boxShadow|WebkitBoxShadow|color$|background|border(?!Radius)|opacity$|forcedColorAdjust$|WebkitTextFillColor$|filter$|WebkitFilter$|backdropFilter$|WebkitBackdropFilter$|mixBlendMode$|--es-plasma-1$|--es-bg$|--tw-(?:ring|shadow|filter|blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|opacity|saturate|sepia|backdrop))/.test(key));
}

type EnergyRadioItemProps = React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & {
  effects?: EnergyShieldEffects;
  __ariseEnergyRadioNativeTypeDefault?: boolean;
};

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  EnergyRadioItemProps
>(({ className, effects = 'on', __ariseEnergyRadioNativeTypeDefault, ...props }, ref) => {
  const { variant, uiType, visualType, type } = props as typeof props & { variant?: string; uiType?: string; visualType?: string; type?: string };
  const structure = visualType ?? uiType ?? (isNativeButtonType(type) ? 'default' : type ?? 'default');
  const implicitNative = __ariseEnergyRadioNativeTypeDefault === true && isNativeButtonType(type) && structure === type;
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null &&
    (props.role == null || props.role === 'radio') && (effects === 'on' || effects === 'off') &&
    (type == null || isNativeButtonType(type)) && (structure === 'default' || implicitNative) &&
    (variant == null || stockVariants.has(variant)) && !ownsRadioPaint(props.style) && !ownsRadioPaintClass(className);
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(energyShieldEffectsClass(effects), 
        stock ? stockRadioSkin : legacyRadioSkin,
        className
      )}
      style={{ '--corner': '3px' } as React.CSSProperties}
      {...props}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <div className={cn('h-2.5 w-2.5 bg-current', stock && stockMark)} style={{ '--corner': '2px' } as React.CSSProperties} />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup,RadioGroupItem };
