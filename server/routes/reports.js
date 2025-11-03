import express from "express";
import Transaction from "../models/Transaction.js";
import Anomaly from "../models/Anomaly.js";
import { protect } from "../middleware/auth.js";
import { toTransactionResponse, toAnomalyResponse } from "../utils/transactionHelpers.js";
import { generatePdfReport, generateCsvReport } from "../utils/reportGenerator.js";

const router = express.Router();

router.use(protect);

const calculateDateRange = ({ dateRange, startDate, endDate }) => {
  const end = endDate ? new Date(endDate) : new Date();
  let start = startDate ? new Date(startDate) : new Date();

  switch (dateRange) {
    case "7days":
      start = new Date();
      start.setDate(start.getDate() - 6);
      break;
    case "30days":
      start = new Date();
      start.setDate(start.getDate() - 29);
      break;
    case "90days":
      start = new Date();
      start.setDate(start.getDate() - 89);
      break;
    case "custom":
    default:
      // keep provided range
      break;
  }

  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

router.post("/generate", async (req, res) => {
  try {
    const { format = "pdf", dateRange = "30days", startDate, endDate, anomalyType = "all" } = req.body;

    if (!["pdf", "csv"].includes(format)) {
      return res.status(400).json({ success: false, message: "Unsupported format" });
    }

    const { start, end } = calculateDateRange({ dateRange, startDate, endDate });

    const transactionMatch = {
      user: req.user._id,
      transactionDate: { $gte: start, $lte: end },
    };

    const transactions = await Transaction.find(transactionMatch)
      .sort({ transactionDate: 1 })
      .lean();

    const transactionResponses = transactions.map(toTransactionResponse);

    let anomalyMatch = { user: req.user._id, timestamp: { $gte: start, $lte: end } };

    if (anomalyType === "high") {
      anomalyMatch = { ...anomalyMatch, severity: "high" };
    } else if (anomalyType === "medium") {
      anomalyMatch = { ...anomalyMatch, severity: "medium" };
    } else if (anomalyType === "confirmed") {
      anomalyMatch = { ...anomalyMatch, status: "confirmed_fraud" };
    }

    const anomalies = await Anomaly.find(anomalyMatch).sort({ timestamp: 1 }).lean();
    const anomalyResponses = anomalies.map(toAnomalyResponse);

    const stats = {
      totalTransactions: transactionResponses.length,
      totalAnomalies: anomalyResponses.length,
      highSeverityAnomalies: anomalyResponses.filter((a) => a.severity === "high").length,
      mediumSeverityAnomalies: anomalyResponses.filter((a) => a.severity === "medium").length,
      falsePositives: anomalyResponses.filter((a) => a.status === "false_positive").length,
    };

    const filters = {
      dateRange,
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
      anomalyType,
    };

    if (format === "pdf") {
      const pdfBuffer = await generatePdfReport({
        user: req.user,
        filters,
        stats,
        transactions: transactionResponses,
        anomalies: anomalyResponses,
      });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="FraudSpotter_Report_${filters.startDate}_to_${filters.endDate}.pdf"`,
      );

      return res.send(pdfBuffer);
    }

    const csv = generateCsvReport({ transactions: transactionResponses });
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="FraudSpotter_Transactions_${filters.startDate}_to_${filters.endDate}.csv"`,
    );
    return res.send(csv);
  } catch (error) {
    console.error("Report generation error", error);
    res.status(500).json({ success: false, message: "Unable to generate report", error: error.message });
  }
});

export default router;


