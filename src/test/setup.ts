import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { JSDOM } from 'jsdom';
import { afterEach } from 'vitest';

// Node 26 exposes an experimental global localStorage getter that returns
// undefined unless --localstorage-file is passed. Use isolated jsdom storage
// so browser-oriented store tests exercise real Storage methods without files.
const storageWindow = new JSDOM('', { url: 'http://localhost/' }).window;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: storageWindow.localStorage,
});

afterEach(() => {
  if (typeof document !== 'undefined') cleanup();
});
