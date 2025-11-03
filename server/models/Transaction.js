import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    externalId: {
      type: String,
      index: true,
    },
    transactionDate: {
      type: Date,
      required: true,
      index: true,
    },
    time: {
      type: String,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
    },
    vendor: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: "Unknown",
    },
    status: {
      type: String,
      enum: ["normal", "suspicious", "flagged"],
      default: "normal",
      index: true,
    },
    reviewStatus: {
      type: String,
      enum: ["unreviewed", "confirmed_fraud", "false_positive"],
      default: "unreviewed",
      index: true,
    },
    anomalyScore: {
      type: Number,
      default: 0,
    },
    reason: {
      type: String,
    },
    location: {
      type: String,
      default: "Unknown",
    },
    source: {
      type: String,
      enum: ["upload", "manual", "system"],
      default: "upload",
    },
    uploadedFile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FileUpload",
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

transactionSchema.index({ user: 1, transactionDate: -1, amount: -1 });

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;


