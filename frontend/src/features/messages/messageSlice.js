
import { createSlice } from "@reduxjs/toolkit";
import { fetchMessages, sendMessage, editMessage, deleteMessage as deleteMessageThunk } from "./messageThunks";

const initialState = {
    messagesByConversation: {},
    paginationByConversation: {},
    isLoading: false,
    isSending: false,
    error: null,
    sendError: null,
    isEditing: false,
    isDeleting: false,
    editError: null,
    deleteError: null,
};

const messageSlice = createSlice({
    name: "messages",
    initialState,

    reducers: {
        clearMessages: (state, action) => {
            const conversationId = String(action.payload);

            delete state.messagesByConversation[conversationId];
            delete state.paginationByConversation[conversationId];
        },

        clearAllMessages: (state) => {
            state.messagesByConversation = {};
            state.paginationByConversation = {};
            state.error = null;
            state.sendError = null;
            state.editError = null;
            state.deleteError = null;
            state.isEditing = false;
            state.isDeleting = false;
            state.isSending = false;
            state.isLoading = false;
        },

        receiveMessage: (state, action) => {
            const message = action.payload;
            const key = String(message.conversationId);

            if (!state.messagesByConversation[key]) {
                state.messagesByConversation[key] = [];
            }

            const exists = state.messagesByConversation[key].some(
                (item) => String(item.id) === String(message.id)
            );

            if (!exists) {
                state.messagesByConversation[key].push(message);
            }
        },

        updateMessage: (state, action) => {
            const updatedMessage = action.payload;
            const key = String(updatedMessage.conversationId);

            const messages = state.messagesByConversation[key];

            if (!messages) return;

            const index = messages.findIndex(
                (item) => String(item.id) === String(updatedMessage.id)
            );

            if (index !== -1) {
                messages[index] = {
                    ...messages[index],
                    ...updatedMessage,
                };
            }
        },

        deleteMessage: (state, action) => {
            const deletedMessage = action.payload;
            const key = String(deletedMessage.conversationId);

            const messages = state.messagesByConversation[key];

            if (!messages) return;

            const index = messages.findIndex(
                (item) => String(item.id) === String(deletedMessage.id)
            );

            if (index !== -1) {
                messages[index] = {
                    ...messages[index],
                    content: "",
                    isDeleted: true,
                    deletedAt: deletedMessage.deletedAt,
                };
            }
        },

        updateMessageStatus: (state, action) => {
            const {
                conversationId,
                messageIds,
                userId,
                status,
                deliveredAt,
                readAt,
            } = action.payload;

            const key = String(conversationId);
            const messages = state.messagesByConversation[key];

            if (!messages) return;

            messages.forEach((message) => {
                const isTargetMessage = messageIds.some(
                    (id) => String(id) === String(message.id)
                );

                if (!isTargetMessage) return;

                if (!message.statuses) {
                    message.statuses = [];
                }

                const existingStatus = message.statuses.find(
                    (item) => String(item.userId) === String(userId)
                );

                if (existingStatus) {
                    existingStatus.status = status;

                    if (deliveredAt) {
                        existingStatus.deliveredAt = deliveredAt;
                    }

                    if (readAt) {
                        existingStatus.readAt = readAt;
                    }
                }
            });
        },
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchMessages.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(fetchMessages.fulfilled, (state, action) => {
                state.isLoading = false;

                const {
                    conversationId,
                    messages,
                    pagination,
                    page,
                } = action.payload;

                const key = String(conversationId);

                const existingMessages =
                    state.messagesByConversation[key] || [];

                if (page === 1) {
                    state.messagesByConversation[key] = messages;
                } else {
                    const existingIds = new Set(
                        existingMessages.map((message) =>
                            String(message.id)
                        )
                    );

                    const newMessages = messages.filter(
                        (message) =>
                            !existingIds.has(String(message.id))
                    );

                    state.messagesByConversation[key] = [
                        ...existingMessages,
                        ...newMessages,
                    ];
                }

                state.paginationByConversation[key] = pagination;
            })

            .addCase(fetchMessages.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(sendMessage.pending, (state) => {
                state.isSending = true;
                state.sendError = null;
            })

            .addCase(sendMessage.fulfilled, (state, action) => {
                state.isSending = false;

                const { conversationId, message } = action.payload;
                const key = String(conversationId);

                if (!state.messagesByConversation[key]) {
                    state.messagesByConversation[key] = [];
                }

                const alreadyExists = state.messagesByConversation[key]
                    .some((item) => String(item.id) === String(message.id));

                if (!alreadyExists) {
                    state.messagesByConversation[key].push(message);
                }
            })

            .addCase(sendMessage.rejected, (state, action) => {
                state.isSending = false;
                state.sendError = action.payload;
            })

            .addCase(editMessage.pending, (state) => {
                state.isEditing = true;
                state.editError = null;
            })
            .addCase(editMessage.fulfilled, (state, action) => {
                state.isEditing = false;

                const updatedMessage = action.payload;
                const key = String(updatedMessage.conversationId);

                const messages = state.messagesByConversation[key];

                if (!messages) return;

                const index = messages.findIndex(
                    (item) => String(item.id) === String(updatedMessage.id)
                );

                if (index !== -1) {
                    messages[index] = {
                        ...messages[index],
                        ...updatedMessage,
                    };
                }
            })
            .addCase(editMessage.rejected, (state, action) => {
                state.isEditing = false;
                state.editError = action.payload;
            })

            .addCase(deleteMessageThunk.pending, (state) => {
                state.isDeleting = true;
                state.deleteError = null;
            })
            .addCase(deleteMessageThunk.fulfilled, (state, action) => {
                state.isDeleting = false;

                const deletedMessage = action.payload;
                const key = String(deletedMessage.conversationId);

                const messages = state.messagesByConversation[key];

                if (!messages) return;

                const index = messages.findIndex(
                    (item) => String(item.id) === String(deletedMessage.id)
                );

                if (index !== -1) {
                    messages[index] = {
                        ...messages[index],
                        content: "",
                        isDeleted: true,
                        deletedAt: deletedMessage.deletedAt,
                    };
                }
            })
            .addCase(deleteMessageThunk.rejected, (state, action) => {
                state.isDeleting = false;
                state.deleteError = action.payload;
            });
    },
});

export const {
    clearMessages,
    clearAllMessages,
    receiveMessage,
    updateMessage,
    deleteMessage,
    updateMessageStatus,
} = messageSlice.actions;

export default messageSlice.reducer;
