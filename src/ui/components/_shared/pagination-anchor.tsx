'use client';

import * as React from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { nativePaginationAnchorProps, paginationDomProps, resolvePaginationTarget } from './pagination-navigation';

type RouterLinkProps = React.ComponentPropsWithoutRef<typeof Link>;
export type PaginationAnchorProps = Omit<RouterLinkProps, 'to' | 'href'> & {
  href?: string;
  /** Legacy direct-family Router destination. Prefer public Pagination's href. */
  to?: RouterLinkProps['to'];
};

/**
 * Shared by the eight families that originally rendered React Router Link.
 * Context-aware navigation stays with Link; routerless consumers get a real anchor.
 */
export const PaginationAnchor = React.forwardRef<HTMLAnchorElement, PaginationAnchorProps>(
  ({ href, to, ...props }, ref) => {
    const target = resolvePaginationTarget(useInRouterContext(), href, to);
    const domProps = paginationDomProps(props);
    if (target.kind === 'router') {
      return <Link ref={ref} to={target.to} {...domProps} />;
    }
    const anchorProps = nativePaginationAnchorProps(domProps) as React.ComponentPropsWithoutRef<'a'>;
    return <a ref={ref} href={target.href} {...anchorProps} />;
  }
);
PaginationAnchor.displayName = 'PaginationAnchor';
