import { useQuery } from "@tanstack/react-query";
import MetricsGrid from "@/components/dashboard/metrics-grid";
import PerformanceCharts from "@/components/dashboard/performance-charts";
import RecentTrades from "@/components/dashboard/recent-trades";

export default function Dashboard() {
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/analytics"],
  });

  const { data: trades, isLoading: tradesLoading } = useQuery({
    queryKey: ["/api/trades"],
  });

  const isLoading = analyticsLoading || tradesLoading;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="dashboard">
      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-2">Trading Dashboard</h2>
        <p className="text-muted-foreground">Monitor your trading performance and analyze your strategies</p>
      </div>

      <MetricsGrid analytics={analytics} isLoading={isLoading} />
      <PerformanceCharts analytics={analytics} isLoading={isLoading} />
      <RecentTrades trades={trades?.slice(0, 5) || []} isLoading={isLoading} />
    </main>
  );
}
