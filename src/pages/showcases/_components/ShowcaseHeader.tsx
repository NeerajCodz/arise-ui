/**
 * ShowcaseHeader Component
 * Interactive controls for component showcases
 * - Type selector (component-specific types)
 * - Variant selector (global variants)
 * - Animate In/Out buttons
 * - Effects toggle
 */

import type { Variant } from '@/ui/types/common';
import { Play, Rewind, Sparkles, SparklesIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useId } from 'react';

export interface ShowcaseHeaderProps {
  componentName: string;
  
  // Type controls
  availableTypes: string[];
  typeNotice?: string;
  selectedType: string;
  onTypeChange: (type: string) => void;
  
  // Variant controls
  availableVariants?: Variant[];
  selectedVariant: Variant;
  onVariantChange: (variant: Variant) => void;
  
  // Animation controls
  isAnimating: boolean;
  onAnimateIn: () => void;
  onAnimateOut: () => void;
  
  // Effects controls
  effectsEnabled: boolean;
  showEffectsControl?: boolean;
  onEffectsToggle: () => void;
}

const DEFAULT_VARIANTS: Variant[] = [
  'default',
  'primary',
  'secondary',
  'success',
  'warning',
  'destructive',
  'info',
  'neutral',
];

export function ShowcaseHeader({
  componentName,
  availableTypes,
  typeNotice,
  selectedType,
  onTypeChange,
  availableVariants = DEFAULT_VARIANTS,
  selectedVariant,
  onVariantChange,
  isAnimating,
  onAnimateIn,
  onAnimateOut,
  effectsEnabled,
  showEffectsControl = true,
  onEffectsToggle,
}: ShowcaseHeaderProps) {
  const typeId = useId();
  const variantId = useId();
  const animationId = useId();

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-[1600px] mb-8"
    >
      {/* Component Title */}
      <div className="mb-6">
        <p className="arise-docs-showcase-tag cyber-shape-tag">Component Showcase</p>
        <h1 className="text-4xl font-black tracking-tight text-[color:var(--docs-ink)] uppercase">
          {componentName}
        </h1>
        <p className="text-sm text-[color:var(--docs-ink)] mt-2 tracking-wider">
          Displaying all versions with interactive controls
        </p>
      </div>

      {/* Controls Grid */}
      <div className="arise-docs-showcase-controls cyber-shape-frame p-4 sm:p-6">
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${showEffectsControl ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          
          {/* Type Selector */}
          <div className="space-y-2">
            <label htmlFor={typeId} className="text-xs font-bold text-[color:var(--docs-ink)] uppercase tracking-widest">
              Type
            </label>
            <select
              id={typeId}
              disabled={availableTypes.length < 2}
              aria-describedby={typeNotice ? `${typeId}-notice` : undefined}
              value={selectedType}
              onChange={(e) => onTypeChange(e.target.value)}
              className="arise-docs-showcase-field w-full text-xs px-3 py-2 uppercase tracking-wider font-bold"
            >
              {availableTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {typeNotice && <p id={`${typeId}-notice`} className="text-xs leading-snug">{typeNotice}</p>}
          </div>

          {/* Variant Selector */}
          <div className="space-y-2">
            <label htmlFor={variantId} className="text-xs font-bold text-[color:var(--docs-ink)] uppercase tracking-widest">
              Variant
            </label>
            <select
              id={variantId}
              disabled={availableVariants.length < 2}
              value={selectedVariant}
              onChange={(e) => onVariantChange(e.target.value as Variant)}
              className="arise-docs-showcase-field w-full text-xs px-3 py-2 uppercase tracking-wider font-bold"
            >
              {availableVariants.map((variant) => (
                <option key={variant} value={variant}>
                  {variant}
                </option>
              ))}
            </select>
          </div>

          {/* Animation Controls */}
          <div className="space-y-2">
            <p id={animationId} className="text-xs font-bold text-[color:var(--docs-ink)] uppercase tracking-widest">
              Animation
            </p>
            <div role="group" aria-labelledby={animationId} className="flex gap-2">
              <button
                type="button"
                onClick={onAnimateIn}
                disabled={isAnimating}
                className="arise-docs-showcase-action cyber-shape-frame flex-1 flex items-center justify-center gap-2 px-2 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play size={14} aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider">In</span>
              </button>
              <button
                type="button"
                onClick={onAnimateOut}
                disabled={isAnimating}
                className="arise-docs-showcase-action cyber-shape-frame flex-1 flex items-center justify-center gap-2 px-2 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Rewind size={14} aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider">Out</span>
              </button>
            </div>
          </div>

          {/* Effects Toggle */}
          {showEffectsControl && <div className="space-y-2">
            <p className="text-xs font-bold text-[color:var(--docs-ink)] uppercase tracking-widest">
              Effects
            </p>
            <button
              type="button"
              aria-label="Effects"
              aria-pressed={effectsEnabled}
              onClick={onEffectsToggle}
              className="arise-docs-showcase-action cyber-shape-frame w-full flex items-center justify-center gap-2 px-4 py-2"
            >
              {effectsEnabled ? <Sparkles size={16} aria-hidden="true" /> : <SparklesIcon size={16} aria-hidden="true" />}
              <span className="text-xs font-bold uppercase tracking-wider">
                {effectsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>}
        </div>
      </div>
    </motion.div>
  );
}
