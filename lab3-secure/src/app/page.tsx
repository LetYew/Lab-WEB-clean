import { ProductTable } from '../components/ProductTable';
export default function Page() {
  return (
    <>
      <div className="page-head">
        <h1>Каталог товаров</h1>
      </div>
      <ProductTable />
    </>
  );
}
