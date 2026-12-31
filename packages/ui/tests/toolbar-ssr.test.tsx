import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Public from '../../../src/ui/index';

// This is the real public barrel and actual installed @ui-sdk/react adapter,
// not a mock toolbar or a gallery-only alias.
function api() {
  const result = Public as unknown as Record<string, any>;
  for (const key of ['Toolbar','ToolbarButton','ToolbarGroup','ToolbarInput','ToolbarLink','ToolbarSeparator']) {
    assert.equal(typeof result[key], 'function', 'public native '+key+' missing');
  }
  return result;
}
function tags(html:string, id:string) {
  const matches=[...html.matchAll(/<([a-z]+)\b[^>]*>/g)].map(m=>m[0])
    .filter(tag=>tag.includes('id="'+id+'"'));
  assert.equal(matches.length,1,'unique native host '+id);
  return matches[0];
}
function attr(tag:string,key:string) {
  return tag.match(new RegExp('\\s'+key+'="([^"]*)"','i'))?.[1];
}
function tagName(tag:string){return tag.match(/^<(\w+)/)![1];}

test('public Toolbar exposes native compound parts with one initial tab stop, caller name, native value and disabled options',()=>{
  const {Toolbar,ToolbarButton,ToolbarGroup,ToolbarInput,ToolbarLink,ToolbarSeparator}=api();
  for(const [name,value] of Object.entries({Button:ToolbarButton,Group:ToolbarGroup,Input:ToolbarInput,Link:ToolbarLink,Separator:ToolbarSeparator}))assert.equal(Toolbar[name],value);
  for(const orientation of ['horizontal','vertical']){
    const html=renderToStaticMarkup(<form id="tool-form"><Toolbar id="root" aria-label="Operations" orientation={orientation} loop={false} dir="rtl" className="caller-root" style={{padding:6}}>
      <Toolbar.Group id="group" aria-labelledby="group-name"><span id="group-name">Actions</span>
        <Toolbar.Button id="one" className="caller-button" name="op" value="inspect"><span>Inspect</span></Toolbar.Button>
        <ToolbarButton id="blocked" disabled>Blocked</ToolbarButton>
        <ToolbarButton id="skip" disabled focusableWhenDisabled={false}>Skip</ToolbarButton>
      </Toolbar.Group>
      <Toolbar.Separator id="separator" />
      <ToolbarInput id="query" type="search" aria-label="Filter" name="query" required defaultValue="ABC" placeholder="Filter list" />
      <ToolbarLink id="guide" href="#guide" aria-label="Guide">Guide</ToolbarLink>
      <ToolbarGroup id="disabled-group" disabled aria-label="Locked">
        <ToolbarButton id="locked">Locked action</ToolbarButton>
        <ToolbarLink id="locked-link" href="#locked">Locked link</ToolbarLink>
        <ToolbarInput id="locked-input" name="locked" defaultValue="locked"/>
      </ToolbarGroup>
    </Toolbar></form>);
    const host=(id:string)=>tags(html,id);
    assert.equal(tagName(host('root')),'div');
    assert.deepEqual(['role','aria-orientation','aria-label','dir'].map(k=>attr(host('root'),k)),['toolbar',orientation,'Operations','rtl']);
    assert.match(host('root'),/class="arise-toolbar caller-root"/);
    assert.match(host('root'),/padding:6px/);
    assert.equal(attr(host('group'),'role'),'group');
    assert.equal(attr(host('group'),'aria-labelledby'),'group-name');
    assert.equal(tagName(host('one')),'button');
    assert.deepEqual(['type','name','value','tabindex'].map(k=>attr(host('one'),k)),['button','op','inspect','0']);
    assert.match(host('one'),/class="arise-toolbar__button caller-button"/);
    assert.equal((html.match(/tabindex="0"/gi)??[]).length,1);
    assert.equal(attr(host('blocked'),'aria-disabled'),'true');
    assert.equal(attr(host('blocked'),'tabindex'),'-1');
    assert.equal(attr(host('blocked'),'disabled'),undefined);
    assert.equal(attr(host('skip'),'disabled'),'');
    assert.equal(attr(host('skip'),'tabindex'),undefined);
    assert.equal(tagName(host('separator')),'div');
    assert.deepEqual(['role','aria-orientation','tabindex'].map(k=>attr(host('separator'),k)),['separator',orientation==='horizontal'?'vertical':'horizontal',undefined]);
    assert.equal(tagName(host('query')),'input');
    assert.deepEqual(['type','name','aria-label','value','required','placeholder','tabindex'].map(k=>attr(host('query'),k)),['search','query','Filter','ABC','','Filter list','-1']);
    assert.equal(tagName(host('guide')),'a');
    assert.deepEqual(['href','aria-label','tabindex'].map(k=>attr(host('guide'),k)),['#guide','Guide','-1']);
    assert.equal(attr(host('locked'),'aria-disabled'),'true');
    assert.equal(attr(host('locked-link'),'aria-disabled'),'true');
    assert.equal(attr(host('locked-input'),'aria-disabled'),'true');
    assert.equal(attr(host('locked-input'),'readonly'),'');
  }
});

test('public Toolbar fixed semantic hosts reject structural spoofing through spread, including mixed-case HTML aliases',()=>{
  const {Toolbar}=api();
  const hostile={render:<section data-impostor="yes"/>,asChild:true,role:'menu',tabIndex:8,tabindex:9,TaBiNdEx:10,
    contentEditable:true,contenteditable:'plaintext-only',CoNtEnTeDiTaBlE:true,groupDisabled:true,
    'aria-orientation':'vertical','ARIA-ORIENTATION':'vertical','aria-disabled':'true','ARIA-DISABLED':'true',
    'data-orientation':'spoof','data-disabled':'spoof','data-slot':'spoof'};
  const html=renderToStaticMarkup(<Toolbar {...hostile} aria-label="Honest" id="root">
    <Toolbar.Group {...hostile} id="group" aria-label="Actions">
      <Toolbar.Button {...hostile} id="button" type="submit" TYPE="submit" name="choice" value="x" formAction="/not-a-submit"><span>Caller</span></Toolbar.Button>
      <Toolbar.Input {...hostile} id="input" type="hidden" TYPE="hidden" name="q" defaultValue="value" aria-label="Query"/>
      <Toolbar.Link {...hostile} id="link" href="#safe" aria-label="Destination">Link</Toolbar.Link>
    </Toolbar.Group>
    <Toolbar.Separator {...hostile} id="separator" dangerouslySetInnerHTML={{__html:'<b>spoof</b>'}} children={<button>not a divider</button>}/>
  </Toolbar>);
  assert.doesNotMatch(html,/data-impostor|spoof|contenteditable=|tabindex="(?:8|9|10)"|role="menu"|role="link"|groupdisabled|formaction=|not a divider/i);
  assert.equal(attr(tags(html,'root'),'role'),'toolbar');
  assert.equal(attr(tags(html,'root'),'aria-orientation'),'horizontal');
  assert.equal(attr(tags(html,'group'),'role'),'group');
  assert.equal(tagName(tags(html,'button')),'button');
  assert.equal(attr(tags(html,'button'),'type'),'button');
  assert.equal(attr(tags(html,'button'),'tabindex'),'0');
  assert.equal(tagName(tags(html,'input')),'input');
  assert.equal(attr(tags(html,'input'),'type'),'text');
  assert.equal(attr(tags(html,'input'),'name'),'q');
  assert.equal(attr(tags(html,'input'),'value'),'value');
  assert.equal(tagName(tags(html,'link')),'a');
  assert.equal(attr(tags(html,'link'),'href'),'#safe');
  assert.equal(attr(tags(html,'separator'),'role'),'separator');
  assert.equal(attr(tags(html,'separator'),'tabindex'),undefined);
  assert.match(html,/<span>Caller<\/span>/);
});


test('known hidden and inert commands do not claim the visible vendor Tab stop or change native form names',()=>{
  const {Toolbar:T}=api();
  for(const visibility of [{hidden:true},{inert:true}]){
    const html=renderToStaticMarkup(<form><T aria-label="Visible operations">
      <T.Button {...visibility} id="hidden-button">Concealed</T.Button>
      <T.Input {...visibility} id="hidden-input" name="held" defaultValue="remembered" />
      <T.Link {...visibility} id="hidden-link" href="#guide">Reference</T.Link>
      <T.Group {...visibility} id="hidden-group"><T.Group id="nested-group">
        <T.Input id="nested-input" name="concealed" defaultValue="still submitted"/>
        <T.Link id="nested-link" href="#guide">Group reference</T.Link>
      </T.Group></T.Group>
      <T.Button id="continue">Continue</T.Button>
    </T></form>);
    const host=(id:string)=>tags(html,id);
    for(const id of ['hidden-button','hidden-input','hidden-link','nested-input','nested-link']) {
      assert.equal(attr(host(id),'tabindex'),'-1',id);
      assert.equal(attr(host(id),'disabled'),undefined,id);
    }
    assert.equal(attr(host('hidden-button'),Object.keys(visibility)[0]),'');
    assert.equal(attr(host('hidden-group'),Object.keys(visibility)[0]),'');
    assert.deepEqual(['name','value'].map(k=>attr(host('hidden-input'),k)),['held','remembered']);
    assert.deepEqual(['name','value'].map(k=>attr(host('nested-input'),k)),['concealed','still submitted']);
    assert.equal(attr(host('hidden-link'),'href'),'#guide');
    assert.equal(attr(host('nested-link'),'href'),'#guide');
    assert.equal(attr(host('continue'),'tabindex'),'0');
    assert.equal((html.match(/tabindex="0"/gi)??[]).length,1);
    const all=renderToStaticMarkup(<T><T.Group {...visibility}><T.Button id="only">Concealed</T.Button></T.Group></T>);
    assert.equal(attr(tags(all,'only'),'tabindex'),'-1');
    assert.doesNotMatch(all,/tabindex="0"/i);
  }
});

test('nested disabled groups propagate to real vendor controls and excluded native fallbacks',()=>{
  const {Toolbar:T}=api();
  const html=renderToStaticMarkup(<T><T.Group disabled id="locked"><T.Group id="deeper">
    <T.Link id="locked-link" href="#reference">Reference</T.Link>
    <T.Input id="locked-input" name="public" defaultValue="preserved"/>
    <T.Button hidden id="locked-excluded-button">Held</T.Button>
    <T.Input inert id="locked-excluded-input" name="hidden" defaultValue="preserved"/>
    <T.Input inert id="locked-native-input" name="excluded" defaultValue="not successful" focusableWhenDisabled={false}/>
  </T.Group></T.Group><T.Button id="enabled">Continue</T.Button></T>);
  const host=(id:string)=>tags(html,id);
  assert.equal(attr(host('deeper'),'data-disabled'),'');
  assert.equal(attr(host('locked-link'),'href'),'#reference');
  for(const id of ['locked-link','locked-input','locked-excluded-button','locked-excluded-input']) {
    assert.equal(attr(host(id),'aria-disabled'),'true');
    assert.equal(attr(host(id),'disabled'),undefined);
  }
  assert.equal(attr(host('locked-input'),'readonly'),'');
  assert.equal(attr(host('locked-excluded-input'),'readonly'),'');
  assert.equal(attr(host('locked-excluded-input'),'name'),'hidden');
  assert.equal(attr(host('locked-native-input'),'disabled'),'');
  assert.equal(attr(host('locked-native-input'),'aria-disabled'),undefined);
  assert.equal(attr(host('enabled'),'tabindex'),'0');
});

test('HTML-folded aliases cannot replace native skin, canonical names, successful input or href in either spread order',()=>{
  const {Toolbar:T}=api();
  const legit={className:'caller',style:{opacity:.8},'aria-label':'Operations','aria-labelledby':'label'};
  const alternate={class:'foreign-skin',Style:'display:none','ARIA-LABEL':'Wrong','ARIA-LABELLEDBY':'missing'};
  const actualInput={name:'query',defaultValue:'live'};
  const alternateInput={NAME:'wrong',VALUE:'changed'};
  const link={href:'#reference'};
  const alternateLink={HREF:'#changed'};
  for(const aliasFirst of [true,false]){
    const order=(a:object,b:object)=>aliasFirst?{...b,...a}:{...a,...b};
    const html=renderToStaticMarkup(<T {...order(legit,alternate)} id="root">
      <span id="label">Real heading</span>
      <T.Input {...order(actualInput,alternateInput)} id="input"/>
      <T.Link {...order(link,alternateLink)} id="link">Actual reference</T.Link>
    </T>);
    const host=(id:string)=>tags(html,id);
    assert.deepEqual(['class','style','aria-label','aria-labelledby'].map(k=>attr(host('root'),k)),
      ['arise-toolbar caller','opacity:0.8','Operations','label']);
    assert.deepEqual(['name','value'].map(k=>attr(host('input'),k)),['query','live']);
    assert.equal(attr(host('link'),'href'),'#reference');
    assert.doesNotMatch(html,/foreign-skin|display:none|Wrong|missing|changed|wrong/);
  }
});
