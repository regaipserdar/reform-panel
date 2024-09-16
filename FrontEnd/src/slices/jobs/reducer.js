import { createSlice } from "@reduxjs/toolkit";
import { getApplicationList } from './thunk';

export const initialState = {
    appList: [],
    error: null,
};

const Jobslice = createSlice({
    name: 'Jobs',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder.addCase(getApplicationList.fulfilled, (state, action) => {
            state.appList = action.payload;
            state.error = null; // Başarılı olduğunda error'u temizle
        });
        builder.addCase(getApplicationList.rejected, (state, action) => {
            state.appList = []; // Hata durumunda appList'i boşalt
            state.error = action.error.message || "An error occurred"; // action.payload yerine action.error kullan
        });
    }
});

export default Jobslice.reducer;