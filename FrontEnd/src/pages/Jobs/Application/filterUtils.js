import { pb } from "../../../App";

export const applyFilter = async (filters) => {
  try {
    let queryParams = {
      sort: '-created',
      filter: ''
    };

    if (filters.search) {
      queryParams.filter += `(product_name ~ "${filters.search}" || product_code ~ "${filters.search}")`;
    }

    if (filters.stockStatus && filters.stockStatus !== 'all') {
      if (queryParams.filter) queryParams.filter += ' && ';
      switch (filters.stockStatus) {
        case 'inStock':
          queryParams.filter += 'stock_quantity > 0';
          break;
        case 'lowStock':
          queryParams.filter += 'stock_quantity > 0 && stock_quantity <= 10';
          break;
        case 'outOfStock':
          queryParams.filter += 'stock_quantity = 0';
          break;
      }
    }

    if (filters.supplier) {
      if (queryParams.filter) queryParams.filter += ' && ';
      queryParams.filter += `supplier = "${filters.supplier}"`;
    }

    const result = await pb.collection('products').getList(1, 50, queryParams);
    return result.items;
  } catch (error) {
    console.error("Error applying filters:", error);
    return [];
  }
};

export const search = (products, searchTerm) => {
  if (!searchTerm) return products;

  return products.filter(product =>
    product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.product_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.supplier && product.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  );
};