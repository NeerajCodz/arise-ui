import { Box, Layers, Layout } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { Link, Route, BrowserRouter as Router, Routes, useLocation } from 'react-router-dom';
import { ElementsGallery, PanelsGallery } from '@/pages/legacy';

// Import new showcase components
import { AccordionShowcase, AlertDialogShowcase, AlertShowcase, AnalogClockShowcase, AspectRatioShowcase, AvatarShowcase, BadgeShowcase, BreadcrumbShowcase, ButtonGroupShowcase, ButtonShowcase, CalendarShowcase, CardShowcase, CarouselShowcase, CheckboxShowcase, CollapsibleShowcase, CommandShowcase, ContextMenuShowcase, DataTableShowcase, DialogShowcase, DigitalClockShowcase, DrawerShowcase, DropdownMenuShowcase, HoverCardShowcase, InputShowcase, LabelShowcase, MenubarShowcase, NavigationMenuShowcase, PaginationShowcase, PopoverShowcase, ProgressShowcase, RadioGroupShowcase, ScrollAreaShowcase, SelectShowcase, SeparatorShowcase, SheetShowcase, SkeletonShowcase, SliderShowcase, SonnerShowcase, SpinnerShowcase, SwitchShowcase, TableShowcase, TabsShowcase, TextareaShowcase, ToggleGroupShowcase, ToggleShowcase, TooltipShowcase, TypographyShowcase } from '@/pages/showcases';
import { ShowcaseIndex } from '@/pages/showcases/ShowcaseIndex';
import { SystemShowcase } from '@/pages/showcases/compositions/SystemShowcase';
import './gallery-chrome.css';
import { armGalleryRouteEntrance } from './gallery-route-motion';
import './gallery-route-motion.css';

const showcaseRoutes = [
  // Compositions
  { slug: 'system', element: <SystemShowcase /> },
  // Buttons & Actions
  { slug: 'button', element: <ButtonShowcase /> },
  { slug: 'button-group', element: <ButtonGroupShowcase /> },
  { slug: 'toggle', element: <ToggleShowcase /> },
  { slug: 'toggle-group', element: <ToggleGroupShowcase /> },
  // Inputs
  { slug: 'input', element: <InputShowcase /> },
  { slug: 'textarea', element: <TextareaShowcase /> },
  { slug: 'checkbox', element: <CheckboxShowcase /> },
  { slug: 'radio-group', element: <RadioGroupShowcase /> },
  { slug: 'switch', element: <SwitchShowcase /> },
  { slug: 'slider', element: <SliderShowcase /> },
  { slug: 'select', element: <SelectShowcase /> },
  { slug: 'label', element: <LabelShowcase /> },
  // Data Display
  { slug: 'badge', element: <BadgeShowcase /> },
  { slug: 'avatar', element: <AvatarShowcase /> },
  { slug: 'skeleton', element: <SkeletonShowcase /> },
  { slug: 'spinner', element: <SpinnerShowcase /> },
  { slug: 'table', element: <TableShowcase /> },
  { slug: 'data-table', element: <DataTableShowcase /> },
  { slug: 'calendar', element: <CalendarShowcase /> },
  { slug: 'carousel', element: <CarouselShowcase /> },
  { slug: 'aspect-ratio', element: <AspectRatioShowcase /> },
  { slug: 'analog-clock', element: <AnalogClockShowcase /> },
  { slug: 'digital-clock', element: <DigitalClockShowcase /> },
  { slug: 'typography', element: <TypographyShowcase /> },
  // Navigation
  { slug: 'tabs', element: <TabsShowcase /> },
  { slug: 'pagination', element: <PaginationShowcase /> },
  { slug: 'breadcrumb', element: <BreadcrumbShowcase /> },
  { slug: 'menubar', element: <MenubarShowcase /> },
  { slug: 'navigation-menu', element: <NavigationMenuShowcase /> },
  { slug: 'command', element: <CommandShowcase /> },
  // Layout
  { slug: 'card', element: <CardShowcase /> },
  { slug: 'separator', element: <SeparatorShowcase /> },
  { slug: 'accordion', element: <AccordionShowcase /> },
  { slug: 'collapsible', element: <CollapsibleShowcase /> },
  { slug: 'scroll-area', element: <ScrollAreaShowcase /> },
  // Overlays
  { slug: 'dialog', element: <DialogShowcase /> },
  { slug: 'alert-dialog', element: <AlertDialogShowcase /> },
  { slug: 'sheet', element: <SheetShowcase /> },
  { slug: 'drawer', element: <DrawerShowcase /> },
  { slug: 'popover', element: <PopoverShowcase /> },
  { slug: 'tooltip', element: <TooltipShowcase /> },
  { slug: 'hover-card', element: <HoverCardShowcase /> },
  { slug: 'dropdown-menu', element: <DropdownMenuShowcase /> },
  { slug: 'context-menu', element: <ContextMenuShowcase /> },
  // Feedback
  { slug: 'alert', element: <AlertShowcase /> },
  { slug: 'progress', element: <ProgressShowcase /> },
  { slug: 'sonner', element: <SonnerShowcase /> },
] as const;

const Navigation = () => {
  const { pathname } = useLocation();
  const currentPath = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const links = [
    { to: '/', label: 'DASHBOARD', icon: Layout },
    { to: '/panels', label: 'PANELS', icon: Layers },
    { to: '/elements', label: 'ELEMENTS', icon: Box },
    { to: '/ui', label: 'SHOWCASES', icon: Box },
  ];

  return (
    <nav aria-label="Primary" className="arise-docs-nav">
      <div className="arise-docs-nav-rail cyber-shape-frame">
        <div className="arise-docs-nav-brand">
          <span className="arise-docs-nav-mark cyber-shape-frame">Arise UI</span>
          <span className="arise-docs-nav-caption">Component Library</span>
        </div>
        <div className="arise-docs-nav-links">
          {links.map(({ to, label, icon: Icon }) => {
            const isActive = to === '/ui' ? /^\/(?:ui|showcases)(?:\/|$)/.test(currentPath) : currentPath === to;
            return (
              <Link key={to} to={to} aria-label={label} aria-current={isActive ? 'page' : undefined} className="arise-docs-nav-link">
                <div className="arise-docs-nav-face cyber-shape-frame">
                  <Icon size={14} aria-hidden="true" />
                  <span>{label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

const AppContent = () => {
  const { pathname } = useLocation();
  const route = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const previousRoute = useRef(route);
  const routeWrapper = useRef<HTMLDivElement>(null);

  // No initial animation, and no reaction to query/hash-only changes.
  // The keyed wrapper is already committed before arming its one-shot entry.
  useLayoutEffect(() => {
    if (previousRoute.current === route) return;
    previousRoute.current = route;
    const wrapper = routeWrapper.current;
    if (!wrapper || typeof window.matchMedia !== 'function') return;
    return armGalleryRouteEntrance(wrapper, query => window.matchMedia(query));
  }, [route]);

  return (
    <div className="min-h-screen pb-12 flex flex-col items-center arise-docs-app">
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage: 'linear-gradient(var(--docs-accent) 1px, transparent 1px), linear-gradient(90deg, var(--docs-accent) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      <Navigation />

      <main className="arise-docs-main w-full flex flex-col items-center relative z-10">
        <div
          key={route}
          ref={routeWrapper}
          className="arise-gallery-route w-full flex flex-col items-center"
        >
          <Routes>
            <Route path="/" element={<ShowcaseIndex />} />
            <Route path="/panels" element={<PanelsGallery />} />
            <Route path="/elements" element={<ElementsGallery />} />
            <Route path="/ui" element={<ShowcaseIndex />} />
            <Route path="/showcases" element={<ShowcaseIndex />} />

            {/* New showcase routes with version grid */}
            {showcaseRoutes.map(({ slug, element }) => [
              <Route key={`ui-${slug}`} path={`/ui/${slug}`} element={element} />,
              <Route key={`showcases-${slug}`} path={`/showcases/${slug}`} element={element} />,
            ])}
          </Routes>
        </div>
      </main>

      <style>{`
        @keyframes scan {
          from { transform: translateY(-50%); }
          to { transform: translateY(50%); }
        }
      `}</style>
    </div>
  );
};

export function AppRouter() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
