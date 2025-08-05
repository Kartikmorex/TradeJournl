import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Trade } from "@shared/schema";

interface RecentTradesProps {
  trades: Trade[];
  isLoading: boolean;
}

export default function RecentTrades({ trades, isLoading }: RecentTradesProps) {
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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="recent-trades">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recent Trades</CardTitle>
            <p className="text-sm text-muted-foreground">Your latest trading activity</p>
          </div>
          <Link href="/add-trade">
            <Button data-testid="button-add-trade">
              <Plus className="mr-2 h-4 w-4" />
              Add New Trade
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {trades.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground mb-4">No trades recorded yet</div>
            <Link href="/add-trade">
              <Button data-testid="button-add-first-trade">Add Your First Trade</Button>
            </Link>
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
                  <th className="text-right py-3 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {trades.map((trade) => (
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

        {trades.length > 0 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-muted-foreground" data-testid="trades-count">
              Showing {trades.length} recent trades
            </div>
            <Link href="/history">
              <Button variant="outline" size="sm" data-testid="button-view-all">
                View All Trades
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
