import * as ProgressPrimitive from '@radix-ui/react-progress';
import * as React from 'react';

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
  return <ProgressPrimitive.Indicator ref={ref} style={{ transform: `translateX(${offset}%)`, ...style }} {...props} />;
});
ProgressIndicatorBase.displayName = 'ProgressIndicatorBase';

// Alias for clarity
export { ProgressIndicatorBase as ProgressFillBase };

export { ProgressPrimitive };
