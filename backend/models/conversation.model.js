import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.connect.js";

const Conversation = sequelize.define("Conversation", {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
    },
    type:{
        type: DataTypes.ENUM("direct", "group"),
        allowNull: false,
        defaultValue: "direct",
    },
    name:{
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
            notEmpty: {
                msg: "Conversation name cannot be empty"
            }
        }
    },
    description: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    avatar: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    createdBy: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "users",
            key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
    },
    lastMessageAt:{
        type: DataTypes.DATE,
        allowNull: true,
    }
}, {
    tableName: "conversations",
    timestamps: true,
    indexes: [
        {
            fields: ['type']
        },
        {
            fields: ['createdBy']
        },
        {
            fields: ['lastMessageAt']
        }
    ]
});

export default Conversation