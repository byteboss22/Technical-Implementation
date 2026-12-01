import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { resetTracking } from '../lib/tracking';

afterEach(() => {
  cleanup();
  resetTracking();
});

// jsdom has <dialog> but not showModal()/close(). Minimal stand-ins: the
// browser's inert background can't be emulated, which is why
// ContactAgentDialog also traps focus itself (and the tests check that).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
