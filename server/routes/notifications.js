import express from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const numericLimit = Math.min(Number(limit) || 20, 100);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(numericLimit)
        .lean(),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ]);

    res.json({ success: true, data: notifications, meta: { unreadCount } });
  } catch (error) {
    console.error("Error fetching notifications", error);
    res.status(500).json({ success: false, message: "Unable to fetch notifications", error: error.message });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification id" });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { read: true } },
      { new: true },
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    console.error("Error updating notification", error);
    res.status(500).json({ success: false, message: "Unable to update notification", error: error.message });
  }
});

router.patch("/mark-all", async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error marking notifications", error);
    res.status(500).json({ success: false, message: "Unable to mark notifications", error: error.message });
  }
});

export default router;


