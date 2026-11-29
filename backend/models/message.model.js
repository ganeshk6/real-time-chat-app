import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.connect.js";

const Message = sequelize.define("Message", {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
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
    senderId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "users",
            key: 'id'
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
    },
    type: {
        type: DataTypes.ENUM("text", "image", "video", "audio", "document"),
        allowNull: false,
        defaultValue: "text"
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    replyToId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: "messages",
            key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
    },
    isEdited: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    editedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isDeleted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    deletedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
},{
    tableName: "messages",
    timestamps: true,
    indexes:[
        {
            fields: ["conversationId", "createdAt"]
        },
        {
            fields: ["senderId"]
        },
        {
            fields: ["replyToId"]
        }
    ]
});

export default Message;