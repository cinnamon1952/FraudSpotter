import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Download, Calendar, Filter, Loader2, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Badge } from './ui/badge';
import UploadModal from './UploadModal';
import { dashboardAPI, anomaliesAPI, uploadsAPI, reportsAPI } from '../utils/api';
import { toast } from 'sonner';

export default function ReportsPage() {
  const [format, setFormat] = useState('pdf');
  const [dateRange, setDateRange] = useState('30days');
  const [anomalyType, setAnomalyType] = useState('all');
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [stats, setStats] = useState({
    totalTransactions: 0,
    totalAnomalies: 0,
    highSeverity: 0,
    mediumSeverity: 0,
  });
  const [recentUploads, setRecentUploads] = useState([]);

  const loadStats = useCallback(async () => {
    try {
      const [statsResponse, anomaliesResponse, uploadsResponse] = await Promise.all([
        dashboardAPI.stats(),
        anomaliesAPI.list({ limit: 500 }),
        uploadsAPI.list(),
      ]);

      if (statsResponse.success) {
        const data = statsResponse.data || {};
        setStats((prev) => ({
          ...prev,
          totalTransactions: data.totalTransactions || 0,
        }));
      }

      if (anomaliesResponse.success) {
        const items = anomaliesResponse.data || [];
        setStats((prev) => ({
          ...prev,
          totalAnomalies: items.length,
          highSeverity: items.filter((a) => a.severity === 'high').length,
          mediumSeverity: items.filter((a) => a.severity === 'medium').length,
        }));
      }

      if (uploadsResponse.success) {
        setRecentUploads(uploadsResponse.data || []);
      }
    } catch (error) {
      console.error('Failed to load report data', error);
      toast.error(error.normalizedMessage || 'Unable to load report data');
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      const response = await reportsAPI.generate({
        format,
        dateRange,
        anomalyType,
      });

      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'text/csv',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `FraudSpotter_Report_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Report generated successfully');
    } catch (error) {
      console.error('Report generation failed', error);
      toast.error(error.normalizedMessage || 'Unable to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const reportItems = useMemo(
    () => recentUploads.filter((item) => item.type === 'pdf' || item.type === 'csv'),
    [recentUploads],
  );

  const handleDownloadUpload = async (upload) => {
    try {
      const response = await uploadsAPI.download(upload._id || upload.id);
      const contentType = upload.type === 'pdf' ? 'application/pdf' : 'text/csv';
      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = upload.originalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error.normalizedMessage || 'Unable to download file');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl text-foreground mb-2">Report Generation</h1>
          <p className="text-slate-400">Generate and download comprehensive fraud detection reports</p>
        </div>
        <Button
          onClick={() => setUploadModalOpen(true)}
          variant="outline"
          className="border-slate-700 text-slate-300 hover:bg-slate-800"
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload Data for Report
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Configuration */}
        <div className="lg:col-span-2">
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
              <CardTitle className="text-foreground">Configure Report</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-slate-200 mb-2 block">Report Format</Label>
                  <Select value={format} onValueChange={(value) => setFormat(value)}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                      <SelectItem value="pdf">PDF Document</SelectItem>
                      <SelectItem value="csv">CSV Spreadsheet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-slate-200 mb-2 block">Date Range</Label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-200">
                      <Calendar className="w-4 h-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                      <SelectItem value="7days">Last 7 Days</SelectItem>
                      <SelectItem value="30days">Last 30 Days</SelectItem>
                      <SelectItem value="90days">Last 90 Days</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-slate-200 mb-2 block">Anomaly Type</Label>
                  <Select value={anomalyType} onValueChange={setAnomalyType}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-200">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                      <SelectItem value="all">All Anomalies</SelectItem>
                      <SelectItem value="high">High Severity Only</SelectItem>
                      <SelectItem value="medium">Medium Severity Only</SelectItem>
                      <SelectItem value="confirmed">Confirmed Fraud</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-slate-200 mb-2 block">Include</Label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-slate-300 text-sm">
                      <input type="checkbox" defaultChecked className="rounded border-slate-600" />
                      Transaction Details
                    </label>
                    <label className="flex items-center gap-2 text-slate-300 text-sm">
                      <input type="checkbox" defaultChecked className="rounded border-slate-600" />
                      Anomaly Analysis
                    </label>
                    <label className="flex items-center gap-2 text-slate-300 text-sm">
                      <input type="checkbox" className="rounded border-slate-600" />
                      Charts & Graphs
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-700 pt-6">
                <div className="bg-slate-800/50 rounded-lg p-4 mb-4">
                  <h4 className="text-foreground mb-3">Report Preview</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">Total Records:</span>
                      <span className="text-foreground ml-2">{stats.totalTransactions}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Anomalies:</span>
                      <span className="text-foreground ml-2">{stats.totalAnomalies}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">High Severity:</span>
                      <span className="text-red-400 ml-2">{stats.highSeverity}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Medium Severity:</span>
                      <span className="text-orange-400 ml-2">{stats.mediumSeverity}</span>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleGenerateReport}
                  disabled={isGenerating}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4 mr-2" />
                      Generate Report
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Stats */}
        <div className="space-y-6">
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-foreground">Reports Generated</h3>
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-4xl text-foreground mb-2">24</div>
              <p className="text-slate-400 text-sm">This month</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-foreground">Total Records</h3>
                <Download className="w-5 h-5 text-purple-400" />
              </div>
              <div className="text-4xl text-foreground mb-2">12.5K</div>
              <p className="text-slate-400 text-sm">Exported this month</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Reports */}
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
        <CardHeader>
          <CardTitle className="text-foreground">Recent Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {reportItems.length === 0 && (
              <div className="text-slate-400 text-sm">No reports or uploads yet.</div>
            )}
            {reportItems.map((report) => (
              <div
                key={report._id || report.id}
                className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="flex-1">
                      <h4 className="text-foreground mb-1">{report.originalName || 'Uploaded document'}</h4>
                      <div className="flex items-center gap-3 text-sm text-slate-400">
                        <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <Badge variant="outline" className="border-slate-600 text-slate-400">
                          {report.type}
                        </Badge>
                        <span>•</span>
                        <span>{(report.size / 1024).toFixed(1)} KB</span>
                        {report.processedTransactionCount ? (
                          <>
                            <span>•</span>
                            <span>{report.processedTransactionCount} transactions</span>
                          </>
                        ) : null}
                      </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  onClick={() => handleDownloadUpload(report)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Upload Modal */}
      <UploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        onUploadComplete={(result) => {
          if (result?.transactionsInserted) {
            toast.success(
              `Imported ${result.transactionsInserted} transactions with ${result.anomaliesDetected} anomalies`,
            );
          } else if (result?.message) {
            toast.success(result.message);
          }
          loadStats();
        }}
      />
    </div>
  );
}
