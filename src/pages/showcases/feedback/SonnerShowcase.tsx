/**
 * Sonner Showcase (Toast notifications)
 */

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/ui/handlers/button';
import Sonner from '@/ui/handlers/sonner';
import { SONNER_SOURCE_VERSIONS } from '@/ui/handlers/sonner-version';
import { VariantStyleProvider } from '@/ui/core/variant-style-provider';
import type { Version } from '@/ui/types/common';
import { toast } from 'sonner';
import { ShowcaseTemplate } from '../_components';

const SONNER_TYPES = ['default'];

export function SonnerShowcase() {
  const [previewVersion, setPreviewVersion] = useState<Version>('default');
  const [mountedVersion, setMountedVersion] = useState<Version | null>(null);
  const [readyVersion, setReadyVersion] = useState<Version | null>(null);
  // The public handler is lazy. A committed section alone is not proof that
  // Sonner's passive subscription effect has run. Enable after passive effects.
  const previewRef = useCallback((node: HTMLElement | null) => {
    setMountedVersion(node ? previewVersion : null);
  }, [previewVersion]);
  useEffect(() => {
    setReadyVersion(mountedVersion);
  }, [mountedVersion]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3 px-8 pt-8">
        <span aria-live="polite">Selected toast family: {previewVersion}</span>
        <Button
          version={previewVersion}
          variant="outline"
          size="sm"
          disabled={mountedVersion !== previewVersion || readyVersion !== previewVersion}
          onClick={() => toast('Event has been created', {
            description: 'Sunday, December 03, 2023 at 9:00 AM',
          })}
        >
          Show Toast
        </Button>
      </div>
      {/* One global toast subscriber, not a separate Toaster in every card. */}
      <VariantStyleProvider version={previewVersion} variant="default">
        <Sonner key={previewVersion} version={previewVersion} ref={previewRef} />
      </VariantStyleProvider>
      <ShowcaseTemplate
        componentName="Sonner (Toast)"
        availableTypes={SONNER_TYPES}
        defaultType="default"
        typeNotice="Choose a toast family below; separate color and effects controls are not connected to this toast preview."
        availableVariants={['default']}
        showEffectsControl={false}
        columns={4}
        versions={[...SONNER_SOURCE_VERSIONS]}
        renderComponent={({ version }) => (
          <Button
            version={version}
            variant="outline"
            size="sm"
            aria-pressed={previewVersion === version}
            onClick={() => setPreviewVersion(version)}
          >
            Select Family
          </Button>
        )}
      />
    </>
  );
}

export default SonnerShowcase;
