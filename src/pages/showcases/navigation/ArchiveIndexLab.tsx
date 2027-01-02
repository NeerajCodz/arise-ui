import { useId, useState } from 'react';
import {
  Pagination, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationLast,
  PaginationLink, PaginationList, PaginationNext, PaginationPrevious,
} from '@ui-sdk/react/pagination';
import './archive-index-lab.css';

const records = [
  ['Archive opened', 'A local index of nine interface records. No remote connection.'],
  ['Signal catalog', 'Channel names and reference IDs are recorded here.'],
  ['Frame geometry', 'The structural perimeter joins all four corner cuts.'],
  ['Motion preferences', 'Decorative motion follows the local preference.'],
  ['Input calibration', 'Native targets remain accessible to pointer and keyboard.'],
  ['Focus map', 'The active page is distinct from the keyboard focus indicator.'],
  ['Color notes', 'The preview uses the current gallery palette.'],
  ['Accessibility log', 'System colors retain a visible selected page marker.'],
  ['Archive complete', 'End of this local preview.'],
] as const;

/** Gallery-only native Vercel Pagination; no URLs or remote records. */
export function ArchiveIndexLab() {
  const title = useId();
  const hint = useId();
  const [glow, setGlow] = useState(false);

  return (
    <section id="archive-index-lab" className="arise-archive-index" aria-labelledby={title}
      data-archive-glow={glow ? 'on' : 'off'}>
      <span aria-hidden="true" className="arise-archive-index__frame cyber-shape-frame" />
      <header className="arise-archive-index__header">
        <p className="arise-archive-index__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Archive Index Lab</h2>
        <p id={hint}>Tab to a page or step. Enter or Space opens that local record. At either end, unavailable steps do not change the page.</p>
        <button type="button" className="arise-archive-index__glow" aria-pressed={glow}
          onClick={() => setGlow(enabled => !enabled)}>Frame glow</button>
      </header>
      <Pagination defaultPage={1} pageCount={records.length} aria-label="Archive record pages" aria-describedby={hint}>
        {({ page, pageCount, items }) => (
          <>
            <PaginationList className="arise-archive-index__list">
              <PaginationItem><PaginationFirst data-archive-control="first" aria-label="First page">First</PaginationFirst></PaginationItem>
              <PaginationItem><PaginationPrevious data-archive-control="previous" aria-label="Previous page">Prev</PaginationPrevious></PaginationItem>
              {items.map(item => (
                <PaginationItem key={item}>
                  {typeof item === 'number' ? (
                    <PaginationLink page={item} data-archive-control={item} aria-label={'Page ' + item}>
                      {item}<span aria-hidden="true" className="arise-archive-index__mark" />
                    </PaginationLink>
                  ) : <PaginationEllipsis data-archive-gap={item} />}
                </PaginationItem>
              ))}
              <PaginationItem><PaginationNext data-archive-control="next" aria-label="Next page">Next</PaginationNext></PaginationItem>
              <PaginationItem><PaginationLast data-archive-control="last" aria-label="Last page">Last</PaginationLast></PaginationItem>
            </PaginationList>
            <div className="arise-archive-index__record" role="status" aria-live="polite" aria-atomic="true">
              <p className="arise-archive-index__caption">Record {page} of {pageCount}</p>
              <h3>{records[page - 1][0]}</h3>
              <p>{records[page - 1][1]}</p>
            </div>
          </>
        )}
      </Pagination>
    </section>
  );
}
