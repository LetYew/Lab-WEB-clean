'use client';
import { useCartUi } from './store';
export function CartNotice() {
  const notice = useCartUi((state) => state.notice);
  const announce = useCartUi((state) => state.announce);
  return (
    <div role="status">
      {notice && (
        <div className="notice">
          {notice}{' '}
          <button
            className="secondary"
            aria-label="Закрыть уведомление"
            onClick={() => announce('')}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
