import  { createSlice } from '@reduxjs/toolkit';

const initialState = {
    typingUsersByConversation: {},
}

const typingSlice = createSlice({
    name: 'typing',
    initialState,
    reducers: {
        typingStarted: (state, action) => {
            const { conversationId, userId, userName } = action.payload;
            const key = String(conversationId);
            
            if (!state.typingUsersByConversation[key]) {
                state.typingUsersByConversation[key] = [];
            }
            const exists = state.typingUsersByConversation[key].some(
                (user) => String(user.userId) === String(userId)
            );

            if(!exists) {
                state.typingUsersByConversation[key].push({ userId, userName });
            }
        },
        typingStopped: (state, action) => {
            const { conversationId, userId } = action.payload;
            const key = String(conversationId);

            if (!state.typingUsersByConversation[key]) return;

            state.typingUsersByConversation[key] = state.typingUsersByConversation[key].filter(
                (user) => String(user.userId) !== String(userId)
            );
        },

        clearTyping: (state, action) => {
            const key = String(action.payload);
            delete state.typingUsersByConversation[key];
        },

        clearAllTyping: (state) => {
            state.typingUsersByConversation = {};
        },
    }
})

export const { typingStarted, typingStopped, clearTyping, clearAllTyping } = typingSlice.actions;
export default typingSlice.reducer;