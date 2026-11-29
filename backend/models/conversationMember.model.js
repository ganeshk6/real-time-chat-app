import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.connect.js";

const ConversationMember = sequelize.define("ConversationMember", {
    id:{
        type: DataTypes.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
    },
    conversationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "conversations",
            key: "id"
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "users",
            key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
    },
    role: {
        type: DataTypes.ENUM("admin", "member"),
        allowNull: false,
        defaultValue: "member"
    },
    joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    leftAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isMuted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
    isPinned:{
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
},{
    tableName: "conversation_members",
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ["conversationId", "userId"],
        },
        {
            fields: ["userId"],
        },
    ],
})

export default ConversationMember;