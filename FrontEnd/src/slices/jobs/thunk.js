import { createAsyncThunk } from "@reduxjs/toolkit";
import { getJobApplicationList as getApplicationListApi } from "../../helpers/fakebackend_helper";

export const getApplicationList = createAsyncThunk(
    "jobs/getJobApplicationList", 
    async (_, { rejectWithValue }) => {
        try {
            const response = await getApplicationListApi();
            return response;
        } catch (error) {
            return rejectWithValue(error.message || "Bir hata oluştu");
        }
    }
);