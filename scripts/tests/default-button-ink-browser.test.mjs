import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSolidButtonPaint } from '../default-button-ink-browser.mjs';

const resting = {
  type: 'solid', variant: 'primary', visible: true, disabled: false,
  hover: false, active: false, forced: false, reduced: false,
  ink: 'rgb(0, 0, 0)', fill: 'rgb(6, 182, 212)',
  inkToken: '#000000', fillToken: '#06b6d4',
  opacity: 1, filter: 'none', image: 'none', ancestorsOpaque: true,
  transition: 'box-shadow', transitioning: false, edge: '0 0 #0000', shadow: 'none',
};
const hovering = { ...resting, hover: true, edge: 'inset 0 0 0 1px currentColor', shadow: 'rgb(0, 0, 0) 0px 0px 0px 1px inset' };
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
    ['pressed', {...pressing, active:false}],
    ['pressed', {...pressing, edge:'inset 0 0 0 1px currentColor'}],
    ['pressed', {...pressing, shadow:'none'}],
    ['rest', {...resting, image:'linear-gradient(red, blue)'}],
    ['rest', {...resting, variant:'warning'}],
    ['rest', {...resting, visible:false}],
  ]) assert.throws(() => assertSolidButtonPaint(state, 'primary', phase), /Default solid/);
});
