/**
 * VersionGrid Component
 * Displays all versions of a component in a responsive grid layout
 * with animation support
 */

import { VERSIONS, type Version } from '@/ui/types/common';
import React, { useLayoutEffect, useRef } from 'react';
import { playShowcasePreview, type ShowcasePreviewRequest } from './showcase-preview-motion';
import './showcase-preview-motion.css';

export interface VersionGridProps {
  versions: readonly Version[];
  renderComponent: (version: Version) => React.ReactNode;
  animationRequest: ShowcasePreviewRequest | null;
  onAnimationComplete: (id: number) => void;
  columns?: 3 | 4 | 5;
}

const ALL_VERSIONS = VERSIONS;

export function VersionGrid({
  versions = ALL_VERSIONS,
  renderComponent,
  animationRequest,
  onAnimationComplete,
  columns = 4,
}: VersionGridProps) {
  const gridColsClass = {
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  }[columns];

  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!animationRequest) return;
    const complete = () => onAnimationComplete(animationRequest.id);
    if (!grid.current || typeof window.matchMedia !== 'function') {
      complete();
      return;
    }
    const faces = Array.from(grid.current.querySelectorAll<HTMLElement>(':scope > [data-showcase-family] [data-showcase-preview]'));
    return playShowcasePreview(faces, animationRequest.direction, query => window.matchMedia(query), complete);
  }, [animationRequest, onAnimationComplete]);

  return (
    <div
      ref={grid}
      data-showcase-motion-grid
      data-preview-direction={animationRequest?.direction}
      className={`arise-docs-catalog grid ${gridColsClass} gap-6 w-full max-w-[1600px]`}
    >
      {versions.map((version) => (
        <div
          key={version}
          data-showcase-family={version}
          className="arise-docs-version-card group relative min-w-0"
        >
          {/* Version Label */}
          <div className="arise-docs-version-tag cyber-shape-tag inline-block mb-2 ml-4">
            <span className="text-[10px] font-black uppercase tracking-widest">
              {version}
            </span>
          </div>

          {/* Component Container */}
          <div className="relative">
            <span aria-hidden="true" className="arise-docs-version-backdrop cyber-shape-frame" />
            <div className="relative z-10 p-4 sm:p-8 min-h-[200px] flex items-center justify-center overflow-hidden">
              {/* Render Component */}
              <div className="relative z-10 w-full flex items-center justify-center">
                <div data-showcase-preview className="w-full flex items-center justify-center">
                  {renderComponent(version)}
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export { ALL_VERSIONS };
