import express from "express";
import mongoose from "mongoose";
import Anomaly from "../models/Anomaly.js";
import Transaction from "../models/Transaction.js";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";
import { toAnomalyResponse, toTransactionResponse } from "../utils/transactionHelpers.js";

const router = express.Router();

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const { status, severity, limit = 200 } = req.query;
    const filters = { user: req.user._id };

    if (status && status !== "all") {
      filters.status = status;
    }

    if (severity && severity !== "all") {
      filters.severity = severity;
    }

    const numericLimit = Math.min(Number(limit) || 200, 500);

    const anomalies = await Anomaly.find(filters)
      .sort({ createdAt: -1 })
      .limit(numericLimit)
      .lean();

    const transactionIds = anomalies.map((anomaly) => anomaly.transaction);
    const transactionsMap = new Map();

    if (transactionIds.length) {
      const transactions = await Transaction.find({
        _id: { $in: transactionIds },
        user: req.user._id,
      }).lean();

      transactions.forEach((txn) => {
        transactionsMap.set(txn._id.toString(), toTransactionResponse(txn));
      });
    }

    res.json({
      success: true,
      data: anomalies.map((anomaly) => ({
        ...toAnomalyResponse(anomaly),
        transaction: transactionsMap.get(anomaly.transaction.toString()) || null,
      })),
    });
  } catch (error) {
    console.error("Error fetching anomalies", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch anomalies",
      error: error.message,
    });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid anomaly id" });
    }

    const { action } = req.body;
    if (!action || !["confirm", "dismiss"].includes(action)) {
      return res.status(400).json({ success: false, message: "Unsupported action" });
    }

    const anomaly = await Anomaly.findOne({ _id: id, user: req.user._id });
    if (!anomaly) {
      return res.status(404).json({ success: false, message: "Anomaly not found" });
    }

    const transaction = await Transaction.findOne({ _id: anomaly.transaction, user: req.user._id });

    if (action === "confirm") {
      anomaly.status = "confirmed_fraud";
      anomaly.confirmed = true;
      if (transaction) {
        transaction.reviewStatus = "confirmed_fraud";
        transaction.status = "flagged";
        await transaction.save();
      }
    }

    if (action === "dismiss") {
      anomaly.status = "false_positive";
      anomaly.confirmed = false;
      if (transaction) {
        transaction.reviewStatus = "false_positive";
        transaction.status = "normal";
        await transaction.save();
      }
    }

    await anomaly.save();

    await Notification.create({
      user: req.user._id,
      title: action === "confirm" ? "Anomaly Confirmed" : "Anomaly Dismissed",
      message: `${anomaly.type} anomaly marked as ${action === "confirm" ? "confirmed fraud" : "false positive"}.`,
      type: action === "confirm" ? "warning" : "success",
      metadata: {
        anomalyId: anomaly._id,
        transactionId: anomaly.transaction,
        status: anomaly.status,
      },
    });

    res.json({
      success: true,
      data: {
        ...toAnomalyResponse(anomaly),
        transaction: transaction ? toTransactionResponse(transaction) : null,
      },
    });
  } catch (error) {
    console.error("Error updating anomaly", error);
    res.status(500).json({
      success: false,
      message: "Unable to update anomaly",
      error: error.message,
    });
  }
});

export default router;


