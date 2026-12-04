import './configs/instrument.mjs'
import "dotenv/config";
import express, { Request, Response } from 'express';
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import clerkWebhooks from "./controllers/clerk.js";
import * as Sentry from "@sentry/node";
import userRouter from './routes/userRoutes.js';
import projectRouter from './routes/projectRoutes.js';
import voiceAgentRouter from './routes/voiceAgentRoutes.js';
<<<<<<< HEAD
import adminRouter from './routes/adminRoutes.js';
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

const app = express();

// Middleware
app.use(cors());
app.post('/api/clerk', express.raw({ type: 'application/json' }), clerkWebhooks);
app.use(express.json());
app.use(clerkMiddleware());

<<<<<<< HEAD
const PORT = Number(process.env.PORT) || 5000;
=======
const PORT = process.env.PORT;
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

app.get('/', (req: Request, res: Response) => {
    res.send('Server is Live!');
});

app.use('/api/user', userRouter);
app.use('/api/project', projectRouter);
app.use('/api/voice-agent', voiceAgentRouter);
<<<<<<< HEAD
app.use('/api/admin', adminRouter);
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f

app.get("/debug-sentry", function mainHandler(req, res) {
    throw new Error("My first Sentry error!");
});

// The error handler must be registered before any other error middleware and after all controllers
Sentry.setupExpressErrorHandler(app);


app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});