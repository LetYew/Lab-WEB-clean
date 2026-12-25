export function confirmDialog(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    const title = document.createElement('h2');
    title.textContent = message;
    title.id = 'confirmation-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const form = document.createElement('form');
    form.method = 'dialog';
    const cancel = document.createElement('button');
    cancel.value = 'cancel';
    cancel.textContent = 'Отмена';
    cancel.className = 'secondary';
    const accept = document.createElement('button');
    accept.value = 'accept';
    accept.textContent = 'Подтвердить';
    accept.className = 'danger';
    form.append(cancel, accept);
    dialog.append(title, form);
    dialog.addEventListener(
      'close',
      () => {
        const accepted = dialog.returnValue === 'accept';
        dialog.remove();
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
        resolve(accepted);
      },
      { once: true },
    );
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
}
