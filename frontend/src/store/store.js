import { configureStore } from '@reduxjs/toolkit';
import authSlice from '../features/auth/authSlice';
import presenceReducer from "../features/presence/presenceSlice";
import conversationReducer from "../features/conversations/conversationSlice";
import messageReducer from "../features/messages/messageSlice";
import typingReducer from "../features/typing/typingSlice";
import userReducer from "../features/users/userSlice";

export const store = configureStore({
    reducer: {
        auth: authSlice,
        presence: presenceReducer,
        conversations: conversationReducer,
        messages: messageReducer,
        typing: typingReducer,
        users: userReducer,
    }
});