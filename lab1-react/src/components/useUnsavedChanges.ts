import { useBlocker } from 'react-router-dom';
import { useEffect, useRef } from 'react';
export function useUnsavedChanges(hasChanges: boolean) {
  const released = useRef(false);
  useBlocker(
    ({ historyAction }) =>
      historyAction === 'POP' &&
      hasChanges &&
      !released.current &&
      !window.confirm('Покинуть страницу и потерять изменения?'),
  );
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
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', navigate, true);
    return () => {
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('click', navigate, true);
    };
  }, [hasChanges]);
  return () => {
    released.current = true;
  };
}
