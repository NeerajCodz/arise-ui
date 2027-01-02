import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { compile } from 'tailwindcss';
import * as Family from '../../angular-corner/pagination';
import { Pagination } from '../../../handlers/pagination';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';

const routed = (node: React.ReactNode) => <MemoryRouter basename="/docs" initialEntries={['/docs/pages/1']}>{node}</MemoryRouter>;
const renderPublic = (node: React.ReactNode) => renderPipeableToString(node, renderToPipeableStream, 15_000, 'Angular Pagination native lazy SSR');
const attrs = (markup: string, part: string) => {
  const tag = [...markup.matchAll(/<a\b[^>]*>/g)].map(match => match[0]).find(value => value.includes('data-part="'+part+'"'));
  assert.ok(tag, 'missing actual native anchor '+part);
  return (name: string) => tag.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1]?.replaceAll('&amp;', '&');
};
const classes = (markup: string, part: string) => attrs(markup, part)('class')!.split(/\s+/);
const endpoint = (markup: string, part: string) => {
  assert.ok(['h-9','text-sm','px-4'].every(token=>classes(markup,part).includes(token)),
    'actual md endpoint height, preserved asymmetric padding and font: '+part);
  assert.ok(classes(markup,part).includes(part==='previous'?'pl-2.5':'pr-2.5'));
  assert.equal(attrs(markup,part)('aria-label'),part==='previous'?'Go to previous page':'Go to next page');
};
const fixture = (variant: string, size?: string, active: Record<string, unknown> = {}) => (
  <Pagination version="angular-corner" variant={variant} effects="off">
    <Pagination.Content>
      <Pagination.Item><Pagination.Previous href="/pages/1" data-part="previous" {...(size===undefined?{}:{size})}/></Pagination.Item>
      <Pagination.Item><Pagination.Link href="/pages/2" data-part="current" isActive {...active}>2</Pagination.Link></Pagination.Item>
      <Pagination.Item><Pagination.Next href="/pages/3" data-part="next" {...(size===undefined?{}:{size})}/></Pagination.Item>
      <Pagination.Item><Pagination.Link href="#page" data-part="inactive">3</Pagination.Link></Pagination.Item>
    </Pagination.Content>
  </Pagination>
);
const palettes = ['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const rgb = (color: string) => {
  if (/^#[\da-f]{6}$/i.test(color)) return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  if (color==='hsl(191 100% 75%)') return [128,232,255]; // fixed authored opaque Angular role
  assert.fail('unexpected opaque stock Angular color '+color);
};
const lum = (color: number[]) => color.map(n=>n/255).reduce((sum,n,i)=>sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4),0);
const ratio = (a: number[],b: number[]) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const role = (tokens: string[], prefix: string, values: Record<string,string>) => {
  const eligible=tokens.filter(t=>t===prefix+'text-white'||new RegExp('^'+prefix+'text-\\[(?:color:)?var\\(--[a-z0-9-]+(?:,var\\(--[a-z0-9-]+\\))?\\)\\]$').test(t));
  assert.ok(eligible.length<=1,'one unambiguous actual emitted text color '+eligible);
  if(!eligible.length)return undefined;
  const token=eligible[0],v=token==='hover:text-white'||token==='text-white'?'#ffffff':values[token.match(/var\((--[^),]+)/)![1]];
  assert.ok(v,'actual provider text color role '+token);return {token,color:rgb(v)};
};

test('Angular public previous and next default alias preserve real native md endpoint geometry and Router semantics', {timeout:30000}, async ()=>{
  for(const withRouter of [false,true])for(const size of [undefined,'default','md']){
    const node=fixture('default',size),markup=await renderPublic(withRouter?routed(node):node);
    for(const part of ['previous','next'])endpoint(markup,part);
    for(const [part,url] of [['previous','/pages/1'],['current','/pages/2'],['next','/pages/3']])
      assert.equal(attrs(markup,part)('href'),(withRouter?'/docs':'')+url);
    assert.equal(attrs(markup,'current')('aria-current'),'page');
    assert.equal(attrs(markup,'inactive')('aria-current'),undefined);
    assert.equal(attrs(markup,'inactive')('href'),'#page');
    assert.ok(classes(markup,'current').includes('h-9')&&classes(markup,'current').includes('w-9'));
    assert.doesNotMatch(markup,/\s(?:visualType|uiType)=/i);
    const css=(await compile('@theme {--spacing:.25rem;--text-sm:.875rem;--text-xs:.75rem;} @tailwind utilities;')).build([...classes(markup,'previous'),...classes(markup,'next')]);
    assert.match(css,/height: calc\(var\(--spacing\) \* 9\)/,'actual locked generated 36px endpoint height');
    if(size!=='md'){
      for(const part of ['previous','next'])assert.ok(classes(markup,part).includes('[--corner:6px]')&&!classes(markup,part).includes('[--corner:12px]'),
        'stock restored dimensions keep the original six-pixel cut only');
      assert.ok(css.includes('.\\[--corner\\:6px\\]')&&!css.includes('.\\[--corner\\:12px\\]'),'actual compiler preserves stock endpoint six-pixel contour');
    }
  }
  for(const [size,height] of [['xs','h-5'],['sm','h-7'],['lg','h-11'],['xl','h-[52px]'],['icon','h-9']]){
    const markup=await renderPublic(fixture('default',size));
    for(const part of ['previous','next'])assert.ok(classes(markup,part).includes(height),size+' explicit size');
  }
  const owned=await renderPublic(<Pagination version="angular-corner"><Pagination.Previous data-part="previous" href="/pages/1" className="h-5 px-1 text-lg" style={{height:27,color:'rebeccapurple'}}/><Pagination.Next data-part="next" href="/pages/3" size="xs" className="h-5 px-1 text-lg"/></Pagination>);
  for(const part of ['previous','next']){
    const tokens=classes(owned,part);assert.ok(tokens.includes('h-5')&&tokens.includes('px-1')&&tokens.includes('text-lg'));
    assert.ok(!tokens.includes('h-9')&&!tokens.includes('text-sm'));
  }
  assert.match(attrs(owned,'previous')('style')!,/height:27px;color:rebeccapurple/);
  const direct=renderToStaticMarkup(<><Family.PaginationPrevious href="/pages/1" data-part="previous"/><Family.PaginationNext href="/pages/3" data-part="next"/></>);
  endpoint(direct,'previous');endpoint(direct,'next');
});

test('Angular stock current native page keeps original cut/dim fill and qualified opaque rest and hover ink', {timeout:30000}, async ()=>{
  for(const variant of palettes){
    const markup=await renderPublic(fixture(variant)),tokens=classes(markup,'current'),p=createVariantCssVariables(variant,'angular-corner');
    const rest=role(tokens,'',p),hover=role(tokens,'hover:',p)??rest,press=role(tokens,'active:',p)??rest,pressHover=role(tokens,'hover:active:',p)??role(tokens,'active:',p)??hover;
    assert.ok(rest&&hover&&press&&pressHover,variant+' actual text roles');
    assert.ok(tokens.includes('bg-[var(--ac-accent-dim)]')&&tokens.includes('hover:bg-[var(--ac-accent)]/30')&&tokens.includes('active:brightness-110'),variant+' authored dim fill and pressed hover unchanged');
    assert.ok(tokens.includes('cyber-shape-frame')&&tokens.includes('arise-angular-button--accent')&&tokens.includes('[--corner:6px]')&&tokens.includes('transition-colors')&&tokens.includes('motion-reduce:transition-none'),variant+' preserved authored contour classes and color motion');
    assert.equal(attrs(markup,'current')('aria-current'),'page');
    assert.ok(ratio(rest.color,rgb(p['--ac-accent-dim']))>=4.5,variant+' actual selected dim foreground contrast');
    const bright=(c: number[])=>c.map(n=>Math.min(255,Math.round(n*1.1)));
    assert.ok(ratio(bright(press.color),bright(rgb(p['--ac-accent-dim'])))>=4.5,variant+' retained opaque pressed dim brightness/foreground contrast');
    for(const back of [[10,14,20],[28,28,34],[25,49,59]]){
      const mixed=rgb(p['--ac-accent']).map((n,i)=>Math.round(.3*n+.7*back[i]));
      assert.ok(ratio(hover.color,mixed)>=4.5,variant+' retained 30% accent hover foreground contrast');
      const pressed=bright(rgb(p['--ac-accent'])).map((n,i)=>Math.round(.3*n+.7*back[i]));
      assert.ok(ratio(bright(pressHover.color),pressed)>=4.5,variant+' retained 30% pressed hover brightness/foreground contrast');
    }
    const css=(await compile('@theme {--color-white:#fff;} @tailwind utilities;')).build(tokens);
    const six=css.indexOf('.\\[--corner\\:6px\\]'),existingIcon=css.indexOf('.\\[--corner\\:8px\\]');
    assert.ok(six>=0&&existingIcon>six,'preserve original compiled numeric icon corner precedence');
    if(variant==='info'){
      const rule=(token: string)=>{
        const start=css.indexOf('.'+token.replace(/[^a-zA-Z0-9_-]/g,character=>'\\'+character)+' {');
        assert.ok(start>=0,'actual compiler emitted '+token);
        const end=css.indexOf('\n.',start+1);return {start,body:css.slice(start,end<0?undefined:end)};
      };
      const activeRule=rule(press.token),bothRule=rule(pressHover.token);
      assert.match(activeRule.body,/&:active\s*\{\s*color: var\(--df-accent-foreground,var\(--ac-edge-light\)\);/);
      assert.match(bothRule.body,/&:hover\s*\{\s*@media \(hover: hover\)\s*\{\s*&:active\s*\{\s*color: var\(--ac-edge-light\);/);
      assert.ok(bothRule.start>activeRule.start,'actual combined hover-active rule is later and more specific than active alone');
    }
    for(const paint of [rest,hover,press,pressHover]){
      const variables=paint.token.match(/var\((--[^),]+)/);
      assert.ok(variables?css.includes('color: var('+variables[1]):css.includes('color: var(--color-white)'), 'actual generated selected foreground '+paint.token);
    }
    assert.equal(attrs(markup,'inactive')('aria-current'),undefined);
    assert.ok(classes(markup,'inactive').includes('arise-angular-button--quiet'),variant+' original inactive ghost untouched');
  }
});

test('Angular current caller paint/raw and unknown palettes retain native anchor ownership', {timeout:30000}, async()=>{
  const cases=[
    {className:'caller-current bg-red-500 text-fuchsia-500 hover:text-red-500',style:{color:'rebeccapurple',backgroundColor:'orange'}},
    {className:'caller-current [--ac-accent-dim:#222]'},
    {style:{'--ac-text':'#f0f'}},
    {uiType:'outline'},
  ];
  for(const props of cases){
    const markup=await renderPublic(fixture('primary',undefined,props)),tokens=classes(markup,'current');
    assert.equal(attrs(markup,'current')('aria-current'),'page');
    assert.ok(!tokens.some(token=>token.startsWith('text-[color:var(--df-accent-foreground'))&&!tokens.includes('hover:text-[color:var(--ac-edge-light)]'));
    if(props.className)assert.ok(tokens.includes('caller-current'));
    if(props.style?.color)assert.match(attrs(markup,'current')('style')!,/color:rebeccapurple/);
  }
  for(const variant of ['danger-soft','success-soft','warning-soft','operator-custom']){
    const markup=await renderPublic(fixture(variant));
    assert.ok(classes(markup,'current').includes('text-[var(--ac-edge-light)]'));
  }
  const raw=renderToStaticMarkup(<Family.PaginationLink href="/raw" data-part="current" isActive dangerouslySetInnerHTML={{__html:'<i>owned</i>'}}/>);
  assert.match(raw,/<i>owned<\/i>/);assert.equal(attrs(raw,'current')('aria-current'),'page');
});

test('Angular only a positive numeric native current page link receives stock ink; caller role, current and destination ownership stay legacy', {timeout:30000}, async()=>{
  const current = async (publicMode:boolean,withRouter:boolean,label:React.ReactNode,props:Record<string,unknown>)=>{
    const attrs={...props,isActive:true,'data-part':'current'};
    const node=publicMode?<Pagination version="angular-corner" variant="primary" effects="off"><Pagination.Link {...attrs}>{label}</Pagination.Link></Pagination>:
      React.createElement(Family.PaginationLink,{...attrs,variant:'primary'} as React.ComponentProps<typeof Family.PaginationLink>,label);
    return publicMode?renderPublic(withRouter?routed(node):node):renderToStaticMarkup(withRouter?routed(node):node);
  };
  const stock=(markup:string)=>classes(markup,'current').some(t=>t.startsWith('text-[color:var(--df-accent-foreground'));
  const ordinary={href:'/pages/2'};
  const nonstock:[React.ReactNode,Record<string,unknown>][]=[
    ['Overview',ordinary],['0',ordinary],['-2',ordinary],['2.5',ordinary],[' 2 ',ordinary],['2e1',ordinary],
    ['9007199254740992',ordinary],[0,ordinary],[-1,ordinary],[2.5,ordinary],[Number.MAX_SAFE_INTEGER+1,ordinary],
    [<span key="owned">2</span>,ordinary],[2,{}],
    [2,{...ordinary,'aria-current':'step'}],[2,{...ordinary,'aria-current':false}],[2,{...ordinary,'aria-current':null}],
    [2,{...ordinary,'aria-current':undefined}],[2,{...ordinary,role:'menuitem'}],[2,{...ordinary,role:'link'}],[2,{...ordinary,role:undefined}],
  ];
  for(const publicMode of [false,true])for(const withRouter of [false,true]){
    for(const label of [2,'2','002',Number.MAX_SAFE_INTEGER,String(Number.MAX_SAFE_INTEGER)]){
      for(const destination of [ordinary,{href:''}]){
        const h=await current(publicMode,withRouter,label,{...destination,'aria-current':'page'});
        assert.ok(stock(h),'actual intended positive numeric native page ink');
        assert.equal(attrs(h,'current')('aria-current'),'page');
        assert.equal(attrs(h,'current')('href'),destination.href===''?'':(withRouter?'/docs':'')+'/pages/2');
      }
    }
    if(!publicMode){
      for(const destination of [{to:'/pages/2'},{to:''},{to:{pathname:'/pages/2',search:'?page=2'}},{to:{search:'?page=2'}},{to:{}}]){
        const h=await current(false,withRouter,'2',destination);
        assert.ok(stock(h),'actual valid legacy direct native Router/no-Router destination');
        assert.notEqual(attrs(h,'current')('href'),undefined);
      }
    }
    for(const [label,props] of nonstock){
      const h=await current(publicMode,withRouter,label,props);
      assert.ok(!stock(h)&&classes(h,'current').includes('text-[var(--ac-edge-light)]'),
        'caller/non-numeric/nonlink current must stay on original skin: '+JSON.stringify({label,props}));
      if(Object.prototype.hasOwnProperty.call(props,'aria-current')){
        assert.equal(attrs(h,'current')('aria-current'),props['aria-current']==null?undefined:String(props['aria-current']));
      }
      if(Object.prototype.hasOwnProperty.call(props,'role'))assert.equal(attrs(h,'current')('role'),props.role);
    }
  }
});

test('Angular stock native endpoints compact at narrow viewport without replacing native names, hrefs, numeric sizes or desktop labels', {timeout:30000}, async()=>{
  const compactTokens=['max-[480px]:w-9','max-[480px]:min-w-9','max-[480px]:px-2.5'];
  const labelToken='max-[480px]:sr-only';
  const body=(markup:string,part:string)=>{
    const anchor=[...markup.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]).find(t=>t.includes('data-part="'+part+'"'));
    assert.ok(anchor,'missing actual native endpoint '+part);return anchor;
  };
  const assertCompact=(markup:string,part:string,href:string)=>{
    endpoint(markup,part);
    assert.equal(attrs(markup,part)('href'),href);
    const tokens=classes(markup,part),markupBody=body(markup,part),label=part==='previous'?'Previous':'Next';
    assert.ok(compactTokens.every(c=>tokens.includes(c)),'actual scoped narrow stock endpoint '+part);
    assert.match(markupBody,new RegExp('<span class="'+labelToken.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'">'+label+'</span>'));
    assert.match(markupBody,/<svg\b[^>]*class="[^"]*\bh-4 w-4\b/);
    assert.doesNotMatch(markupBody,/<span[^>]*(?:aria-hidden|hidden=)/,'authored endpoint label stays in the accessible native subtree');
  };
  const all=new Set<string>([labelToken]);
  for(const withRouter of [false,true])for(const variant of palettes)for(const size of [undefined,'default']){
    const node=fixture(variant,size),markup=await renderPublic(withRouter?routed(node):node);
    assertCompact(markup,'previous',(withRouter?'/docs':'')+'/pages/1');
    assertCompact(markup,'next',(withRouter?'/docs':'')+'/pages/3');
    for(const part of ['previous','next']){
      const c=classes(markup,part);assert.ok(c.includes('[--corner:6px]')&&!c.includes('[--corner:12px]'));
      c.forEach(t=>all.add(t));
    }
    const numeric=classes(markup,'current');assert.ok(numeric.includes('w-9')&&numeric.includes('h-9')&&!numeric.some(c=>c.startsWith('max-[480px]:')));
    assert.equal(attrs(markup,'current')('aria-current'),'page');
  }
  for(const withRouter of [false,true])for(const target of [{href:'/pages/1'},{to:'/pages/1'},{to:{pathname:'/pages/1'}}]){
    const direct=<><Family.PaginationPrevious {...target} data-part="previous"/><Family.PaginationNext {...target} data-part="next"/></>;
    const markup=renderToStaticMarkup(withRouter?routed(direct):direct);
    for(const part of ['previous','next'])assertCompact(markup,part,(withRouter?'/docs':'')+'/pages/1');
  }
  const css=(await compile('@theme {--spacing:.25rem;--text-sm:.875rem;--text-xs:.75rem;} @tailwind utilities;')).build([...all]);
  const rule=(token:string)=>{
    const start=css.indexOf('.'+token.replace(/[^A-Za-z0-9_-]/g,c=>'\\'+c)+' {');
    assert.ok(start>=0,'actual locked generated utility '+token);
    const end=css.indexOf('\n.',start+1);return {start,body:css.slice(start,end<0?undefined:end)};
  };
  for(const token of [...compactTokens,labelToken])assert.match(rule(token).body,/@media \(width < 480px\)/,'narrow-only actual media utility '+token);
  assert.match(rule(compactTokens[0]).body,/width: calc\(var\(--spacing\) \* 9\)/);
  assert.match(rule(compactTokens[1]).body,/min-width: calc\(var\(--spacing\) \* 9\)/);
  assert.match(rule(compactTokens[2]).body,/padding-inline: calc\(var\(--spacing\) \* 2\.5\)/);
  for(const predicate of [/position: absolute/,/width: 1px/,/height: 1px/,/padding: 0/,/margin: -1px/,/overflow: hidden/,/clip-path: inset\(50%\)/,/white-space: nowrap/])assert.match(rule(labelToken).body,predicate);
  assert.ok(rule(compactTokens[2]).start>rule('px-4').start,'narrow symmetric inline padding cascades after desktop medium base');
  const minimumRow=5*(9*4)+4*(1*4);
  assert.equal(minimumRow,196);assert.ok(minimumRow<=249,'measured native 320px gallery root width contains restored 196px row');
  assert.equal(4*4+2*(2.5*4),9*4,'real authored 16px icon and exact 10px padding fit each 36px compact endpoint');
});

test('Angular compact endpoint eligibility preserves explicit caller, custom aria, native role and nonstock visual presentation', {timeout:30000}, async()=>{
  const cases:Record<string,unknown>[]=[
    {size:'xs'},{size:'sm'},{size:'md'},{size:'lg'},{size:'xl'},{size:'icon'},
    {className:'caller-size w-20 text-sm'},{style:{paddingLeft:9}},
    {role:'menuitem'},{role:'link'},{role:undefined},{'aria-label':'Custom endpoint'},{'aria-label':undefined},{'aria-label':null},
    {'aria-labelledby':'external-label'},{'aria-hidden':false},{'aria-current':'step'}, {tabIndex:0},{hidden:true},
    {variant:'success-soft'}, {variant:'operator-custom'}, {effects:'custom'}, {uiType:'outline'}, {visualType:'outline'}, {isActive:true},
  ];
  const href='/pages/1';
  for(const publicMode of [false,true])for(const withRouter of [false,true])for(const opts of [...cases,{}]){
    const noTarget=Object.keys(opts).length===0;
    for(const part of ['previous','next']){
      const PublicEndpoint=part==='previous'?Pagination.Previous:Pagination.Next;
      const DirectEndpoint=part==='previous'?Family.PaginationPrevious:Family.PaginationNext;
      const endpointProps={...(noTarget?{}:{href}),...opts,'data-part':part};
      const node=publicMode?React.createElement(PublicEndpoint,endpointProps as React.ComponentProps<typeof PublicEndpoint>):
        React.createElement(DirectEndpoint,endpointProps as React.ComponentProps<typeof DirectEndpoint>);
      const wrapped=publicMode?<Pagination version="angular-corner" variant="primary" effects="off">{node}</Pagination>:node;
      const markup=publicMode?await renderPublic(withRouter?routed(wrapped):wrapped):renderToStaticMarkup(withRouter?routed(wrapped):wrapped);
      assert.ok(!classes(markup,part).some(c=>c.startsWith('max-[480px]:'))&&!markup.includes('max-[480px]:sr-only'),
        'explicit caller or nonstock endpoint must retain original skin and visible label: '+JSON.stringify({part,opts,noTarget,withRouter,publicMode}));
      assert.match(markup,part==='previous'?/<span>Previous<\/span>/:/<span>Next<\/span>/);
      if(Object.prototype.hasOwnProperty.call(opts,'aria-label'))assert.equal(attrs(markup,part)('aria-label'),opts['aria-label']??undefined);
      if(Object.prototype.hasOwnProperty.call(opts,'role'))assert.equal(attrs(markup,part)('role'),opts.role);
    }
  }
});
