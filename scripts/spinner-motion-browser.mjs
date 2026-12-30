import assert from 'node:assert/strict';

const ringFamilies = new Set(['angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
  'default', 'energy-shield', 'glass-morphism', 'holo-frame', 'pill', 'quantum-gate',
  'raised', 'tactical-hud', 'tech-panel']);
const effectsControl = 'button[aria-label="Effects"]';

// Real mounted component roots only; retain references to verify preferences
// and FX changes never substitute the loading status or its visible indicator.
function spinnerMotionSnapshot(entries, key) {
  const rows = entries.map(({ name, selector }) => {
    const container = document.querySelector(selector);
    const hosts = [...(container?.querySelectorAll('[data-arise-spinner-motion]') || [])];
    if (!hosts.length) return null;
    const host = hosts[0];
    const spins = [host, ...host.children].filter(el => el.classList.contains('animate-spin'));
    const ringNodes = [host, ...host.children].filter(el => el.hasAttribute('data-arise-spinner-ring'));
    const svgNodes = [...host.children].filter(el => el.tagName.toLowerCase() === 'svg');
    const visuals = [...ringNodes, ...svgNodes];
    return { name, hosts, host, spins, visual: visuals[0], visuals, ring: ringNodes.length === 1 };
  });
  if (rows.some(row => !row)) return null;
  // Store only observational DOM identities, not synthesized product state.
  window[key] ??= rows.map(row => ({ host: row.host, spin: row.spins[0], visual: row.visual }));
  const previous = window[key];

  // Resolve the OS-selected system ink without relying on a hardcoded theme.
  const probe = document.createElement('span');
  probe.style.forcedColorAdjust = 'none';
  probe.style.color = 'CanvasText';
  document.body.append(probe);
  let ink;
  try { ink = getComputedStyle(probe).color; }
  finally { probe.remove(); }
  const media = {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
    effects: document.querySelector('button[aria-label="Effects"]')?.getAttribute('aria-pressed') === 'true',
  };
  return { ...media, ink, rows: rows.map((row, index) => {
    const { name, host, spins, visual, ring } = row;
    const spin = spins[0], prior = previous[index];
    const spinStyle = spin && getComputedStyle(spin);
    const style = visual && getComputedStyle(visual);
    const rect = visual && visual.getBoundingClientRect();
    const sides = ['Top','Right','Bottom','Left'];
    return {
      name, hostCount: row.hosts.length, spinCount: spins.length, visualCount: row.visuals.length,
      same: host === prior.host && spin === prior.spin && visual === prior.visual,
      tag: host.tagName, role: host.getAttribute('role'), live: host.getAttribute('aria-live'),
      label: host.getAttribute('aria-label'), marker: host.dataset.ariseSpinnerMotion,
      statusCount: Number(host.matches('[role="status"]')) + host.querySelectorAll('[role="status"]').length,
      liveCount: Number(host.matches('[aria-live="polite"]')) + host.querySelectorAll('[aria-live="polite"]').length,
      leakedAnimated: host.hasAttribute('animated'),
      width: style && parseFloat(style.width), height: style && parseFloat(style.height),
      visible: !!(rect && rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility === 'visible'),
      animation: spinStyle?.animationName, duration: spinStyle?.animationDuration, iterations: spinStyle?.animationIterationCount,
      runningSpin: spin?.getAnimations().filter(animation => animation.animationName === 'spin' &&
        animation.effect?.getTiming().iterations === Infinity && (animation.pending || animation.playState === 'running')).length,
      ring, borderWidths: ring ? sides.map(side => parseFloat(style['border' + side + 'Width'])) : [],
      borderStyles: ring ? sides.map(side => style['border' + side + 'Style']) : [],
      borderColors: ring ? sides.map(side => style['border' + side + 'Color']) : [],
      adjust: style?.forcedColorAdjust,
      stroke: ring ? '' : style?.stroke, strokeWidth: ring ? 0 : parseFloat(style?.strokeWidth),
      opacity: Number(style?.opacity),
    };
  }) };
}

export function assertSpinnerMotionRows(state, specs, { reduced, forced, effects, baseline }) {
  assert.deepEqual([state.reduced, state.forced], [reduced, forced], 'real display preferences');
  if (effects !== undefined) assert.equal(state.effects, effects, 'native FX control');
  assert.deepEqual(state.rows.map(row => row.name), specs.map(spec => spec.name), 'exact spinner family hosts');
  for (const [i, row] of state.rows.entries()) {
    const spec = specs[i], label = spec.name + ': ' + JSON.stringify(row);
    assert.deepEqual([row.hostCount, row.spinCount, row.visualCount], [1, 1, 1], label);
    assert.equal(row.same, true, label + ': replaced indicator or status');
    assert.deepEqual([row.tag,row.role,row.live,row.label,row.statusCount,row.liveCount],
      ['DIV','status','polite',spec.label,1,1], label + ': one named status');
    assert.equal(row.leakedAnimated, false, label + ': animated prop leaked');
    assert.equal(row.marker, spec.marker, label + ': public motion choice');
    assert.equal(row.ring, spec.ring, label + ': actual indicator kind');
    assert.ok(row.visible && row.width > 0 && row.height > 0, label + ': visible layout');
    if (baseline) {
      const before = baseline.rows[i];
      assert.ok(Math.abs(row.width - before.width) <= .5 && Math.abs(row.height - before.height) <= .5,
        label + ': stationary indicator geometry changed');
    }
    // Quantum's existing FX-off option is an explicit additional opt-out;
    // preserve it rather than overriding user-controlled family effects.
    const shouldSpin = !reduced && !forced && spec.marker === 'spin' &&
      !(spec.name === 'quantum-gate' && effects === false);
    if (shouldSpin) {
      assert.deepEqual([row.animation,row.duration,row.iterations,row.runningSpin],
        ['spin','1s','infinite',1], label + ': real semantic loading rotation');
    } else {
      assert.deepEqual([row.animation,row.runningSpin], ['none',0], label + ': unexpected motion');
    }
    if (row.ring) {
      assert.ok(row.borderWidths.every(width => width > 0) && row.borderWidths.length === 4, label + ': border geometry');
      assert.deepEqual(row.borderStyles, ['solid','solid','solid','solid'], label);
      if (forced) {
        assert.equal(row.adjust, 'none', label + ': system-color arc opt-out');
        assert.deepEqual(row.borderColors, [state.ink,state.ink,'rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0)'], label + ': static distinguishable arc');
        assert.equal(row.opacity, 1, label + ': ring opacity');
      }
    } else {
      assert.ok(row.strokeWidth > 0, label + ': SVG ink geometry');
      if (forced) assert.deepEqual([row.stroke,row.opacity], [state.ink,1], label + ': static system SVG ink');
    }
  }
}

export async function assertGallerySpinnerMotion({ send, evaluate, click, poll, settle, setMedia, origin, versions }) {
  const specs = versions.map(name => ({ name, selector: '[data-showcase-family="' + name + '"]',
    label: 'Loading...', marker: 'spin', ring: ringFamilies.has(name) }));
  const key = '__ariseGallerySpinnerMotionWitness';
  const read = () => evaluate('(' + spinnerMotionSnapshot.toString() + ')(' + JSON.stringify(specs) + ',' + JSON.stringify(key) + ')');
  let failure;
  try {
    await setMedia(false, false);
    const navigation = await send('Page.navigate', { url: origin + '/ui/spinner' });
    assert.ok(!navigation.errorText, navigation.errorText);
    const off = await poll('real gallery Spinner family statuses', async () => {
      if (!(await evaluate('location.pathname === "/ui/spinner"'))) return null;
      return read();
    });
    assertSpinnerMotionRows(off, specs, { reduced: false, forced: false, effects: false });

    await click(effectsControl);
    await poll('real Spinner FX on', async () => (await read())?.effects);
    await settle();
    const normal = await read();
    assertSpinnerMotionRows(normal, specs, { reduced: false, forced: false, effects: true });

    await setMedia(false, true);
    assertSpinnerMotionRows(await read(), specs, { reduced: true, forced: false, effects: true, baseline: normal });
    await setMedia(true, false);
    assertSpinnerMotionRows(await read(), specs, { reduced: false, forced: true, effects: true, baseline: normal });
    await setMedia(false, false);
    assertSpinnerMotionRows(await read(), specs, { reduced: false, forced: false, effects: true, baseline: normal });
    await click(effectsControl);
    await poll('real Spinner FX off', async () => {
      const state = await read();
      return state && !state.effects ? state : null;
    });
    await settle();
    assertSpinnerMotionRows(await read(), specs, { reduced: false, forced: false, effects: false });
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    const failures = [];
    async function attempt(action) { try { await action(); } catch (error) { failures.push(error); } }
    await attempt(() => setMedia(false, false));
    await attempt(async () => {
      if (await evaluate('location.pathname === "/ui/spinner" && document.querySelector(\'button[aria-label="Effects"]\')?.getAttribute("aria-pressed") === "true"')) {
        await click(effectsControl);
        await poll('restore real Spinner FX off', () => evaluate('document.querySelector(\'button[aria-label="Effects"]\')?.getAttribute("aria-pressed") === "false"'));
      }
    });
    await attempt(() => evaluate('delete window[' + JSON.stringify(key) + ']'));
    if (failures.length) throw new AggregateError(failure ? [failure, ...failures] : failures, 'Spinner gallery cleanup failed');
  }
}

export async function assertPackedSpinnerMotion({ evaluate, poll, health }) {
  const specs = [
    { name: 'default', selector: '#spinner', label: 'Consumer loading', marker: 'spin', ring: true },
    { name: 'static', selector: '#spinner-static', label: 'Consumer loading (static)', marker: 'static', ring: true },
  ];
  const key = '__arisePackedSpinnerMotionWitness';
  let failure;
  try {
    const state = await poll('real packed normal and explicit-static Spinner statuses', () =>
      evaluate('(' + spinnerMotionSnapshot.toString() + ')(' + JSON.stringify(specs) + ',' + JSON.stringify(key) + ')'), health);
    assertSpinnerMotionRows(state, specs, { reduced: false, forced: false });
    assert.deepEqual([state.rows[0].width,state.rows[0].height,state.rows[0].borderWidths],
      [state.rows[1].width,state.rows[1].height,state.rows[1].borderWidths], 'static spinner preserves packed loading shape');
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    try { await evaluate('delete window[' + JSON.stringify(key) + ']'); }
    catch (error) {
      throw new AggregateError(failure ? [failure, error] : [error], 'packed Spinner witness cleanup failed');
    }
  }
}
