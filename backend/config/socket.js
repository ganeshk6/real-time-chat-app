
import { Server } from "socket.io";
import socketAuthMiddleware from "../middlewares/socketAuth.middleware.js";
import ConversationMember from "../models/conversationMember.model.js";

let io;

const onlineUsers = new Map();

export const initializeSocket = (server) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || "http://localhost:5173",
            credentials: true,
            methods: ["GET", "POST"],
        },
        transports: ["polling", "websocket"],
    });

    io.use(socketAuthMiddleware);

    io.on("connection", (socket) => {
        const userId = String(socket.user.id);
        const userRoom = `user:${userId}`;

        console.log("Socket connected:", socket.id);
        console.log("Authenticated user:", userId);

        // Join personal user room
        socket.join(userRoom);

        // Online presence
        const connectionCount = onlineUsers.get(userId) || 0;
        onlineUsers.set(userId, connectionCount + 1);

        const currentOnlineUsers = getOnlineUsers().filter(
            (id) => id !== userId
        );

        socket.emit("presence:initial", currentOnlineUsers);

        if (connectionCount === 0) {
            socket.broadcast.emit("user:online", {
                userId,
            });
        }

        // Join conversation room
        socket.on("conversation:join", async (conversationId) => {
            try {
                if (!Number.isInteger(Number(conversationId)) || Number(conversationId) <= 0) {
                    socket.emit("conversation:error", {
                        message: "Invalid conversation ID",
                    });
                    return;
                }

                const membership = await ConversationMember.findOne({
                    where: {
                        conversationId: Number(conversationId),
                        userId: socket.user.id,
                        leftAt: null,
                    },
                });

                if (!membership) {
                    socket.emit("conversation:error", {
                        message: "You are not a member of this conversation",
                        conversationId,
                    });
                    return;
                }

                const room = `conversation:${conversationId}`;

                await socket.join(room);

                socket.emit("conversation:joined", {
                    conversationId,
                });

                console.log(
                    `User ${userId} joined conversation ${conversationId}`
                );
            } catch (error) {
                console.error("Conversation join error:", error);

                socket.emit("conversation:error", {
                    message: "Failed to join conversation",
                });
            }
        });

        const handleTyping = async (data, eventName) => {
            try {
                const conversationId = Number(data?.conversationId);

                if (!Number.isInteger(conversationId) || conversationId <= 0) {
                    return;
                }

                // Verify conversation membership
                const membership = await ConversationMember.findOne({
                    where: {
                        conversationId,
                        userId: socket.user.id,
                        leftAt: null,
                    },
                });

                if (!membership) return;

                const room = `conversation:${conversationId}`;

                // Only notify other members in this conversation
                socket.to(room).emit(eventName, {
                    conversationId,
                    userId: socket.user.id,
                    userName: socket.user.name,
                });

            } catch (error) {
                console.error("Typing event error:", error);
            }
        };

        socket.on("typing:start", (data) => {
            handleTyping(data, "typing:start");
        });

        socket.on("typing:stop", (data) => {
            handleTyping(data, "typing:stop");
        });

        // Leave conversation room
        socket.on("conversation:leave", async (conversationId) => {
            try {
                const room = `conversation:${conversationId}`;

                await socket.leave(room);

                socket.emit("conversation:left", {
                    conversationId,
                });

                console.log(
                    `User ${userId} left conversation ${conversationId}`
                );
            } catch (error) {
                console.error("Conversation leave error:", error);
            }
        });

        // Disconnect
        socket.on("disconnect", (reason) => {
            console.log("Socket disconnected:", socket.id, reason);

            const currentCount = onlineUsers.get(userId) || 0;

            if (currentCount <= 1) {
                onlineUsers.delete(userId);

                io.emit("user:offline", {
                    userId,
                });
            } else {
                onlineUsers.set(userId, currentCount - 1);
            }
        });
    });

    return io;
};

export const getIO = () => {
    if (!io) {
        throw new Error("Socket.IO is not initialized");
    }

    return io;
};

export const getOnlineUsers = () => {
    return Array.from(onlineUsers.keys());
};
