import { paginationDomProps } from '../_shared/pagination-navigation';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import * as React from 'react';
import { PaginationAnchor } from '../_shared/pagination-anchor';
import { ButtonProps, buttonVariants } from './button';

const Pagination = ({ className, ...props }: React.ComponentProps<'nav'>) => (
  <nav
    role="navigation"
    aria-label="pagination"
    className={cn('mx-auto flex w-full justify-center', className)}
    {...paginationDomProps(props)}
  />
);
Pagination.displayName = 'Pagination';

const PaginationContent = React.forwardRef<
  HTMLUListElement,
  React.ComponentProps<'ul'>
>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn('flex flex-row items-center gap-1', className)}
    {...paginationDomProps(props)}
  />
));
PaginationContent.displayName = 'PaginationContent';

const PaginationItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentProps<'li'>
>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn('', className)} {...paginationDomProps(props)} />
));
PaginationItem.displayName = 'PaginationItem';

type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<ButtonProps, 'size'> &
  React.ComponentProps<typeof PaginationAnchor>;

function hasNativeTarget(props: PaginationLinkProps): boolean {
  const target = props.to ?? props.href;
  // A real link has an href (including the native empty href) or a valid
  // legacy Router partial path. Do not treat a nonlink current marker as stock.
  const partial = target != null && typeof target === 'object' && !Array.isArray(target) &&
    (Object.getPrototypeOf(target) === Object.prototype || Object.getPrototypeOf(target) === null) &&
    Object.keys(target).every(key => key === 'pathname' || key === 'search' || key === 'hash') &&
    [target.pathname, target.search, target.hash].every(value => value === undefined || typeof value === 'string');
  return typeof target === 'string' || partial;
}

// Only stock numeric current links may borrow an existing qualified provider
// ink. The dim fill is opaque, but the authored hover is a 30% overlay on the
// gallery. Keep its original bright role except inverse, which needs white.
// Missing provider roles fall back to the original Angular ink.
function stockCurrentInk(className: string | undefined, props: PaginationLinkProps): string {
  const paint = props as PaginationLinkProps & { variant?: string; effects?: string; uiType?: string; visualType?: string };
  const page = typeof props.children === 'number' ? props.children :
    typeof props.children === 'string' && /^[0-9]+$/.test(props.children) ? Number(props.children) : NaN;
  const target = props.to ?? props.href;
  // A real link has an href (including the native empty href) or a valid
  // legacy Router partial path. Do not treat a nonlink current marker as stock.
  const partial = target != null && typeof target === 'object' && !Array.isArray(target) &&
    (Object.getPrototypeOf(target) === Object.prototype || Object.getPrototypeOf(target) === null) &&
    Object.keys(target).every(key => key === 'pathname' || key === 'search' || key === 'hash') &&
    [target.pathname, target.search, target.hash].every(value => value === undefined || typeof value === 'string');
  const ownsCurrent = Object.prototype.hasOwnProperty.call(props, 'aria-current') && props['aria-current'] !== 'page';
  const ownsRole = Object.prototype.hasOwnProperty.call(props, 'role');
  if (className?.trim() || Object.keys(props.style ?? {}).length || props.dangerouslySetInnerHTML != null ||
      !Number.isSafeInteger(page) || page <= 0 || (typeof target !== 'string' && !partial) || ownsCurrent || ownsRole ||
      (paint.visualType ?? paint.uiType ?? paint.type ?? 'default') !== 'default' ||
      (paint.effects != null && paint.effects !== 'on' && paint.effects !== 'off')) return '';
  switch (paint.variant) {
    case 'primary':
    case 'success':
    case 'warning':
      return 'text-[color:var(--df-accent-foreground,var(--ac-edge-light))] hover:text-[color:var(--ac-edge-light)]';
    case 'inverse':
      return 'text-[color:var(--df-accent-foreground,var(--ac-edge-light))] hover:text-white';
    case 'accent':
      return 'text-[color:var(--ac-text,var(--ac-edge-light))] hover:text-[color:var(--ac-edge-light)]';
    case 'info':
      // Retain the authored brightness-110 press. Its opaque dim surface
      // needs the paired dark role while pressed; a pressed hover keeps cyan.
      return 'text-[color:var(--ac-text,var(--ac-edge-light))] hover:text-[color:var(--ac-edge-light)] active:text-[color:var(--df-accent-foreground,var(--ac-edge-light))] hover:active:text-[color:var(--ac-edge-light)]';
    default:
      return '';
  }
}

// The public compound handler sends the historical default size alias.
// Restore the Angular Button CVA's md dimensions only: importing its
// separate 12px corner utility would replace Pagination's original 6px cut.
function stockEndpoint(className: string | undefined, props: PaginationLinkProps, stockClass: string) {
  const paint = props as PaginationLinkProps & { variant?: string; effects?: string; uiType?: string; visualType?: string };
  return !((className?.trim() && className.trim() !== stockClass) || Object.keys(props.style ?? {}).length ||
      props.dangerouslySetInnerHTML != null || (paint.visualType ?? paint.uiType ?? paint.type ?? 'default') !== 'default' ||
      (paint.effects != null && paint.effects !== 'on' && paint.effects !== 'off') ||
      !['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'].includes(paint.variant ?? 'default'));
}
function endpointSizeClass(className: string | undefined, props: PaginationLinkProps, stockClass: string) {
  return stockEndpoint(className, props, stockClass) && (props as { size?: string }).size === 'default' ? 'h-9 px-4 text-sm' : '';
}

// Preserve the native anchor and its existing accessible label. At a narrow
// viewport the two stock endpoint labels remain in the accessibility tree,
// but their visual footprint no longer pushes the numeric row out of bounds.
// Explicit other sizes, caller-owned labels/roles/classes/styles and legacy
// nonlinks keep their original desktop and narrow presentation.
const compactEndpointClass = 'max-[480px]:w-9 max-[480px]:min-w-9 max-[480px]:px-2.5';
function compactEndpoint(className: string | undefined, props: PaginationLinkProps, stockClass: string, label: string) {
  const size = (props as { size?: string }).size;
  const owns = (key: string) => Object.prototype.hasOwnProperty.call(props, key);
  return stockEndpoint(className, props, stockClass) && (size === undefined || size === 'default') &&
    hasNativeTarget(props) && !props.isActive &&
    (!owns('aria-label') || props['aria-label'] === label) &&
    !['role','aria-current','aria-labelledby','aria-hidden','hidden','tabIndex'].some(owns);
}

const PaginationLink = ({
  className,
  isActive,
  size = 'icon',
  ...props
}: PaginationLinkProps) => {
  const skin = buttonVariants({ visualType: isActive ? 'solid' : 'ghost', size });
  const ink = isActive ? stockCurrentInk(className, props) : '';
  // Tailwind Merge cannot infer the original untyped variable's color group.
  // Remove precisely that generated token only when a stock replacement exists.
  const base = ink ? skin.split(' ').filter(token => token !== 'text-[var(--ac-edge-light)]').join(' ') : skin;
  return (
    <PaginationAnchor
      aria-current={isActive ? 'page' : undefined}
      className={cn(base, 'font-mono [--corner:6px]', ink, className)}
      {...props}
    />
  );
};
PaginationLink.displayName = 'PaginationLink';

const PaginationPrevious = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => {
  const compact = compactEndpoint(className, props, 'gap-1 pl-2.5', 'Go to previous page');
  return <PaginationLink
    aria-label="Go to previous page"
    size="md"
    className={cn('gap-1 pl-2.5', endpointSizeClass(className, props, 'gap-1 pl-2.5'), compact && compactEndpointClass, className)}
    {...props}
  >
    <ChevronLeft className="h-4 w-4" />
    <span className={compact ? 'max-[480px]:sr-only' : undefined}>Previous</span>
  </PaginationLink>;
};
PaginationPrevious.displayName = 'PaginationPrevious';

const PaginationNext = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => {
  const compact = compactEndpoint(className, props, 'gap-1 pr-2.5', 'Go to next page');
  return <PaginationLink
    aria-label="Go to next page"
    size="md"
    className={cn('gap-1 pr-2.5', endpointSizeClass(className, props, 'gap-1 pr-2.5'), compact && compactEndpointClass, className)}
    {...props}
  >
    <span className={compact ? 'max-[480px]:sr-only' : undefined}>Next</span>
    <ChevronRight className="h-4 w-4" />
  </PaginationLink>;
};
PaginationNext.displayName = 'PaginationNext';

const PaginationEllipsis = ({
  className,
  ...props
}: React.ComponentProps<'span'>) => (
  <span
    aria-hidden
    className={cn('flex h-9 w-9 items-center justify-center', className)}
    {...paginationDomProps(props)}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
);
PaginationEllipsis.displayName = 'PaginationEllipsis';

export {
Pagination,
PaginationContent,
PaginationEllipsis,
PaginationItem,
PaginationLink,
PaginationNext,
PaginationPrevious
};
