// Prevent a pending request from grading or replacing the wrong round.
function createSliceFlow({
  submit,
  fields,
  canSubmit,
  replay,
  caseKey = () => null,
  wasRevealed = () => false,
  fieldEnabled = () => true,
  readyText = () => '',
  commitText = 'Checking the result…',
  loadText = 'Opening the case…',
  sealedText = 'Result revealed. Replay this case for practice.',
}) {
  const button = typeof submit === 'string' ? document.querySelector(submit) : submit;
  const status = document.createElement('p');
  status.className = 'slice-flow-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'slice-flow-replay';
  again.textContent = 'Replay this case (practice)';
  again.hidden = true;
  button.after(again, status);

  let busy = false;
  let ready = false;
  let committed = false;
  let known = false;
  const revealed = new Set();

  function update() {
    for (const field of document.querySelectorAll(fields)) {
      field.disabled = busy || !ready || committed || !fieldEnabled(field);
    }
    button.disabled = busy || !ready || committed || !canSubmit();
    again.hidden = !committed;
    again.disabled = busy;
    if (!busy) {
      status.textContent = committed ? sealedText
        : ready ? (known ? 'Practice replay · ' : '') + readyText()
        : '';
    }
  }

  async function run(task, {loading = false, commit = false, accept = () => true} = {}) {
    if (busy || (commit && (!ready || committed || !canSubmit()))) return false;

    busy = true;
    status.textContent = loading ? loadText : commit ? commitText : 'Opening the record…';
    button.setAttribute('aria-busy', 'true');
    const controls = Array.from(
      document.querySelectorAll('button,input,select,textarea'),
      control => [control, control.disabled],
    );
    for (const [control] of controls) control.disabled = true;
    if (loading) {
      ready = false;
      committed = false;
    }

    try {
      const result = await task();
      if (loading) {
        ready = true;
        known = revealed.has(caseKey()) || wasRevealed();
      }
      if (commit && accept(result)) {
        committed = true;
        known = true;
        revealed.add(caseKey());
      }
      return result;
    } finally {
      busy = false;
      button.removeAttribute('aria-busy');
      for (const [control, wasDisabled] of controls) {
        if (control.isConnected) control.disabled = wasDisabled;
      }
      update();
    }
  }

  again.onclick = () => {
    known = true;
    run(replay, {loading: true}).catch(error => {
      status.textContent = error.message;
    });
  };

  return {
    run,
    load: task => run(task, {loading: true}),
    commit: (task, accept) => run(task, {commit: true, accept}),
    refresh: update,
    reset() {
      if (busy) return;
      ready = false;
      committed = false;
      known = false;
      update();
    },
    get busy() { return busy; },
    get committed() { return committed; },
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = {createSliceFlow};
else globalThis.createSliceFlow = createSliceFlow;
