// Mock data for FraudSpotter application

const vendors = [
  "Amazon",
  "Walmart",
  "Target",
  "Best Buy",
  "Apple Store",
  "Starbucks",
  "McDonald's",
  "Shell Gas",
  "Netflix",
  "Spotify",
  "Uber",
  "Airbnb",
  "Delta Airlines",
  "Marriott Hotels",
  "WholeFood",
  "Foreign Vendor XYZ",
  "Unknown Merchant",
  "Crypto Exchange",
  "International Transfer",
  "ATM Withdrawal",
];

const categories = [
  "Groceries",
  "Electronics",
  "Entertainment",
  "Travel",
  "Food & Dining",
  "Gas & Fuel",
  "Shopping",
  "Bills & Utilities",
  "Transportation",
  "Unknown",
];

const locations = [
  "New York, NY",
  "Los Angeles, CA",
  "Chicago, IL",
  "Houston, TX",
  "Miami, FL",
  "Seattle, WA",
  "Boston, MA",
  "Unknown Location",
  "Foreign Country",
  "Multiple Locations",
];

const anomalyReasons = [
  "Unusual Hour (2:43 AM)",
  "High Amount ($4,500+)",
  "Rapid Frequency (5 transactions in 10 min)",
  "Foreign Vendor",
  "Velocity Anomaly",
  "Unusual Location",
  "Duplicate Transaction",
  "Round Number Pattern",
  "Account Takeover Pattern",
  "Card Not Present Transaction",
];

export function generateMockTransactions(count = 100) {
  const transactions = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);

    const hour = Math.floor(Math.random() * 24);
    const minute = Math.floor(Math.random() * 60);
    const time = `${hour.toString().padStart(2, "0")}:${minute
      .toString()
      .padStart(2, "0")}`;

    const isSuspicious = Math.random() < 0.15;
    const amount = isSuspicious
      ? Math.random() * 5000 + 500
      : Math.random() * 300 + 5;

    const vendor =
      isSuspicious && Math.random() < 0.4
        ? vendors[vendors.length - 4]
        : vendors[Math.floor(Math.random() * (vendors.length - 4))];

    const category = categories[Math.floor(Math.random() * categories.length)];
    const location = locations[Math.floor(Math.random() * locations.length)];
    const anomalyScore = isSuspicious ? Math.random() * 40 + 60 : Math.random() * 50;

    transactions.push({
      id: `TXN-${String(i + 1).padStart(6, "0")}`,
      date: date.toISOString().split("T")[0],
      time,
      amount: parseFloat(amount.toFixed(2)),
      vendor,
      category,
      status: isSuspicious
        ? Math.random() < 0.5
          ? "suspicious"
          : "flagged"
        : "normal",
      anomalyScore: parseFloat(anomalyScore.toFixed(2)),
      reason: isSuspicious
        ? anomalyReasons[Math.floor(Math.random() * anomalyReasons.length)]
        : undefined,
      location,
    });
  }

  return transactions.sort(
    (a, b) =>
      new Date(`${b.date} ${b.time}`).getTime() -
      new Date(`${a.date} ${a.time}`).getTime(),
  );
}

export function generateMockAnomalies(transactions) {
  const anomalies = [];

  transactions.forEach((txn, index) => {
    if (txn.status !== "normal") {
      const severityMap = {
        suspicious: Math.random() < 0.5 ? "low" : "medium",
        flagged: Math.random() < 0.3 ? "medium" : "high",
      };

      anomalies.push({
        id: `ANM-${String(index + 1).padStart(6, "0")}`,
        transactionId: txn.id,
        type: txn.reason ? txn.reason.split("(")[0].trim() : "Unknown",
        severity: severityMap[txn.status],
        reason: txn.reason || "Anomaly detected",
        timestamp: `${txn.date} ${txn.time}`,
        confirmed: false,
      });
    }
  });

  return anomalies;
}

export const mockTransactions = generateMockTransactions(150);
export const mockAnomalies = generateMockAnomalies(mockTransactions);

export const dashboardStats = {
  totalTransactions: mockTransactions.length,
  flaggedAnomalies: mockAnomalies.length,
  avgTransactionAmount: parseFloat(
    (
      mockTransactions.reduce((sum, txn) => sum + txn.amount, 0) /
      mockTransactions.length
    ).toFixed(2),
  ),
  lastSyncTime: new Date().toLocaleString(),
};
