import express from 'express';
import { createVoiceAgent, getVoiceAgents, updateVoiceAgent, deleteVoiceAgent, generateSpeech, cloneVoice } from '../controllers/voiceAgentController.js';
import upload from '../configs/multer.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

router.post('/create', protect, createVoiceAgent);
router.get('/list', protect, getVoiceAgents);
router.put('/:id', protect, updateVoiceAgent);
router.delete('/:id', protect, deleteVoiceAgent);
router.post('/generate-speech', protect, generateSpeech);
router.post('/clone-voice', protect, upload.single('audio'), cloneVoice);

export default router;
