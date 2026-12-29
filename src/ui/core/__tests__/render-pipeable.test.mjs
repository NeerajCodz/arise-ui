import assert from 'node:assert/strict';
import test from 'node:test';

const helper = await import('./render-pipeable.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/render-pipeable.ts')) return {};
  throw error;
});
const render = (...args) => {
  assert.equal(typeof helper.renderPipeableToString, 'function', 'shared single-pipe SSR fixture helper missing');
  return helper.renderPipeableToString(...args);
};

test('synchronous and reentrant readiness callbacks trigger exactly one pipe', async () => {
  let pipes = 0, aborts = 0, callbacks;
  const markup = await render('element', (node, cb) => {
    assert.equal(node, 'element');
    callbacks = cb;
    cb.onAllReady(); cb.onAllReady(); // Before the renderer returns its stream.
    return {
      pipe(output) {
        pipes++;
        cb.onAllReady(); // Reentrant callback while pipe is running.
        output.write('<button>');
        output.end('ready</button>');
      },
      abort() { aborts++; },
    };
  });
  callbacks.onAllReady(); // After successful settlement.
  assert.equal(markup, '<button>ready</button>');
  assert.equal(pipes, 1);
  assert.equal(aborts, 0);
});

test('first synchronous render error wins and aborts an eventual stream, without piping', async () => {
  const original = new Error('original render error');
  let pipes = 0, aborts = 0, callbacks;
  await assert.rejects(render(null, (_node, cb) => {
    callbacks = cb;
    cb.onError(original);
    cb.onShellError(new Error('secondary error'));
    cb.onAllReady();
    return { pipe() { pipes++; }, abort() { aborts++; cb.onError(new Error('abort follow-up')); } };
  }), error => error === original);
  callbacks.onAllReady();
  assert.equal(pipes, 0);
  assert.equal(aborts, 1);
});

test('a late render error after piping rejects the exact error, never partial markup', async () => {
  const original = new Error('late render error');
  let pipes = 0, aborts = 0;
  await assert.rejects(render(null, (_node, cb) => {
    queueMicrotask(cb.onAllReady);
    return {
      pipe(output) { pipes++; output.write('partial'); cb.onError(original); cb.onAllReady(); },
      abort() { aborts++; cb.onError(new Error('abort follow-up')); },
    };
  }), error => error === original);
  assert.equal(pipes, 1);
  assert.equal(aborts, 1);
});

test('pipe and output failures retain the original error and abort once', async () => {
  for (const outputError of [false, true]) {
    const original = new Error(outputError ? 'broken output' : 'broken pipe');
    let aborts = 0;
    await assert.rejects(render(null, (_node, cb) => {
      queueMicrotask(cb.onAllReady);
      return {
        pipe(output) { if (outputError) output.destroy(original); else throw original; },
        abort() { aborts++; throw new Error('abort itself failed'); },
      };
    }), error => error === original);
    assert.equal(aborts, 1);
  }
});

test('a synchronous renderer throw rejects the actual error', async () => {
  const error = new Error('renderer threw');
  await assert.rejects(render(null, () => { throw error; }), reason => reason === error);
});

test('timeout aborts once and suppresses any later readiness callback', async () => {
  let callbacks, pipes = 0, aborts = 0;
  await assert.rejects(render(null, (_node, cb) => {
    callbacks = cb;
    return { pipe() { pipes++; }, abort() { aborts++; cb.onError(new Error('abort follow-up')); } };
  }, 15, 'fixture timed out'), /fixture timed out/);
  callbacks.onAllReady();
  assert.equal(pipes, 0);
  assert.equal(aborts, 1);
});
