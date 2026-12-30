import * as ProgressPrimitive from '@radix-ui/react-progress';
import * as React from 'react';

/**
 * `asChild` projects Progress onto the caller's Slot host. Generated range
 * paint is added only to supported intrinsic HTML containers without raw HTML.
 * Opaque/custom components, custom elements, void and special-content hosts
 * keep their own children via standard Radix projection; they own any fill.
 */
export interface ProgressRootProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  /** Marks the amount as unknown even if a previous value is still held by the caller. */
  indeterminate?: boolean;
}

const ProgressOffsetContext = React.createContext(-100);

type ProgressHandlerPresentation = {
  version?: string;
  uiType?: string;
  visualType?: string;
  effects?: unknown;
};

/** Give Radix's accessible state and the visible fill the same finite range. */
export const ProgressRoot = React.forwardRef<
  React.ComponentRef<typeof ProgressPrimitive.Root>,
  ProgressRootProps
>(({ value, max, indeterminate, ...props }, ref) => {
  const { version, uiType, visualType, effects, ...rootProps } = props as ProgressRootProps & ProgressHandlerPresentation;
  const maximum = typeof max === 'number' && Number.isFinite(max) && max > 0 ? max : 100;
  const current = !indeterminate && typeof value === 'number' && Number.isFinite(value)
    && value >= 0 && value <= maximum ? value : null;
  const offset = current === null ? -100 : (current / maximum) * 100 - 100;

  return (
    <ProgressOffsetContext.Provider value={offset}>
      <ProgressPrimitive.Root
        ref={ref}
        data-indeterminate={indeterminate ? '' : undefined}
        {...rootProps}
        value={current}
        max={maximum}
      />
    </ProgressOffsetContext.Provider>
  );
});
ProgressRoot.displayName = ProgressPrimitive.Root.displayName;
/**
 * Progress sizes
 * | Size | Track Height |
 * | sm   | 2px          |
 * | md   | 6px          |
 * | lg   | 10px         |
 * | xl   | 16px         |
 */
export type ProgressSize = 'sm' | 'md' | 'lg' | 'xl';

// ============================================================================
// Progress Root
// ============================================================================

export interface ProgressBaseProps
  extends ProgressRootProps {
  /**
   * Size variant (track height)
   * @default 'md'
   */
  size?: ProgressSize;
  
  /**
   * Semantic color variant
   */
  variant?: string;

}

/**
 * ProgressBase - Visual progress indicator
 * 
 * States:
 * - determinate: fill = value/max %
 * - indeterminate: no numeric value or filled portion
 * - complete: optional color change
 * 
 * Animation:
 * - Value change: smooth | --duration-slow | --ease-decelerate
 * 
 * Accessibility:
 * - role="progressbar" (via Radix)
 * - aria-valuemin/max/now
 * - aria-valuetext
 * - Indeterminate: omit aria-valuenow
 */
export const ProgressBase = React.forwardRef<
  React.ComponentRef<typeof ProgressPrimitive.Root>,
  ProgressBaseProps
>(({ size = 'md', variant, ...props }, ref) => (
  <ProgressRoot
    ref={ref}
    data-size={size}
    data-variant={variant}
    {...props}
  />
));
ProgressBase.displayName = 'ProgressBase';

// ============================================================================
// Progress Indicator
// ============================================================================

export interface ProgressIndicatorBaseProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Indicator> {}

/**
 * ProgressIndicatorBase - The filled portion (range)
 * 
 * The shared root range controls the filled portion in every theme.
 */
export const ProgressIndicatorBase = React.forwardRef<
  React.ComponentRef<typeof ProgressPrimitive.Indicator>,
  ProgressIndicatorBaseProps
>(({ style, ...props }, ref) => {
  const offset = React.useContext(ProgressOffsetContext);
  return <ProgressPrimitive.Indicator ref={ref} style={{ transform: `translateX(${offset}%)`, ...style }} {...props} data-arise-progress-fill />;
});
ProgressIndicatorBase.displayName = 'ProgressIndicatorBase';

// Family paint is usually the only child. For slotted tracks, only lower
// the generated geometry defaults; the caller still owns layout and styles.
const SLOT_TRACK_DEFAULTS: Readonly<Record<string, string>> = {
  relative: '[:where(&)]:relative',
  'overflow-hidden': '[:where(&)]:overflow-hidden',
  'w-full': '[:where(&)]:w-full',
  'h-1': '[:where(&)]:h-1',
  'h-2': '[:where(&)]:h-2',
  'h-3': '[:where(&)]:h-3',
  'h-4': '[:where(&)]:h-4',
  'h-6': '[:where(&)]:h-6',
};

export function progressFamilyTrackClasses(asChild: boolean | undefined, classes: string): string {
  return asChild
    ? classes.split(/\s+/).map(token => SLOT_TRACK_DEFAULTS[token] ?? token).join(' ')
    : classes;
}

// Only known intrinsic containers can accept the generated phrasing layer.
// Opaque React components and custom elements may render a void or raw-HTML
// host, or have special child requirements; never inject into those.
const TRACK_CONTAINER_TAGS = new Set([
  'a', 'abbr', 'address', 'article', 'aside', 'b', 'blockquote', 'button',
  'caption', 'cite', 'code', 'data', 'dd', 'div', 'dt', 'em',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'header', 'i', 'kbd', 'label', 'legend', 'li', 'main', 'mark', 'nav',
  'output', 'p', 'q', 's', 'samp', 'section', 'small', 'span', 'strong',
  'sub', 'sup', 'td', 'th', 'time', 'u', 'var',
]);

function inlineProgressPaint(paint: React.ReactNode): React.ReactNode {
  return React.Children.map(paint, node => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(node)) return node;
    if (node.type === React.Fragment) {
      return React.cloneElement(node, undefined, inlineProgressPaint(node.props.children));
    }
    // Slot the actual Radix Indicator onto phrasing content: a caller span
    // or paragraph must not contain generated block-level DIVs.
    if (node.type === ProgressIndicatorBase) {
      return React.cloneElement(node as React.ReactElement<ProgressIndicatorBaseProps>,
        { asChild: true }, <span className="block" />);
    }
    // Matrix Grid's decorative segment overlay is a native DIV.
    return node.type === 'div' ? React.createElement('span', node.props) : node;
  });
}

type ProgressSlotHostProps = {
  className?: string;
  children?: React.ReactNode;
  dangerouslySetInnerHTML?: unknown;
};

/** Retain the single caller-owned Slot host; Radix composes its refs/events. */
export function progressFamilyChildren(
  { asChild, children }: Pick<ProgressRootProps, 'asChild' | 'children'>,
  paint: React.ReactNode,
): React.ReactNode {
  if (!asChild) return paint;
  if (!React.isValidElement<ProgressSlotHostProps>(children)) return children;
  if (typeof children.type !== 'string' || !TRACK_CONTAINER_TAGS.has(children.type)
    || children.props.dangerouslySetInnerHTML != null) return children;

  // The family fill is a behind-content, noninteractive sibling of the original
  // caller children. A local stacking context is a low-priority default, so
  // arbitrary caller class/style choices still win.
  return React.cloneElement(children, {
    className: ['[:where(&)]:block', '[:where(&)]:isolate', children.props.className].filter(Boolean).join(' '),
  },
    <span aria-hidden="true" className="absolute inset-0 -z-10 block pointer-events-none">
      {inlineProgressPaint(paint)}
    </span>,
    children.props.children,
  );
}

// Alias for clarity
export { ProgressIndicatorBase as ProgressFillBase };

export { ProgressPrimitive };
