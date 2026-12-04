import express from "express";
<<<<<<< HEAD
import { createProject, createVideo, deleteProject, getProjectDownload } from "../controllers/projectController.js";
import {
    createProjectComment,
    getAllPublishedProjects,
    getPublishedProjectById,
    getProjectComments,
    getProjectAnalytics,
    getReels,
    toggleProjectBookmark,
    toggleProjectLike,
    toggleProjectRepost,
    updateProjectCaptions,
} from "../controllers/communityController.js";
=======
import { createProject, createVideo, deleteProject, getAllPublishedProjects, getPublishedProjectById } from "../controllers/projectController.js";
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
import { protect } from "../middlewares/auth.js";
import upload from "../configs/multer.js";

const projectRouter = express.Router();

projectRouter.post('/create', upload.array('images', 2), protect, createProject);
projectRouter.post('/video', protect, createVideo);
<<<<<<< HEAD
projectRouter.get('/reels', protect, getReels);
projectRouter.get('/published', getAllPublishedProjects);
projectRouter.get('/published/:projectId', getPublishedProjectById);
projectRouter.get('/:projectId/comments', getProjectComments);
projectRouter.post('/:projectId/comments', protect, createProjectComment);
projectRouter.post('/:projectId/repost', protect, toggleProjectRepost);
projectRouter.get('/:projectId/download', protect, getProjectDownload);
projectRouter.post('/:projectId/like', protect, toggleProjectLike);
projectRouter.post('/:projectId/bookmark', protect, toggleProjectBookmark);
projectRouter.put('/:projectId/captions', protect, updateProjectCaptions);
projectRouter.get('/:projectId/analytics', protect, getProjectAnalytics);
=======
projectRouter.get('/published', getAllPublishedProjects);
projectRouter.get('/published/:projectId', getPublishedProjectById);
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
projectRouter.delete('/:projectId', protect, deleteProject);


export default projectRouter;