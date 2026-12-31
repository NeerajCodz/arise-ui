/**
 * Button Group Showcase
 */

import { useCallback, useState } from 'react';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator } from '@arise-ui/ui';
import { Button } from '@/ui/handlers/button';
import { ButtonGroup } from '@/ui/handlers/button-group';
import { ShowcaseTemplate } from '../_components';

const BUTTON_GROUP_TYPES = ['default'];

export function ButtonGroupShowcase() {
  return (
    <>
    <ShowcaseTemplate
      componentName="Button Group"
      availableTypes={BUTTON_GROUP_TYPES}
      defaultType="default"
      columns={3}
      renderComponent={({ version, variant, effects }) => (
        <ButtonGroup version={version} variant={variant} effects={effects} aria-label="Related actions">
          <Button version={version} variant={variant} effects={effects}>First</Button>
          <Button version={version} variant={variant} effects={effects}>Second</Button>
          <Button version={version} variant={variant} effects={effects}>Third</Button>
        </ButtonGroup>
      )}
    />
    <OperationsToolbarLab />
    </>
  );
}

function markOperationHost(node: HTMLElement | null) {
  if (node) node.dataset.toolbarNativeRef = node.tagName;
}

function OperationsToolbarLab() {
  const [actions,setActions]=useState(0);
  const [submits,setSubmits]=useState(0);
  const [submitted,setSubmitted]=useState('');
  const action=()=>setActions(value=>value+1);
  const ownedAttempt={render:<em data-toolbar-impostor>Fake</em>,asChild:true,role:'menu',tabIndex:12,tabindex:13,
    TaBiNdEx:14,contentEditable:true,'aria-disabled':'true','data-slot':'fake','data-disabled':'fake'} as {};
  const actionAttempt={...ownedAttempt,type:'submit',TYPE:'submit'} as {};
  const inputAttempt={...ownedAttempt,type:'hidden',TYPE:'hidden'} as {};
  return <section aria-labelledby="op-toolbar-heading" id="op-toolbar-lab"
    style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:'.75rem',padding:'.75rem',maxWidth:'100%',minWidth:0,overflowWrap:'anywhere'}}>
    <h2 id="op-toolbar-heading" className="text-lg font-bold">Operations toolbar</h2>
    <p>Default web control. Tab enters once, arrows move between commands, and the text field keeps its own caret.</p>
    <form id="op-toolbar-form" style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:'.5rem',minWidth:0}}
      onSubmit={event=>{event.preventDefault();setSubmits(n=>n+1);setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));}}>
      <button id="op-toolbar-before" type="button">Before commands</button>
      <Toolbar {...ownedAttempt} ref={markOperationHost} id="op-toolbar-horizontal" aria-label="Operations" className="caller-command-rail">
        <ToolbarGroup {...ownedAttempt} id="op-toolbar-group" ref={markOperationHost} aria-label="Inspection">
          <ToolbarButton {...actionAttempt} id="op-toolbar-inspect" ref={markOperationHost} onClick={action} className="caller-command-button" style={{marginInlineStart:2}}>Inspect</ToolbarButton>
          <Toolbar.Button id="op-toolbar-blocked" disabled onClick={action}>Unavailable</Toolbar.Button>
          <Toolbar.Button id="op-toolbar-skip" disabled focusableWhenDisabled={false} onClick={action}>Offline</Toolbar.Button>
        </ToolbarGroup>
        <ToolbarSeparator {...ownedAttempt} id="op-toolbar-separator" ref={markOperationHost}/>
        <ToolbarInput {...inputAttempt} id="op-toolbar-query" ref={markOperationHost} name="query" aria-label="Filter commands" defaultValue="ABC"/>
        <ToolbarLink {...ownedAttempt} id="op-toolbar-guide" ref={markOperationHost} href="#op-toolbar-reference">Guide</ToolbarLink>
        <Toolbar.Group id="op-toolbar-locked-group" disabled aria-label="Locked actions">
          <Toolbar.Button id="op-toolbar-locked" onClick={action}>Locked</Toolbar.Button>
          <Toolbar.Link id="op-toolbar-locked-link" href="#unavailable">Restricted</Toolbar.Link>
          <Toolbar.Input id="op-toolbar-locked-input" aria-label="Locked filter" defaultValue="Locked"/>
        </Toolbar.Group>
      </Toolbar>
      <button id="op-toolbar-after" type="button">After commands</button>
      <button id="op-toolbar-submit" type="submit">Submit filter</button>
      <output id="op-toolbar-actions">{actions}</output>
      <output id="op-toolbar-submits">{submits}</output>
      <output id="op-toolbar-submitted">{submitted}</output>
    </form>
    <div>
      <button id="op-toolbar-vertical-before" type="button">Before vertical</button>
      <Toolbar id="op-toolbar-vertical" orientation="vertical" loop={false} aria-label="Vertical commands">
        <Toolbar.Button id="op-toolbar-up">Status</Toolbar.Button>
        <Toolbar.Separator id="op-toolbar-vertical-separator"/>
        <Toolbar.Button id="op-toolbar-down">Report</Toolbar.Button>
      </Toolbar>
      <button id="op-toolbar-vertical-after" type="button">After vertical</button>
    </div>
    <div>
      <button id="op-toolbar-rtl-before" type="button">Before RTL</button>
      <Toolbar id="op-toolbar-rtl" dir="rtl" aria-label="Right-to-left commands">
        <Toolbar.Button id="op-toolbar-rtl-first">First</Toolbar.Button>
        <Toolbar.Button id="op-toolbar-rtl-second">Second</Toolbar.Button>
      </Toolbar>
      <button id="op-toolbar-rtl-after" type="button">After RTL</button>
    </div>
    <ToolbarVisibilityLab />
    <p id="op-toolbar-reference">Command reference: review status before issuing an action.</p>
  </section>;
}

function ToolbarVisibilityLab() {
  const [hidden,setHidden]=useState(true);
  const [value,setValue]=useState('retained');
  const [releases,setReleases]=useState(0);
  const markField=useCallback((node: HTMLInputElement | null)=>{
    if (!node) return;
    node.dataset.toolbarNativeRef=node.tagName;
    return ()=>setReleases(count=>count+1);
  },[]);
  const direct=(hidden?{hidden:true}:{}) as {};
  const held={hidden:true} as {};
  const inert={inert:true} as {};
  const naming={class:'foreign',Style:'display:none','ARIA-LABEL':'Wrong','ARIA-LABELLEDBY':'missing'} as {};
  const formNames={NAME:'wrong',VALUE:'wrong'} as {};
  const hrefAlias={HREF:'#wrong'} as {};
  return <section style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:'.5rem',minWidth:0}}>
    <h3 id="op-toolbar-visibility-name">Visible operations</h3>
    <button id="op-toolbar-visibility-toggle" type="button" onClick={()=>setHidden(current=>!current)}>Toggle held command</button>
    <form id="op-toolbar-visibility-form" style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',gap:'.5rem',minWidth:0}}>
      <button id="op-toolbar-visibility-before" type="button">Before visible commands</button>
      <Toolbar {...naming} id="op-toolbar-visibility" aria-label="Commands" aria-labelledby="op-toolbar-visibility-name"
          className="visibility-caller" style={{opacity:.9}}>
        <ToolbarInput {...direct} {...formNames} id="op-toolbar-dynamic" ref={markField}
          name="held" value={value} onChange={event=>setValue(event.currentTarget.value)} aria-label="Held filter"/>
        <ToolbarButton {...inert} id="op-toolbar-inert-command">Inert command</ToolbarButton>
        <ToolbarGroup {...held} id="op-toolbar-excluded-group"><Toolbar.Group>
          <ToolbarInput id="op-toolbar-excluded-input" name="static" defaultValue="grouped" aria-label="Excluded grouped field"/>
          <ToolbarLink {...hrefAlias} id="op-toolbar-excluded-link" href="#op-toolbar-reference">Excluded reference</ToolbarLink>
        </Toolbar.Group></ToolbarGroup>
        <ToolbarButton id="op-toolbar-visibility-continue">Continue</ToolbarButton>
      </Toolbar>
      <button id="op-toolbar-visibility-after" type="button">After visible commands</button>
      <output id="op-toolbar-visibility-releases">{releases}</output>
    </form>
    <button id="op-toolbar-all-before" type="button">Before all excluded</button>
    <Toolbar id="op-toolbar-all-excluded" aria-label="No available commands">
      <Toolbar.Group {...inert}><Toolbar.Link id="op-toolbar-all-link" href="#op-toolbar-reference">Held link</Toolbar.Link></Toolbar.Group>
    </Toolbar>
    <button id="op-toolbar-all-after" type="button">After all excluded</button>
    <Toolbar aria-label="Nested disabled commands">
      <Toolbar.Group disabled><Toolbar.Group>
        <Toolbar.Link id="op-toolbar-nested-locked-link" href="#nested-locked">Nested locked reference</Toolbar.Link>
        <Toolbar.Input id="op-toolbar-nested-locked-input" defaultValue="nested" aria-label="Nested locked field"/>
      </Toolbar.Group></Toolbar.Group>
    </Toolbar>
  </section>;
}


export default ButtonGroupShowcase;
