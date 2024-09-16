// React hooks'ları import ediyoruz
import { useState, useEffect } from 'react';

/**
 * useProducts hook'u
 * 
 * Bu hook, PocketBase'den ürünleri çekmek için kullanılır.
 * 
 * @param {object} pb - PocketBase instance
 * @returns {object} - products, loading ve error state'lerini içeren bir obje
 */
export const useProducts = (pb) => {
  // Ürünleri tutacak state
  const [products, setProducts] = useState([]);
  
  // Yükleme durumunu kontrol eden state
  const [loading, setLoading] = useState(true);
  
  // Hata durumunu tutacak state
  const [error, setError] = useState(null);

  // useEffect hook'u ile component mount olduğunda ve pb değiştiğinde çalışacak effect
  useEffect(() => {
    // Ürünleri çeken asenkron fonksiyon
    const fetchProducts = async () => {
      try {
        // PocketBase'den ürünleri çekiyoruz
        // İlk sayfa, sayfa başına 30 ürün ve oluşturma tarihine göre azalan sıralama
        const response = await pb.collection('products').getList(1, 30, {
          sort: '-created',
        });
        
        // Çekilen ürünleri state'e kaydediyoruz
        setProducts(response.items);
        
        // Yükleme tamamlandı
        setLoading(false);
      } catch (err) {
        // Hata durumunda error state'ini güncelliyoruz
        // Eğer err bir Error instance'ı değilse, yeni bir Error oluşturuyoruz
        setError(err instanceof Error ? err : new Error('An error occurred'));
        
        // Hata durumunda da yükleme tamamlandı
        setLoading(false);
      }
    };

    // fetchProducts fonksiyonunu çağırıyoruz
    fetchProducts();
  }, [pb]); // pb değiştiğinde effect'i tekrar çalıştır

  // Hook'un dönüş değeri
  return { 
    products, // Çekilen ürünler
    loading,  // Yükleme durumu
    error     // Hata durumu
  };
};