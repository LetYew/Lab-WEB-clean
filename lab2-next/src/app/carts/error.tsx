'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="panel" role="alert">
      <h2>Не удалось загрузить данные</h2>
      <p>Проверьте подключение к интернету.</p>
      <button onClick={reset}>Повторить</button>
    </div>
  );
}
