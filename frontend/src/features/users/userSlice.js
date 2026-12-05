
import { createSlice } from "@reduxjs/toolkit";
import { searchUsers } from "./userThunks";

const initialState = {
    users: [],
    isSearching: false,
    error: null,
};

const userSlice = createSlice({
    name: "users",
    initialState,

    reducers: {
        clearSearchResults: (state) => {
            state.users = [];
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(searchUsers.pending, (state) => {
                state.isSearching = true;
                state.error = null;
            })
            .addCase(searchUsers.fulfilled, (state, action) => {
                state.isSearching = false;
                state.users = action.payload;
            })
            .addCase(searchUsers.rejected, (state, action) => {
                state.isSearching = false;
                state.error = action.payload;
            });
    },
});

export const { clearSearchResults } = userSlice.actions;

export default userSlice.reducer;
