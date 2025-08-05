import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTradeSchema, updateTradeSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Mock user for demo - in real app would use authentication
  const DEMO_USER_ID = "demo-user";

  // Get all trades
  app.get("/api/trades", async (req, res) => {
    try {
      const trades = await storage.getTrades(DEMO_USER_ID);
      res.json(trades);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trades" });
    }
  });

  // Get single trade
  app.get("/api/trades/:id", async (req, res) => {
    try {
      const trade = await storage.getTrade(req.params.id, DEMO_USER_ID);
      if (!trade) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.json(trade);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trade" });
    }
  });

  // Create trade
  app.post("/api/trades", async (req, res) => {
    try {
      const validatedData = insertTradeSchema.parse(req.body);
      const trade = await storage.createTrade({ ...validatedData, userId: DEMO_USER_ID });
      res.status(201).json(trade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create trade" });
    }
  });

  // Update trade
  app.patch("/api/trades/:id", async (req, res) => {
    try {
      const validatedData = updateTradeSchema.parse(req.body);
      const trade = await storage.updateTrade(req.params.id, DEMO_USER_ID, validatedData);
      if (!trade) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.json(trade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update trade" });
    }
  });

  // Delete trade
  app.delete("/api/trades/:id", async (req, res) => {
    try {
      const success = await storage.deleteTrade(req.params.id, DEMO_USER_ID);
      if (!success) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete trade" });
    }
  });

  // Get analytics/metrics
  app.get("/api/analytics", async (req, res) => {
    try {
      const trades = await storage.getTrades(DEMO_USER_ID);
      const closedTrades = trades.filter(trade => !trade.isActive);
      
      if (closedTrades.length === 0) {
        return res.json({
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
          directionPerformance: { long: { trades: 0, wins: 0, winRate: 0 }, short: { trades: 0, wins: 0, winRate: 0 } },
          confidenceAnalysis: { avgConfidence: 0, highConfidenceWinRate: 0, highConfidenceTrades: 0 },
          sessionPerformance: {},
          strategyPerformance: {}
        });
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

      res.json({
        totalPnl: totalPnl.toFixed(2),
        totalTrades: closedTrades.length,
        winRate: winRate.toFixed(1),
        avgLeverage: avgLeverage.toFixed(1),
        activeTrades: trades.filter(t => t.isActive).length,
        avgRisk: avgRisk.toFixed(1),
        profitFactor: profitFactor.toFixed(2),
        avgWin: avgWin.toFixed(2),
        avgLoss: avgLoss.toFixed(2),
        avgRR: avgRR.toFixed(2),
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
          avgConfidence: avgConfidence.toFixed(1),
          highConfidenceWinRate: highConfidenceWinRate.toFixed(1),
          highConfidenceTrades: highConfidenceTrades.length
        },
        sessionPerformance: sessionStats,
        strategyPerformance: strategyStats
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
