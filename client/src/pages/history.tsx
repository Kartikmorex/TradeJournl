import { useQuery } from "@tanstack/react-query";
import TradeTable from "@/components/trade/trade-table";

export default function History() {
  const { data: trades, isLoading } = useQuery({
    queryKey: ["/api/trades"],
  });

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="history-page">
      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-2">Trade History</h2>
        <p className="text-muted-foreground">Complete record of all your trading activities</p>
      </div>

      <TradeTable trades={trades || []} isLoading={isLoading} />
    </main>
  );
}
