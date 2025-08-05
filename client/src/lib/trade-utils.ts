import type { Trade } from "@shared/schema";

export function calculatePnL(
  entryPrice: number,
  exitPrice: number,
  positionSize: number,
  leverage: number,
  direction: 'long' | 'short'
): number {
  const priceDiff = direction === 'long' 
    ? exitPrice - entryPrice 
    : entryPrice - exitPrice;
  
  return (priceDiff / entryPrice) * positionSize * leverage;
}

export function calculateMarginUsed(positionSize: number, leverage: number): number {
  return positionSize / leverage;
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPercentage(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return `${num.toFixed(1)}%`;
}

export function getTradeStatusColor(pnl: string | number): string {
  const num = typeof pnl === 'string' ? parseFloat(pnl) : pnl;
  return num >= 0 ? 'text-profit' : 'text-loss';
}

export function exportTradesToCSV(trades: Trade[]): void {
  const headers = [
    'Symbol',
    'Direction',
    'Entry Price',
    'Exit Price',
    'Leverage',
    'Position Size',
    'P&L',
    'Strategy',
    'Confidence',
    'Session',
    'Entry Time',
    'Exit Time',
    'Risk %',
    'Stop Loss',
    'Take Profit',
    'Pre-trade Notes',
    'Emotion Before',
    'Emotion After'
  ];

  const csvContent = [
    headers.join(','),
    ...trades.map(trade => [
      trade.symbol,
      trade.direction,
      trade.entryPrice,
      trade.exitPrice || '',
      trade.leverage,
      trade.positionSize,
      trade.pnl || '',
      trade.strategy,
      trade.confidence,
      trade.session,
      new Date(trade.entryTime).toISOString(),
      trade.exitTime ? new Date(trade.exitTime).toISOString() : '',
      trade.riskPercent || '',
      trade.stopLoss || '',
      trade.takeProfit || '',
      `"${trade.preTradeNotes || ''}"`,
      trade.emotionBefore || '',
      trade.emotionAfter || ''
    ].join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `trades_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
