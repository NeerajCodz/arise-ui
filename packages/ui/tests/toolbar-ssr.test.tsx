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
