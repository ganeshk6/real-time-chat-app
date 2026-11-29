import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.connect.js";

const MessageStatus = sequelize.define("MessageStatus",{
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    messageId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "messages",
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
    status:{
        type: DataTypes.ENUM("sent", "delivered", "read"),
        allowNull: false,
        defaultValue: "sent"
    },
    deliveredAt:{
        type: DataTypes.DATE,
        allowNull: true,
    },
    readAt:{
        type: DataTypes.DATE,
        allowNull: true
    },
},{
    tableName: "message_statuses",
    timestamps: true,
    indexes:[
        {
            unique: true,
            fields: ["messageId", "userId"]
        },
        {
            fields: ["userId", "status"],
        },
    ]
});

export default MessageStatus;