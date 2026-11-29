
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    onlineUsers: [],
};

const presenceSlice = createSlice({
    name: "presence",
    initialState,
    reducers: {
        userOnline: (state, action) => {
            const userId = String(action.payload.userId);

            if (!state.onlineUsers.includes(userId)) {
                state.onlineUsers.push(userId);
            }
        },

        userOffline: (state, action) => {
            const userId = String(action.payload.userId);

            state.onlineUsers = state.onlineUsers.filter(
                (id) => id !== userId
            );
        },

        setOnlineUsers: (state, action) => {
            state.onlineUsers = action.payload.map(String);
        },

        clearPresence: (state) => {
            state.onlineUsers = [];
        },
    },
});

export const {
    userOnline,
    userOffline,
    setOnlineUsers,
    clearPresence,
} = presenceSlice.actions;

export default presenceSlice.reducer;
