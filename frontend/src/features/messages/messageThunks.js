import { createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchMessages = createAsyncThunk(
    "messages/fetchMessages",
    async (
        { conversationId, page = 1, limit = 10 },
        { rejectWithValue }
    ) => {
        try {
            const response = await api.get(
                `/conversations/${conversationId}/messages`,
                {
                    params: { page, limit },
                }
            );

            return {
                conversationId,
                messages: response.data.data.messages,
                pagination: response.data.data.pagination,
                page,
            };
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Failed to fetch messages"
            );
        }
    }
);

export const sendMessage = createAsyncThunk(
    "messages/sendMessage",
    async (
        { conversationId, content, type = "text" },
        { rejectWithValue }
    ) => {
        try {
            const response = await api.post(
                `/conversations/${conversationId}/messages`,
                {
                    type,
                    content,
                }
            );

            return {
                conversationId,
                message: response.data.data,
            };
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Failed to send message"
            );
        }
    }
);

export const editMessage = createAsyncThunk(
    "messages/editMessage",
    async ({ messageId, content }, { rejectWithValue }) => {
        try {
            const response = await api.patch(
                `/conversations/messages/${messageId}`,
                { content }
            );

            return response.data.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Failed to edit message"
            );
        }
    }
);

export const deleteMessage = createAsyncThunk(
    "messages/deleteMessage",
    async (messageId, { rejectWithValue }) => {
        try {
            const response = await api.delete(
                `/conversations/messages/${messageId}`
            );

            return response.data.data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Failed to delete message"
            );
        }
    }
);


export const markMessagesDelivered = createAsyncThunk(
    "messages/markMessagesDelivered",
    async (conversationId, { rejectWithValue }) => {
        try {
            const response = await api.patch(
                `/conversations/${conversationId}/messages/delivered`
            );

            return {
                conversationId,
                ...response.data.data,
            };
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to mark messages as delivered"
            );
        }
    }
);

export const markMessagesAsRead = createAsyncThunk(
    "messages/markMessagesAsRead",
    async (conversationId, { rejectWithValue }) => {
        try {
            const response = await api.patch(
                `/conversations/${conversationId}/messages/read`
            );

            return {
                conversationId,
                ...response.data.data,
            };
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to mark messages as read"
            );
        }
    }
);
