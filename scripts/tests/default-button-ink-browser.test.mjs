import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSolidButtonPaint, assertDesktopPointerMode, solidButtonFailureSnapshot } from '../default-button-ink-browser.mjs';

const resting = {
  type: 'solid', variant: 'primary', visible: true, disabled: false,
  hover: false, active: false, hit: false, forced: false, reduced: false,
  ink: 'rgb(0, 0, 0)', fill: 'rgb(6, 182, 212)',
  inkToken: '#000000', fillToken: '#06b6d4',
  opacity: 1, filter: 'none', image: 'none', ancestorsOpaque: true,
  transition: 'box-shadow', transitioning: false, edge: '0 0 #0000', shadow: 'none',
};
const hovering = { ...resting, hover: true, hit: true, edge: 'inset 0 0 0 1px currentColor', shadow: 'rgb(0, 0, 0) 0px 0px 0px 1px inset' };
const pressing = { ...hovering, active: true, edge: 'inset 0 0 0 2px currentColor', shadow: 'rgb(0, 0, 0) 0px 0px 0px 2px inset' };

test('solid Default browser classifier accepts unchanged readable paint and genuine rest/hover/press', () => {
  for (const [phase, state] of [['rest',resting], ['hover',hovering], ['pressed',pressing]]) {
    assert.ok(assertSolidButtonPaint(state, 'primary', phase) > 8);
  }
});

test('solid Default browser classifier rejects white ink, translucent or filtered paint, wrong state and missing feedback', () => {
  for (const [phase, state] of [
    ['rest', {...resting, ink:'rgb(255, 255, 255)'}],
    ['rest', {...resting, inkToken:'#ffffff', ink:'rgb(255, 255, 255)'}],
    ['rest', {...resting, fill:'rgba(6, 182, 212, 0.9)'}],
    ['rest', {...resting, fillToken:'rgba(6, 182, 212, 1)'}],
    ['hover', {...hovering, opacity:.9}],
    ['pressed', {...pressing, filter:'brightness(0.9)'}],
    ['hover', {...hovering, ancestorsOpaque:false}],
    ['hover', {...hovering, transition:'all'}],
    ['hover', {...hovering, transitioning:true}],
    ['hover', {...hovering, hover:false}],
    ['hover', {...hovering, hit:false}],
    ['pressed', {...pressing, active:false}],
    ['pressed', {...pressing, edge:'inset 0 0 0 1px currentColor'}],
    ['pressed', {...pressing, shadow:'none'}],
    ['rest', {...resting, image:'linear-gradient(red, blue)'}],
    ['rest', {...resting, variant:'warning'}],
    ['rest', {...resting, visible:false}],
  ]) assert.throws(() => assertSolidButtonPaint(state, 'primary', phase), /Default solid/);
});


const desktop = { hover: true, fine: true, anyHover: true, anyFine: true };

test('Default solid real desktop capability preflight rejects missing hover or fine pointer', () => {
  assert.doesNotThrow(() => assertDesktopPointerMode(desktop));
  for (const key of Object.keys(desktop)) {
    assert.throws(() => assertDesktopPointerMode({...desktop,[key]:false}), /desktop pointer capabilities/);
  }
});

test('Default solid failure snapshot keeps only bounded actual hit, state, animation and computed paint', () => {
  const actual = {
    ...hovering, point:{x:123,y:456}, hitTag:'BUTTON', hitFamily:'default',
    animations:Array.from({length:20},()=>({playState:'running',pending:true,property:'box-shadow',time:60,extra:'x'.repeat(5000)})),
    animationCount:20, ink:'rgb(0, 0, 0)', fill:'rgb(6, 182, 212)',
    shadow:'x'.repeat(10000), extra:'z'.repeat(10000),
  };
  const snapshot = solidButtonFailureSnapshot(desktop,actual,'read error'.repeat(100));
  assert.deepEqual(snapshot.media,desktop);
  assert.deepEqual(snapshot.last.point,{x:123,y:456});
  assert.equal(snapshot.last.hit,true);
  assert.equal(snapshot.last.hover,true);
  assert.equal(snapshot.last.active,false);
  assert.equal(snapshot.last.animationCount,20);
  assert.equal(snapshot.last.animations.length,4);
  assert.equal(snapshot.last.animations[0].property,'box-shadow');
  assert.equal(snapshot.last.ink,'rgb(0, 0, 0)');
  assert.equal(snapshot.last.fill,'rgb(6, 182, 212)');
  assert.ok(snapshot.last.shadow.length<=256);
  assert.ok(snapshot.readIssue.length<=256);
  assert.ok(!Object.hasOwn(snapshot.last,'extra'));
  assert.ok(!Object.hasOwn(snapshot.last.animations[0],'extra'));
  assert.ok(JSON.stringify(snapshot).length<4096);
  assert.equal(solidButtonFailureSnapshot(desktop,null,'host missing').last,null);
});
