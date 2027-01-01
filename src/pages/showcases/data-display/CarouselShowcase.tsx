/**
 * Carousel Showcase
 */

import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/ui/handlers/carousel';
import { ShowcaseTemplate } from '../_components';

const CAROUSEL_TYPES = ['default'];

export function CarouselShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Carousel"
      availableTypes={CAROUSEL_TYPES}
      defaultType="default"
      typeNotice="Fade transition is not implemented in this carousel preview."
      columns={3}
      renderComponent={({ version, variant, effects }) => {
        const usesNativeControls = version === 'default' || version === 'angular-corner' || version === 'pill' || version === 'tactical-hud' || version === 'compact' || version === 'data-panel' || version === 'energy-shield';
        return <Carousel version={version} variant={variant} effects={effects}
          className={usesNativeControls
            ? 'w-full max-w-xs sm:w-[calc(100%_-_6rem)]' + (version === 'energy-shield' ? ' sm:mx-auto' : '')
            : 'w-full max-w-xs'}>
          <CarouselContent>
            {Array.from({ length: 3 }).map((_, index) => (
              <CarouselItem key={index}>
                <div className="p-1">
                  <div className="flex aspect-square items-center justify-center p-6 border rounded-md">
                    <span className="text-3xl font-semibold">{index + 1}</span>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          {usesNativeControls ? (
            <div className="mt-2 flex justify-center gap-4 sm:contents">
              <CarouselPrevious className="max-sm:static max-sm:translate-y-0" />
              <CarouselNext className="max-sm:static max-sm:translate-y-0" />
            </div>
          ) : (
            <>
              <CarouselPrevious />
              <CarouselNext />
            </>
          )}
        </Carousel>;
      }}
    />
  );
}

export default CarouselShowcase;
