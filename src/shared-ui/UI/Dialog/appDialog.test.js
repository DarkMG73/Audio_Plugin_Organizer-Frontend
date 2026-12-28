import { appAlert, appConfirm, appPrompt, toPlainText } from './appDialog';

async function waitForDialog() {
  let dialog = document.querySelector('[role="dialog"]');
  if (dialog) return dialog;
  await new Promise((resolve) => setTimeout(resolve, 0));
  dialog = document.querySelector('[role="dialog"]');
  expect(dialog).toBeTruthy();
  return dialog;
}

describe('appDialog', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('toPlainText strips HTML and keeps the plugin name as text', () => {
    expect(
      toPlainText(
        'Delete <span style="color:red">' +
          '<img src=x onerror="alert(1)">Evil</span> now<br/>please',
      ),
    ).toBe('Delete Evil now\nplease');
  });

  test('confirm is a labeled dialog with Cancel and OK and does not render HTML', async () => {
    const pending = appConfirm(
      'Delete <img src=x onerror="alert(1)"> ' +
        '<b>Danger Plugin</b>?<br/><br/>This cannot be undone.',
    );
    const dialog = await waitForDialog();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.querySelector('h2').textContent).toBe('Confirm');
    expect(dialog.querySelector('img')).toBeNull();
    expect(dialog.textContent).toContain('Danger Plugin');
    expect(dialog.textContent).not.toContain('<img');
    const buttons = Array.from(dialog.querySelectorAll('button')).map(
      (button) => button.textContent,
    );
    expect(buttons).toEqual(['Cancel', 'OK']);
    dialog.querySelector('button').click();
    const result = await pending;
    expect(result.canceled).toBe(true);
    expect(result.result).toBe(false);
  });

  test('alert OK resolves without cancel', async () => {
    const pending = appAlert('Saved.');
    const dialog = await waitForDialog();
    const buttons = Array.from(dialog.querySelectorAll('button'));
    expect(buttons.map((button) => button.textContent)).toEqual(['OK']);
    buttons[0].click();
    await expect(pending).resolves.toEqual({ canceled: false, result: true });
  });

  test('prompt returns typed text and uses htmlFor on the value label', async () => {
    const pending = appPrompt('Type delete', '');
    const dialog = await waitForDialog();
    const input = dialog.querySelector('input');
    const label = dialog.querySelector('label');
    expect(label.getAttribute('for')).toBe(input.id);
    input.value = 'delete';
    const ok = Array.from(dialog.querySelectorAll('button')).find(
      (button) => button.textContent === 'OK',
    );
    ok.click();
    await expect(pending).resolves.toEqual({
      canceled: false,
      result: 'delete',
    });
  });

  test('prompt suggestions fill a datalist', async () => {
    const pending = appPrompt('Name the song', '', {
      title: 'Mark as Used',
      label: 'Song',
      suggestions: ['Sunset', 'Skyline'],
    });
    const dialog = await waitForDialog();
    expect(dialog.querySelector('h2').textContent).toBe('Mark as Used');
    expect(dialog.querySelector('label').textContent).toBe('Song');
    const input = dialog.querySelector('input');
    const listId = input.getAttribute('list');
    const list = dialog.querySelector('#' + listId);
    expect(list).toBeTruthy();
    expect(
      Array.from(list.querySelectorAll('option')).map((node) => node.value),
    ).toEqual(['Sunset', 'Skyline']);
    dialog.querySelector('button').click();
    await pending;
  });

  test('Escape cancels and restores focus', async () => {
    const prior = document.createElement('button');
    prior.textContent = 'Open';
    document.body.appendChild(prior);
    prior.focus();
    const pending = appConfirm('Leave?');
    await waitForDialog();
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await expect(pending).resolves.toEqual({ canceled: true, result: false });
    expect(document.activeElement).toBe(prior);
  });
});
