import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import FileUpload from "../models/FileUpload.js";
import Transaction from "../models/Transaction.js";
import Anomaly from "../models/Anomaly.js";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";
import {
  parseTransactionFile,
  buildTransactionDocuments,
  buildAnomalyDocuments,
  toTransactionResponse,
} from "../utils/transactionHelpers.js";

const router = express.Router();

const uploadsRoot = path.join(process.cwd(), "server", "uploads");

if (!fs.existsSync(uploadsRoot)) {
  fs.mkdirSync(uploadsRoot, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsRoot);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".dat";
    cb(null, `${uuidv4()}${ext}`);
  },
});

const allowedMimeTypes = new Set([
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/pdf",
]);

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowedMimeTypes.has(file.mimetype) || [".csv", ".xlsx", ".xls", ".pdf"].includes(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file type. Allowed: CSV, Excel, PDF."));
    }
  },
});

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const uploads = await FileUpload.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("-rawData")
      .lean();

    res.json({ success: true, data: uploads });
  } catch (error) {
    console.error("Error listing uploads", error);
    res.status(500).json({ success: false, message: "Unable to list uploads", error: error.message });
  }
});

router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "File is required" });
  }

  const extension = path.extname(req.file.originalname).replace(".", "").toLowerCase();

    const fileRecord = await FileUpload.create({
    user: req.user._id,
    type: extension,
    originalName: req.file.originalname,
    storedFileName: req.file.filename,
    size: req.file.size,
    status: "processing",
  });

  try {
    const filePath = path.join(uploadsRoot, req.file.filename);
    const buffer = await fs.promises.readFile(filePath);

    if (buffer?.length) {
      fileRecord.rawData = buffer;
    }

    if (extension === "pdf") {
      fileRecord.status = "completed";
      await fileRecord.save();

      await Notification.create({
        user: req.user._id,
        title: "Document Uploaded",
        message: `PDF ${req.file.originalname} uploaded successfully`,
        type: "info",
        metadata: {
          fileUploadId: fileRecord._id,
          fileName: req.file.originalname,
        },
      });

      return res.json({
        success: true,
        message: "PDF uploaded successfully",
        file: fileRecord,
        transactionsInserted: 0,
        anomaliesDetected: 0,
      });
    }

    const parsedEntries = parseTransactionFile(buffer, req.file.mimetype, req.file.originalname);

    if (!parsedEntries.length) {
      fileRecord.status = "failed";
      await fileRecord.save();
      return res.status(400).json({ success: false, message: "No transactions found in uploaded file" });
    }

    const transactionDocs = buildTransactionDocuments(parsedEntries, {
      userId: req.user._id,
      fileUploadId: fileRecord._id,
    });

    const insertedTransactions = await Transaction.insertMany(transactionDocs, { ordered: false });

    const anomalyDocs = buildAnomalyDocuments(insertedTransactions, parsedEntries, {
      userId: req.user._id,
    });

    if (anomalyDocs.length) {
      await Anomaly.insertMany(anomalyDocs, { ordered: false });
    }

    fileRecord.status = "completed";
    fileRecord.processedTransactionCount = insertedTransactions.length;
    await fileRecord.save();

    await Notification.create({
      user: req.user._id,
      title: "Transactions Imported",
      message: `${insertedTransactions.length} transactions imported from ${req.file.originalname}`,
      type: anomalyDocs.length ? "warning" : "success",
      metadata: {
        fileUploadId: fileRecord._id,
        transactionsImported: insertedTransactions.length,
        anomaliesDetected: anomalyDocs.length,
      },
    });

    const plainFileRecord = fileRecord.toObject ? fileRecord.toObject() : fileRecord;
    delete plainFileRecord.rawData;

    res.json({
      success: true,
      message: "Transactions uploaded successfully",
      file: plainFileRecord,
      transactionsInserted: insertedTransactions.length,
      anomaliesDetected: anomalyDocs.length,
      preview: insertedTransactions.slice(0, 20).map(toTransactionResponse),
    });
  } catch (error) {
    console.error("Upload processing error", error);
    fileRecord.status = "failed";
    fileRecord.metadata = {
      ...(fileRecord.metadata || {}),
      error: error.message,
    };
    await fileRecord.save();

    res.status(500).json({ success: false, message: "Failed to process upload", error: error.message });
  }
});

router.get("/:id/download", async (req, res) => {
  try {
    const fileUpload = await FileUpload.findOne({ _id: req.params.id, user: req.user._id });
    if (!fileUpload) {
      return res.status(404).json({ success: false, message: "File not found" });
    }

    const filePath = path.join(uploadsRoot, fileUpload.storedFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File no longer available" });
    }

    res.download(filePath, fileUpload.originalName);
  } catch (error) {
    console.error("Download error", error);
    res.status(500).json({ success: false, message: "Unable to download file", error: error.message });
  }
});

export default router;


