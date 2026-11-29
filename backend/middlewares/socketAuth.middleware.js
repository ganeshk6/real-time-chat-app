
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const socketAuthMiddleware = async (socket, next) => {
    try {
        const cookieHeader = socket.handshake.headers.cookie;

        if (!cookieHeader) {
            return next(new Error("Authentication required"));
        }

        const cookies = Object.fromEntries(
            cookieHeader.split(";").map((cookie) => {
                const [key, ...value] = cookie.trim().split("=");
                return [key, decodeURIComponent(value.join("="))];
            })
        );

        const token = cookies.token;

        if (!token) {
            return next(new Error("Authentication required"));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findByPk(decoded.id, {
            attributes: ["id", "name", "email", "avatar"],
        });

        if (!user) {
            return next(new Error("User not found"));
        }

        socket.user = user;

        next();

    } catch (error) {
        console.error("Socket authentication error:", error.message);
        next(new Error("Invalid or expired authentication"));
    }
};

export default socketAuthMiddleware;
