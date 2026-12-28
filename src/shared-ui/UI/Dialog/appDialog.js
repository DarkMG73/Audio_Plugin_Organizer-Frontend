import styles from './AppDialog.module.css';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let queue = Promise.resolve();
let dialogCount = 0;

export function toPlainText(message) {
  return String(message == null ? '' : message)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function focusables(root) {
  return Array.from(root.querySelectorAll(FOCUSABLE)).filter(
    (node) => !node.hasAttribute('disabled') && node.tabIndex !== -1,
  );
}

function trapFocus(event, root) {
  if (event.key !== 'Tab') return;
  const nodes = focusables(root);
  if (nodes.length === 0) {
    event.preventDefault();
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function showDialog({
  type,
  message,
  defaultValue,
  suggestions,
  headingText,
  fieldLabel,
}) {
  if (typeof document === 'undefined') {
    return Promise.resolve({ canceled: true, result: null });
  }

  return new Promise((resolve) => {
    const previous = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = styles.overlay;
    overlay.setAttribute('data-apo-dialog-overlay', 'true');

    const dialog = document.createElement('div');
    dialog.className = styles.dialog;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const titleId = 'apo-dialog-title-' + String(++dialogCount);
    const messageId = 'apo-dialog-message-' + String(dialogCount);
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.setAttribute('aria-describedby', messageId);

    const title = document.createElement('h2');
    title.id = titleId;
    title.className = styles.title;
    title.textContent =
      headingText ||
      (type === 'prompt' ? 'Enter a value' : type === 'confirm' ? 'Confirm' : 'Notice');

    const body = document.createElement('p');
    body.id = messageId;
    body.className = styles.message;
    body.textContent = toPlainText(message);

    dialog.appendChild(title);
    dialog.appendChild(body);

    let input = null;
    if (type === 'prompt') {
      const field = document.createElement('div');
      field.className = styles.field;
      const label = document.createElement('label');
      const inputId = 'apo-dialog-input-' + String(dialogCount);
      label.className = styles.label;
      label.setAttribute('for', inputId);
      label.textContent = fieldLabel || 'Value';
      input = document.createElement('input');
      input.id = inputId;
      input.className = styles.input;
      input.type = 'text';
      input.value = defaultValue == null ? '' : String(defaultValue);
      const names = Array.isArray(suggestions)
        ? suggestions.map((item) => String(item || '').trim()).filter(Boolean)
        : [];
      if (names.length > 0) {
        const listId = 'apo-dialog-suggest-' + String(dialogCount);
        const list = document.createElement('datalist');
        list.id = listId;
        names.forEach((name) => {
          const option = document.createElement('option');
          option.value = name;
          list.appendChild(option);
        });
        input.setAttribute('list', listId);
        field.appendChild(list);
      }
      field.appendChild(label);
      field.appendChild(input);
      dialog.appendChild(field);
    }

    const actions = document.createElement('div');
    actions.className = styles.actions;

    const finish = (canceled, result) => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (previous && typeof previous.focus === 'function') previous.focus();
      resolve({ canceled, result });
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish(true, type === 'prompt' ? null : false);
        return;
      }
      trapFocus(event, dialog);
    };

    if (type !== 'alert') {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = styles.button;
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', () =>
        finish(true, type === 'prompt' ? null : false),
      );
      actions.appendChild(cancel);
    }

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = styles.button + ' ' + styles.primary;
    ok.textContent = 'OK';
    ok.addEventListener('click', () => {
      if (type === 'prompt') finish(false, input.value);
      else finish(false, true);
    });
    actions.appendChild(ok);
    dialog.appendChild(actions);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKeyDown, true);

    const initial = type === 'prompt' ? input : ok;
    if (initial && typeof initial.focus === 'function') initial.focus();
  });
}

function enqueue(options) {
  const run = queue.then(() => showDialog(options));
  queue = run.catch(() => {});
  return run;
}

export function appAlert(message) {
  return enqueue({ type: 'alert', message });
}

export function appConfirm(message) {
  return enqueue({ type: 'confirm', message });
}

export function appPrompt(message, defaultValue, options) {
  const extra = options && typeof options === 'object' ? options : {};
  return enqueue({
    type: 'prompt',
    message,
    defaultValue,
    suggestions: extra.suggestions,
    headingText: extra.title,
    fieldLabel: extra.label,
  });
}

export function installAppDialog(target) {
  const host =
    target || (typeof window !== 'undefined' ? window : null);
  if (!host) return host;
  host.DayPilot = {
    alert: appAlert,
    confirm: appConfirm,
    prompt: appPrompt,
  };
  return host.DayPilot;
}
