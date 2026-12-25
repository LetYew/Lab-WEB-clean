'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="panel" role="alert">
      <h2>Не удалось загрузить данные</h2>
      <p>Повторите попытку. Если ошибка сохраняется, обратитесь к администратору.</p>
      <button onClick={reset}>Повторить</button>
    </div>
  );
}
