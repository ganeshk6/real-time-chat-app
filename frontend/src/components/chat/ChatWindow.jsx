
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";

import ChatHeader from "./ChatHeader";
import MessageContainer from "./MessageContainer";
import MessageInput from "./MessageInput";
import EmptyChat from "../common/EmptyChat";
import TypingIndicator from "./TypingIndicator";

import { socket } from "../../socket/socket";

import {
    fetchMessages,
    sendMessage,
    editMessage as editMessageThunk,
    deleteMessage as deleteMessageThunk,
    markMessagesDelivered,
    markMessagesAsRead,
} from "../../features/messages/messageThunks";

import {
    receiveMessage,
    updateMessage,
    deleteMessage,
} from "../../features/messages/messageSlice";

const ChatWindow = ({ chat, onBack, onOpenDetails }) => {
    const dispatch = useDispatch();
    const currentUser = useSelector((state) => state.auth.user);

    const conversationId = chat?.id;

    const messages = useSelector(
        (state) =>
            state.messages.messagesByConversation[
                String(conversationId)
            ] || []
    );

    const isLoading = useSelector(
        (state) => state.messages.isLoading
    );

    const error = useSelector(
        (state) => state.messages.error
    );

    const isSending = useSelector(
        (state) => state.messages.isSending
    );

    const sendError = useSelector(
        (state) => state.messages.sendError
    );

    const isEditing = useSelector(
        (state) => state.messages.isEditing
    );

    const isDeleting = useSelector(
        (state) => state.messages.isDeleting
    );

    const editError = useSelector(
        (state) => state.messages.editError
    );

    const deleteError = useSelector(
        (state) => state.messages.deleteError
    );

    useEffect(() => {
        if (!conversationId) return;

        const loadMessages = async () => {
            try {
                await dispatch(
                    fetchMessages({
                        conversationId,
                        page: 1,
                        limit: 10,
                    })
                ).unwrap();

                await updateIncomingMessageStatus();
            } catch (error) {
                console.error("Failed to load messages:", error);
            }
        };

        loadMessages();
    }, [dispatch, conversationId]);

    useEffect(() => {
        if (!conversationId) return;

        const joinConversation = () => {
            socket.emit("conversation:join", conversationId);
        };

        const handleJoined = (data) => {
            console.log("Joined conversation:", data.conversationId);
        };

        const handleError = (data) => {
            console.error("Conversation error:", data.message);
        };

        // New message received
        const handleNewMessage = (message) => {
            if (String(message.conversationId) !== String(conversationId)) return;

            dispatch(receiveMessage(message));

            // Update DB status for incoming messages
            updateIncomingMessageStatus();
        };

        // Message edited
        const handleMessageUpdated = (message) => {
            if (String(message.conversationId) !== String(conversationId)) return;

            dispatch(updateMessage(message));
        };

        // Message deleted
        const handleMessageDeleted = (message) => {
            if (String(message.conversationId) !== String(conversationId)) return;

            dispatch(deleteMessage(message));
        };

        // Register listeners
        socket.on("connect", joinConversation);
        socket.on("conversation:joined", handleJoined);
        socket.on("conversation:error", handleError);

        socket.on("message:new", handleNewMessage);
        socket.on("message:updated", handleMessageUpdated);
        socket.on("message:deleted", handleMessageDeleted);

        // Join if already connected
        if (socket.connected) {
            joinConversation();
        }

        return () => {
            socket.off("connect", joinConversation);
            socket.off("conversation:joined", handleJoined);
            socket.off("conversation:error", handleError);

            socket.off("message:new", handleNewMessage);
            socket.off("message:updated", handleMessageUpdated);
            socket.off("message:deleted", handleMessageDeleted);

            if (socket.connected) {
                socket.emit("conversation:leave", conversationId);
            }
        };
    }, [conversationId, dispatch]);

    const handleSendMessage = (content) => {
        if (!conversationId || !content.trim()) return;

        return dispatch(
            sendMessage({
                conversationId,
                content: content.trim(),
                type: "text",
            })
        ).unwrap();
    };

    const handleEditMessage = (messageId, content) => {
        if (!messageId || !content.trim()) return;

        return dispatch(
            editMessageThunk({
                messageId,
                content: content.trim(),
            })
        ).unwrap();
    };

    const handleDeleteMessage = (messageId) => {
        if (!messageId) return;

        return dispatch(
            deleteMessageThunk(messageId)
        ).unwrap();
    };

    const updateIncomingMessageStatus = async () => {
        if (!conversationId) return;

        try {
            await dispatch(markMessagesDelivered(conversationId)).unwrap();

            await dispatch(markMessagesAsRead(conversationId)).unwrap();
        } catch (error) {
            console.error("Message status update error:", error);
        }
    };

    if (!chat) return <EmptyChat />;

    return (
        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[#0B1220]">
            <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] bg-[#101A2B] px-3 sm:px-5">
                <button
                    onClick={onBack}
                    className="flex h-9 w-9 shrink-0 items-center justify-center text-slate-400 hover:bg-white/10 md:hidden"
                    aria-label="Back to conversations"
                >
                    <ArrowLeft size={20} />
                </button>

                <div className="min-w-0 flex-1">
                    <ChatHeader chat={chat} onOpenDetails={onOpenDetails} />
                </div>
            </div>

            <div className="relative min-h-0 flex-1 overflow-hidden">
                {isLoading && messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Loading messages...
                    </div>
                ) : error ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-red-400">
                        <p>{error}</p>

                        <button
                            onClick={() =>
                                dispatch(
                                    fetchMessages({
                                        conversationId,
                                        page: 1,
                                        limit: 10,
                                    })
                                )
                            }
                            className="rounded-lg bg-white/10 px-4 py-2 text-white hover:bg-white/20"
                        >
                            Retry
                        </button>
                    </div>
                ) : (
                    <MessageContainer
                        chat={chat}
                        messages={messages}
                        onEditMessage={handleEditMessage}
                        onDeleteMessage={handleDeleteMessage}
                        isEditing={isEditing}
                        isDeleting={isDeleting}
                    />
                )}
            </div>

            {sendError && (
                <p className="px-5 py-1 text-xs text-red-400">
                    {sendError}
                </p>
            )}

            {(editError || deleteError) && (
                <p className="px-5 py-1 text-xs text-red-400">
                    {editError || deleteError}
                </p>
            )}
            
            {/* <TypingIndicator
                conversationId={conversationId}
                currentUserId={currentUser?.id}
            /> */}
            <div className="shrink-0 border-t border-white/[0.06] bg-[#101A2B]">
                <MessageInput onSend={handleSendMessage} isSending={isSending} conversationId={conversationId} />
            </div>
        </div>
    );
};

export default ChatWindow;
