/** Only an actual closed → open transition creates a new entrance invitation. */
export function nextDefaultTooltipMotion(previous: {open:boolean;id:number}, open: boolean) {
  return previous.open===open ? previous : {open,id:previous.id+Number(open)};
}

/** The root, not any mounted content instance, owns a generation exactly once. */
export function createDefaultTooltipOpenClaim() {
  let consumed = 0;
  return (id:number) => {
    if (id<=consumed) return false;
    consumed=id;
    return true;
  };
}

const marker='data-arise-tooltip-entry-active';
const animation='arise-default-tooltip-entry';

export function armDefaultTooltipEntry(node:HTMLElement, matchMedia:typeof Window.prototype.matchMedia) {
  const normal=matchMedia('(prefers-reduced-motion: no-preference)');
  const colors=matchMedia('(forced-colors: active)');
  const eligible=()=>normal.matches&&!colors.matches;
  const queries=[normal,colors];
  if (!eligible() || !queries.every(query=>typeof query.addEventListener==='function'&&typeof query.removeEventListener==='function')) return;
  let active=true;
  const consume=()=>{
    if (!active) return;
    active=false;
    node.removeAttribute(marker);
    node.removeEventListener('animationend',ended);
    node.removeEventListener('animationcancel',ended);
    for(const query of queries)query.removeEventListener('change',consume);
  };
  const ended=(event:AnimationEvent)=>{
    if(event.target===node&&event.animationName===animation&&event.pseudoElement==='::after')consume();
  };
  node.addEventListener('animationend',ended);
  node.addEventListener('animationcancel',ended);
  for(const query of queries)query.addEventListener('change',consume);
  if(eligible())node.setAttribute(marker,'');
  else consume();
  return consume;
}
