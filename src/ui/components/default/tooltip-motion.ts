/** Walk CSS/Tailwind syntax only where delimiters can change the selector subject. */
function eachSelectorTopLevel(input: string, visit: (char: string, index: number) => void) {
  let square=0, round=0, quote='';
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='\\'){i++;continue;}
    if(quote){if(c===quote)quote='';continue;}
    if(c==="'"||c==='"'){quote=c;continue;}
    if(c==='['){square++;continue;}
    if(c===']'){square--;continue;}
    if(c==='('){round++;continue;}
    if(c===')'){round--;continue;}
    if(square===0&&round===0)visit(c,i);
  }
}
function tooltipAfterVariant(variant: string) {
  if(variant==='after')return {after:true, retargets:false};
  if(variant==='*'||variant==='**')return {after:false, retargets:true};
  if(variant[0]!=='['||variant.at(-1)!==']')return {after:false,retargets:false};
  const selector=variant.slice(1,-1);
  if(selector.startsWith('@'))return {after:false,retargets:false};
  let host=false, branchHost=false, pseudo=false, after=false, allRetargeted=true;
  const relativeStart=/^[>+~]/.test(selector);
  let relative=relativeStart;
  const finish=()=>{
    after ||= host&&pseudo;
    allRetargeted &&= relative || (branchHost&&!host);
    host=branchHost=pseudo=relative=false;
  };
  eachSelectorTopLevel(selector,(c,i)=>{
    if(c===',')finish();
    else if(/[_\s>+~]/.test(c)||(c==='|'&&(selector[i-1]==='|'||selector[i+1]==='|'))){host=pseudo=false;}
    else if(c==='&'||(c===':'&&/^:(?:is|where)\(&\)/i.test(selector.slice(i)))){host=branchHost=true;}
    else if(host&&c===':'&&/^::?after(?![\w\\-])/i.test(selector.slice(i)))pseudo=true;
  });
  finish();
  return {after,retargets:allRetargeted};
}
function hasTooltipCallerHostAfter(token: string) {
  const variants: string[] = [];
  let left=0;
  eachSelectorTopLevel(token,(c,i)=>{
    if(c===':'){variants.push(token.slice(left,i));left=i+1;}
  });
  const ownership=variants.map(tooltipAfterVariant);
  return ownership.some(row=>row.after)&&!ownership.some(row=>row.retargets);
}

/** Native stock host admission; caller Slot and host-owned after variants stay unpainted. */
export function canArmDefaultTooltipEntry(effects: string | undefined, asChild: boolean | undefined, className: string | undefined) {
  return effects !== 'off' && !asChild && !className?.split(/\s+/).some(hasTooltipCallerHostAfter);
}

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
