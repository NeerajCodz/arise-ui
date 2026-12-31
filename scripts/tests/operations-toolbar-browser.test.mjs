import assert from 'node:assert/strict';
import test from 'node:test';
import { assertToolbarNative, assertToolbarWidth, assertToolbarFocus, assertToolbarExclusion } from '../operations-toolbar-browser.mjs';

const make=()=>{
  const parts={};
  const row=(tag,props={})=>({tag,role:null,type:null,tab:null,editable:false,rect:[8,8,240,52],...props});
  Object.assign(parts,{
    horizontal:row('DIV',{role:'toolbar',orientation:'horizontal',label:'Operations',slot:'toolbar',ref:'DIV',rect:[2,2,290,80]}),
    group:row('DIV',{role:'group',ref:'DIV'}),
    inspect:row('BUTTON',{type:'button',ref:'BUTTON',className:'arise-toolbar__button caller-command-button',inlineMargin:'2px',focused:true,outline:['solid',2,'rgb(255, 255, 255)']}),
    blocked:row('BUTTON',{disabled:false,ariaDisabled:'true',dataDisabled:true}),
    skip:row('BUTTON',{disabled:true,ariaDisabled:null,nativeDisabled:true}),
    separator:row('DIV',{role:'separator',orientation:'vertical',ref:'DIV'}),
    query:row('INPUT',{type:'text',label:'Filter commands',name:'query',ref:'INPUT'}),
    guide:row('A',{href:'#op-toolbar-reference',ref:'A'}),
    'locked-group':row('DIV'),locked:row('BUTTON',{disabled:false,ariaDisabled:'true'}),
    'locked-link':row('A',{href:'#unavailable',ariaDisabled:'true'}),'locked-input':row('INPUT'),
    vertical:row('DIV',{role:'toolbar',orientation:'vertical',rect:[2,2,290,80]}),
    up:row('BUTTON'),down:row('BUTTON'),'vertical-separator':row('DIV',{orientation:'horizontal'}),
    rtl:row('DIV',{role:'toolbar',orientation:'horizontal',rect:[2,2,290,80]}),
    'rtl-first':row('BUTTON'),'rtl-second':row('BUTTON'),
  });
  return {parts,locked:['Locked',true],impostors:0,focus:'op-toolbar-inspect',documentFocus:true,
    horizontalStops:['op-toolbar-inspect'],verticalStops:['op-toolbar-up'],rtlStops:['op-toolbar-rtl-first'],
    query:['ABC',0,0,false],formData:{query:'ABC'},width:320,client:305,scroll:305,forced:false};
};

test('Toolbar oracle rejects counterfeit native hosts, disabled activation state and extra Tab stops',()=>{
  const good=make();assertToolbarNative(good);
  for(const mutate of [
    v=>v.parts.inspect.tag='DIV',v=>v.parts.inspect.type='submit',v=>v.parts.horizontal.role='group',
    v=>v.parts.query.ref='SPAN',v=>v.parts.blocked.ariaDisabled='false',v=>v.parts.skip.disabled=false,v=>v.parts.skip.nativeDisabled=false,
    v=>v.parts['locked-link'].ariaDisabled=null,v=>v.locked[1]=false,v=>v.parts.guide.href=null,
    v=>v.parts.separator.tab='0',v=>v.parts.horizontal.editable=true,v=>v.impostors=1,
    v=>v.horizontalStops.push('op-toolbar-blocked'),v=>v.parts['vertical-separator'].orientation='vertical',
  ]){const sample=make();mutate(sample);assert.throws(()=>assertToolbarNative(sample));}
});
test('Toolbar width and focus oracles reject hidden native ink, lost keyboard focus and narrow overflow',()=>{
  const good=make();assertToolbarWidth(good,320);assertToolbarFocus(good,'inspect');
  for(const mutate of [v=>v.scroll=390,v=>v.parts.query.rect=[8,8,330,52],v=>v.parts.guide.rect=[8,8,8,8]]){
    const sample=make();mutate(sample);assert.throws(()=>assertToolbarWidth(sample,320));
  }
  for(const mutate of [v=>v.focus='body',v=>v.documentFocus=false,v=>v.parts.inspect.focused=false,
    v=>v.parts.inspect.outline=['none',0,'transparent'],v=>v.parts.inspect.outline=['solid',2,'transparent'],v=>v.parts.inspect.outline=['solid',2,'rgba(0, 0, 0, 0)']]){
    const sample=make();mutate(sample);assert.throws(()=>assertToolbarFocus(sample,'inspect'));
  }
  assert.throws(()=>assertToolbarFocus(good,'inspect','forced'));
});


test('Toolbar exclusion oracle rejects unreachable roving stops, fake native disabled and missing successful data',()=>{
  const baseline={hidden:true,fieldTab:-1,fieldDisabled:false,fieldName:'held',fieldRef:'INPUT',
    inert:true,groupHidden:true,groupTab:-1,allInert:true,excludedHref:'#op-toolbar-reference',
    stops:['op-toolbar-visibility-continue'],allStops:[],names:['Commands','op-toolbar-visibility-name','arise-toolbar visibility-caller','0.9'],
    locked:['true',true,'true','#nested-locked'],data:{held:'retained',static:'grouped'}};
  assertToolbarExclusion(baseline,'retained');
  for(const changed of [
    {hidden:false},{fieldTab:0},{fieldDisabled:true},{fieldRef:undefined},
    {inert:false},{groupTab:0},{allInert:false},{stops:[]},{allStops:['op-toolbar-all-link']},
    {excludedHref:'#wrong'},{names:['Wrong','missing','foreign','1']},
    {locked:[null,false,null,'#nested-locked']},{data:{static:'grouped'}},
  ])assert.throws(()=>assertToolbarExclusion({...baseline,...changed},'retained'));
});
