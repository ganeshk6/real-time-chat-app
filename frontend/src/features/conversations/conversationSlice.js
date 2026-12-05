
import { createSlice } from "@reduxjs/toolkit";
import { fetchConversations, updateGroupInfo, addGroupMembers, removeGroupMember, updateGroupMemberRole } from "./conversationThunks";

const initialState = {
    conversations: [],
    isLoading: false,
    isUpdating: false,
    error: null,
    memberError: null,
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
            })

            .addCase(updateGroupInfo.pending, (state) => {
                state.isUpdating = true;
                state.memberError = null;
            })
            .addCase(updateGroupInfo.fulfilled, (state, action) => {
                state.isUpdating = false;

                const updatedGroup = action.payload.group;

                state.conversations = state.conversations.map((conversation) =>
                    conversation.id === updatedGroup.id
                        ? updatedGroup
                        : conversation
                );
            })
            .addCase(updateGroupInfo.rejected, (state, action) => {
                state.isUpdating = false;
                state.memberError = action.payload;
            })

            .addCase(addGroupMembers.pending, (state) =>{
                state.isUpdating = true;
                state.memberError = null;
            })
            .addCase(addGroupMembers.fulfilled, (state, action) => {
                state.isUpdating = false;

                const updatedGroup = action.payload.conversation;

                state.conversations = state.conversations.map(
                    (conversation) =>
                        conversation.id === updatedGroup.id
                            ? updatedGroup
                            : conversation
                );
            })
            .addCase(addGroupMembers.rejected, (state, action) => {
                state.isUpdating = false;
                state.memberError = action.payload;
            })

            .addCase(removeGroupMember.pending, (state) => {
                state.isUpdating = true;
                state.memberError = null;
            })
            .addCase(removeGroupMember.fulfilled, (state, action) => {
                state.isUpdating = false;

                const { conversationId, removedUserId } = action.payload;

                const conversation = state.conversations.find(
                    (item) => item.id === conversationId
                );

                if (conversation) {
                    conversation.members = conversation.members.filter(
                        (member) =>
                            Number(member.userId ?? member.user?.id) !==
                            Number(removedUserId)
                    );
                }
            })
            .addCase(removeGroupMember.rejected, (state, action) => {
                state.isUpdating = false;
                state.memberError = action.payload;
            })

            .addCase(updateGroupMemberRole.pending, (state) => {
                state.isUpdating = true;
                state.memberError = null;
            })
            .addCase(updateGroupMemberRole.fulfilled, (state, action) => {
                state.isUpdating = false;

                const { conversationId, userId, role } = action.payload;

                const conversation = state.conversations.find(
                    (item) => item.id === conversationId
                );

                if (conversation) {
                    const member = conversation.members.find(
                        (item) =>
                            Number(item.userId ?? item.user?.id) ===
                            Number(userId)
                    );

                    if (member) {
                        member.role = role;
                    }
                }
            })
            .addCase(updateGroupMemberRole.rejected, (state, action) => {
                state.isUpdating = false;
                state.memberError = action.payload;
            })
    },
});

export const { clearConversations } = conversationSlice.actions;

export default conversationSlice.reducer;
