import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Percent, ArrowUpDown, Activity, AlertTriangle, Calculator, ArrowUp, Scale } from "lucide-react";

interface MetricsGridProps {
  analytics: any;
  isLoading: boolean;
}

export default function MetricsGrid({ analytics, isLoading }: MetricsGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metrics = [
    {
      title: "Total P&L",
      value: `$${analytics?.totalPnl || "0.00"}`,
      subtitle: `${analytics?.totalTrades || 0} closed trades`,
      icon: DollarSign,
      valueClass: parseFloat(analytics?.totalPnl || "0") >= 0 ? "text-profit" : "text-loss",
    },
    {
      title: "Win Rate",
      value: `${analytics?.winRate || "0.0"}%`,
      subtitle: `${Math.round((parseFloat(analytics?.winRate || "0") / 100) * (analytics?.totalTrades || 0))} wins / ${analytics?.totalTrades - Math.round((parseFloat(analytics?.winRate || "0") / 100) * (analytics?.totalTrades || 0))} losses`,
      icon: Percent,
      valueClass: "text-profit",
    },
    {
      title: "Avg Leverage",
      value: `${analytics?.avgLeverage || "0.0"}x`,
      subtitle: `Across ${analytics?.totalTrades || 0} trades`,
      icon: ArrowUpDown,
      valueClass: "text-primary",
    },
    {
      title: "Active Trades",
      value: analytics?.activeTrades || "0",
      subtitle: "Open positions",
      icon: Activity,
      valueClass: "text-primary",
    },
    {
      title: "Avg Risk %",
      value: `${analytics?.avgRisk || "0.0"}%`,
      subtitle: "Per trade risk",
      icon: AlertTriangle,
      valueClass: "text-neutral",
    },
    {
      title: "Profit Factor",
      value: analytics?.profitFactor || "0.00",
      subtitle: "Gross profit / Gross loss",
      icon: Calculator,
      valueClass: parseFloat(analytics?.profitFactor || "0") >= 1 ? "text-profit" : "text-loss",
    },
    {
      title: "Avg Win",
      value: `$${analytics?.avgWin || "0.00"}`,
      subtitle: "Average winning trade",
      icon: ArrowUp,
      valueClass: "text-profit",
    },
    {
      title: "Avg R/R",
      value: analytics?.avgRR || "0.00",
      subtitle: "Risk/Reward ratio",
      icon: Scale,
      valueClass: "text-primary",
    },
  ];

  return (
    <div className="space-y-8 mb-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="primary-metrics">
        {metrics.slice(0, 4).map((metric) => (
          <Card key={metric.title} className="bg-card border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-muted-foreground">{metric.title}</h3>
                <metric.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className={`text-2xl font-bold ${metric.valueClass}`} data-testid={`metric-${metric.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}>
                {metric.value}
              </div>
              <div className="text-sm text-muted-foreground">{metric.subtitle}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="secondary-metrics">
        {metrics.slice(4).map((metric) => (
          <Card key={metric.title} className="bg-card border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-muted-foreground">{metric.title}</h3>
                <metric.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className={`text-2xl font-bold ${metric.valueClass}`} data-testid={`metric-${metric.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}>
                {metric.value}
              </div>
              <div className="text-sm text-muted-foreground">{metric.subtitle}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
