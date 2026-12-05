
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { socket } from "../socket/socket";
import {connectSocket,disconnectSocket} from "../socket/socketManager";

import {
    userOnline,
    userOffline,
    setOnlineUsers,
    clearPresence,
} from "../features/presence/presenceSlice";

import {updateMessageStatus} from "../features/messages/messageSlice";

import {
    typingStarted,
    typingStopped,
    clearAllTyping,
} from "../features/typing/typingSlice";

const useSocket = () => {

    const dispatch = useDispatch();

    const { isAuthenticated, authChecked } = useSelector(
        (state) => state.auth
    );

    useEffect(() => {
        if (!authChecked) return;

        if (!isAuthenticated) {
            disconnectSocket();
            dispatch(clearPresence());
            dispatch(clearAllTyping());
            return;
        }

        // Presence events
        const handleUserOnline = (data) => {
            dispatch(userOnline(data));
        };

        const handleUserOffline = (data) => {
            dispatch(userOffline(data));
        };

        const handleInitialPresence = (userIds) => {
            dispatch(setOnlineUsers(userIds));
        };

        // Message status events
        const handleMessageDelivered = (data) => {
            dispatch(
                updateMessageStatus({
                    ...data,
                    status: "delivered",
                })
            );
        };

        const handleMessageRead = (data) => {
            dispatch(
                updateMessageStatus({
                    ...data,
                    status: "read",
                })
            );
        };

        const handleTypingStart = (data) => {
            dispatch(typingStarted(data));
        };

        const handleTypingStop = (data) => {
            dispatch(typingStopped(data));
        };

        // Register listeners before connecting
        socket.on("presence:initial", handleInitialPresence);
        socket.on("user:online", handleUserOnline);
        socket.on("user:offline", handleUserOffline);

        socket.on("message:delivered", handleMessageDelivered);
        socket.on("message:read", handleMessageRead);

        socket.on("typing:start", handleTypingStart);
        socket.on("typing:stop", handleTypingStop);

        connectSocket();

        return () => {
            socket.off("presence:initial", handleInitialPresence);
            socket.off("user:online", handleUserOnline);
            socket.off("user:offline", handleUserOffline);

            socket.off("message:delivered", handleMessageDelivered);
            socket.off("message:read", handleMessageRead);

            socket.off("typing:start", handleTypingStart);
            socket.off("typing:stop", handleTypingStop);
        };
    }, [isAuthenticated, authChecked, dispatch]);
};

export default useSocket;
