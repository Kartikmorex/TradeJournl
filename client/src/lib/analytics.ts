import type { Trade } from "@shared/schema";

export interface TradingMetrics {
  totalPnl: number;
  totalTrades: number;
  winRate: number;
  avgLeverage: number;
  activeTrades: number;
  avgRisk: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  avgRR: number;
  directionPerformance: {
    long: {
      trades: number;
      wins: number;
      winRate: number;
    };
    short: {
      trades: number;
      wins: number;
      winRate: number;
    };
  };
  confidenceAnalysis: {
    avgConfidence: number;
    highConfidenceWinRate: number;
    highConfidenceTrades: number;
  };
  sessionPerformance: Record<string, {
    trades: number;
    wins: number;
    winRate: number;
  }>;
  strategyPerformance: Record<string, {
    trades: number;
    wins: number;
    winRate: number;
  }>;
}

export function calculateMetrics(trades: Trade[]): TradingMetrics {
  const closedTrades = trades.filter(trade => !trade.isActive);
  
  if (closedTrades.length === 0) {
    return {
      totalPnl: 0,
      totalTrades: 0,
      winRate: 0,
      avgLeverage: 0,
      activeTrades: trades.filter(t => t.isActive).length,
      avgRisk: 0,
      profitFactor: 0,
      avgWin: 0,
      avgLoss: 0,
      avgRR: 0,
      directionPerformance: { 
        long: { trades: 0, wins: 0, winRate: 0 }, 
        short: { trades: 0, wins: 0, winRate: 0 } 
      },
      confidenceAnalysis: { 
        avgConfidence: 0, 
        highConfidenceWinRate: 0, 
        highConfidenceTrades: 0 
      },
      sessionPerformance: {},
      strategyPerformance: {}
    };
  }

  const totalPnl = closedTrades.reduce((sum, trade) => sum + parseFloat(trade.pnl || "0"), 0);
  const winningTrades = closedTrades.filter(trade => parseFloat(trade.pnl || "0") > 0);
  const losingTrades = closedTrades.filter(trade => parseFloat(trade.pnl || "0") < 0);
  
  const winRate = (winningTrades.length / closedTrades.length) * 100;
  const avgLeverage = closedTrades.reduce((sum, trade) => sum + parseFloat(trade.leverage), 0) / closedTrades.length;
  const avgRisk = closedTrades.reduce((sum, trade) => sum + parseFloat(trade.riskPercent || "0"), 0) / closedTrades.length;
  
  const grossProfit = winningTrades.reduce((sum, trade) => sum + parseFloat(trade.pnl || "0"), 0);
  const grossLoss = Math.abs(losingTrades.reduce((sum, trade) => sum + parseFloat(trade.pnl || "0"), 0));
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? grossProfit : 0;
  
  const avgWin = winningTrades.length > 0 ? grossProfit / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
  const avgRR = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? avgWin : 0;

  // Direction performance
  const longTrades = closedTrades.filter(t => t.direction === 'long');
  const shortTrades = closedTrades.filter(t => t.direction === 'short');
  const longWins = longTrades.filter(t => parseFloat(t.pnl || "0") > 0);
  const shortWins = shortTrades.filter(t => parseFloat(t.pnl || "0") > 0);

  // Confidence analysis
  const avgConfidence = closedTrades.reduce((sum, trade) => sum + trade.confidence, 0) / closedTrades.length;
  const highConfidenceTrades = closedTrades.filter(t => t.confidence >= 4);
  const highConfidenceWins = highConfidenceTrades.filter(t => parseFloat(t.pnl || "0") > 0);
  const highConfidenceWinRate = highConfidenceTrades.length > 0 ? (highConfidenceWins.length / highConfidenceTrades.length) * 100 : 0;

  // Session performance
  const sessionStats = ['London', 'New York', 'Asia', 'Overlap'].reduce((acc, session) => {
    const sessionTrades = closedTrades.filter(t => t.session === session);
    const sessionWins = sessionTrades.filter(t => parseFloat(t.pnl || "0") > 0);
    acc[session] = {
      trades: sessionTrades.length,
      wins: sessionWins.length,
      winRate: sessionTrades.length > 0 ? (sessionWins.length / sessionTrades.length) * 100 : 0
    };
    return acc;
  }, {} as Record<string, any>);

  // Strategy performance
  const strategies = [...new Set(closedTrades.map(t => t.strategy))];
  const strategyStats = strategies.reduce((acc, strategy) => {
    const strategyTrades = closedTrades.filter(t => t.strategy === strategy);
    const strategyWins = strategyTrades.filter(t => parseFloat(t.pnl || "0") > 0);
    acc[strategy] = {
      trades: strategyTrades.length,
      wins: strategyWins.length,
      winRate: strategyTrades.length > 0 ? (strategyWins.length / strategyTrades.length) * 100 : 0
    };
    return acc;
  }, {} as Record<string, any>);

  return {
    totalPnl,
    totalTrades: closedTrades.length,
    winRate,
    avgLeverage,
    activeTrades: trades.filter(t => t.isActive).length,
    avgRisk,
    profitFactor,
    avgWin,
    avgLoss,
    avgRR,
    directionPerformance: {
      long: {
        trades: longTrades.length,
        wins: longWins.length,
        winRate: longTrades.length > 0 ? (longWins.length / longTrades.length) * 100 : 0
      },
      short: {
        trades: shortTrades.length,
        wins: shortWins.length,
        winRate: shortTrades.length > 0 ? (shortWins.length / shortTrades.length) * 100 : 0
      }
    },
    confidenceAnalysis: {
      avgConfidence,
      highConfidenceWinRate,
      highConfidenceTrades: highConfidenceTrades.length
    },
    sessionPerformance: sessionStats,
    strategyPerformance: strategyStats
  };
}
