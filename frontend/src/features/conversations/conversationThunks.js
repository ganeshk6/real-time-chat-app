
import { createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchConversations = createAsyncThunk(
    "conversations/fetchConversations",
    async (_, { rejectWithValue }) => {
        try {
            const response = await api.get("/conversations");

            return response.data.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch conversations"
            );
        }
    }
);
