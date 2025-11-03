import express from "express";
import Transaction from "../models/Transaction.js";
import Anomaly from "../models/Anomaly.js";
import FileUpload from "../models/FileUpload.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/stats", async (req, res) => {
  try {
    const userMatch = { user: req.user._id };

    const [totalTransactions, flaggedTransactions, avgAmount, latestUpload] = await Promise.all([
      Transaction.countDocuments(userMatch),
      Transaction.countDocuments({ ...userMatch, status: { $ne: "normal" } }),
      Transaction.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: null,
            average: { $avg: "$amount" },
          },
        },
      ]),
      FileUpload.findOne({ user: req.user._id, status: "completed" })
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        totalTransactions,
        flaggedAnomalies: flaggedTransactions,
        avgTransactionAmount: avgAmount?.[0]?.average || 0,
        lastSyncTime: latestUpload?.updatedAt || null,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error", error);
    res.status(500).json({ success: false, message: "Unable to fetch stats", error: error.message });
  }
});

router.get("/trends", async (req, res) => {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 6);

    const match = {
      user: req.user._id,
      transactionDate: {
        $gte: new Date(startDate.toISOString().split("T")[0]),
        $lte: new Date(endDate.toISOString().split("T")[0] + "T23:59:59.999Z"),
      },
    };

    const data = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" },
          },
          transactions: { $sum: 1 },
          anomalies: {
            $sum: {
              $cond: [{ $ne: ["$status", "normal"] }, 1, 0],
            },
          },
          totalAmount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const trends = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      const key = current.toISOString().split("T")[0];
      const entry = data.find((item) => item._id === key);
      trends.push({
        date: key,
        transactions: entry?.transactions || 0,
        anomalies: entry?.anomalies || 0,
        totalAmount: entry?.totalAmount || 0,
      });
      current.setDate(current.getDate() + 1);
    }

    res.json({ success: true, data: trends });
  } catch (error) {
    console.error("Dashboard trends error", error);
    res.status(500).json({ success: false, message: "Unable to fetch trends", error: error.message });
  }
});

router.get("/categories", async (req, res) => {
  try {
    const categories = await Transaction.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: "$category",
          totalAmount: { $sum: "$amount" },
        },
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      success: true,
      data: categories.map((category) => ({
        name: category._id || "Unknown",
        value: category.totalAmount,
      })),
    });
  } catch (error) {
    console.error("Dashboard categories error", error);
    res.status(500).json({ success: false, message: "Unable to fetch categories", error: error.message });
  }
});

export default router;


