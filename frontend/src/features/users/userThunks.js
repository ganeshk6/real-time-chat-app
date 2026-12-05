
import { createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const searchUsers = createAsyncThunk(
    "users/searchUsers",
    async (query, { rejectWithValue }) => {
        try {
            const response = await api.get("/users/search", {
                params: { query },
            });

            return response.data.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to search users"
            );
        }
    }
);
