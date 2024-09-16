import { useState, useEffect } from 'react';

export const useSuppliers = (pb) => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const response = await pb.collection('supplier').getList(1, 50, {
          sort: 'supplier_name',
        });
        setSuppliers(response.items);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching suppliers:', err);
        setError(err instanceof Error ? err : new Error('An error occurred while fetching suppliers'));
        setLoading(false);
      }
    };

    fetchSuppliers();
  }, [pb]);

  return { suppliers, loading, error };
};