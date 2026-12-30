import assert from 'node:assert/strict';

const stateKey='__ariseCardSequentialTabWitness';

function assertOrigin(before,label) {
  assert.deepEqual(before,{originalTabIndex:null,tabIndex:0,ordered:true,originActive:true,documentFocused:true},
    label+' actual caller-opted-in Card Tab setup '+JSON.stringify(before));
}

export function assertCardSequentialTabReceipt(receipt,label) {
  const diagnostic=JSON.stringify(receipt);
  assertOrigin(receipt.before,label);
  assert.deepEqual(receipt.keys,[{origin:true,trusted:true,forward:true}],label+' actual trusted forward Tab '+diagnostic);
  assert.deepEqual(receipt.focusIns,[{target:true,fromOrigin:true,trusted:true}],label+' direct real Card focusin from Effects '+diagnostic);
  assert.deepEqual(receipt.after,{sameTarget:true,sameOrigin:true,documentFocused:true,activeTarget:true,focusVisible:true},
    label+' actual original Card focus ownership and visibility '+diagnostic);
}

// The showcase Card is intentionally static. A caller's real tabindex=0
// opt-in makes the original host the next sequential focus target. A Tab to
// browser chrome followed by programmatic Card focus is not a keyboard proof.
export async function withCardSequentialTab({evaluate,tab,selector,effectsButton,focusClasses=[],verify}) {
  const key=JSON.stringify(stateKey),target=JSON.stringify(selector),origin=JSON.stringify(effectsButton);
  assert.equal(await evaluate('Boolean(window['+key+'])'),false,'unexpected existing static Card keyboard fixture');
  try {
    const before=await evaluate(`(() => {
      const card=document.querySelector(${target}),button=document.querySelector(${origin}),classes=${JSON.stringify(focusClasses)};
      if(!card||!button||card===button)throw Error('Missing original Card or Effects host');
      const state={card,button,originalTabIndex:card.getAttribute('tabindex'),originalClass:card.getAttribute('class'),classes,keys:[],focusIns:[]};
      window[${key}]=state;
      card.tabIndex=0;
      if(classes.length)card.classList.add(...classes);
      button.focus({preventScroll:true});
      state.before={originalTabIndex:state.originalTabIndex,tabIndex:card.tabIndex,
        ordered:!!(button.compareDocumentPosition(card)&Node.DOCUMENT_POSITION_FOLLOWING),
        originActive:document.activeElement===button,documentFocused:document.hasFocus()};
      state.keydown=e=>{if(e.key==='Tab')state.keys.push({origin:e.target===button,trusted:e.isTrusted,forward:!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey});};
      state.focusin=e=>state.focusIns.push({target:e.target===card,fromOrigin:e.relatedTarget===button,trusted:e.isTrusted});
      document.addEventListener('keydown',state.keydown,true);document.addEventListener('focusin',state.focusin,true);
      return state.before;
    })()`);
    assertOrigin(before,selector);
    await tab();
    const receipt=await evaluate(`(() => {const state=window[${key}],{card,button}=state;
      return {before:state.before,keys:state.keys,focusIns:state.focusIns,
        after:{sameTarget:card.isConnected&&document.querySelector(${target})===card,sameOrigin:button.isConnected&&document.querySelector(${origin})===button,
          documentFocused:document.hasFocus(),activeTarget:document.activeElement===card,focusVisible:card.matches(':focus-visible')}};
    })()`);
    assertCardSequentialTabReceipt(receipt,selector);
    console.log('PASS: actual static Card native sequential keyboard focus '+selector+' '+JSON.stringify(receipt));
    return await verify();
  } finally {
    await evaluate(`(() => {const state=window[${key}];if(!state)return;
      const {card,button,originalTabIndex,originalClass,classes,keydown,focusin}=state;
      try {
        if(keydown)document.removeEventListener('keydown',keydown,true);
        if(focusin)document.removeEventListener('focusin',focusin,true);
        if(originalTabIndex===null)card.removeAttribute('tabindex');else card.setAttribute('tabindex',originalTabIndex);
        if(classes.length){if(originalClass===null)card.removeAttribute('class');else card.setAttribute('class',originalClass);}
        if(button.isConnected)button.focus({preventScroll:true});
      } finally {delete window[${key}];}
    })()`);
  }
}
