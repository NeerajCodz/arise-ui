'use client';

import React, { useEffect, useState } from 'react';
import type { Version, Variant, StyleComponentType } from '../types/common';
import {
  getTypographyFallbackTag, resolveTypographyPart, selectTypographyModule,
  type TypographyExportModule, type TypographyModuleSnapshot, type TypographyPartName,
} from './typography-parts';

export interface TypographyPartProps extends React.HTMLAttributes<HTMLElement> {
  version?: Version;
  variant?: Variant;
  type?: StyleComponentType;
  effects?: string;
}

/** Block quotations also accept their native citation URL. */
export type TypographyBlockquoteProps = TypographyPartProps & Pick<React.BlockquoteHTMLAttributes<HTMLQuoteElement>, 'cite'>;

const moduleCache = new Map<string, TypographyExportModule>();

async function loadTypographyModule(version: Version): Promise<TypographyExportModule> {
  try {
    const module = await import(`../components/${version}/typography.tsx`);
    return module as unknown as TypographyExportModule;
  } catch {
    const module = await import('../components/default/typography.tsx');
    return module as unknown as TypographyExportModule;
  }
}

function createTypographyPart(part: 'Blockquote'): React.ForwardRefExoticComponent<TypographyBlockquoteProps & React.RefAttributes<HTMLElement>>;
function createTypographyPart(part: TypographyPartName): React.ForwardRefExoticComponent<TypographyPartProps & React.RefAttributes<HTMLElement>>;
function createTypographyPart(part: TypographyPartName) {
  const TypographyPart = React.forwardRef<HTMLElement, TypographyPartProps>(function TypographyPart(
    { version = 'default', variant = 'default', type: _type, effects: _effects, ...props },
    ref
  ) {
    const [snapshot, setSnapshot] = useState<TypographyModuleSnapshot | null>(() => {
      const cached = moduleCache.get(version);
      return cached ? { version, module: cached } : null;
    });
    const module = selectTypographyModule(version, snapshot) ?? moduleCache.get(version) ?? null;

    useEffect(() => {
      let mounted = true;
      const cached = moduleCache.get(version);
      if (cached) {
        setSnapshot({ version, module: cached });
        return () => {
          mounted = false;
        };
      }

      loadTypographyModule(version)
        .then((loaded) => {
          if (!mounted) return;
          moduleCache.set(version, loaded);
          setSnapshot({ version, module: loaded });
        })
        .catch(() => {
          if (mounted) {
            setSnapshot({ version, module: {} });
          }
        });

      return () => {
        mounted = false;
      };
    }, [version]);

    if (!module) {
      return <div className="animate-pulse rounded bg-muted/20 px-3 py-2 text-xs">Loading typography…</div>;
    }

    const resolved = resolveTypographyPart(module, part);
    if (resolved) {
      const Part = resolved.component as React.ComponentType<any>;
      // Prefixed parts consume semantic variants except Muted; the short/lowercase
      // native wrappers do not. Never spread UI selection controls onto their DOM.
      const variantProps = resolved.exportName.startsWith('Typography') && part !== 'Muted' ? { variant } : {};
      return <Part ref={ref} {...variantProps} {...props} />;
    }

    const fallbackTag = getTypographyFallbackTag(part);
    return React.createElement(fallbackTag, { ref, ...props });
  });

  TypographyPart.displayName = `Typography${part}`;
  return TypographyPart;
}

export const Typography = {
  H1: createTypographyPart('H1'),
  H2: createTypographyPart('H2'),
  H3: createTypographyPart('H3'),
  H4: createTypographyPart('H4'),
  P: createTypographyPart('P'),
  Blockquote: createTypographyPart('Blockquote'),
  List: createTypographyPart('List'),
  Code: createTypographyPart('Code'),
  Lead: createTypographyPart('Lead'),
  Large: createTypographyPart('Large'),
  Small: createTypographyPart('Small'),
  Muted: createTypographyPart('Muted'),
  Callout: createTypographyPart('Callout'),
  CodeBlock: createTypographyPart('CodeBlock'),
};

export default Typography;
