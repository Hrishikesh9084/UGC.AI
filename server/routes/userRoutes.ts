import express from "express";
<<<<<<< HEAD
import { getAllProjects, getProjectById, getUserCredits, getUserEntitlements, toggleProjectPublic } from "../controllers/userController.js";
import { protect } from "../middlewares/auth.js";
import {
    addProjectToCollection,
    createUserCollection,
    getPublicUserProfile,
    getUserBookmarks,
    getUserCollections,
    toggleUserFollow,
} from "../controllers/communityController.js";
=======
import { getAllProjects, getProjectById, getUserCredits, toggleProjectPublic } from "../controllers/userController.js";
import { protect } from "../middlewares/auth.js";
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

const userRouter = express.Router();

userRouter.get('/credits', protect, getUserCredits);
<<<<<<< HEAD
userRouter.get('/entitlements', protect, getUserEntitlements);
userRouter.get('/projects', protect, getAllProjects);
userRouter.get('/projects/:projectId', protect, getProjectById);
userRouter.get('/publish/:projectId', protect, toggleProjectPublic);
userRouter.get('/bookmarks', protect, getUserBookmarks);
userRouter.get('/collections', protect, getUserCollections);
userRouter.post('/collections', protect, createUserCollection);
userRouter.post('/collections/:collectionId/projects', protect, addProjectToCollection);
userRouter.get('/:userId/profile', getPublicUserProfile);
userRouter.post('/:userId/follow', protect, toggleUserFollow);
=======
userRouter.get('/projects', protect, getAllProjects);
userRouter.get('/projects/:projectId', protect, getProjectById);
userRouter.get('/publish/:projectId', protect, toggleProjectPublic);
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

export default userRouter;