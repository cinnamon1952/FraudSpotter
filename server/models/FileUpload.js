import mongoose from "mongoose";

const fileUploadSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["csv", "pdf", "xlsx", "xls"],
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    storedFileName: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing",
    },
    processedTransactionCount: {
      type: Number,
      default: 0,
    },
    rawData: {
      type: Buffer,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 1000 * 60 * 60 * 24),
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

fileUploadSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const FileUpload = mongoose.model("FileUpload", fileUploadSchema);

export default FileUpload;


