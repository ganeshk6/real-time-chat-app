
import { createSlice } from "@reduxjs/toolkit";
import { fetchConversations } from "./conversationThunks";

const initialState = {
    conversations: [],
    isLoading: false,
    error: null,
};

const conversationSlice = createSlice({
    name: "conversations",
    initialState,
    reducers: {
        clearConversations: (state) => {
            state.conversations = [];
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchConversations.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchConversations.fulfilled, (state, action) => {
                state.isLoading = false;
                state.conversations = action.payload;
            })
            .addCase(fetchConversations.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    },
});

export const { clearConversations } = conversationSlice.actions;

export default conversationSlice.reducer;
