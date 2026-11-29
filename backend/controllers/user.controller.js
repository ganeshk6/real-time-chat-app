import User from "../models/user.model.js";
import { Op } from "sequelize";
import { successResponse, errorResponse } from "../utils/response.js";

export const searchUsers = async (req, res) => {
    try{
        const { query } = req.query;
        console.log("Search query:", query);
        if(!query || query.trim().length < 2){
            return errorResponse(res, "Please enter at least 2 characters to search", 400);
        }

        const currentUserId = req.user.id;

        const users = await User.findAll({
            where:{
                id:{
                    [Op.ne]: currentUserId,
                },
                [Op.or]:[
                    {
                        name:{
                            [Op.like]: `%${query.trim()}%`,
                        },
                    },
                    {
                        email:{
                            [Op.like]: `%${query.trim()}%`,
                        },
                    },
                ],
            },
            attributes: ["id", "name", "email", "phone", "avatar", "about"],
            limit: 20,
            order: [["name", "ASC"]],
        });

        return successResponse(res, users, "Users fetched successfully", 200)

    }catch(error){
        return errorResponse(res, error.message, 500);
    }
}

export const getUserProfile = async (req, res) => {
    try{
        const { userId } = req.params;

        if(!userId || !Number.isInteger(Number(userId)) || Number(userId) <= 0){
            return errorResponse(res, "Invalid user ID", 400);
        }

        const user = await User.findByPk(userId,{
            attributes:["id", "name", "email", "phone", "avatar", "about", "createdAt"]
        })

        if(!user){
            return errorResponse(res, "User not found", 404);
        }

        return successResponse(res, user, "Users fetched successfully", 200);

    }catch(error){
        return errorResponse(res, error.message, 500);
    }
}

export const updateMyProfile = async (req, res) => {
    try{
        const userId = req.user.id;
        const { about } = req.body;

        if (about === undefined && !req.file) {
            return errorResponse(res,"Please provide about or avatar to update",400);
        }

        const updateData = {};

        if(about != undefined){
            if(typeof about !== "string" || about.length > 150){
                return errorResponse(res, "About must be a string with maximum 150 characters", 400);
            }

            updateData.about = about.trim();
        }

        if (req.file) {
            updateData.avatar = `/uploads/avatars/${req.file.filename}`;
        }

        const user = await User.findByPk(userId);

        if(!user){
            return errorResponse(res, "User not found", 404);
        }
        await user.update(updateData);

        const updatedUser = await User.findByPk(userId, {
            attributes: ["id", "name", "email", "phone", "avatar", "about", "createdAt"],
        });

        return successResponse(res, updatedUser, "Profile updated successfully", 200);

    }catch(error){
        return errorResponse(res, error.message, 500);
    }
}