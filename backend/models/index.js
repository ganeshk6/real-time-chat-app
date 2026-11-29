import { sequelize } from "../config/db.connect.js";
import User from "./user.model.js";
import Conversation from "./conversation.model.js";
import ConversationMember from "./conversationMember.model.js";
import Message from "./message.model.js";
import MessageStatus from "./messageStatus.model.js";

User.hasMany(Conversation,{
    foreignKey: "createdBy",
    as: "createdConversations"
});

User.hasMany(ConversationMember,{
    foreignKey: "userId",
    as: "conversationMemberships"
});

User.hasMany(Message,{
    foreignKey: "senderId",
    as: "sentMessages"
});

User.hasMany(MessageStatus,{
    foreignKey: "userId",
    as: "messageStatuses"
});

Conversation.belongsTo(User,{
    foreignKey: "createdBy",
    as: "creator"
});

Conversation.hasMany(ConversationMember,{
    foreignKey: "conversationId",
    as: "members"
});

Conversation.hasMany(Message, {
    foreignKey: "conversationId",
    as: "messages",
});

ConversationMember.belongsTo(User, {
    foreignKey: "userId",
    as: "user",
});

ConversationMember.belongsTo(Conversation, {
    foreignKey: "conversationId",
    as: "conversation",
});

Message.belongsTo(User, {
    foreignKey: "senderId",
    as: "sender",
});

Message.belongsTo(Conversation, {
    foreignKey: "conversationId",
    as: "conversation",
});

Message.hasMany(MessageStatus, {
    foreignKey: "messageId",
    as: "statuses",
});

Message.belongsTo(Message, {
    foreignKey: "replyToId",
    as: "replyTo",
});

Message.hasMany(Message, {
    foreignKey: "replyToId",
    as: "replies",
});

MessageStatus.belongsTo(Message, {
    foreignKey: "messageId",
    as: "message",
});

MessageStatus.belongsTo(User, {
    foreignKey: "userId",
    as: "user",
});

export {
    sequelize,
    User,
    Conversation,
    ConversationMember,
    Message,
    MessageStatus,
};