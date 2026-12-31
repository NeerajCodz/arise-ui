import { cn } from '@/lib/utils';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import * as React from 'react';
import { CarouselContext, useEmblaCarousel, type UseEmblaCarouselType } from '../_base/carousel';
import { Button } from './button';
import { resolveDefaultCarouselMotionOptions, shouldJumpDefaultCarousel } from './carousel-motion';

type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

// Bind only Default's actual viewport without changing other family contexts.
const DefaultViewportContext = React.createContext<UseEmblaCarouselType[0] | null>(null);

export interface CarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: 'horizontal' | 'vertical';
  setApi?: (api: CarouselApi) => void;
  animated?: boolean;
}

export const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(
  ({ orientation = 'horizontal', opts, setApi, plugins, animated = true, className, children, ...props }, ref) => {
    const [carouselRef, api] = useEmblaCarousel(
      resolveDefaultCarouselMotionOptions({
        ...opts,
        axis: orientation === 'horizontal' ? 'x' : 'y',
      }),
      plugins
    );
    const [canScrollPrev, setCanScrollPrev] = React.useState(false);
    const [canScrollNext, setCanScrollNext] = React.useState(false);
    const [selectedIndex, setSelectedIndex] = React.useState(0);

    const onSelect = React.useCallback((api: CarouselApi) => {
      if (!api) return;
      setCanScrollPrev(api.canScrollPrev());
      setCanScrollNext(api.canScrollNext());
      setSelectedIndex(api.selectedScrollSnap());
    }, []);

    const jump = React.useCallback(() => shouldJumpDefaultCarousel(
      animated, api?.rootNode().ownerDocument.defaultView,
    ), [animated, api]);

    const scrollTo = React.useCallback((index: number) => {
      api?.scrollTo(index, jump());
    }, [api, jump]);

    const scrollPrev = React.useCallback(() => {
      api?.scrollPrev(jump());
    }, [api, jump]);

    const scrollNext = React.useCallback(() => {
      api?.scrollNext(jump());
    }, [api, jump]);

    const handleKeyDown = React.useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!api || event.defaultPrevented) return;
        const target = event.target as Element;
        // Root and generated navigation controls own carousel arrow keys.
        // Arbitrary slide content, including editable fields, owns its keys.
        if (target !== event.currentTarget &&
          (!target.closest?.('[data-arise-default-carousel-nav]') ||
            target.closest?.('[data-arise-default-carousel-root]') !== event.currentTarget)) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          scrollPrev();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          scrollNext();
        }
      },
      [api, scrollPrev, scrollNext]
    );

    React.useEffect(() => {
      if (!api || !setApi) return;
      setApi(api);
    }, [api, setApi]);

    React.useEffect(() => {
      if (!api) return;
      onSelect(api);
      api.on('reInit', onSelect);
      api.on('select', onSelect);

      return () => {
        api.off('select', onSelect);
        api.off('reInit', onSelect);
      };
    }, [api, onSelect]);

    return (
      <CarouselContext.Provider
        value={{
          orientation: orientation || (opts?.axis === 'y' ? 'vertical' : 'horizontal'),
          scrollPrev,
          scrollNext,
          canScrollPrev,
          canScrollNext,
          selectedIndex,
          scrollTo,
        }}
      >
        <DefaultViewportContext.Provider value={carouselRef}>
          <div
            ref={ref}
            onKeyDown={handleKeyDown}
            className={cn('relative', className)}
            role="region"
            aria-roledescription="carousel"
            data-arise-default-carousel-root=""
            {...props}
          >
            {children}
          </div>
        </DefaultViewportContext.Provider>
      </CarouselContext.Provider>
    );
  }
);
Carousel.displayName = 'Carousel';

export const CarouselContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { orientation } = React.useContext(CarouselContext)!;
    const carouselRef = React.useContext(DefaultViewportContext);
    const viewport = React.useRef<HTMLDivElement>(null);
    // The caller continues to receive the exact outer native viewport.
    // React owns callback/object ref cleanup; Embla attachment is independent
    // of caller ref identity changes.
    React.useImperativeHandle(ref, () => viewport.current!, []);
    React.useLayoutEffect(() => {
      if (!carouselRef || !viewport.current) return;
      carouselRef(viewport.current);
      return () => carouselRef(null);
    }, [carouselRef]);

    return (
      <div ref={viewport} className="overflow-hidden">
        <div
          className={cn(
            'flex',
            orientation === 'horizontal' ? '-ml-4' : '-mt-4 flex-col',
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
CarouselContent.displayName = 'CarouselContent';

export const CarouselItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const { orientation } = React.useContext(CarouselContext)!;

    return (
      <div
        ref={ref}
        role="group"
        aria-roledescription="slide"
        className={cn(
          'min-w-0 shrink-0 grow-0 basis-full',
          orientation === 'horizontal' ? 'pl-4' : 'pt-4',
          className
        )}
        {...props}
      />
    );
  }
);
CarouselItem.displayName = 'CarouselItem';

export const CarouselPrevious = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof Button>>(
  ({ className, variant = 'outline', size = 'icon', ...props }, ref) => {
    const { orientation, scrollPrev, canScrollPrev } = React.useContext(CarouselContext)!;

    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn(
          'absolute h-8 w-8 rounded-full',
          orientation === 'horizontal'
            ? '-left-12 top-1/2 -translate-y-1/2'
            : '-top-12 left-1/2 -translate-x-1/2 rotate-90',
          className
        )}
        disabled={!canScrollPrev}
        data-arise-default-carousel-nav="previous"
        onClick={scrollPrev}
        {...props}
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="sr-only">Previous slide</span>
      </Button>
    );
  }
);
CarouselPrevious.displayName = 'CarouselPrevious';

export const CarouselNext = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof Button>>(
  ({ className, variant = 'outline', size = 'icon', ...props }, ref) => {
    const { orientation, scrollNext, canScrollNext } = React.useContext(CarouselContext)!;

    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn(
          'absolute h-8 w-8 rounded-full',
          orientation === 'horizontal'
            ? '-right-12 top-1/2 -translate-y-1/2'
            : '-bottom-12 left-1/2 -translate-x-1/2 rotate-90',
          className
        )}
        disabled={!canScrollNext}
        data-arise-default-carousel-nav="next"
        onClick={scrollNext}
        {...props}
      >
        <ArrowRight className="h-4 w-4" />
        <span className="sr-only">Next slide</span>
      </Button>
    );
  }
);
CarouselNext.displayName = 'CarouselNext';

