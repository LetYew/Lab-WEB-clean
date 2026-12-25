'use client';
import { useEffect } from 'react';
import { useCartUi } from './store';
export function CartNotice({ session }: { session?: string }) {
  const { notice, failed, sequence, announce } = useCartUi();
  useEffect(() => {
    announce('');
  }, [session, announce]);
  useEffect(() => {
    if (!notice || failed) return;
    const timer = setTimeout(() => announce(''), 5000);
    return () => clearTimeout(timer);
  }, [notice, sequence, failed, announce]);
  return (
    <div role={failed ? 'alert' : 'status'} aria-atomic="true">
      {notice && (
        <div className={failed ? 'toast failure' : 'toast'}>
          {notice}
          <button className="ghost" aria-label="Закрыть уведомление" onClick={() => announce('')}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
