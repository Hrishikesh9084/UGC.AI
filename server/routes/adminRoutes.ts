import express from "express";
import { getAdminAccess, getAdminUsers, setUserVerification } from "../controllers/adminController.js";
import { protect, requireAdmin } from "../middlewares/auth.js";

const adminRouter = express.Router();

adminRouter.get("/access", protect, getAdminAccess);
adminRouter.use(protect, requireAdmin);
adminRouter.get("/users", getAdminUsers);
adminRouter.patch("/users/:userId/verification", setUserVerification);

export default adminRouter;
