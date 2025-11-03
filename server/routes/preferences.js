import express from "express";
import Preference from "../models/Preference.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

const serializePreference = (preference) => ({
  id: preference._id,
  theme: preference.theme,
  notificationSettings: preference.notificationSettings,
  updatedAt: preference.updatedAt,
});

router.get("/", async (req, res) => {
  try {
    let preference = await Preference.findOne({ user: req.user._id });
    if (!preference) {
      preference = await Preference.create({ user: req.user._id });
    }

    res.json({ success: true, data: serializePreference(preference) });
  } catch (error) {
    console.error("Error fetching preferences", error);
    res.status(500).json({ success: false, message: "Unable to fetch preferences", error: error.message });
  }
});

router.put("/", async (req, res) => {
  try {
    const { theme, notificationSettings } = req.body;

    let preference = await Preference.findOne({ user: req.user._id });
    if (!preference) {
      preference = await Preference.create({ user: req.user._id });
    }

    if (theme && ["dark", "light", "auto"].includes(theme)) {
      preference.theme = theme;
    }

    if (notificationSettings && typeof notificationSettings === "object") {
      preference.notificationSettings = {
        ...preference.notificationSettings,
        ...notificationSettings,
      };
    }

    await preference.save();

    res.json({ success: true, data: serializePreference(preference) });
  } catch (error) {
    console.error("Error updating preferences", error);
    res.status(500).json({ success: false, message: "Unable to update preferences", error: error.message });
  }
});

export default router;


