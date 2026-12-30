import { isDeepStrictEqual as equal } from 'node:util';

// Internal screenshot evidence helper. This never approves a receipt on its
// own: a witness must still compare the complete local state, use a raw-stable
// shadow/effect-only peer and restored capture, and require exact A/A' pixels.
// Two deliberately narrow layouts cover full browser context and compact
// root snapshots. No selectors, approximate tolerances or paint thresholds.
const contextLayout = { scope: frame => frame.context, viewport: frame => frame.state?.viewport, rootLength: 6, ancestorLength: 6, heights: [3, 5], bottom: 5, paint: entry => entry.paint };
const layouts = {
  'context-client-scroll': contextLayout,
  // Explicit historical replay only. Real captures and compact callers may
  // never infer a legacy schema from missing DOM identity or CSS properties.
  'legacy-context-client-scroll': {...contextLayout, historical:true},
  'flat-scroll': { scope: frame => frame, viewport: frame => frame.viewport, rootLength: 4, ancestorLength: 4, heights: [3], bottom: 3, paint: entry => entry },
};
const vector = (value, n) => Array.isArray(value) && value.length === n && value.every(Number.isFinite);
const equalExcept = (a, b, ignored) => a.every((value, i) => ignored.includes(i) || value === b[i]);

function unclipped(entry, layout) {
  const p=layout.paint(entry);
  if(!p) return false;
  const visible=p.overflowX!==undefined||p.overflowY!==undefined
    ? p.overflowX==='visible'&&p.overflowY==='visible' : p.overflow==='visible';
  // Computed transform does not include independently active individual
  // transforms or motion paths. Content visibility can imply containment.
  // New captures must measure every guard and prove it inactive. A legacy
  // replay may omit fields only because the recorded schema lacked them;
  // any measured active value still rejects projection.
  const historical=layout.historical===true;
  const guard=(key,inactive='none')=>p[key]===inactive||(historical&&p[key]===undefined);
  return visible && p.filter==='none' && p.transform==='none' && String(p.opacity)==='1'
    && p.clipPath==='none'&&p.backdropFilter==='none'
    && ['maskImage','perspective','contain','translate','rotate','scale','offsetPath'].every(key=>guard(key))
    && guard('contentVisibility','visible')
    && guard('clip','auto')
    && (p.position==='static'||p.position==='relative'||(historical&&p.position===undefined));
}

// Return an aligned *copy* only when every changed extent is the same signed
// document-bottom movement, all changed ancestor bottoms are wholly outside
// the visible viewport, and only the contiguous far-ancestor suffix moved.
// The caller's strict deep equality still checks every other raw property.
export function localVisibleBottomReceipt(before, after, shape='context-client-scroll') {
  const layout=layouts[shape];
  if(!layout) throw new TypeError('Unknown viewport evidence layout');
  const a=layout.scope(before), b=layout.scope(after);
  const v=layout.viewport(before), nextV=layout.viewport(after);
  if(!a||!b||!vector(v,2)||!equal(v,nextV)||!v.every(n=>n>0)
    ||!vector(a.scroll,layout.rootLength)||!vector(b.scroll,layout.rootLength)
    ||!equalExcept(a.scroll,b.scroll,[layout.bottom])
    ||!Array.isArray(a.ancestors)||!Array.isArray(b.ancestors)||a.ancestors.length!==b.ancestors.length) return after;
  const delta=b.scroll[layout.bottom]-a.scroll[layout.bottom], height=v[1];
  if(!delta||a.scroll[layout.bottom]<=a.scroll[1]+height||b.scroll[layout.bottom]<=b.scroll[1]+height) return after;
  if(!a.ancestors.every((entry,i)=>vector(entry?.box,4)&&vector(b.ancestors[i]?.box,4))) return after;
  const changed=a.ancestors.map((entry,i)=>entry.box[3]!==b.ancestors[i].box[3]?i:-1).filter(i=>i!==-1);
  if(!changed.length||changed.length!==a.ancestors.length-changed[0]) return after;
  const last=a.ancestors.length-1;
  if(a.ancestors[last].scroll?.[layout.bottom]!==a.scroll[layout.bottom]
    ||b.ancestors[last].scroll?.[layout.bottom]!==b.scroll[layout.bottom]) return after;
  for(const index of changed) {
    const old=a.ancestors[index], next=b.ancestors[index];
    const sameIdentity=layout.rootLength===4
      ? Number.isInteger(old.nodeId)&&old.nodeId>0&&old.nodeId===next.nodeId&&old.tag===next.tag
      : old.label!==undefined&&next.label!==undefined&&equal(old.label,next.label)
        && (layout.historical===true ? old.label.nodeId===undefined
          : Number.isInteger(old.label.nodeId)&&old.label.nodeId>0);
    if(!sameIdentity||!unclipped(old,layout)||!unclipped(next,layout)
      ||!equalExcept(old.box,next.box,[3])||old.box[1]>=height
      ||old.box[3]<=height||next.box[3]<=height||next.box[3]-old.box[3]!==delta
      ||!vector(old.scroll,layout.ancestorLength)||!vector(next.scroll,layout.ancestorLength)
      ||!equalExcept(old.scroll,next.scroll,layout.heights)
      ||next.scroll[layout.bottom]-old.scroll[layout.bottom]!==delta) return after;
    for(const h of layout.heights) {
      if(next.scroll[h]!==old.scroll[h] && (next.scroll[h]-old.scroll[h]!==delta
        ||old.box[1]+old.scroll[h]<=height||next.box[1]+next.scroll[h]<=height)) return after;
    }
  }
  const aligned=structuredClone(after), scope=layout.scope(aligned);
  scope.scroll[layout.bottom]=a.scroll[layout.bottom];
  for(const i of changed) {
    scope.ancestors[i].box[3]=a.ancestors[i].box[3];
    for(const h of layout.heights) scope.ancestors[i].scroll[h]=a.ancestors[i].scroll[h];
  }
  // Hit stacks may repeat these same ancestor boxes. Align only an exact
  // corresponding label AND both raw boxes for a proven changed ancestor.
  // Keep all stack identities, ordering, indexes and sample points untouched.
  if(Array.isArray(before.hits)&&Array.isArray(after.hits)) {
    for(const [i,hit] of before.hits.entries()) {
      const candidate=after.hits[i];
      if(!Array.isArray(hit.unique)||!Array.isArray(candidate?.unique)) continue;
      for(const [j,stack] of hit.unique.entries()) {
        if(!Array.isArray(stack)||!Array.isArray(candidate.unique[j])) continue;
        for(const [k,item] of stack.entries()) {
          const peer=candidate.unique[j][k];
          const match=changed.find(index=>{
            const old=a.ancestors[index], next=b.ancestors[index];
            return item&&peer&&old.label!==undefined&&next.label!==undefined
              &&equal(item.label,old.label)&&equal(peer.label,next.label)
              &&equal(item.box,old.box)&&equal(peer.box,next.box);
          });
          if(match!==undefined) aligned.hits[i].unique[j][k].box[3]=item.box[3];
        }
      }
    }
  }
  return aligned;
}
