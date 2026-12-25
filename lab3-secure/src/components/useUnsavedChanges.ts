import { useEffect, useRef } from 'react';
export function useUnsavedChanges(hasChanges: boolean) {
  const released = useRef(false);
  useEffect(() => {
    released.current = false;
    if (!hasChanges) return;
    function unload(event: BeforeUnloadEvent) {
      if (released.current) return;
      event.preventDefault();
      event.returnValue = '';
    }
    function navigate(event: MouseEvent) {
      if (
        released.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        !(event.target instanceof Element) ||
        event.target.closest('[download],a[target="_blank"]') ||
        !event.target.closest('a[href],header button')
      )
        return;
      if (!window.confirm('Покинуть страницу и потерять изменения?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    const navigation =
      'navigation' in window && window.navigation instanceof EventTarget
        ? window.navigation
        : undefined;
    function traverse(event: Event) {
      if (
        !released.current &&
        event.cancelable &&
        'navigationType' in event &&
        event.navigationType === 'traverse' &&
        !window.confirm('Покинуть страницу и потерять изменения?')
      )
        event.preventDefault();
    }
    navigation?.addEventListener('navigate', traverse);
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', navigate, true);
    return () => {
      navigation?.removeEventListener('navigate', traverse);
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('click', navigate, true);
    };
  }, [hasChanges]);
  return () => {
    released.current = true;
  };
}
