/**
 * VersionGrid Component
 * Displays all versions of a component in a responsive grid layout
 * with animation support
 */

import { VERSIONS, type Version } from '@/ui/types/common';
import { AnimatePresence, motion } from 'motion/react';
import React from 'react';
import { staggerContainerVariant, staggerItemVariant } from './animations';

export interface VersionGridProps {
  versions: readonly Version[];
  renderComponent: (version: Version) => React.ReactNode;
  isAnimating: boolean;
  animationDirection: 'in' | 'out';
  columns?: 3 | 4 | 5;
}

const ALL_VERSIONS = VERSIONS;

export function VersionGrid({
  versions = ALL_VERSIONS,
  renderComponent,
  isAnimating,
  animationDirection,
  columns = 4,
}: VersionGridProps) {
  const gridColsClass = {
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  }[columns];

  return (
    <motion.div
      variants={staggerContainerVariant}
      initial="hidden"
      animate="visible"
      className={`arise-docs-catalog grid ${gridColsClass} gap-6 w-full max-w-[1600px]`}
    >
      {versions.map((version) => (
        <motion.div
          key={version}
          data-showcase-family={version}
          variants={staggerItemVariant}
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
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${version}-${isAnimating ? animationDirection : 'idle'}`}
                    initial={
                      isAnimating
                        ? animationDirection === 'in'
                          ? { opacity: 0, y: 14, scale: 0.96 }
                          : { opacity: 1, y: 0, scale: 1 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    animate={
                      isAnimating
                        ? animationDirection === 'in'
                          ? { opacity: 1, y: 0, scale: 1 }
                          : { opacity: 0.25, y: -12, scale: 0.98 }
                        : { opacity: 1, y: 0, scale: 1 }
                    }
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="w-full flex items-center justify-center"
                  >
                    {renderComponent(version)}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

export { ALL_VERSIONS };
