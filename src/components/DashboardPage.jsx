import { useCallback, useEffect, useMemo, useState } from 'react';
import { Receipt, AlertTriangle, DollarSign, Clock, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import StatCard from './StatCard';
import UploadModal from './UploadModal';
import { dashboardAPI, anomaliesAPI } from '../utils/api';
import { toast } from 'sonner';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Badge } from './ui/badge';

export default function DashboardPage() {
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [trendData, setTrendData] = useState([]);
  const [categoryChartData, setCategoryChartData] = useState([]);
  const [recentAnomalies, setRecentAnomalies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

  const totalCategoryValue = useMemo(
    () => categoryChartData.reduce((sum, item) => sum + item.value, 0),
    [categoryChartData],
  );

  const categoryLegend = useMemo(
    () =>
      totalCategoryValue
        ? categoryChartData.map((item, index) => ({
            ...item,
            percent: (item.value / totalCategoryValue) * 100,
            color: COLORS[index % COLORS.length],
          }))
        : [],
    [categoryChartData, totalCategoryValue],
  );

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsResponse, trendsResponse, categoryResponse, anomaliesResponse] = await Promise.all([
        dashboardAPI.stats(),
        dashboardAPI.trends(),
        dashboardAPI.categories(),
        anomaliesAPI.list({ limit: 5 }),
      ]);

      if (statsResponse.success) {
        setStats(statsResponse.data);
      }

      if (trendsResponse.success) {
        const formatted = trendsResponse.data.map((item) => ({
          ...item,
          date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        }));
        setTrendData(formatted);
      }

      if (categoryResponse.success) {
        const raw = (categoryResponse.data || [])
          .map((item) => ({ name: item.name, value: Number(item.value || 0) }))
          .filter((item) => item.value > 0)
          .sort((a, b) => b.value - a.value);

        const totalAmount = raw.reduce((sum, item) => sum + item.value, 0);

        if (!totalAmount) {
          setCategoryChartData([]);
        } else {
          const processed = [];
          let otherBucket = 0;

          raw.forEach((item, index) => {
            const share = item.value / totalAmount;
            if (index < 5 || share >= 0.05) {
              processed.push(item);
            } else {
              otherBucket += item.value;
            }
          });

          if (otherBucket > 0) {
            processed.push({ name: 'Other', value: otherBucket });
          }

          setCategoryChartData(processed);
        }
      }

      if (anomaliesResponse.success) {
        setRecentAnomalies(anomaliesResponse.data || []);
      }
    } catch (error) {
      console.error('Failed to load dashboard data', error);
      toast.error(error.normalizedMessage || 'Unable to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleUploadComplete = useCallback(
    (result) => {
      if (result?.transactionsInserted) {
        toast.success(
          `Imported ${result.transactionsInserted} transactions with ${result.anomaliesDetected} anomalies detected`,
        );
      } else if (result?.message) {
        toast.success(result.message);
      }
      loadDashboardData();
    },
    [loadDashboardData],
  );

  const dashboardStats = useMemo(() => {
    if (!stats) {
      return {
        totalTransactions: 0,
        flaggedAnomalies: 0,
        avgTransactionAmount: 0,
        lastSyncTime: null,
      };
    }
    return stats;
  }, [stats]);

  return (
    <div className="p-6 space-y-6">
      {/* Header with Upload Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl text-foreground mb-2">Dashboard Overview</h1>
          <p className="text-slate-400">Monitor transaction activity and anomaly detection</p>
        </div>
        <Button
          onClick={() => setUploadModalOpen(true)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload Transaction File
        </Button>
      </div>

      {isLoading && (
        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardContent className="p-6 text-slate-400">Loading dashboard data...</CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Transactions"
          value={dashboardStats.totalTransactions || 0}
          icon={Receipt}
          trend={{ value: '12% vs last month', isPositive: true }}
          color="blue"
        />
        <StatCard
          title="Flagged Anomalies"
          value={dashboardStats.flaggedAnomalies || 0}
          icon={AlertTriangle}
          trend={{ value: '8% vs last month', isPositive: false }}
          color="red"
        />
        <StatCard
          title="Avg Transaction"
          value={`$${Number(dashboardStats.avgTransactionAmount || 0).toFixed(2)}`}
          icon={DollarSign}
          color="green"
        />
        <StatCard
          title="Last Sync"
          value={dashboardStats.lastSyncTime
            ? new Date(dashboardStats.lastSyncTime).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'No sync yet'}
          icon={Clock}
          color="purple"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-foreground">Transaction & Anomaly Trends</CardTitle>
          </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Legend />
                <Line type="monotone" dataKey="transactions" stroke="#3b82f6" strokeWidth={2} name="Transactions" />
                <Line type="monotone" dataKey="anomalies" stroke="#ef4444" strokeWidth={2} name="Anomalies" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-foreground">Spending by Category</CardTitle>
          </CardHeader>
              <CardContent>
                {categoryChartData.length ? (
                  <>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={115}
                          paddingAngle={3}
                          dataKey="value"
                          labelLine={false}
                        >
                          {categoryChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="var(--background)" strokeWidth={2} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [`$${Number(value).toLocaleString()}`, name]}
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-6 grid gap-3 md:grid-cols-2">
                      {categoryLegend.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="inline-flex h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-sm text-slate-200">{item.name}</span>
                          </div>
                          <div className="text-sm font-medium text-slate-100">
                            {item.percent.toFixed(0)}%
                            <span className="ml-2 text-slate-400">
                              (${item.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-slate-400 text-sm">
                    Spending data will appear after importing transactions.
                  </div>
                )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Anomalies */}
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
        <CardHeader>
          <CardTitle className="text-foreground">Recent Anomaly Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentAnomalies.map((anomaly) => {
              const transaction = anomaly.transaction;
              const severityColors = {
                low: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
                medium: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
                high: 'bg-red-500/10 text-red-400 border-red-500/20'
              };

              return (
                <div key={anomaly.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge className={severityColors[anomaly.severity]}>
                        {anomaly.severity.toUpperCase()}
                      </Badge>
                      <span className="text-slate-400 text-sm">
                        {new Date(anomaly.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-foreground">
                      {transaction?.vendor || 'Unknown Vendor'} - ${transaction?.amount?.toFixed?.(2) || '0.00'}
                    </p>
                    <p className="text-slate-400 text-sm mt-1">{anomaly.reason}</p>
                  </div>
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upload Modal */}
      <UploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        onUploadComplete={handleUploadComplete}
      />
    </div>
  );
}
