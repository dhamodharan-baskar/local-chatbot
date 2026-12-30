// Runs inside the webview. Message shapes are defined in src/webview/messages.ts.
const vscode = acquireVsCodeApi();
const messages = document.getElementById('messages');
const prompt = document.getElementById('prompt');
const send = document.getElementById('send');
const status = document.getElementById('status');
const planBadge = document.getElementById('plan-badge');
const replyMode = document.getElementById('reply-mode');
const attachments = document.getElementById('attachments');
const menu = createMenu(document.getElementById('menu'), prompt);
let current = null;
let hideLoader = () => {};
let mode = vscode.getState()?.mode ?? 'chat';

const COMMANDS = [
  { name: 'plan', description: 'Plan first, no code', run: () => setMode('plan') },
  { name: 'attach', description: 'Image, PDF, JSON, code', run: () => vscode.postMessage({ type: 'attachFiles' }) },
  { name: 'instructions', description: 'Rules from a .md file', run: () => vscode.postMessage({ type: 'attachInstructions' }) },
  { name: 'exit', description: 'Exit plan mode', run: () => setMode('chat') }
];

function setMode(newMode) {
  mode = newMode;
  vscode.setState({ mode });
  planBadge.hidden = mode !== 'plan';
}

function add(role, text) {
  const el = document.createElement('div');
  el.className = 'msg ' + role;
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

function submit() {
  let value = prompt.value.trim();
  // "/plan add a login page" switches mode and asks in one go.
  const inlinePlan = /^\/plan\s+([^]+)/.exec(value);
  if (inlinePlan) value = inlinePlan[1];
  if (!value || send.disabled) return;
  if (inlinePlan) setMode('plan');
  add('user', value);
  prompt.value = '';
  menu.hide();
  send.disabled = true;
  status.textContent = mode === 'plan' ? 'Qwen is planning...' : 'Qwen is thinking...';
  current = add('assistant', '');
  hideLoader = showLoader(current);
  messages.scrollTop = messages.scrollHeight;
  vscode.postMessage({ type: 'ask', prompt: value, mode });
}

/** The text after "@" that the cursor is in, or null when not typing a mention. */
function mentionQuery() {
  const match = /(?:^|\s)@([^\s@]*)$/.exec(prompt.value.slice(0, prompt.selectionStart));
  return match && match[1];
}

function insertMention(path) {
  const end = prompt.selectionStart;
  const start = end - mentionQuery().length;
  prompt.setRangeText(path + ' ', start, end, 'end');
}

function updateMenu() {
  const command = /^\/(\w*)$/.exec(prompt.value);
  if (command) {
    menu.show(COMMANDS.filter(c => c.name.startsWith(command[1].toLowerCase())).map(c => ({
      label: '/' + c.name,
      description: c.description,
      pick: () => {
        prompt.value = '';
        c.run();
      }
    })));
    return;
  }
  const query = mentionQuery();
  if (query === null) menu.hide();
  else vscode.postMessage({ type: 'searchFiles', query });
}

function showFileSuggestions(query, paths) {
  if (query !== mentionQuery()) return; // The user has typed on since this search started.
  menu.show(paths.map(path => {
    const slash = path.lastIndexOf('/');
    return { label: path.slice(slash + 1), description: path.slice(0, Math.max(slash, 0)), pick: () => insertMention(path) };
  }));
}

function showAttachments(items) {
  attachments.replaceChildren(...items.map(({ name, asInstructions }) => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.title = name;
    const label = document.createElement('span');
    label.className = 'chip-label';
    label.textContent = (asInstructions ? 'Instructions: ' : '') + name.split(/[\\/]/).pop();
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Remove ' + name);
    remove.addEventListener('click', () => vscode.postMessage({ type: 'removeAttachment', name }));
    chip.append(label, remove);
    return chip;
  }));
}

function showReplyMode(newMode) {
  replyMode.hidden = !newMode;
  replyMode.textContent = newMode === 'edit' ? 'Edits code' : 'Text only';
}

function finish(statusText) {
  hideLoader();
  send.disabled = false;
  status.textContent = statusText;
  current = null;
}

document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  submit();
});
document.getElementById('attach').addEventListener('click', () => vscode.postMessage({ type: 'attachFiles' }));
replyMode.addEventListener('click', () => vscode.postMessage({ type: 'changeReplyMode' }));
planBadge.addEventListener('click', () => setMode('chat'));

prompt.addEventListener('input', updateMenu);
prompt.addEventListener('blur', () => menu.hide());
prompt.addEventListener('keydown', e => {
  if (menu.handleKey(e)) return;
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    submit();
  }
});

window.addEventListener('message', e => {
  const d = e.data;
  if (d.type === 'prefill') {
    prompt.value = d.prompt;
    prompt.focus();
  } else if (d.type === 'attachments') {
    showAttachments(d.items);
  } else if (d.type === 'fileSuggestions') {
    showFileSuggestions(d.query, d.paths);
  } else if (d.type === 'replyMode') {
    showReplyMode(d.mode);
  } else if (d.type === 'token' && current) {
    hideLoader();
    status.textContent = 'Qwen is replying...';
    current.textContent += d.token;
    messages.scrollTop = messages.scrollHeight;
  } else if (d.type === 'done') {
    finish('Ready · Local Qwen');
  } else if (d.type === 'error') {
    if (current) {
      current.textContent = d.error;
      current.classList.add('error');
    }
    finish('Model request failed');
  }
});

setMode(mode);
