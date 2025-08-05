import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit, Trash2, Search, Download } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Trade } from "@shared/schema";

interface TradeTableProps {
  trades: Trade[];
  isLoading: boolean;
}

export default function TradeTable({ trades, isLoading }: TradeTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDirection, setFilterDirection] = useState("all");
  const [filterStrategy, setFilterStrategy] = useState("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const deleteTradeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/trades/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trades"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      toast({
        title: "Trade deleted",
        description: "The trade has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete trade. Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredTrades = trades.filter((trade) => {
    const matchesSearch = trade.symbol.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDirection = filterDirection === "all" || trade.direction === filterDirection;
    const matchesStrategy = filterStrategy === "all" || trade.strategy === filterStrategy;
    return matchesSearch && matchesDirection && matchesStrategy;
  });

  const strategies = [...new Set(trades.map(trade => trade.strategy))];

  const renderStars = (confidence: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span
        key={i}
        className={`text-xs ${i < confidence ? "text-yellow-400" : "text-muted-foreground"}`}
      >
        ★
      </span>
    ));
  };

  const exportToCSV = () => {
    const headers = ["Symbol", "Direction", "Entry Price", "Exit Price", "Leverage", "P&L", "Strategy", "Confidence", "Entry Time"];
    const csvContent = [
      headers.join(","),
      ...filteredTrades.map(trade => [
        trade.symbol,
        trade.direction,
        trade.entryPrice,
        trade.exitPrice || "",
        trade.leverage,
        trade.pnl || "",
        trade.strategy,
        trade.confidence,
        trade.entryTime.toISOString()
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trades.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-32" />
            </div>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="trade-table">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>All Trades</CardTitle>
            <p className="text-sm text-muted-foreground">Complete trading history with filtering options</p>
          </div>
          <Button onClick={exportToCSV} variant="outline" data-testid="button-export">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by symbol..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>
          <Select value={filterDirection} onValueChange={setFilterDirection}>
            <SelectTrigger className="w-full sm:w-40" data-testid="select-filter-direction">
              <SelectValue placeholder="Direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Directions</SelectItem>
              <SelectItem value="long">Long</SelectItem>
              <SelectItem value="short">Short</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStrategy} onValueChange={setFilterStrategy}>
            <SelectTrigger className="w-full sm:w-40" data-testid="select-filter-strategy">
              <SelectValue placeholder="Strategy" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Strategies</SelectItem>
              {strategies.map((strategy) => (
                <SelectItem key={strategy} value={strategy}>{strategy}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {filteredTrades.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground mb-4">
              {searchTerm || filterDirection !== "all" || filterStrategy !== "all" 
                ? "No trades match your current filters" 
                : "No trades recorded yet"
              }
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Symbol</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Direction</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Entry</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Exit</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Leverage</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">P&L</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Strategy</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Confidence</th>
                  <th className="text-left py-3 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-right py-3 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTrades.map((trade) => (
                  <tr key={trade.id} className="hover:bg-muted/50 transition-colors" data-testid={`trade-row-${trade.id}`}>
                    <td className="py-3 font-medium" data-testid={`trade-symbol-${trade.id}`}>{trade.symbol}</td>
                    <td className="py-3">
                      <Badge 
                        variant={trade.direction === 'long' ? 'default' : 'destructive'}
                        className={trade.direction === 'long' ? 'bg-profit text-white' : 'bg-loss text-white'}
                        data-testid={`trade-direction-${trade.id}`}
                      >
                        {trade.direction === 'long' ? 'Long' : 'Short'}
                      </Badge>
                    </td>
                    <td className="py-3 text-muted-foreground" data-testid={`trade-entry-${trade.id}`}>{trade.entryPrice}</td>
                    <td className="py-3 text-muted-foreground" data-testid={`trade-exit-${trade.id}`}>{trade.exitPrice || '-'}</td>
                    <td className="py-3 font-medium" data-testid={`trade-leverage-${trade.id}`}>{trade.leverage}x</td>
                    <td className="py-3">
                      <span 
                        className={`font-semibold ${parseFloat(trade.pnl || "0") >= 0 ? "text-profit" : "text-loss"}`}
                        data-testid={`trade-pnl-${trade.id}`}
                      >
                        {parseFloat(trade.pnl || "0") >= 0 ? '+' : ''}${trade.pnl}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground" data-testid={`trade-strategy-${trade.id}`}>{trade.strategy}</td>
                    <td className="py-3">
                      <div className="flex items-center" data-testid={`trade-confidence-${trade.id}`}>
                        {renderStars(trade.confidence)}
                      </div>
                    </td>
                    <td className="py-3">
                      <Badge variant={trade.isActive ? "default" : "secondary"} data-testid={`trade-status-${trade.id}`}>
                        {trade.isActive ? "Active" : "Closed"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary hover:text-primary"
                          data-testid={`button-edit-${trade.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteTradeMutation.mutate(trade.id)}
                          disabled={deleteTradeMutation.isPending}
                          data-testid={`button-delete-${trade.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredTrades.length > 0 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-muted-foreground" data-testid="trades-count">
              Showing {filteredTrades.length} of {trades.length} trades
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
