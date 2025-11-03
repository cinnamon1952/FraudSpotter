import PDFDocument from "pdfkit";
import { Parser as Json2CsvParser } from "json2csv";

const formatCurrency = (value) => `$${Number(value || 0).toFixed(2)}`;

export const generatePdfReport = ({ user, filters, stats, transactions, anomalies }) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: "A4" });
      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fontSize(20).text("FraudSpotter Anomaly Report", { align: "center" });
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor("#444").text(`Generated for: ${user.name || user.email}`);
      doc.text(`Generated at: ${new Date().toLocaleString()}`);
      doc.moveDown();

      doc.fillColor("#000").fontSize(14).text("Filters", { underline: true });
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          doc.fontSize(12).fillColor("#333").text(`${key}: ${value}`);
        }
      });
      doc.moveDown();

      doc.fillColor("#000").fontSize(14).text("Summary", { underline: true });
      const summaryEntries = [
        ["Total Transactions", stats?.totalTransactions ?? transactions.length],
        ["Total Anomalies", stats?.totalAnomalies ?? anomalies.length],
        ["High Severity", stats?.highSeverityAnomalies ?? anomalies.filter((a) => a.severity === "high").length],
        ["Medium Severity", stats?.mediumSeverityAnomalies ?? anomalies.filter((a) => a.severity === "medium").length],
        ["False Positives", stats?.falsePositives ?? anomalies.filter((a) => a.status === "false_positive").length],
      ];

      summaryEntries.forEach(([label, value]) => {
        doc.fontSize(12).fillColor("#333").text(`${label}: ${value}`);
      });
      doc.moveDown();

      if (transactions.length) {
        doc.fillColor("#000").fontSize(14).text("Transactions", { underline: true });
        doc.moveDown(0.5);

        transactions.slice(0, 50).forEach((txn) => {
          doc
            .fontSize(12)
            .fillColor("#222")
            .text(`${txn.date} ${txn.time} • ${txn.vendor} • ${formatCurrency(txn.amount)}`);
          doc
            .fontSize(11)
            .fillColor("#555")
            .text(`Category: ${txn.category} • Status: ${txn.status} • Score: ${txn.anomalyScore}`);
          if (txn.reason) {
            doc.fontSize(11).fillColor("#777").text(`Reason: ${txn.reason}`);
          }
          doc.moveDown(0.5);
        });

        if (transactions.length > 50) {
          doc.fontSize(10).fillColor("#999").text(`...${transactions.length - 50} more transactions omitted in preview`);
          doc.moveDown();
        }
      }

      if (anomalies.length) {
        doc.addPage();
        doc.fillColor("#000").fontSize(14).text("Detected Anomalies", { underline: true });
        doc.moveDown(0.5);

        anomalies.slice(0, 50).forEach((anomaly) => {
          doc
            .fontSize(12)
            .fillColor("#222")
            .text(`${anomaly.type} • Severity: ${anomaly.severity.toUpperCase()} • Status: ${anomaly.status}`);
          doc
            .fontSize(11)
            .fillColor("#555")
            .text(`Timestamp: ${new Date(anomaly.timestamp).toLocaleString()}`);
          if (anomaly.reason) {
            doc.fontSize(11).fillColor("#777").text(`Reason: ${anomaly.reason}`);
          }
          doc.moveDown(0.5);
        });

        if (anomalies.length > 50) {
          doc.fontSize(10).fillColor("#999").text(`...${anomalies.length - 50} more anomalies omitted in preview`);
        }
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });

export const generateCsvReport = ({ transactions }) => {
  const parser = new Json2CsvParser({
    fields: [
      { label: "Transaction ID", value: "id" },
      { label: "Date", value: "date" },
      { label: "Time", value: "time" },
      { label: "Vendor", value: "vendor" },
      { label: "Category", value: "category" },
      { label: "Amount", value: (row) => Number(row.amount || 0).toFixed(2) },
      { label: "Status", value: "status" },
      { label: "Review Status", value: "reviewStatus" },
      { label: "Anomaly Score", value: "anomalyScore" },
      { label: "Reason", value: "reason" },
      { label: "Location", value: "location" },
    ],
  });

  return parser.parse(transactions);
};


