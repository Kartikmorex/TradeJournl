import TradeForm from "@/components/trade/trade-form";

export default function AddTrade() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="add-trade-page">
      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-2">Add New Trade</h2>
        <p className="text-muted-foreground">Record a new trading position with all relevant details</p>
      </div>

      <TradeForm />
    </main>
  );
}
