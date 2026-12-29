import { PassThrough } from 'node:stream';

type RenderCallbacks = {
  onAllReady: () => void;
  onError: (error: unknown) => void;
  onShellError: (error: unknown) => void;
};

type TestPipeableStream = {
  pipe(destination: PassThrough): unknown;
  abort(): void;
};

/** Render a test's complete lazy SSR output once; never accept partial markup
 * after a render, pipe, stream, or timeout error. Renderer injection keeps the
 * lifecycle controls independently testable without loading React. */
export function renderPipeableToString<Node>(
  element: Node,
  render: (element: Node, callbacks: RenderCallbacks) => TestPipeableStream,
  timeoutMs = 15_000,
  timeoutMessage = 'public SDK SSR timed out',
): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    let markup = '';
    let stream: TestPipeableStream | undefined;
    let settled = false;
    let readyRequested = false;
    let piped = false;
    let aborted = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearTimer = () => { if (timer !== undefined) clearTimeout(timer); };
    function abortOnce() {
      if (!stream || aborted) return;
      aborted = true;
      // An abort may itself report an error; the first failure is authoritative.
      try { stream.abort(); } catch { /* preserve original rejection */ }
    }
    function fail(error: unknown) {
      if (settled) return;
      settled = true;
      clearTimer();
      reject(error);
      abortOnce();
      output.destroy();
    }
    function pipeOnce() {
      if (!stream || settled || piped) return;
      piped = true; // Guard even a synchronous reentrant onAllReady from pipe.
      try { stream.pipe(output); } catch (error) { fail(error); }
    }
    function onAllReady() {
      readyRequested = true;
      pipeOnce();
    }

    output.setEncoding('utf8');
    output.on('data', chunk => { if (!settled) markup += chunk; });
    output.on('error', fail);
    output.once('end', () => {
      if (settled) return;
      settled = true;
      clearTimer();
      resolve(markup);
    });
    timer = setTimeout(() => fail(new Error(timeoutMessage)), timeoutMs);

    try {
      stream = render(element, { onAllReady, onError: fail, onShellError: fail });
    } catch (error) {
      fail(error);
      return;
    }
    // A renderer can report readiness or failure before returning its stream.
    if (settled) abortOnce();
    else if (readyRequested) pipeOnce();
  });
}
