import assert from 'node:assert/strict';
import {outlineWitnesses,outlinePoints,relativePixelContrast} from './outline-pixel-contract.mjs';

const selector='[data-showcase-family="angular-corner"] nav[aria-label="pagination"]';
const keyName='__ariseAngularPagination';
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=c=>rgba(c)&&c[3]===255;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b,t=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=t);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const over=(a,b)=>[...b.slice(0,3).map((v,i)=>Math.round((a[i]*a[3]+v*(255-a[3]))/255)),255];

function observe(install=false){
  const tiles=[...document.querySelectorAll('[data-showcase-family]')],tile=tiles.find(n=>n.dataset.showcaseFamily==='angular-corner'),
    root=tile?.querySelector('nav[aria-label="pagination"]'),list=root?.querySelector(':scope > ul'),clip=root?.closest('.overflow-hidden'),
    backdrop=tile?.querySelector('.arise-docs-version-backdrop'),
    links=[...list?.querySelectorAll(':scope > li > a')??[]];
  if(!(root instanceof HTMLElement)||!(list instanceof HTMLUListElement)||!(clip instanceof HTMLElement)||!(backdrop instanceof HTMLElement)||links.length!==5||
      links.some(n=>!(n instanceof HTMLAnchorElement)))return null;
  const held=window.__ariseAngularPagination;
  if(install){
    held?.cleanup();
    const events=[],record=e=>{const target=e.target.closest?.('a');events.push([e.type,e.key??null,e.isTrusted,links.indexOf(target)]);};
    root.addEventListener('keydown',record,true);root.addEventListener('focusin',record,true);
    const former=document.activeElement;
    window.__ariseAngularPagination={tile,root,list,clip,backdrop,links,events,cleanup:()=>{root.removeEventListener('keydown',record,true);
      root.removeEventListener('focusin',record,true);if(former?.isConnected)former.focus({preventScroll:true});}};
  }
  const saved=window.__ariseAngularPagination;
  const box=n=>{const r=n.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom];};
  const colorCanvas=document.createElement('canvas');colorCanvas.width=colorCanvas.height=1;
  const context=colorCanvas.getContext('2d',{willReadFrequently:true});
  const decode=value=>{
    if(!CSS.supports('color',value))return null;
    context.clearRect(0,0,1,1);context.fillStyle=value;context.fillRect(0,0,1,1);
    return [...context.getImageData(0,0,1,1).data];
  };
  const token=(s,name)=>decode(s.getPropertyValue(name).trim());
  const paintLayer=node=>{const s=getComputedStyle(node);return {box:box(node),background:decode(s.backgroundColor),image:s.backgroundImage,
    filter:s.filter,opacity:s.opacity,adjust:s.forcedColorAdjust,blend:s.mixBlendMode};};
  // The gallery's original backdrop owns the root's flat face. Intervening
  // wrappers must not introduce a different image/filter/paint in forced mode.
  const quietLayers=[];for(let node=root;node&&node!==tile;node=node.parentElement)quietLayers.push(paintLayer(node));
  const actualCss=getComputedStyle(links[2]),clipCss=getComputedStyle(clip),clipBox=box(clip),listCss=getComputedStyle(list);
  const probe=document.createElement('i');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(probe);const system={};
  try{for(const role of ['Canvas','CanvasText','LinkText','Highlight']){probe.style.color=role;system[role]=decode(getComputedStyle(probe).color);}}
  finally{probe.remove();}
  const rows=links.map((a,i)=>{
    const s=getComputedStyle(a),pseudo=getComputedStyle(a,'::before'),r=box(a),cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2;
    const range=document.createRange();range.selectNodeContents(a);
    const glyph=box(range),label=a.querySelector('span'),icon=a.querySelector('svg'),labelCss=label&&getComputedStyle(label);
    const iconBox=icon?box(icon):null;
    const iconHit=iconBox&&a.contains(document.elementFromPoint((iconBox[0]+iconBox[2])/2,(iconBox[1]+iconBox[3])/2));
    return {tag:a.tagName,href:a.getAttribute('href'),label:a.getAttribute('aria-label'),current:a.getAttribute('aria-current'),
      text:a.textContent?.trim(),tab:a.tabIndex,box:r,glyph,labelBox:label?box(label):null,
      labelStyle:labelCss?{position:labelCss.position,overflow:[labelCss.overflowX,labelCss.overflowY],clipPath:labelCss.clipPath,
        whitespace:labelCss.whiteSpace,display:labelCss.display,visibility:labelCss.visibility}:null,
      iconBox,iconHit,
      padding:[s.paddingLeft,s.paddingRight].map(parseFloat),font:[s.fontFamily,s.fontSize,s.fontWeight,s.letterSpacing],
      active:document.activeElement===a,focus:document.activeElement===a&&a.matches(':focus-visible'),hit:a.contains(document.elementFromPoint(cx,cy)),hover:a.matches(':hover'),
      bg:decode(s.backgroundColor),ink:decode(s.color),ring:decode(pseudo.backgroundColor),clip:s.clipPath,ringClip:pseudo.clipPath,
      pointer:pseudo.pointerEvents,content:pseudo.content,cut:['tl','tr','br','bl'].map(k=>parseFloat(s.getPropertyValue('--cyber-cut-'+k))),
      stroke:parseFloat(s.getPropertyValue('--_cyber-render-width')),adjust:[s.forcedColorAdjust,pseudo.forcedColorAdjust],
      transition:s.transitionProperty,pending:a.getAnimations().some(x=>x.pending||x.playState==='running'),opacity:s.opacity,
      visualType:a.getAttribute('visualtype'),uiType:a.getAttribute('uitype')};
  });
  const labels=[...document.querySelectorAll('.arise-docs-showcase-controls label')],field=labels.find(n=>n.textContent?.trim()==='Variant'),
    variant=document.getElementById(field?.htmlFor??''),effects=document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]');
  return {same:saved?.tile===tile&&saved?.root===root&&saved?.list===list&&saved?.clip===clip&&saved?.backdrop===backdrop&&saved?.links.every((n,i)=>n===links[i]),
    path:location.pathname,native:[root.tagName,root.getAttribute('role'),root.getAttribute('aria-label'),list.tagName,[...list.children].map(n=>n.tagName)],
    peers:tiles.map(n=>n.dataset.showcaseFamily),archive:!!document.querySelector('#archive-index-lab nav[data-slot=pagination]'),
    variant:variant?.value,effects:effects?.getAttribute('aria-pressed'),backdrop:paintLayer(backdrop),quietLayers,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
    page:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,forced:matchMedia('(forced-colors:active)').matches,
    reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,clipBox,available:[clipBox[0]+parseFloat(clipCss.paddingLeft),clipBox[2]-parseFloat(clipCss.paddingRight)],
    root:box(root),list:box(list),rootScroll:root.scrollWidth,rootClient:root.clientWidth,listWidth:list.scrollWidth,gap:parseFloat(listCss.columnGap),
    roles:{dim:token(actualCss,'--ac-accent-dim'),accent:token(actualCss,'--ac-accent'),edge:token(actualCss,'--ac-edge-light'),pair:token(actualCss,'--df-accent-foreground')},
    system,rows,events:[...saved?.events??[]]};
}

const approx=(a,b,t=.15)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
const bounds=([l,t,r,b])=>({left:l,top:t,width:r-l,height:b-t});
const contour=clip=>clip.replace(/\s+/g,' ').replace(/\s*,\s*/g,',').trim();

export function verifyAngularPaginationLayout(s,{width,variant,forced=false,reduced=false,families}){
  const label='Angular Pagination '+variant+'/'+width;
  assert.ok(s&&s.same&&s.path==='/ui/pagination'&&s.archive,label+' original native gallery and Archive route');
  assert.deepEqual(s.peers,families,label+' original family inventory');
  assert.deepEqual(s.native,['NAV','navigation','pagination','UL',Array(5).fill('LI')],label+' native navigation/list structure');
  assert.deepEqual([s.width,s.dpr,s.variant,s.effects,s.forced,s.reduced],[width,1,variant,'false',forced,reduced],label+' actual provider and preference');
  assert.deepEqual(s.rows.map(a=>[a.tag,a.href,a.label,a.text,a.current,a.tab,a.visualType,a.uiType]),[
    ['A','#','Go to previous page','Previous',null,0,null,null],['A','#',null,'1',null,0,null,null],
    ['A','#',null,'2','page',0,null,null],['A','#',null,'3',null,0,null,null],
    ['A','#','Go to next page','Next',null,0,null,null]],label+' original native endpoint and current link semantics');
  assert.ok(s.page<=s.client+1&&s.rootScroll<=s.rootClient+1&&s.list[0]>=s.available[0]-.5&&s.list[2]<=s.available[1]+.5,
    label+' original stock row fits actual gallery content width: '+JSON.stringify({available:s.available,list:s.list,root:s.root,clip:s.clipBox,rootScroll:s.rootScroll,rootClient:s.rootClient}));
  assert.ok(approx(s.gap,4)&&s.rows.every(a=>a.hit&&a.box[0]>=s.available[0]-.5&&a.box[2]<=s.available[1]+.5&&
    a.box[0]>=0&&a.box[1]>=0&&a.box[2]<=s.width&&a.box[3]<=s.height&&approx(a.box[3]-a.box[1],36)),
    label+' every actual anchor is visible, hit-testable and 36px high');
  assert.ok(s.rows.slice(1,4).every(a=>approx(a.box[2]-a.box[0],36)),label+' original numeric squares');
  const endpoints=[s.rows[0],s.rows[4]],compact=width<480;
  assert.deepEqual(endpoints.map(a=>a.padding),compact?[[10,10],[10,10]]:[[10,16],[16,10]],
    label+' exact stock narrow symmetric or original desktop asymmetric endpoint padding');
  for(const endpoint of endpoints){
    const {box,iconBox,labelBox,labelStyle}=endpoint;
    assert.ok(endpoint.font[1]==='14px'&&labelBox&&labelStyle&&iconBox&&endpoint.iconHit&&
      approx(iconBox[2]-iconBox[0],16)&&approx(iconBox[3]-iconBox[1],16)&&iconBox[0]>=box[0]&&iconBox[2]<=box[2]&&iconBox[1]>=box[1]&&iconBox[3]<=box[3],
      label+' original endpoint font and actual visible 16px native icon');
    assert.ok(labelStyle.display!=='none'&&labelStyle.visibility==='visible',label+' native authored endpoint label is retained');
    if(compact){
      assert.ok(approx(box[2]-box[0],36)&&approx(labelBox[2]-labelBox[0],1)&&approx(labelBox[3]-labelBox[1],1)&&
        labelStyle.position==='absolute'&&labelStyle.overflow.every(v=>v==='hidden')&&labelStyle.clipPath==='inset(50%)'&&
        labelStyle.whitespace==='nowrap',label+' real 36px compact anchor with only the authored label visually clipped');
    }else{
      assert.ok(labelBox[2]-labelBox[0]>1&&labelBox[3]-labelBox[1]>1&&labelStyle.position==='static'&&labelStyle.clipPath==='none',
        label+' original desktop endpoint label stays visibly in-flow');
    }
  }
  if(compact)assert.ok(approx(s.list[2]-s.list[0],196)&&approx(s.listWidth,196),
    label+' exact original five 36px native controls and four 4px gaps fit measured gallery');
  assert.deepEqual(s.rows.map(a=>a.cut),[6,8,8,8,6].map(c=>Array(4).fill(c)),label+' preserved resolved endpoint and icon cuts');
  assert.ok(s.rows.every(a=>a.pointer==='none'&&
    /^polygon\((?!evenodd,|nonzero,).+\)$/.test(a.clip)&&contour(a.ringClip).startsWith('polygon(evenodd,'+contour(a.clip).slice(8,-1)+',')&&
    a.content!=='none'&&a.opacity==='1'),label+' original continuous symmetric clipped frame geometry and native input');
}

export function verifyAngularPaginationState(s,settings){
  verifyAngularPaginationLayout(s,settings);
  assert.deepEqual(s.rows.map(a=>a.active),[false,false,false,true,false],'actual native active element is the next numbered anchor');
  assert.deepEqual(s.rows.map(a=>a.focus),[false,false,false,true,false],'independent current page 2 and native focused page 3');
  const selected=s.rows[2],focused=s.rows[3];
  assert.ok(!s.rows.some(a=>a.hover||a.pending),'settled original non-hover native paint');
  assert.deepEqual([selected.stroke,focused.stroke],[2,3],'original selected 2px perimeter and independent 3px keyboard focus');
  if(settings.forced){
    const canvas=s.system.Canvas,clear=[0,0,0,0],backdrop=s.backdrop;
    const flat=layer=>layer&&layer.image==='none'&&layer.filter==='none'&&layer.opacity==='1'&&layer.adjust==='auto'&&layer.blend==='normal';
    assert.ok(opaque(canvas)&&flat(backdrop)&&same(backdrop.background,canvas)&&
      backdrop.box[0]<=s.root[0]&&backdrop.box[1]<=s.root[1]&&backdrop.box[2]>=s.root[2]&&backdrop.box[3]>=s.root[3]&&
      s.quietLayers.length>0&&s.quietLayers.every(layer=>flat(layer)&&(same(layer.background,canvas)||same(layer.background,clear))),
      'actual forced Effects-Off flat native gallery backdrop and intervening wrappers resolve Canvas');
    assert.ok(selected.adjust[0]==='auto'&&focused.adjust[0]==='auto'&&(same(focused.bg,canvas)||same(focused.bg,clear)),
      'actual forced native focused host keeps Canvas or transparent face over Canvas');
    assert.ok(same(selected.ring,s.system.CanvasText)&&same(focused.ring,s.system.Highlight)&&selected.adjust[1]==='none'&&focused.adjust[1]==='none',
      'independently resolved forced native current semantics and system focus roles');
    assert.ok(same(selected.bg,s.system.Canvas)&&[s.system.LinkText,s.system.CanvasText].some(c=>same(selected.ink,c)),'actual forced native anchor text and Canvas');
  }else{
    assert.ok(same(selected.bg,s.roles.dim)&&same(selected.ink,s.roles.pair)&&same(selected.ring,s.roles.accent)&&same(focused.ring,s.roles.edge),
      'actual qualified stock dim ink, original accent perimeter and independent focus role');
    assert.ok(opaque(selected.bg)&&opaque(selected.ink)&&contrast(selected.ink,selected.bg)>=4.5,'actual opaque current ink/dim contrast');
  }
  assert.ok(settings.reduced?s.rows.every(a=>a.transition==='none'):s.rows.every(a=>a.transition.includes('color')),
    'preserved native color transition and reduced-motion opt-out');
}
export function assertAngularPaginationTab(before,after){
  assert.ok(before.same&&before.rows[2].active&&!before.rows[3].active,'actual native active precursor is the retained current anchor');
  assert.deepEqual(after.events.slice(before.events.length).filter(e=>e[0]==='keydown'),[['keydown','Tab',true,2]],
    'actual trusted Tab from native current link to next numbered link');
  assert.deepEqual(after.events.slice(before.events.length).filter(e=>e[0]==='focusin'),[['focusin',null,true,3]],
    'actual separately focused native next numbered link');
  assert.ok(after.same&&after.rows[2].current==='page'&&after.rows[3].current===null&&after.rows[3].focus,
    'real same-host native current marker does not follow keyboard focus');
}

export function angularPaginationPoints(s){
  const groups={};
  for(const [name,index] of [['current',2],['focus',3]]){
    const row=s.rows[index],probes=outlineWitnesses(bounds(row.box),row.cut,row.stroke).filter(p=>!p.thickness);
    probes.forEach((p,i)=>{groups[name+'-'+i]=outlinePoints(p);});
  }
  const row=s.rows[2],[l,t,r,b]=row.glyph;
  groups.glyph=[];
  for(let y=Math.floor(t);y<Math.ceil(b);y++)for(let x=Math.floor(l);x<Math.ceil(r);x++)groups.glyph.push([x,y]);
  assert.ok(groups.glyph.length>0&&groups.glyph.every(([x,y])=>x>=row.box[0]+row.stroke+1&&x+1<=row.box[2]-row.stroke-1&&y>=row.box[1]+row.stroke+1&&y+1<=row.box[3]-row.stroke-1),
    'entire native one-digit glyph crop lies inside selected cut ring');
  assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),
    'all predetermined original Angular Pagination PNG cells on-screen');
  return groups;
}
function roleCoverage(pixel,role,back,minimum=.60){
  const rendered=over(role,back);
  if(near(pixel,rendered,3))return true;
  const vector=rendered.slice(0,3).map((n,i)=>n-back[i]),delta=pixel.slice(0,3).map((n,i)=>n-back[i]),length=vector.reduce((sum,n)=>sum+n*n,0);
  if(!length)return false;
  const alpha=delta.reduce((sum,n,i)=>sum+n*vector[i],0)/length;
  return alpha>=minimum&&alpha<=1.02&&delta.every((n,i)=>Math.abs(n-alpha*vector[i])<=3);
}
export function verifyAngularPaginationPaint(s,p,after,settings){
  verifyAngularPaginationState(s,settings);assert.deepEqual(after,s,'same real native current/focus/geometry and roles around original PNG');
  const points=angularPaginationPoints(s);
  assert.deepEqual(Object.keys(p),Object.keys(points));
  for(const [kind,positions] of Object.entries(points))assert.ok(p[kind].length===positions.length&&p[kind].every(opaque),'complete original PNG '+kind);
  const ratios={},faces={};
  for(const [name,index] of [['current',2],['focus',3]]){
    const row=s.rows[index],probes=outlineWitnesses(bounds(row.box),row.cut,row.stroke).filter(p=>!p.thickness);
    const outside={},inside={},paint=[];
    probes.forEach((probe,i)=>{
      const match=probe.label.match(/^(?:straight|diagonal) edge (\d+) (exterior|interior)$/);
      if(match)(match[2]==='exterior'?outside:inside)[match[1]]=p[name+'-'+i][0];
      else if(probe.painted)paint.push([probe,p[name+'-'+i]]);
    });
    assert.equal(Object.keys(outside).length,8);assert.equal(Object.keys(inside).length,8);
    for(const edge of Object.keys(outside)){
      if(settings.forced)assert.ok(same(outside[edge],s.system.Canvas)&&(name==='current'||same(inside[edge],s.system.Canvas)),
        'actual forced quiet Canvas exterior and focused interior at '+name+' '+edge);
      if(name==='current')assert.ok(near(inside[edge],row.bg,3),'native selected opaque dim face, not flooded ring at '+edge);
      else assert.ok(near(inside[edge],outside[edge],3),'quiet native focus exterior/interior at '+edge);
    }
    const r=[];
    for(const [probe,pixels] of paint){
      const edge=Number(probe.label.match(/(\d+)$/)?.[1]),peer=outside[edge],inner=inside[edge];
      assert.ok(peer&&inner,'actual original edge peers '+probe.label);
      const qualified=pixels.filter(pixel=>(roleCoverage(pixel,row.ring,peer)||roleCoverage(pixel,row.ring,inner))&&contrast(pixel,peer)>=3);
      assert.ok(qualified.length,'actual natural '+name+' '+probe.label+' missing or low-contrast cut ring at '+JSON.stringify({at:probe.at,pixels,peer,inner,expected:row.ring}));
      r.push(Math.max(...qualified.map(pixel=>contrast(pixel,peer))));
    }
    ratios[name]=Math.min(...r);faces[name]=inside;
  }
  const glyph=p.glyph,selected=s.rows[2],background=selected.bg;
  const changed=glyph.map((pixel,i)=>({pixel,point:points.glyph[i]})).filter(({pixel})=>!near(pixel,background));
  // Low-alpha antialias pixels cannot be legibility evidence, but every
  // changed original glyph pixel must remain on the native ink/face vector.
  assert.ok(changed.length>0&&changed.every(({pixel})=>near(pixel,background,3)||roleCoverage(pixel,selected.ink,background,0)),
    'entire original native glyph uses actual selected ink over the same opaque dim face');
  const legible=changed.filter(({pixel})=>roleCoverage(pixel,selected.ink,background)&&contrast(pixel,background)>=4.5);
  assert.ok(legible.length>=4&&new Set(legible.map(x=>x.point[0])).size>=2&&new Set(legible.map(x=>x.point[1])).size>=2,
    'real current native digit has multiple physically legible role pixels at 4.5:1');
  return {currentEdge:+ratios.current.toFixed(3),focus:+ratios.focus.toFixed(3),glyph:legible.length,glyphMin:+Math.min(...legible.map(({pixel})=>contrast(pixel,background))).toFixed(3),
    dim:background,ink:selected.ink,currentRole:selected.ring,focusRole:s.rows[3].ring,cut:selected.cut};
}
async function pngPixels(data,w,h,groups){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==w||bitmap.height!==h)throw Error('original Angular Pagination PNG dimensions');
    const points=Object.values(groups).flat(),l=Math.min(...points.map(p=>p[0])),t=Math.min(...points.map(p=>p[1])),
      width=Math.max(...points.map(p=>p[0]))-l+1,height=Math.max(...points.map(p=>p[1]))-t+1;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(bitmap,-l,-t);
    const pixels=c.getImageData(0,0,width,height).data;
    return Object.fromEntries(Object.entries(groups).map(([name,rows])=>[name,rows.map(([x,y])=>{const i=4*((y-t)*width+x-l);return [...pixels.slice(i,i+4)];})]));
  }finally{bitmap.close();}
}
export async function assertGalleryAngularPagination({send,evaluate,poll,settle,viewport,setMedia,tab,families}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=install=>call(observe,!!install);
  const pick=async variant=>{await call(value=>{
    const label=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(n=>n.textContent?.trim()==='Variant');
    const field=document.getElementById(label?.htmlFor??'');
    if(!(field instanceof HTMLSelectElement)||![...field.options].some(o=>o.value===value))throw Error('missing native Pagination palette '+value);
    if(field.value!==value){field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));}
  },variant);await settle();};
  const inView=async()=>{await call(sel=>document.querySelector(sel)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);await settle();};
  const prior=await call(()=>({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia('(forced-colors:active)').matches,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
    variant:document.getElementById([...document.querySelectorAll('.arise-docs-showcase-controls label')].find(n=>n.textContent?.trim()==='Variant')?.htmlFor??'')?.value}));
  const settings=[{width:1440,variant:'primary',families},{width:320,variant:'warning',reduced:true,families}];
  const receipts=[];let failure;
  try{
    assert.ok((await read(true))?.same,'original native Angular Pagination mounted after existing Archive lab');
    // Observe both exact stock row widths before any original physical capture.
    // The new compact endpoints must prove real narrow layout, not infer it.
    const geometry=[];
    for(const target of settings){
      await viewport(target.width);await setMedia(false,!!target.reduced);await pick(target.variant);await inView();
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});await settle();
      const s=await poll('actual Angular Pagination stock row layout',async()=>{const row=await read(false);return row?.same&&row.variant===target.variant?row:null;});
      console.log('Angular Pagination original native layout '+JSON.stringify({width:s.width,variant:s.variant,available:s.available,list:s.list,root:s.root,clip:s.clipBox,
        rootScroll:s.rootScroll,rootClient:s.rootClient,gap:s.gap,anchors:s.rows.map(a=>({box:a.box,font:a.font,labelBox:a.labelBox,labelStyle:a.labelStyle,iconBox:a.iconBox,iconHit:a.iconHit,padding:a.padding,hit:a.hit,cut:a.cut}))}));
      geometry.push(s);
    }
    geometry.forEach((s,i)=>verifyAngularPaginationLayout(s,settings[i]));
    for(const target of [...settings,{width:320,variant:'warning',forced:true,reduced:true,families}]){
      await viewport(target.width);await setMedia(!!target.forced,!!target.reduced);await pick(target.variant);await inView();
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
      await call(sel=>document.querySelector(sel+' a[aria-current="page"]').focus({preventScroll:true}),selector);
      const before=await read(false);await tab();
      const s=await poll('actual trusted Angular Pagination current-to-next Tab',async()=>{await settle();const row=await read(false);
        return row?.same&&row.rows[3]?.focus&&!row.rows.some(a=>a.pending)?row:null;});
      try{assertAngularPaginationTab(before,s);verifyAngularPaginationState(s,target);}
      catch(error){console.error('Angular Pagination original native state failure '+JSON.stringify({before,s,target}));throw error;}
      const points=angularPaginationPoints(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      assert.ok(data,'original Angular Pagination native PNG');
      const pixels=await call(pngPixels,data,s.width,s.height,points),after=await read(false);
      try{receipts.push({...target,families:undefined,...verifyAngularPaginationPaint(s,pixels,after,target)});}
      catch(error){console.error('Angular Pagination original native paint failure '+JSON.stringify({s,points,pixels,after}));throw error;}
    }
    console.log('PASS: actual original Angular Pagination native anchors, 36px endpoints, independent current digit/focus, cut geometry and reduced/forced focus '+JSON.stringify(receipts));
  }catch(error){failure=error;throw error;}
  finally{
    try{await call(key=>{const held=window[key];held?.cleanup();delete window[key];},keyName);
      await pick(prior.variant);await viewport(prior.width);await setMedia(prior.forced,prior.reduced);await call((x,y)=>scrollTo(x,y),prior.x,prior.y);await settle();}
    catch(error){if(!failure)throw error;console.error('Angular Pagination cleanup after original failure '+String(error));}
  }
}
