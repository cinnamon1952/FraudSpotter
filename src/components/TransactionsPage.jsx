import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Download, Filter, ChevronDown, ChevronUp, Upload, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import UploadModal from './UploadModal';
import { transactionsAPI, reportsAPI } from '../utils/api';
import { toast } from 'sonner';

export default function TransactionsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({ statusCounts: {}, reviewCounts: {} });
  const [isLoading, setIsLoading] = useState(true);

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await transactionsAPI.list();
      if (response.success) {
        setTransactions(response.data || []);
        setMeta(response.meta || { statusCounts: {}, reviewCounts: {} });
      }
    } catch (error) {
      console.error('Failed to load transactions', error);
      toast.error(error.normalizedMessage || 'Unable to load transactions');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const filteredTransactions = useMemo(() => {
    const byStatus = statusFilter === 'all'
      ? transactions
      : transactions.filter((t) => t.status === statusFilter);

    const bySearch = byStatus.filter((t) => {
      const query = searchQuery.trim().toLowerCase();
      if (!query) return true;
      return (
        t.vendor?.toLowerCase().includes(query) ||
        t.id?.toLowerCase().includes(query) ||
        t.category?.toLowerCase().includes(query)
      );
    });

    const sorted = [...bySearch].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(`${b.date} ${b.time}`).getTime() - new Date(`${a.date} ${a.time}`).getTime();
      } else if (sortField === 'amount') {
        comparison = Number(b.amount) - Number(a.amount);
      } else if (sortField === 'vendor') {
        comparison = (a.vendor || '').localeCompare(b.vendor || '');
      }
      return sortDirection === 'asc' ? -comparison : comparison;
    });

    return sorted;
  }, [statusFilter, transactions, searchQuery, sortField, sortDirection]);

  const updateTransaction = async (transactionId, payload) => {
    try {
      const response = await transactionsAPI.update(transactionId, payload);
      if (response.success) {
        setTransactions((current) =>
          current.map((item) => (item.id === transactionId ? response.data : item)),
        );
        toast.success('Transaction updated');
      }
    } catch (error) {
      console.error('Failed to update transaction', error);
      toast.error(error.normalizedMessage || 'Unable to update transaction');
    }
  };

  const handleMarkFalsePositive = (transaction) => {
    updateTransaction(transaction.id, { reviewStatus: 'false_positive', status: 'normal' });
  };

  const handleMarkFraud = (transaction) => {
    updateTransaction(transaction.id, { reviewStatus: 'confirmed_fraud', status: 'flagged' });
  };

  const handleResetReview = (transaction) => {
    updateTransaction(transaction.id, { reviewStatus: 'unreviewed' });
  };

  const handleExport = async (format) => {
    if (!filteredTransactions.length) {
      toast.error('No transactions available to export');
      return;
    }

    const sortedByDate = [...filteredTransactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    const payload = {
      format,
      dateRange: 'custom',
      startDate: sortedByDate[0].date,
      endDate: sortedByDate[sortedByDate.length - 1].date,
      anomalyType: 'all',
    };

    try {
      const response = await reportsAPI.generate(payload);
      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'text/csv',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `FraudSpotter_Transactions_${payload.startDate}_to_${payload.endDate}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredTransactions.length} transactions as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export failed', error);
      toast.error(error.normalizedMessage || 'Failed to export transactions');
    }
  };

  const statusColors = {
    normal: 'bg-green-500/10 text-green-400 border-green-500/20',
    suspicious: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    flagged: 'bg-red-500/10 text-red-400 border-red-500/20'
  };

  const reviewStatusColors = {
    unreviewed: 'bg-slate-700/40 text-slate-200 border-slate-600',
    confirmed_fraud: 'bg-red-500/10 text-red-400 border-red-500/30',
    false_positive: 'bg-green-500/10 text-green-400 border-green-500/30'
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl text-foreground mb-2">Transactions</h1>
          <p className="text-slate-400">View and manage all financial transactions</p>
        </div>
        <div className="flex items-center gap-4">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => setUploadModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload New Data
                </Button>
              </TooltipTrigger>
              <TooltipContent className="bg-slate-800 border-slate-700 text-slate-200">
                <p>Upload a CSV or Excel file to add your own transaction data</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            variant="outline"
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
            onClick={() => handleExport('csv')}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
            onClick={() => handleExport('pdf')}
          >
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>
  
      <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
        <CardContent className="p-6 space-y-4">
          {isLoading && (
            <div className="text-slate-400 text-sm">Loading transactions...</div>
          )}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by ID, vendor, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700 text-slate-200">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700 text-slate-200">
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="suspicious">Suspicious</SelectItem>
                <SelectItem value="flagged">Flagged</SelectItem>
              </SelectContent>
            </Select>
          </div>
        
          <div className="rounded-lg border border-slate-800 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800 hover:bg-slate-800/50">
                  <TableHead className="text-slate-300">Transaction ID</TableHead>
                  <TableHead 
                    className="text-slate-300 cursor-pointer hover:text-foreground"
                    onClick={() => handleSort('date')}
                  >
                    <div className="flex items-center gap-1">
                      Date/Time
                      <SortIcon field="date" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="text-slate-300 cursor-pointer hover:text-foreground"
                    onClick={() => handleSort('amount')}
                  >
                    <div className="flex items-center gap-1">
                      Amount
                      <SortIcon field="amount" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="text-slate-300 cursor-pointer hover:text-foreground"
                    onClick={() => handleSort('vendor')}
                  >
                    <div className="flex items-center gap-1">
                      Vendor
                      <SortIcon field="vendor" />
                    </div>
                  </TableHead>
                  <TableHead className="text-slate-300">Category</TableHead>
                  <TableHead className="text-slate-300">Status</TableHead>
                  <TableHead className="text-slate-300">Review</TableHead>
                  <TableHead className="text-slate-300">Anomaly Score</TableHead>
                  <TableHead className="text-slate-300">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.slice(0, 50).map((transaction) => (
                  <TableRow key={transaction.id} className="border-slate-800 hover:bg-slate-800/30">
                    <TableCell className="text-slate-400">{transaction.id}</TableCell>
                    <TableCell className="text-slate-300">
                      {transaction.date} {transaction.time}
                    </TableCell>
                    <TableCell className="text-foreground">${transaction.amount.toFixed(2)}</TableCell>
                    <TableCell className="text-slate-300">{transaction.vendor}</TableCell>
                    <TableCell className="text-slate-400">{transaction.category}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[transaction.status]}>
                        {transaction.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={reviewStatusColors[transaction.reviewStatus] || reviewStatusColors.unreviewed}>
                        {transaction.reviewStatus?.replace('_', ' ') || 'unreviewed'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={transaction.anomalyScore > 60 ? 'text-red-400' : 'text-slate-400'}>
                        {transaction.anomalyScore.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-green-500/30 text-green-400 hover:bg-green-500/10"
                          onClick={() => handleMarkFalsePositive(transaction)}
                          disabled={transaction.reviewStatus === 'false_positive'}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          False Positive
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                          onClick={() => handleMarkFraud(transaction)}
                          disabled={transaction.reviewStatus === 'confirmed_fraud'}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Confirm Fraud
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-slate-400 hover:text-foreground"
                          onClick={() => handleResetReview(transaction)}
                          disabled={transaction.reviewStatus === 'unreviewed'}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 text-center text-slate-400 text-sm">
            Showing {Math.min(50, filteredTransactions.length)} of {filteredTransactions.length} transactions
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
              `Imported ${result.transactionsInserted} transactions with ${result.anomaliesDetected} anomalies detected`,
            );
          }
          loadTransactions();
        }}
      />
    </div>
  );
}
