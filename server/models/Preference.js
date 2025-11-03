import mongoose from "mongoose";

const preferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    theme: {
      type: String,
      enum: ["dark", "light", "auto"],
      default: "dark",
    },
    notificationSettings: {
      emailAlerts: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      weeklyReports: { type: Boolean, default: false },
      highSeverityOnly: { type: Boolean, default: true },
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  },
);

const Preference = mongoose.model("Preference", preferenceSchema);

export default Preference;


