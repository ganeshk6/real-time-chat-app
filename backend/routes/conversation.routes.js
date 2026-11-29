
import express from "express";

import {
    createOrGetDirectConversation, 
    getMyConversations, 
    getConversationDetails, 
    createGroupConversation, 
    addGroupMembers, 
    removeGroupMember,
    updateGroupInfo,
    updateGroupMemberRole
} from "../controllers/conversation.controller.js";
import { 
    sendMessage, 
    getMessages, 
    editMessage, 
    deleteMessage,
    markMessagesDelivered,
    markMessagesAsRead
} from "../controllers/message.controller.js";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import upload from "../middlewares/upload.middleware.js";

const router = express.Router();

router.post("/direct",authenticateToken,createOrGetDirectConversation);
router.get("/", authenticateToken, getMyConversations);
router.get("/:conversationId",authenticateToken,getConversationDetails);
router.post("/group",authenticateToken,createGroupConversation);
router.post("/:conversationId/members",authenticateToken,addGroupMembers);
router.delete("/:conversationId/members/:memberId",authenticateToken,removeGroupMember);
router.patch("/:conversationId",authenticateToken,upload.single("avatar"),updateGroupInfo);
router.patch("/:conversationId/members/:memberId/role",authenticateToken,updateGroupMemberRole);

router.post("/:conversationId/messages",authenticateToken,sendMessage);
router.get("/:conversationId/messages",authenticateToken,getMessages);
router.patch("/messages/:messageId",authenticateToken,editMessage);
router.delete("/messages/:messageId",authenticateToken,deleteMessage);
router.patch("/:conversationId/messages/delivered",authenticateToken,markMessagesDelivered);
router.patch("/:conversationId/messages/read",authenticateToken,markMessagesAsRead);

export default router;
