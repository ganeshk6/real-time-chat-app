import { sequelize, Conversation,ConversationMember,User } from "../models/index.js";
import { successResponse, errorResponse } from "../utils/response.js";

export const createOrGetDirectConversation = async (req, res) => {
    try{
        const currentUserId = req.user.id;
        const { receiverId } = req.body;

        if (!receiverId || !Number.isInteger(Number(receiverId)) ||Number(receiverId) <= 0) {
            return errorResponse(res, "Invalid receiver ID", 400);
        }

        if(Number(receiverId) === Number(currentUserId)){
            return errorResponse(res, "You cannot create a conversation with yourself", 400);
        }

        const receiver = await User.findByPk(receiverId, {
            attributes: ["id", "name", "avatar", "about"],
        });

        if (!receiver) {
            return errorResponse(res, "User not found", 404);
        }

        const memberships = await ConversationMember.findAll({
            where:{
                userId: [currentUserId, Number(receiverId)],
                leftAt: null
            },
        });

        const conversationIds = memberships
            .filter((member)=>
                [Number(currentUserId), Number(receiverId)].includes(
                    Number(member.userId)
                )
            )
            .reduce((ids, member)=>{
                ids[member.conversationId] =
                    (ids[member.conversationId] || 0) + 1;

                return ids;
            }, {});

        const existingConversationId = Object.keys(conversationIds).find(
            (id) => conversationIds[id] === 2
        );

        if(existingConversationId){
            const existingConversation = await Conversation.findOne({
                where:{
                    id: existingConversationId,
                    type: "direct",
                },
                include:[
                    {
                        model: ConversationMember,
                        as: "members",
                        where: { leftAt: null },
                        include: [
                            {
                                model: User,
                                as: "user",
                                attributes:["id", "name", "avatar", "about"],
                            }
                        ]
                    }
                ]
            });

            if (existingConversation) {
                return successResponse(res,existingConversation,"Conversation fetched successfully",200);
            }
        }

        const conversation = await Conversation.create({
            type: "direct",
            createdBy: currentUserId,
        });

        await ConversationMember.bulkCreate([
            {
                conversationId: conversation.id,
                userId: currentUserId,
                role: "member",
            },
            {
                conversationId: conversation.id,
                userId: Number(receiverId),
                role: "member",
            },
        ]);

        const newConversation = await Conversation.findByPk(conversation.id, {
            include:[
                {
                    model: ConversationMember,
                    as: "members",
                    include: [
                        {
                            model: User,
                            as: "user",
                            attributes: ["id", "name", "avatar", "about"],
                        }
                    ]
                }
            ]
        });

        return successResponse(res,newConversation,"Conversation created successfully",201);

    }catch(error){
        console.error("Create direct conversation error:", error);

        return errorResponse(res, error.message, 500);
    }
}

export const getMyConversations = async (req, res) => {
    try {
        const userId = req.user.id;

        const conversations = await Conversation.findAll({
            include: [
                {
                    model: ConversationMember,
                    as: "members",
                    required: true,
                    where: {
                        leftAt: null,
                    },
                    attributes: [
                        "id",
                        "userId",
                        "role",
                        "isMuted",
                        "isPinned",
                    ],
                    include: [
                        {
                            model: User,
                            as: "user",
                            attributes: [
                                "id",
                                "name",
                                "avatar",
                                "about",
                            ],
                        },
                    ],
                },
            ],
            order: [
                ["lastMessageAt", "DESC"],
                ["updatedAt", "DESC"],
            ],
            distinct: true,
        });

        const myConversations = conversations.filter((conversation) =>
            conversation.members.some(
                (member) =>
                    Number(member.userId) === Number(userId)
            )
        );

        return successResponse(
            res,
            myConversations,
            "Conversations fetched successfully",
            200
        );

    } catch (error) {
        console.error("Get conversations error:", error);

        return errorResponse(res, error.message, 500);
    }
};


export const getConversationDetails = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        if (!conversationId || !Number.isInteger(Number(conversationId)) ||Number(conversationId) <= 0) {
            return errorResponse(res, "Invalid conversation ID", 400);
        }

        const membership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId,
                leftAt: null,
            },
        });

        if (!membership) {
            return errorResponse(
                res,
                "Conversation not found or access denied",
                404
            );
        }

        const conversation = await Conversation.findByPk(
            conversationId,
            {
                include: [
                    {
                        model: User,
                        as: "creator",
                        attributes: ["id", "name", "avatar"],
                    },
                    {
                        model: ConversationMember,
                        as: "members",
                        where: {
                            leftAt: null,
                        },
                        required: false,
                        attributes: [
                            "id",
                            "userId",
                            "role",
                            "joinedAt",
                            "isMuted",
                            "isPinned",
                        ],
                        include: [
                            {
                                model: User,
                                as: "user",
                                attributes: [
                                    "id",
                                    "name",
                                    "email",
                                    "phone",
                                    "avatar",
                                    "about",
                                ],
                            },
                        ],
                    },
                ],
            }
        );

        if (!conversation) {
            return errorResponse(res, "Conversation not found", 404);
        }

        return successResponse(
            res,
            conversation,
            "Conversation details fetched successfully",
            200
        );

    } catch (error) {
        console.error("Get conversation details error:", error);

        return errorResponse(res, error.message, 500);
    }
};

export const createGroupConversation = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const currentUserId = req.user.id;
        const { name, description, memberIds } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            await transaction.rollback();
            return errorResponse(res, "Group name is required", 400);
        }

        if (!Array.isArray(memberIds) || memberIds.length === 0) {
            await transaction.rollback();
            return errorResponse(
                res,
                "Please add at least one group member",
                400
            );
        }

        const normalizedIds = memberIds.map(Number);

        if (
            normalizedIds.some(
                (id) => !Number.isInteger(id) || id <= 0
            )
        ) {
            await transaction.rollback();
            return errorResponse(res, "Invalid member IDs", 400);
        }

        const uniqueMemberIds = [
            ...new Set(normalizedIds),
        ].filter((id) => id !== Number(currentUserId));

        if (uniqueMemberIds.length === 0) {
            await transaction.rollback();
            return errorResponse(
                res,
                "Please add at least one other member",
                400
            );
        }

        const users = await User.findAll({
            where: {
                id: uniqueMemberIds,
            },
            attributes: ["id"],
            transaction,
        });

        if (users.length !== uniqueMemberIds.length) {
            await transaction.rollback();
            return errorResponse(
                res,
                "One or more users do not exist",
                404
            );
        }

        const conversation = await Conversation.create(
            {
                type: "group",
                name: name.trim(),
                description: description?.trim() || null,
                createdBy: currentUserId,
            },
            { transaction }
        );

        const members = [
            {
                conversationId: conversation.id,
                userId: currentUserId,
                role: "admin",
            },
            ...uniqueMemberIds.map((userId) => ({
                conversationId: conversation.id,
                userId,
                role: "member",
            })),
        ];

        await ConversationMember.bulkCreate(members, {
            transaction,
        });

        await transaction.commit();

        const createdGroup = await Conversation.findByPk(
            conversation.id,
            {
                include: [
                    {
                        model: User,
                        as: "creator",
                        attributes: ["id", "name", "avatar"],
                    },
                    {
                        model: ConversationMember,
                        as: "members",
                        where: { leftAt: null },
                        required: false,
                        attributes: [
                            "id",
                            "userId",
                            "role",
                            "joinedAt",
                        ],
                        include: [
                            {
                                model: User,
                                as: "user",
                                attributes: [
                                    "id",
                                    "name",
                                    "avatar",
                                    "about",
                                ],
                            },
                        ],
                    },
                ],
            }
        );

        return successResponse(
            res,
            createdGroup,
            "Group created successfully",
            201
        );

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("Create group error:", error);

        return errorResponse(res, error.message, 500);
    }
};


export const addGroupMembers = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const currentUserId = req.user.id;
        const { conversationId } = req.params;
        const { memberIds } = req.body;

        if (!Number.isInteger(Number(conversationId)) || Number(conversationId) <= 0){
            await transaction.rollback();
            return errorResponse(res, "Invalid conversation ID", 400);
        }

        if (!Array.isArray(memberIds) || memberIds.length === 0) {
            await transaction.rollback();
            return errorResponse(res, "Please provide member IDs", 400);
        }

        const uniqueIds = [
            ...new Set(memberIds.map(Number)),
        ];

        if (
            uniqueIds.some(
                (id) => !Number.isInteger(id) || id <= 0
            )
        ) {
            await transaction.rollback();
            return errorResponse(res, "Invalid member IDs", 400);
        }

        if (uniqueIds.includes(Number(currentUserId))) {
            await transaction.rollback();
            return errorResponse(
                res,
                "You are already a group member",
                400
            );
        }

        const conversation = await Conversation.findOne({
            where: {
                id: Number(conversationId),
                type: "group",
            },
            transaction,
        });

        if (!conversation) {
            await transaction.rollback();
            return errorResponse(res, "Group not found", 404);
        }

        const currentMembership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: currentUserId,
                leftAt: null,
            },
            transaction,
        });

        if (!currentMembership) {
            await transaction.rollback();
            return errorResponse(res, "You are not a group member", 403);
        }

        if (currentMembership.role !== "admin") {
            await transaction.rollback();
            return errorResponse(
                res,
                "Only group admins can add members",
                403
            );
        }

        const users = await User.findAll({
            where: { id: uniqueIds },
            attributes: ["id"],
            transaction,
        });

        if (users.length !== uniqueIds.length) {
            await transaction.rollback();
            return errorResponse(res, "One or more users not found", 404);
        }

        const addedMembers = [];

        for (const userId of uniqueIds) {
            const existingMembership = await ConversationMember.findOne({
                where: {
                    conversationId: Number(conversationId),
                    userId,
                },
                transaction,
            });

            if (existingMembership) {
                if (!existingMembership.leftAt) {
                    continue;
                }
                await existingMembership.update(
                    {
                        leftAt: null,
                        joinedAt: new Date(),
                        role: "member",
                    },
                    { transaction }
                );
            } else {
                await ConversationMember.create(
                    {
                        conversationId: Number(conversationId),
                        userId,
                        role: "member",
                    },
                    { transaction }
                );
            }

            addedMembers.push(userId);
        }

        await transaction.commit();

        const updatedGroup = await Conversation.findByPk(
            conversationId,
            {
                include: [
                    {
                        model: ConversationMember,
                        as: "members",
                        where: { leftAt: null },
                        required: false,
                        include: [
                            {
                                model: User,
                                as: "user",
                                attributes: ["id", "name", "avatar", "about"],
                            },
                        ],
                    },
                ],
            }
        );

        return successResponse(
            res,
            {
                conversation: updatedGroup,
                addedMemberIds: addedMembers,
            },
            "Group members updated successfully",
            200
        );

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("Add group members error:", error);
        return errorResponse(res, error.message, 500);
    }
};


export const removeGroupMember = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const currentUserId = req.user.id;
        const { conversationId, memberId } = req.params;

        if (
            !Number.isInteger(Number(conversationId)) ||
            Number(conversationId) <= 0 ||
            !Number.isInteger(Number(memberId)) ||
            Number(memberId) <= 0
        ) {
            await transaction.rollback();
            return errorResponse(res, "Invalid IDs", 400);
        }

        const group = await Conversation.findOne({
            where: {
                id: Number(conversationId),
                type: "group",
            },
            transaction,
        });

        if (!group) {
            await transaction.rollback();
            return errorResponse(res, "Group not found", 404);
        }

        const currentMembership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: currentUserId,
                leftAt: null,
            },
            transaction,
        });

        if (!currentMembership) {
            await transaction.rollback();
            return errorResponse(res, "You are not a group member", 403);
        }

        const isSelfLeaving = Number(memberId) === Number(currentUserId);

        if (!isSelfLeaving && currentMembership.role !== "admin") {
            await transaction.rollback();
            return errorResponse(
                res,
                "Only group admins can remove members",
                403
            );
        }

        const targetMembership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: Number(memberId),
                leftAt: null,
            },
            transaction,
        });

        if (!targetMembership) {
            await transaction.rollback();
            return errorResponse(
                res,
                "Active group member not found",
                404
            );
        }

        if (!isSelfLeaving && targetMembership.role === "admin") {
            await transaction.rollback();
            return errorResponse(
                res,
                "You cannot remove another admin",
                403
            );
        }

        if (targetMembership.role === "admin" && isSelfLeaving) {
            const adminCount = await ConversationMember.count({
                where: {
                    conversationId: Number(conversationId),
                    role: "admin",
                    leftAt: null,
                },
                transaction,
            });

            if (adminCount <= 1) {
                await transaction.rollback();
                return errorResponse(
                    res,
                    "Assign another admin before leaving the group",
                    400
                );
            }
        }

        await targetMembership.update(
            {
                leftAt: new Date(),
            },
            { transaction }
        );

        await transaction.commit();

        return successResponse(
            res,
            {
                conversationId: Number(conversationId),
                removedUserId: Number(memberId),
            },
            isSelfLeaving ? "You left the group successfully" : "Member removed successfully",
            200
        );

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error("Remove group member error:", error);

        return errorResponse(res, error.message, 500);
    }
};


export const updateGroupInfo = async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const { conversationId } = req.params;
        const { name, description } = req.body;

        if (!Number.isInteger(Number(conversationId)) || Number(conversationId) <= 0) {
            return errorResponse(res, "Invalid conversation ID", 400);
        }

        if (
            name === undefined &&
            description === undefined &&
            !req.file
        ) {
            return errorResponse(
                res,
                "Please provide name, description or avatar",
                400
            );
        }

        const group = await Conversation.findOne({
            where: {
                id: Number(conversationId),
                type: "group",
            },
        });

        if (!group) {
            return errorResponse(res, "Group not found", 404);
        }

        const membership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: currentUserId,
                leftAt: null,
            },
        });

        if (!membership) {
            return errorResponse(res, "You are not a group member", 403);
        }

        if (membership.role !== "admin") {
            return errorResponse(
                res,
                "Only group admins can update group information",
                403
            );
        }

        const updateData = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return errorResponse(res, "Invalid group name", 400);
            }

            if (name.trim().length > 100) {
                return errorResponse(
                    res,
                    "Group name cannot exceed 100 characters",
                    400
                );
            }

            updateData.name = name.trim();
        }

        if (description !== undefined) {
            if (
                typeof description !== "string" ||
                description.length > 1000
            ) {
                return errorResponse(
                    res,
                    "Description cannot exceed 1000 characters",
                    400
                );
            }

            updateData.description = description.trim();
        }

        if (req.file) {
            updateData.avatar = `/uploads/avatars/${req.file.filename}`;
        }

        await group.update(updateData);

        const updatedGroup = await Conversation.findByPk(
            conversationId,
            {
                include: [
                    {
                        model: ConversationMember,
                        as: "members",
                        where: { leftAt: null },
                        required: false,
                        include: [
                            {
                                model: User,
                                as: "user",
                                attributes: ["id", "name", "avatar"],
                            },
                        ],
                    },
                ],
            }
        );

        return successResponse(
            res,
            updatedGroup,
            "Group information updated successfully",
            200
        );

    } catch (error) {
        console.error("Update group info error:", error);

        return errorResponse(res, error.message, 500);
    }
};


export const updateGroupMemberRole = async (req, res) => {
    try {
        const currentUserId = req.user.id;
        const { conversationId, memberId } = req.params;
        const { role } = req.body;

        if (
            !Number.isInteger(Number(conversationId)) ||
            Number(conversationId) <= 0 ||
            !Number.isInteger(Number(memberId)) ||
            Number(memberId) <= 0
        ) {
            return errorResponse(res, "Invalid IDs", 400);
        }
        if (!["admin", "member"].includes(role)) {
            return errorResponse(
                res,
                "Role must be either admin or member",
                400
            );
        }

        const group = await Conversation.findOne({
            where: {
                id: Number(conversationId),
                type: "group",
            },
        });

        if (!group) {
            return errorResponse(res, "Group not found", 404);
        }

        const currentMembership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: currentUserId,
                leftAt: null,
            },
        });

        if (!currentMembership) {
            return errorResponse(res, "You are not a group member", 403);
        }

        if (currentMembership.role !== "admin") {
            return errorResponse(
                res,
                "Only admins can change member roles",
                403
            );
        }

        const targetMembership = await ConversationMember.findOne({
            where: {
                conversationId: Number(conversationId),
                userId: Number(memberId),
                leftAt: null,
            },
        });

        if (!targetMembership) {
            return errorResponse(
                res,
                "Active group member not found",
                404
            );
        }

        if (targetMembership.role === role) {
            return errorResponse(
                res,
                `User is already a ${role}`,
                400
            );
        }

        if (
            targetMembership.role === "admin" &&
            role === "member"
        ) {
            const adminCount = await ConversationMember.count({
                where: {
                    conversationId: Number(conversationId),
                    role: "admin",
                    leftAt: null,
                },
            });

            if (adminCount <= 1) {
                return errorResponse(
                    res,
                    "Group must have at least one admin",
                    400
                );
            }
        }

        await targetMembership.update({ role });

        return successResponse(
            res,
            {
                conversationId: Number(conversationId),
                userId: Number(memberId),
                role,
            },
            "Member role updated successfully",
            200
        );

    } catch (error) {
        console.error("Update group member role error:", error);

        return errorResponse(res, error.message, 500);
    }
};