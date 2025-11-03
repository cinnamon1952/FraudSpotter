import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { anomaliesAPI, dashboardAPI } from '../utils/api';
import { toast } from 'sonner';

export default function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState([]);
  const [timelineData, setTimelineData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAnomalies = useCallback(async () => {
    setIsLoading(true);
    try {
      const [anomalyResponse, trendResponse] = await Promise.all([
        anomaliesAPI.list({ limit: 200 }),
        dashboardAPI.trends(),
      ]);

      if (anomalyResponse.success) {
        setAnomalies(anomalyResponse.data || []);
      }

      if (trendResponse.success) {
        const formatted = trendResponse.data.map((item) => ({
          ...item,
          date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          avgAmount: 0,
        }));
        setTimelineData(formatted);
      }
    } catch (error) {
      console.error('Failed to load anomalies', error);
      toast.error(error.normalizedMessage || 'Unable to load anomalies');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnomalies();
  }, [loadAnomalies]);

  const handleConfirm = async (id) => {
    try {
      const response = await anomaliesAPI.update(id, { action: 'confirm' });
      if (response.success) {
        setAnomalies((current) =>
          current.map((item) => (item.id === id ? response.data : item)),
        );
        toast.success('Anomaly marked as confirmed fraud');
      }
    } catch (error) {
      toast.error(error.normalizedMessage || 'Unable to update anomaly');
    }
  };

  const handleDismiss = async (id) => {
    try {
      const response = await anomaliesAPI.update(id, { action: 'dismiss' });
      if (response.success) {
        setAnomalies((current) =>
          current.map((item) => (item.id === id ? response.data : item)),
        );
        toast.success('Anomaly marked as false positive');
      }
    } catch (error) {
      toast.error(error.normalizedMessage || 'Unable to update anomaly');
    }
  };

  const typeChartData = useMemo(() => {
    const counts = anomalies.reduce((acc, anomaly) => {
      const key = anomaly.type || 'Unknown';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [anomalies]);

  const severityStats = useMemo(() => ({
    high: anomalies.filter((a) => a.severity === 'high').length,
    medium: anomalies.filter((a) => a.severity === 'medium').length,
    low: anomalies.filter((a) => a.severity === 'low').length,
  }), [anomalies]);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl text-foreground mb-2">Anomaly Insights</h1>
        <p className="text-slate-400">Detailed analysis of detected transaction anomalies</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">High Severity</p>
                <h3 className="text-3xl text-foreground">{severityStats.high}</h3>
              </div>
              <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Medium Severity</p>
                <h3 className="text-3xl text-foreground">{severityStats.medium}</h3>
              </div>
              <div className="w-12 h-12 bg-orange-500/10 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm mb-1">Low Severity</p>
                <h3 className="text-3xl text-foreground">{severityStats.low}</h3>
              </div>
              <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardHeader>
            <CardTitle className="text-foreground">Transaction Timeline with Anomaly Spikes</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Legend />
                <Line type="monotone" dataKey="transactions" stroke="#3b82f6" strokeWidth={2} name="Total Transactions" />
                <Line type="monotone" dataKey="anomalies" stroke="#ef4444" strokeWidth={2} name="Anomalies" dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
          <CardHeader>
            <CardTitle className="text-foreground">Anomalies by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={typeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" angle={-45} textAnchor="end" height={100} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Bar dataKey="count" fill="#8b5cf6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Anomaly List */}
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
        <CardHeader>
          <CardTitle className="text-foreground">Suspicious Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {isLoading && (
              <div className="text-slate-400 text-sm">Loading anomalies...</div>
            )}
            {!isLoading && anomalies.length === 0 && (
              <div className="text-slate-400 text-sm">No anomalies detected.</div>
            )}
            {anomalies.slice(0, 30).map((anomaly) => {
              const transaction = anomaly.transaction;
              const isConfirmed = anomaly.status === 'confirmed_fraud';
              const isDismissed = anomaly.status === 'false_positive';

              const severityColors = {
                low: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
                medium: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
                high: 'bg-red-500/10 text-red-400 border-red-500/20'
              };

              return (
                <div
                  key={anomaly.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isConfirmed
                      ? 'bg-red-900/20 border-red-500/30'
                      : isDismissed
                      ? 'bg-slate-800/30 border-slate-700/50 opacity-50'
                      : 'bg-slate-800/50 border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={severityColors[anomaly.severity]}>
                          {anomaly.severity.toUpperCase()}
                        </Badge>
                        <span className="text-slate-400 text-sm">
                          {new Date(anomaly.timestamp).toLocaleString()}
                        </span>
                        {isConfirmed && (
                          <Badge className="bg-red-500/10 text-red-400 border-red-500/20">
                            CONFIRMED FRAUD
                          </Badge>
                        )}
                        {isDismissed && (
                          <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                            FALSE POSITIVE
                          </Badge>
                        )}
                      </div>
                      <div className="mb-2">
                        <span className="text-foreground">{transaction?.vendor}</span>
                        <span className="text-slate-400 mx-2">•</span>
                        <span className="text-foreground">${transaction?.amount?.toFixed?.(2) || '0.00'}</span>
                        <span className="text-slate-400 mx-2">•</span>
                        <span className="text-slate-400">{transaction?.category}</span>
                      </div>
                      <p className="text-slate-400 text-sm mb-2">{anomaly.reason}</p>
                      <p className="text-slate-500 text-sm">Transaction ID: {anomaly.transactionId}</p>
                    </div>
                    {!isConfirmed && !isDismissed && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                          onClick={() => handleConfirm(anomaly.id)}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Confirm Fraud
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-500/30 text-green-400 hover:bg-green-500/10"
                          onClick={() => handleDismiss(anomaly.id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          False Positive
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
