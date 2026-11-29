import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.connect.js";

const User = sequelize.define("User", {
    id:{
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true,
        },
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    avatar:{
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
    },
    about: {
        type: DataTypes.STRING(150),
        allowNull: true,
        defaultValue: "Hey there! I am using Orvexa.",
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false,
    }
},{
    tableName: "users",
    timestamps: true,
})

export default User;