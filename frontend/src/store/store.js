import { configureStore } from '@reduxjs/toolkit';
import authSlice from '../features/auth/authSlice';
import presenceReducer from "../features/presence/presenceSlice";
import conversationReducer from "../features/conversations/conversationSlice";
import messageReducer from "../features/messages/messageSlice";

export const store = configureStore({
    reducer: {
        auth: authSlice,
        presence: presenceReducer,
        conversations: conversationReducer,
        messages: messageReducer,
    }
});