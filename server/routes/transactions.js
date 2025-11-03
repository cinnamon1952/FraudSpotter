import express from "express";
import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import Anomaly from "../models/Anomaly.js";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";
import { toTransactionResponse } from "../utils/transactionHelpers.js";

const router = express.Router();

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const { status, reviewStatus, search, limit = 200, sort = "desc" } = req.query;
    const filters = { user: req.user._id };

    if (status && status !== "all") {
      filters.status = status;
    }

    if (reviewStatus && reviewStatus !== "all") {
      filters.reviewStatus = reviewStatus;
    }

    if (search) {
      const regex = new RegExp(search, "i");
      filters.$or = [{ vendor: regex }, { category: regex }, { reason: regex }];
    }

    const numericLimit = Math.min(Number(limit) || 200, 1000);

    const transactions = await Transaction.find(filters)
      .sort({ transactionDate: sort === "asc" ? 1 : -1, createdAt: sort === "asc" ? 1 : -1 })
      .limit(numericLimit)
      .lean();

    const countsPromise = Transaction.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const reviewCountsPromise = Transaction.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: "$reviewStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    const [statusCounts, reviewCounts] = await Promise.all([countsPromise, reviewCountsPromise]);

    res.json({
      success: true,
      data: transactions.map(toTransactionResponse),
      meta: {
        statusCounts: statusCounts.reduce((acc, item) => ({ ...acc, [item._id || "unknown"]: item.count }), {}),
        reviewCounts: reviewCounts.reduce((acc, item) => ({ ...acc, [item._id || "unreviewed"]: item.count }), {}),
      },
    });
  } catch (error) {
    console.error("Error fetching transactions", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch transactions",
      error: error.message,
    });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid transaction id" });
    }

    const updateFields = {};
    const { status, reviewStatus, reason } = req.body;

    if (status && ["normal", "suspicious", "flagged"].includes(status)) {
      updateFields.status = status;
    }

    if (reviewStatus && ["unreviewed", "confirmed_fraud", "false_positive"].includes(reviewStatus)) {
      updateFields.reviewStatus = reviewStatus;
    }

    if (reason !== undefined) {
      updateFields.reason = reason;
    }

    if (!Object.keys(updateFields).length) {
      return res.status(400).json({ success: false, message: "No valid fields to update" });
    }

    updateFields.updatedAt = new Date();

    const transaction = await Transaction.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: updateFields },
      { new: true },
    );

    if (!transaction) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    const anomaly = await Anomaly.findOne({ transaction: transaction._id, user: req.user._id });

    if (anomaly) {
      if (updateFields.reviewStatus === "false_positive") {
        anomaly.status = "false_positive";
        anomaly.confirmed = false;
      }

      if (updateFields.reviewStatus === "confirmed_fraud") {
        anomaly.status = "confirmed_fraud";
        anomaly.confirmed = true;
      }

      if (updateFields.status) {
        if (!anomaly.metadata || !(anomaly.metadata instanceof Map)) {
          anomaly.metadata = new Map();
        }

        anomaly.metadata.set("transactionStatus", updateFields.status);
      }

      await anomaly.save();
    }

    await Notification.create({
      user: req.user._id,
      title: "Transaction Updated",
      message: `Transaction ${transaction.vendor} for $${transaction.amount.toFixed(2)} updated.`,
      type: updateFields.reviewStatus === "false_positive" ? "success" : "info",
      metadata: {
        transactionId: transaction._id,
        status: transaction.status,
        reviewStatus: transaction.reviewStatus,
      },
    });

    res.json({
      success: true,
      data: toTransactionResponse(transaction),
    });
  } catch (error) {
    console.error("Error updating transaction", error);
    res.status(500).json({
      success: false,
      message: "Unable to update transaction",
      error: error.message,
    });
  }
});

export default router;


