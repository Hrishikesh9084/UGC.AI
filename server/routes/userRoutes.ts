import express from "express";
import { getAllProjects, getProjectById, getUserCredits, getUserEntitlements, saveProject, toggleProjectPublic } from "../controllers/userController.js";
import { protect } from "../middlewares/auth.js";
import {
    addProjectToCollection,
    createUserCollection,
    getPublicUserProfile,
    getUserBookmarks,
    getUserCollections,
    toggleUserFollow,
} from "../controllers/communityController.js";
import {
    blockUser,
    createSupportTicket,
    getAccountDataExport,
    getBillingOverview,
    getBlockedUsers,
    getCreditTransactions,
    getNotifications,
    getServiceStatus,
    getStorageSummary,
    getSupportTickets,
    getUserSettings,
    markNotificationsRead,
    unblockUser,
    updateUserSettings,
} from "../controllers/settingsController.js";

const userRouter = express.Router();

userRouter.get('/credits', protect, getUserCredits);
userRouter.get('/entitlements', protect, getUserEntitlements);
userRouter.get('/projects', protect, getAllProjects);
userRouter.get('/projects/:projectId', protect, getProjectById);
userRouter.post('/projects/:projectId/save', protect, saveProject);
userRouter.get('/publish/:projectId', protect, toggleProjectPublic);
userRouter.get('/bookmarks', protect, getUserBookmarks);
userRouter.get('/collections', protect, getUserCollections);
userRouter.post('/collections', protect, createUserCollection);
userRouter.post('/collections/:collectionId/projects', protect, addProjectToCollection);
userRouter.get('/settings', protect, getUserSettings);
userRouter.patch('/settings', protect, updateUserSettings);
userRouter.get('/credit-transactions', protect, getCreditTransactions);
userRouter.get('/billing', protect, getBillingOverview);
userRouter.get('/data-export', protect, getAccountDataExport);
userRouter.get('/storage', protect, getStorageSummary);
userRouter.get('/services', protect, getServiceStatus);
userRouter.get('/notifications', protect, getNotifications);
userRouter.patch('/notifications/read', protect, markNotificationsRead);
userRouter.get('/blocked-users', protect, getBlockedUsers);
userRouter.post('/blocked-users/:blockedId', protect, blockUser);
userRouter.delete('/blocked-users/:blockedId', protect, unblockUser);
userRouter.get('/support', protect, getSupportTickets);
userRouter.post('/support', protect, createSupportTicket);
userRouter.get('/:userId/profile', getPublicUserProfile);
userRouter.post('/:userId/follow', protect, toggleUserFollow);

export default userRouter;