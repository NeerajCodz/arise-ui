/**
 * ShowcaseTemplate Component
 * Base template for all component showcases
 * Combines header controls and version grid
 */

import { VariantStyleProvider } from '@/ui/core/variant-style-provider';
import type { Variant, Version } from '@/ui/types/common';
import React, { useCallback, useRef, useState } from 'react';
import { ShowcaseHeader } from './ShowcaseHeader';
import { ALL_VERSIONS, VersionGrid } from './VersionGrid';
import type { ShowcasePreviewDirection, ShowcasePreviewRequest } from './showcase-preview-motion';
import { resolveShowcaseAmbientEffects, type ShowcaseAmbientEffectsClassName } from './showcase-ambient-effects';

export interface ShowcaseTemplateProps {
  /** Component name for display */
  componentName: string;
  
  /** Available types for this component */
  availableTypes: string[];
  typeNotice?: string;
  showEffectsControl?: boolean;
  /** Keep preference feedback in flow for native disclosures that close on scroll. */
  reservePreviewMotionNotice?: boolean;
  /** Internal showcase-only ambient placement; default wrapper is unchanged. */
  ambientEffectsClassName?: ShowcaseAmbientEffectsClassName;
  
  /** Default type */
  defaultType?: string;
  
  /** Available variants (optional, defaults to common variants) */
  availableVariants?: Variant[];
  
  /** Default variant */
  defaultVariant?: Variant;
  
  /** Render function for each version */
  renderComponent: (props: {
    version: Version;
    type: string;
    variant: Variant;
    effects?: string;
  }) => React.ReactNode;
  
  /** Grid columns (3, 4, or 5) */
  columns?: 3 | 4 | 5;
  
  /** Custom versions list (defaults to ALL_VERSIONS) */
  versions?: readonly Version[];
}

export function ShowcaseTemplate({
  componentName,
  availableTypes,
  typeNotice,
  showEffectsControl = true,
  reservePreviewMotionNotice = false,
  ambientEffectsClassName,
  defaultType,
  availableVariants,
  defaultVariant = 'default',
  renderComponent,
  columns = 4,
  versions = ALL_VERSIONS,
}: ShowcaseTemplateProps) {
  // State
  const [selectedType, setSelectedType] = useState(defaultType || availableTypes[0]);
  const [selectedVariant, setSelectedVariant] = useState<Variant>(defaultVariant);
  const [effectsEnabled, setEffectsEnabled] = useState(false);
  const [animationRequest, setAnimationRequest] = useState<ShowcasePreviewRequest | null>(null);
  const requestId = useRef(0);

  // A new activation supersedes any earlier request. Ignore stale completion
  // callbacks without resetting either the preview or its component state.
  const startPreview = useCallback((direction: ShowcasePreviewDirection) => {
    setAnimationRequest({ id: ++requestId.current, direction });
  }, []);
  const handleAnimateIn = useCallback(() => startPreview('in'), [startPreview]);
  const handleAnimateOut = useCallback(() => startPreview('out'), [startPreview]);
  const finishPreview = useCallback((id: number) => {
    setAnimationRequest(current => current?.id === id ? null : current);
  }, []);

  // Effects toggle
  const handleEffectsToggle = useCallback(() => {
    setEffectsEnabled((prev) => !prev);
  }, []);

  // Render component with current settings wrapped in VariantStyleProvider
  const renderWithSettings = useCallback(
    (version: Version) => {
      const component = renderComponent({
        version,
        type: selectedType,
        variant: selectedVariant,
        effects: effectsEnabled ? 'on' : 'off',
      });

      const effectClass = resolveShowcaseAmbientEffects(version, effectsEnabled, ambientEffectsClassName);

      // Wrap with VariantStyleProvider to inject CSS variables
      return (
        <VariantStyleProvider variant={selectedVariant} version={version}>
          <div className={effectClass}>{component}</div>
        </VariantStyleProvider>
      );
    },
    [renderComponent, selectedType, selectedVariant, effectsEnabled, ambientEffectsClassName]
  );

  return (
    <div data-reserve-preview-motion-notice={reservePreviewMotionNotice ? '' : undefined} className="w-full flex flex-col items-center px-0 sm:px-4 py-4 sm:py-8">
      <ShowcaseHeader
        componentName={componentName}
        availableTypes={availableTypes}
        typeNotice={typeNotice}
        selectedType={selectedType}
        onTypeChange={setSelectedType}
        availableVariants={availableVariants}
        selectedVariant={selectedVariant}
        onVariantChange={setSelectedVariant}
        onAnimateIn={handleAnimateIn}
        onAnimateOut={handleAnimateOut}
        effectsEnabled={effectsEnabled}
        showEffectsControl={showEffectsControl}
        onEffectsToggle={handleEffectsToggle}
      />

      <VersionGrid
        versions={versions}
        renderComponent={renderWithSettings}
        animationRequest={animationRequest}
        onAnimationComplete={finishPreview}
        columns={columns}
      />
    </div>
  );
}
