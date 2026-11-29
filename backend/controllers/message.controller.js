
import {
    sequelize,
    User,
    Conversation,
    ConversationMember,
    Message,
    MessageStatus,
} from "../models/index.js";
import { successResponse, errorResponse } from "../utils/response.js";
import { Op } from "sequelize";
import { getIO } from "../config/socket.js";

export const sendMessage = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { conversationId } = req.params;
        const { content, replyToId } = req.body;
        const senderId = req.user.id;

        if (!content || !content.trim()) {
            await transaction.rollback();
            return errorResponse(res, "Message content is required", 400);
        }

        const conversation = await Conversation.findByPk(conversationId, {
            transaction,
        });

        if (!conversation) {
            await transaction.rollback();
            return errorResponse(res, "Conversation not found", 404);
        }
        const senderMembership = await ConversationMember.findOne({
            where: {
                conversationId,
                userId: senderId,
                leftAt: null,
            },
            transaction,
        });

        if (!senderMembership) {
            await transaction.rollback();
            return errorResponse(
                res,
                "You are not a member of this conversation",
                403
            );
        }

        if (replyToId) {
            const replyMessage = await Message.findOne({
                where: {
                    id: replyToId,
                    conversationId,
                    isDeleted: false,
                },
                transaction,
            });

            if (!replyMessage) {
                await transaction.rollback();
                return errorResponse(res, "Reply message not found", 404);
            }
        }

        const recipients = await ConversationMember.findAll({
            where: {
                conversationId,
                leftAt: null,
                userId: {
                    [Op.ne]: senderId,
                },
            },
            attributes: ["userId"],
            transaction,
        });

        const message = await Message.create(
            {
                conversationId,
                senderId,
                type: "text",
                content: content.trim(),
                replyToId: replyToId || null,
            },
            { transaction }
        );

        if (recipients.length > 0) {
            await MessageStatus.bulkCreate(
                recipients.map((recipient) => ({
                messageId: message.id,
                userId: recipient.userId,
                status: "sent",
                })),
                { transaction }
            );
        }

        await conversation.update(
            { lastMessageAt: new Date() },
            { transaction }
        );

        await transaction.commit();

        const createdMessage = await Message.findByPk(message.id, {
            include: [
                {
                    model: User,
                    as: "sender",
                    attributes: ["id", "name", "avatar"],
                },
                {
                    model: MessageStatus,
                    as: "statuses",
                    attributes: [
                        "id",
                        "userId",
                        "status",
                        "deliveredAt",
                        "readAt",
                    ],
                },
                {
                    model: Message,
                    as: "replyTo",
                    attributes: [
                        "id",
                        "senderId",
                        "type",
                        "content",
                        "isDeleted",
                    ],
                },
            ],
        });

        try {
            const io = getIO();

            io.to(`conversation:${conversationId}`).emit(
                "message:new",
                createdMessage
            );

            console.log(
                `New message broadcasted to conversation ${conversationId}`
            );
        } catch (socketError) {
            console.error("Socket message broadcast error:", socketError);
        }

        return successResponse(
            res,
            createdMessage,
            "Message sent successfully",
            201
        );
    } catch (error) {
        await transaction.rollback();
        console.error("Send message error:", error);

        return errorResponse(res, error.message, 500);
    }
};

export const getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 20, 1),
            100
        );
        const offset = (page - 1) * limit;

        const conversation = await Conversation.findByPk(conversationId);

        if (!conversation) {
            return errorResponse(res, "Conversation not found", 404);
        }

        const membership = await ConversationMember.findOne({
            where: {
                conversationId,
                userId,
                leftAt: null,
            },
        });

        if (!membership) {
            return errorResponse(
                res,
                "You are not a member of this conversation",
                403
            );
        }

        const { count, rows } = await Message.findAndCountAll({
            where: {
                conversationId,
            },
            include: [
                {
                    model: User,
                    as: "sender",
                    attributes: ["id", "name", "avatar"],
                },
                {
                    model: MessageStatus,
                    as: "statuses",
                    attributes: [
                        "id",
                        "userId",
                        "status",
                        "deliveredAt",
                        "readAt",
                    ],
                    include: [
                        {
                            model: User,
                            as: "user",
                            attributes: ["id", "name", "avatar"],
                        },
                    ],
                },
                {
                    model: Message,
                    as: "replyTo",
                    attributes: [
                        "id",
                        "senderId",
                        "type",
                        "content",
                        "isDeleted",
                    ],
                },
            ],
            order: [
                ["createdAt", "DESC"],
                ["id", "DESC"],
            ],
            limit,
            offset,
            distinct: true,
        });

        return successResponse(
            res,
            {
                messages: rows,
                pagination: {
                    totalMessages: count,
                    currentPage: page,
                    totalPages: Math.ceil(count / limit),
                    limit,
                    hasNextPage: page < Math.ceil(count / limit),
                    hasPreviousPage: page > 1,
                },
            },
            "Messages fetched successfully",
            200
        );

    } catch (error) {
        console.error("Get messages error:", error);
        return errorResponse(res, error.message, 500);
    }
};

export const editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;

        if (!content || !content.trim()) {
            return errorResponse(res, "Message content is required", 400);
        }

        const message = await Message.findByPk(messageId);

        if (!message) {
            return errorResponse(res, "Message not found", 404);
        }

        if (Number(message.senderId) !== Number(userId)) {
            return errorResponse(
                res,
                "You can only edit your own messages",
                403
            );
        }

        if (message.isDeleted) {
            return errorResponse(
                res,
                "Deleted messages cannot be edited",
                400
            );
        }

        if (message.type !== "text") {
            return errorResponse(
                res,
                "Only text messages can be edited",
                400
            );
        }

        await message.update({
            content: content.trim(),
            isEdited: true,
            editedAt: new Date(),
        });

        const updatedMessage = await Message.findByPk(messageId, {
            include: [
                {
                    model: User,
                    as: "sender",
                    attributes: ["id", "name", "avatar"],
                },
                {
                    model: MessageStatus,
                    as: "statuses",
                    attributes: [
                        "id",
                        "userId",
                        "status",
                        "deliveredAt",
                        "readAt",
                    ],
                },
            ],
        });
        
        try {
            const io = getIO();

            io.to(`conversation:${updatedMessage.conversationId}`).emit(
                "message:updated",
                updatedMessage
            );

            console.log(
                `Message ${updatedMessage.id} updated and broadcasted`
            );
        } catch (socketError) {
            console.error("Socket message update error:", socketError);
        }

        return successResponse(
            res,
            updatedMessage,
            "Message updated successfully",
            200
        );

    } catch (error) {
        console.error("Edit message error:", error);
        return errorResponse(res, error.message, 500);
    }
};

export const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;

        const message = await Message.findByPk(messageId);

        if (!message) {
            return errorResponse(res, "Message not found", 404);
        }

        if (Number(message.senderId) !== Number(userId)) {
            return errorResponse(
                res,
                "You can only delete your own messages",
                403
            );
        }

        if (message.isDeleted) {
            return errorResponse(
                res,
                "Message is already deleted",
                400
            );
        }

        await message.update({
            isDeleted: true,
            deletedAt: new Date(),
            content: "",
        });

        try {
            const io = getIO();

            io.to(`conversation:${message.conversationId}`).emit(
                "message:deleted",
                {
                    id: message.id,
                    conversationId: message.conversationId,
                    isDeleted: true,
                    deletedAt: message.deletedAt,
                }
            );
        } catch (socketError) {
            console.error("Socket message delete error:", socketError);
        }

        return successResponse(
            res,
            {
                id: message.id,
                conversationId: message.conversationId,
                isDeleted: message.isDeleted,
                deletedAt: message.deletedAt,
            },
            "Message deleted successfully",
            200
        );

    } catch (error) {
        console.error("Delete message error:", error);
        return errorResponse(res, error.message, 500);
    }
};


export const markMessagesDelivered = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        const membership = await ConversationMember.findOne({
            where: {
                conversationId,
                userId,
                leftAt: null,
            },
            transaction,
        });

        if (!membership) {
            await transaction.rollback();
            return errorResponse(res, "You are not a member of this conversation", 403);
        }

        const messages = await Message.findAll({
            where: {
                conversationId,
                senderId: { [Op.ne]: userId },
            },
            attributes: ["id", "senderId"],
            transaction,
        });

        const messageIds = messages.map((message) => message.id);

        if (messageIds.length === 0) {
            await transaction.commit();

            return successResponse(
                res,
                { updatedCount: 0 },
                "No messages to mark as delivered",
                200
            );
        }

        const statusesToUpdate = await MessageStatus.findAll({
            where: {
                userId,
                messageId: { [Op.in]: messageIds },
                status: "sent",
            },
            attributes: ["id", "messageId"],
            transaction,
        });

        if (statusesToUpdate.length === 0) {
            await transaction.commit();

            return successResponse(
                res,
                { updatedCount: 0 },
                "No messages to mark as delivered",
                200
            );
        }

        const statusIds = statusesToUpdate.map((status) => status.id);
        const deliveredAt = new Date();

        const [updatedCount] = await MessageStatus.update(
            {
                status: "delivered",
                deliveredAt,
            },
            {
                where: {
                    id: { [Op.in]: statusIds },
                },
                transaction,
            }
        );

        await transaction.commit();

        const senderMap = new Map(
            messages.map((message) => [
                String(message.id),
                String(message.senderId),
            ])
        );

        const groupedMessages = new Map();

        statusesToUpdate.forEach((status) => {
            const senderId = senderMap.get(String(status.messageId));

            if (!senderId) return;

            if (!groupedMessages.has(senderId)) {
                groupedMessages.set(senderId, []);
            }

            groupedMessages.get(senderId).push(status.messageId);
        });

        try {
            const io = getIO();

            for (const [senderId, updatedMessageIds] of groupedMessages) {
                io.to(`user:${senderId}`).emit("message:delivered", {
                    conversationId: Number(conversationId),
                    userId,
                    messageIds: updatedMessageIds,
                    status: "delivered",
                    deliveredAt,
                });
            }
        } catch (socketError) {
            console.error("Socket delivery event error:", socketError);
        }

        return successResponse(
            res,
            { updatedCount },
            "Messages marked as delivered",
            200
        );

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("Mark delivered error:", error);
        return errorResponse(res, error.message, 500);
    }
};

export const markMessagesAsRead = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        const membership = await ConversationMember.findOne({
            where: {
                conversationId,
                userId,
                leftAt: null,
            },
            transaction,
        });

        if (!membership) {
            await transaction.rollback();
            return errorResponse(
                res,
                "You are not a member of this conversation",
                403
            );
        }

        const messages = await Message.findAll({
            where: {
                conversationId,
                senderId: { [Op.ne]: userId },
            },
            attributes: ["id", "senderId"],
            transaction,
        });

        const messageIds = messages.map((message) => message.id);

        if (messageIds.length === 0) {
            await transaction.commit();

            return successResponse(
                res,
                { updatedCount: 0 },
                "No messages to mark as read",
                200
            );
        }

        const statusesToUpdate = await MessageStatus.findAll({
            where: {
                userId,
                messageId: { [Op.in]: messageIds },
                status: { [Op.in]: ["sent", "delivered"] },
            },
            attributes: ["id", "messageId"],
            transaction,
        });

        if (statusesToUpdate.length === 0) {
            await transaction.commit();

            return successResponse(
                res,
                { updatedCount: 0 },
                "No messages to mark as read",
                200
            );
        }

        const statusIds = statusesToUpdate.map((status) => status.id);
        const readAt = new Date();

        const [updatedCount] = await MessageStatus.update(
            {
                status: "read",
                deliveredAt: readAt,
                readAt,
            },
            {
                where: {
                    id: { [Op.in]: statusIds },
                },
                transaction,
            }
        );

        await transaction.commit();

        const senderMap = new Map(
            messages.map((message) => [
                String(message.id),
                String(message.senderId),
            ])
        );

        const groupedMessages = new Map();

        statusesToUpdate.forEach((status) => {
            const senderId = senderMap.get(String(status.messageId));

            if (!senderId) return;

            if (!groupedMessages.has(senderId)) {
                groupedMessages.set(senderId, []);
            }

            groupedMessages.get(senderId).push(status.messageId);
        });

        try {
            const io = getIO();

            for (const [senderId, updatedMessageIds] of groupedMessages) {
                io.to(`user:${senderId}`).emit("message:read", {
                    conversationId: Number(conversationId),
                    userId,
                    messageIds: updatedMessageIds,
                    status: "read",
                    readAt,
                });
            }
        } catch (socketError) {
            console.error("Socket read event error:", socketError);
        }

        return successResponse(
            res,
            { updatedCount },
            "Messages marked as read",
            200
        );

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("Mark messages as read error:", error);
        return errorResponse(res, error.message, 500);
    }
};
