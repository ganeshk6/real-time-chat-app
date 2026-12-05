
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

export const updateGroupInfo = createAsyncThunk(
    "conversations/updateGroupInfo",
    async (
        { conversationId, name, description, avatar },
        { rejectWithValue }
    ) => {
        try {
            const formData = new FormData();

            if (name !== undefined) {
                formData.append("name", name);
            }

            if (description !== undefined) {
                formData.append("description", description);
            }

            if (avatar instanceof File) {
                formData.append("avatar", avatar);
            }

            const response = await api.patch(
                `/conversations/${conversationId}`,
                formData
            );

            return {
                conversationId,
                group: response.data.data,
            };
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to update group information"
            );
        }
    }
);

export const addGroupMembers = createAsyncThunk(
    "conversations/addGroupMembers",
    async ({ conversationId, memberIds }, { rejectWithValue }) => {
        try{
            const response = await api.post(
                `/conversations/${conversationId}/members`,
                { memberIds }
            );
            return response.data.data;
        }catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to add group members"
            );
        }
    }
)

export const removeGroupMember = createAsyncThunk(
    "conversations/removeGroupMember",
    async ({ conversationId, memberId }, { rejectWithValue }) => {
        try{
            const response = await api.delete(
                `/conversations/${conversationId}/members/${memberId}`
            );
            return response.data.data;
        }catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to remove group member"
            );
        }
    }
)

export const updateGroupMemberRole = createAsyncThunk(
    "conversations/updateGroupMemberRole",
    async ({ conversationId, memberId, role }, { rejectWithValue }) => {
        try{
            const response = await api.patch(
                `/conversations/${conversationId}/members/${memberId}/role`,
                { role }
            );
            return response.data.data;
        }catch(error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to update group member role"
            )
        }
    }
)