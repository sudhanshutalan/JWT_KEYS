// Validation messages must be fixed, public instructions, never input or exception text.
type Validation<T> = { valid: true; snapshot: T } | { valid: false; message: string };
interface ToolActions<T> {
  supported(): boolean;
  validate(): Validation<T>;
  run(snapshot: T): Promise<string>;
  clearInputs(): void;
  sensitive: boolean;
}
type State = { phase: 'idle' | 'invalid' | 'processing' | 'unsupported' | 'failure' }
  | { phase: 'success'; value: string; revealed: boolean };

export function mountToolWorkspace<T>(root: HTMLElement, actions: ToolActions<T>) {
  function part<E extends HTMLElement>(selector: string) {
    const element = root.querySelector<E>(selector);
    if (!element) throw new Error('Incomplete tool workspace');
    return element;
  }
  part('[data-js-notice]').hidden = true;
  const fields = part<HTMLFieldSetElement>('fieldset');
  const process = part<HTMLButtonElement>('[data-process]');
  const result = part('[data-result]');
  const output = part('pre');
  const status = part('[role=status]');
  const reveal = part<HTMLButtonElement>('[data-reveal]');
  const events = new AbortController();
  const options = { signal: events.signal };
  let state: State = { phase: 'idle' };
  let revision = 0;
  let copyRevision = 0;

  function render(next: State, message: string) {
    state = next;
    root.dataset.phase = next.phase;
    fields.disabled = next.phase === 'unsupported';
    process.disabled = next.phase === 'processing';
    result.hidden = next.phase !== 'success';
    const visible = next.phase === 'success' && (!actions.sensitive || next.revealed);
    output.textContent = visible ? next.value : next.phase === 'success' ? 'Result hidden' : '';
    reveal.hidden = !actions.sensitive;
    reveal.textContent = visible ? 'Hide' : 'Reveal';
    status.textContent = message;
  }
  function invalidate() {
    revision++;
    if (actions.supported()) render({ phase: 'idle' }, '');
    else render({ phase: 'unsupported' }, 'This tool needs a supported browser and a secure connection.');
  }
  function clear() {
    actions.clearInputs();
    invalidate();
  }
  async function execute() {
    invalidate();
    if (fields.disabled) return;
    const current = revision;
    try {
      const input = actions.validate();
      if (!input.valid) return render({ phase: 'invalid' }, input.message);
      render({ phase: 'processing' }, 'Processing…');
      const value = await actions.run(input.snapshot);
      if (revision === current) render({ phase: 'success', value, revealed: false }, 'Result ready.');
    } catch {
      if (revision === current) render({ phase: 'failure' }, 'Could not finish. Check your settings and try again.');
    }
  }
  async function copy() {
    if (state.phase !== 'success') return;
    const current = revision;
    const attempt = ++copyRevision;
    let message = 'Copied.';
    try {
      await navigator.clipboard.writeText(state.value);
    } catch {
      message = actions.sensitive ? 'Copy failed. Reveal the result and select it to copy manually.' : 'Copy failed. Select the result to copy manually.';
    }
    if (revision === current && attempt === copyRevision) status.textContent = message;
  }
  process.addEventListener('click', execute, options);
  part('[data-clear]').addEventListener('click', clear, options);
  part('[data-copy]').addEventListener('click', copy, options);
  reveal.addEventListener('click', () => {
    if (state.phase === 'success') render({ ...state, revealed: !state.revealed }, state.revealed ? 'Result hidden.' : 'Result revealed.');
  }, options);
  fields.addEventListener('input', invalidate, options);
  fields.addEventListener('change', invalidate, options);
  window.addEventListener('pagehide', clear, options);
  window.addEventListener('pageshow', event => { if (event.persisted) clear(); }, options);
  invalidate();
  return () => { events.abort(); clear(); fields.disabled = true; };
}
