// Node 26 exposes an unconfigured localStorage global ahead of jsdom.
declare const jsdom: { window: Window };
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: jsdom.window.localStorage,
});
