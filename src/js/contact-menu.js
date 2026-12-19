// "Copier l'e-mail" in the contact popover. The address comes from the
// data-copy attribute (rendered from profile.mjs), never hardcoded here.

const COPIED_LABEL_MS = 2000;

const copyButton = document.querySelector('.contact-item[data-copy]');
const copyLabel = copyButton?.querySelector('.contact-item-label');
const status = document.getElementById('copy-status');
const originalLabel = copyLabel?.textContent;

copyButton?.addEventListener('click', async () => {
  const address = copyButton.dataset.copy;
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    // No clipboard access (insecure context, permission denied): open the mail client instead.
    location.href = `mailto:${address}`;
    return;
  }
  copyLabel.textContent = copyButton.dataset.copiedLabel;
  status.textContent = copyButton.dataset.copiedStatus;
  setTimeout(() => {
    copyLabel.textContent = originalLabel;
    status.textContent = '';
  }, COPIED_LABEL_MS);
});
