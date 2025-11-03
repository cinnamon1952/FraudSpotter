import { parse } from "csv-parse/sync";
import XLSX from "xlsx";

const normalizeHeader = (header = "") => header.toString().trim().toLowerCase();

const headerMap = {
  date: ["date", "transaction date", "txn_date"],
  time: ["time", "transaction time", "txn_time"],
  amount: ["amount", "transaction amount", "value"],
  vendor: ["vendor", "merchant", "description", "payee"],
  category: ["category", "type"],
  location: ["location", "city", "state", "country"],
  status: ["status"],
  reason: ["reason", "notes"],
};

const findField = (row) => {
  const normalizedRow = {};

  Object.entries(row).forEach(([key, value]) => {
    normalizedRow[normalizeHeader(key)] = value;
  });

  const result = {};
  Object.entries(headerMap).forEach(([field, candidates]) => {
    for (const candidate of candidates) {
      if (normalizedRow[candidate] !== undefined) {
        result[field] = normalizedRow[candidate];
        break;
      }
    }
  });

  return result;
};

const parseDateValue = (dateValue, timeValue) => {
  if (!dateValue) {
    return { transactionDate: new Date(), time: timeValue || null };
  }

  const dateString = dateValue.toString().trim();
  let isoString = dateString;

  // Handle Excel serial dates (numbers)
  if (!Number.isNaN(Number(dateString)) && dateString !== "") {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const ms = Number(dateString) * 24 * 60 * 60 * 1000;
    const dateFromSerial = new Date(excelEpoch.getTime() + ms);
    return { transactionDate: dateFromSerial, time: timeValue || null };
  }

  if (/^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(dateString)) {
    const [part1, part2, part3] = dateString.split(/[\/\-]/);
    const monthFirst = Number(part1) <= 12 && Number(part2) <= 31;
    const isoDate = monthFirst
      ? `${part3}-${part1.padStart(2, "0")}-${part2.padStart(2, "0")}`
      : `${part3}-${part2.padStart(2, "0")}-${part1.padStart(2, "0")}`;
    isoString = isoDate;
  }

  const parsedDate = new Date(isoString);
  if (Number.isNaN(parsedDate.getTime())) {
    return { transactionDate: new Date(), time: timeValue || null };
  }

  return { transactionDate: parsedDate, time: timeValue || null };
};

const calculateAnomalyInsights = ({
  amount,
  location,
  time,
  providedStatus,
  providedReason,
}) => {
  const amt = Number(amount) || 0;
  const normalizedLocation = (location || "").toLowerCase();
  const normalizedTime = (time || "").toString();

  const base = {
    status: "normal",
    anomalyScore: Math.round(Math.random() * 40),
    reason: providedReason,
    type: providedReason ? providedReason.split("(")[0].trim() : "",
    severity: "low",
    createAnomaly: false,
  };

  if (providedStatus && ["flagged", "suspicious"].includes(providedStatus)) {
    return {
      status: providedStatus,
      anomalyScore: providedStatus === "flagged" ? 85 : 65,
      reason: providedReason || "Manually flagged upload",
      type: providedReason || "Manual Flag",
      severity: providedStatus === "flagged" ? "high" : "medium",
      createAnomaly: true,
    };
  }

  if (amt >= 5000) {
    return {
      status: "flagged",
      anomalyScore: Math.min(99, Math.round(70 + amt / 100)),
      reason: "High Amount Transaction",
      type: "High Amount",
      severity: "high",
      createAnomaly: true,
    };
  }

  if (normalizedLocation.includes("foreign") || normalizedLocation.includes("international")) {
    return {
      status: "flagged",
      anomalyScore: 78,
      reason: "Foreign Vendor Activity",
      type: "Foreign Vendor",
      severity: "high",
      createAnomaly: true,
    };
  }

  if (normalizedTime) {
    const hour = Number(normalizedTime.split(":")[0]);
    if (!Number.isNaN(hour) && (hour < 5 || hour > 22) && amt > 200) {
      return {
        status: "suspicious",
        anomalyScore: 68,
        reason: "Unusual time of transaction",
        type: "Unusual Time",
        severity: "medium",
        createAnomaly: true,
      };
    }
  }

  if (amt >= 1500) {
    return {
      status: "suspicious",
      anomalyScore: 60,
      reason: "Large transaction detected",
      type: "Large Transaction",
      severity: "medium",
      createAnomaly: true,
    };
  }

  return base;
};

const ensureTimeValue = (timeValue) => {
  if (!timeValue) return null;
  const trimmed = timeValue.toString().trim();
  if (!trimmed) return null;
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = Number(ampmMatch[1]);
    const minutes = ampmMatch[2];
    const seconds = ampmMatch[3] || "00";
    const period = ampmMatch[4].toUpperCase();
    if (period === "PM" && hours !== 12) {
      hours += 12;
    }
    if (period === "AM" && hours === 12) {
      hours = 0;
    }
    return `${hours.toString().padStart(2, "0")}:${minutes}:${seconds}`;
  }
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const [h, m, s] = trimmed.split(":");
    return `${h.padStart(2, "0")}:${m.padStart(2, "0")}${s ? `:${s.padStart(2, "0")}` : ""}`;
  }

  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric)) {
    const totalMinutes = Math.floor(numeric * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
  }

  return trimmed;
};

const normaliseRowValues = (row) => {
  const fields = findField(row);
  const amountValue = parseFloat((fields.amount || row.amount || row.Amount || 0).toString().replace(/[^0-9.-]/g, ""));

  const { transactionDate, time } = parseDateValue(
    fields.date || row.date || row.Date,
    ensureTimeValue(fields.time || row.time || row.Time),
  );

  const location = fields.location || row.location || row.Location || "Unknown";
  const category = fields.category || row.category || row.Category || "Unknown";
  const vendor = (fields.vendor || row.vendor || row.Vendor || "Unknown Vendor").toString();
  const providedStatus = (fields.status || row.status || row.Status || "").toString().toLowerCase();
  const providedReason = fields.reason || row.reason || row.Reason;

  const anomalyInsights = calculateAnomalyInsights({
    amount: amountValue,
    location,
    time,
    providedStatus,
    providedReason,
  });

  return {
    raw: row,
    normalized: {
      transactionDate,
      time,
      amount: amountValue,
      vendor,
      category,
      location,
      status: anomalyInsights.status,
      reviewStatus: "unreviewed",
      anomalyScore: anomalyInsights.anomalyScore,
      reason: anomalyInsights.reason,
      anomalyType: anomalyInsights.type,
      severity: anomalyInsights.severity,
      createAnomaly: anomalyInsights.createAnomaly,
    },
  };
};

const parseCsvBuffer = (buffer) => {
  const content = buffer.toString();
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
};

const parseXlsxBuffer = (buffer) => {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
};

export const parseTransactionFile = (buffer, mimeType, originalName) => {
  const extension = (originalName || "").split(".").pop().toLowerCase();

  if (mimeType === "text/csv" || extension === "csv") {
    return parseCsvBuffer(buffer).map(normaliseRowValues);
  }

  if (["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(mimeType) || ["xlsx", "xls"].includes(extension)) {
    return parseXlsxBuffer(buffer).map(normaliseRowValues);
  }

  throw new Error("Unsupported file format. Please upload a CSV or Excel file.");
};

export const buildTransactionDocuments = (entries, { userId, fileUploadId }) =>
  entries.map(({ normalized, raw }, index) => ({
    user: userId,
    transactionDate: normalized.transactionDate,
    time: normalized.time,
    amount: normalized.amount,
    vendor: normalized.vendor,
    category: normalized.category,
    status: normalized.status,
    reviewStatus: normalized.reviewStatus,
    anomalyScore: normalized.anomalyScore,
    reason: normalized.reason,
    location: normalized.location,
    source: "upload",
    uploadedFile: fileUploadId,
    metadata: {
      rowNumber: index + 1,
      raw,
      anomalyType: normalized.anomalyType,
      severity: normalized.severity,
    },
  }));

export const buildAnomalyDocuments = (transactions, entries, { userId }) => {
  const anomalies = [];

  transactions.forEach((transactionDoc, index) => {
    const entry = entries[index];
    if (!entry?.normalized?.createAnomaly) {
      return;
    }

    anomalies.push({
      user: userId,
      transaction: transactionDoc._id,
      type: entry.normalized.anomalyType || "Detected Anomaly",
      severity: entry.normalized.severity || "medium",
      reason: entry.normalized.reason || "Anomaly detected",
      timestamp: new Date(
        entry.normalized.transactionDate.getTime(),
      ),
      status: "open",
      confirmed: false,
      metadata: {
        anomalyScore: entry.normalized.anomalyScore,
      },
    });
  });

  return anomalies;
};

export const toTransactionResponse = (transactionDoc) => {
  const date = new Date(transactionDoc.transactionDate);
  const isoDate = date.toISOString();
  const dateString = isoDate.split("T")[0];
  const time = transactionDoc.time || isoDate.split("T")[1].slice(0, 5);

  return {
    id: transactionDoc._id?.toString(),
    externalId: transactionDoc.externalId,
    date: dateString,
    time,
    amount: transactionDoc.amount,
    vendor: transactionDoc.vendor,
    category: transactionDoc.category,
    status: transactionDoc.status,
    reviewStatus: transactionDoc.reviewStatus,
    anomalyScore: transactionDoc.anomalyScore,
    reason: transactionDoc.reason,
    location: transactionDoc.location,
    source: transactionDoc.source,
    createdAt: transactionDoc.createdAt,
    updatedAt: transactionDoc.updatedAt,
  };
};

export const toAnomalyResponse = (anomalyDoc) => ({
  id: anomalyDoc._id?.toString(),
  transactionId: anomalyDoc.transaction?.toString(),
  type: anomalyDoc.type,
  severity: anomalyDoc.severity,
  reason: anomalyDoc.reason,
  timestamp: anomalyDoc.timestamp,
  status: anomalyDoc.status,
  confirmed: anomalyDoc.status === "confirmed_fraud",
  createdAt: anomalyDoc.createdAt,
  updatedAt: anomalyDoc.updatedAt,
});


