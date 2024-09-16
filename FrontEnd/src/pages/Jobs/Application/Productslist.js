// React kütüphanesini import ediyoruz
import React from 'react';

// Özel hook'umuzu import ediyoruz
import { useProducts } from './useProducts';

// PocketBase instance'ını import ediyoruz
// Not: Bu import yolunu projenizin yapısına göre ayarlamanız gerekebilir
import { pb } from '../../../App';

/**
 * ProductsList Bileşeni
 * 
 * Bu bileşen, PocketBase'den çekilen ürünleri listeler.
 * Yükleme durumu ve hata yönetimi de bu bileşende ele alınır.
 * 
 * @returns {React.Component} Ürün listesi bileşeni
 */
const ProductsList = () => {
  // useProducts hook'unu kullanarak ürünleri, yükleme durumunu ve hata durumunu alıyoruz
  const { products, loading, error } = useProducts(pb);

  // Eğer veriler hala yükleniyorsa, bir yükleme mesajı gösteriyoruz
  if (loading) return <div>Loading...</div>;

  // Eğer bir hata oluştuysa, hata mesajını gösteriyoruz
  if (error) return <div>Error: {error.message}</div>;

  // Yükleme tamamlandıysa ve hata yoksa, ürünleri listeliyoruz
  return (
    <div>
      <h1>Products</h1>
      <ul>
        {/* products dizisini map fonksiyonu ile dönüyoruz */}
        {products.map((product) => (
          // Her ürün için bir liste öğesi oluşturuyoruz
          // key prop'u olarak ürünün id'sini kullanıyoruz (React'in isteği)
          <li key={product.id}>
            {/* Ürünün adını ve kodunu gösteriyoruz */}
            {product.product_name} - {product.product_code}
          </li>
        ))}
      </ul>
    </div>
  );
};

// ProductsList bileşenini dışa aktarıyoruz
export default ProductsList;