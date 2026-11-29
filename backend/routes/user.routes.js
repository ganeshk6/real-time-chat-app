import express from "express";
import { searchUsers, getUserProfile, updateMyProfile } from "../controllers/user.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import upload from "../middlewares/upload.middleware.js";

const router = express.Router();

router.get("/search", authenticateToken, searchUsers);
router.get("/profile/:userId", authenticateToken, getUserProfile);
router.patch("/profile", authenticateToken, upload.single("avatar"), updateMyProfile);

export default router;