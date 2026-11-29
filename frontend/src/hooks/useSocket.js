
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    connectSocket,
    disconnectSocket,
} from "../socket/socketManager";

import { socket } from "../socket/socket";

import {
    userOnline,
    userOffline,
    setOnlineUsers,
    clearPresence,
} from "../features/presence/presenceSlice";

import {
    updateMessageStatus,
} from "../features/messages/messageSlice";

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

        // Register listeners before connecting
        socket.on("presence:initial", handleInitialPresence);
        socket.on("user:online", handleUserOnline);
        socket.on("user:offline", handleUserOffline);

        socket.on("message:delivered", handleMessageDelivered);
        socket.on("message:read", handleMessageRead);

        connectSocket();

        return () => {
            socket.off("presence:initial", handleInitialPresence);
            socket.off("user:online", handleUserOnline);
            socket.off("user:offline", handleUserOffline);

            socket.off("message:delivered", handleMessageDelivered);
            socket.off("message:read", handleMessageRead);
        };
    }, [isAuthenticated, authChecked, dispatch]);
};

export default useSocket;
