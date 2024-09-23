import { setProducts, setLoading, setError, addProduct, updateProduct, deleteProduct } from './index';

export const fetchProducts = () => async (dispatch, getState, { pb }) => {
  try {
    dispatch(setLoading(true));
    const resultList = await pb.collection('products').getList(1, 50, {
      sort: '-created',
      expand: 'supplier',
    });
    dispatch(setProducts(resultList.items));
    dispatch(setLoading(false));
  } catch (error) {
    dispatch(setError(error.message));
    dispatch(setLoading(false));
  }
};

export const createProduct = (productData) => async (dispatch, getState, { pb }) => {
  try {
    dispatch(setLoading(true));
    const record = await pb.collection('products').create(productData);
    dispatch(addProduct(record));
    dispatch(setLoading(false));
  } catch (error) {
    dispatch(setError(error.message));
    dispatch(setLoading(false));
  }
};

export const updateProductItem = (id, productData) => async (dispatch, getState, { pb }) => {
  try {
    dispatch(setLoading(true));
    const record = await pb.collection('products').update(id, productData);
    dispatch(updateProduct(record));
    dispatch(setLoading(false));
  } catch (error) {
    dispatch(setError(error.message));
    dispatch(setLoading(false));
  }
};

export const deleteProductItem = (id) => async (dispatch, getState, { pb }) => {
  try {
    dispatch(setLoading(true));
    await pb.collection('products').delete(id);
    dispatch(deleteProduct(id));
    dispatch(setLoading(false));
  } catch (error) {
    dispatch(setError(error.message));
    dispatch(setLoading(false));
  }
};