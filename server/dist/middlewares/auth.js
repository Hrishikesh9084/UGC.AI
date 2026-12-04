import * as Sentry from "@sentry/node";
export const protect = async (req, res, next) => {
    try {
        const { userId } = req.auth();
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        next();
    }
    catch (error) {
        Sentry.captureException(error);
        res.status(401).json({ message: error.code || error.message || "Unauthorized" });
    }
};
<<<<<<< HEAD
export const isAdminUserId = (userId) => (process.env.ADMIN_USER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId);
export const requireAdmin = (req, res, next) => {
    const userId = req.auth().userId;
    if (!userId)
        return res.status(401).json({ message: "Unauthorized" });
    if (!isAdminUserId(userId))
        return res.status(403).json({ message: "Admin access required" });
    next();
};
=======
>>>>>>> 676b9d9844e87dedbeee9dc44816ee47ebf8958f
