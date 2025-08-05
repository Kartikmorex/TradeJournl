import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getSession, requireAuth, optionalAuth } from "./auth";
import { 
  insertTradeSchema, 
  updateTradeSchema, 
  signUpSchema, 
  signInSchema, 
  resetPasswordSchema,
  newPasswordSchema 
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import { nanoid } from "nanoid";

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(getSession());

  // Configure multer for image uploads
  const storage_config = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
      const uniqueName = `${nanoid()}_${Date.now()}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    }
  });

  const upload = multer({
    storage: storage_config,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    }
  });

  // Serve static files from uploads directory (with authentication check)
  app.use('/uploads', requireAuth);
  app.use('/uploads', express.static('uploads'));

  // Authentication routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const validatedData = signUpSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      const user = await storage.createUser(validatedData);
      
      // Create session
      req.session.userId = user.id;
      
      // Return user without password
      const { passwordHash, resetToken, resetTokenExpiry, ...userWithoutPassword } = user;
      res.status(201).json({ user: userWithoutPassword });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Signup error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post("/api/auth/signin", async (req, res) => {
    try {
      const validatedData = signInSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const isValidPassword = await storage.verifyPassword(user, validatedData.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Create session
      req.session.userId = user.id;
      
      // Return user without password
      const { passwordHash, resetToken, resetTokenExpiry, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Signin error:", error);
      res.status(500).json({ message: "Failed to sign in" });
    }
  });

  app.post("/api/auth/signout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to sign out" });
      }
      res.json({ message: "Signed out successfully" });
    });
  });

  app.get("/api/auth/user", requireAuth, (req, res) => {
    const { passwordHash, resetToken, resetTokenExpiry, ...userWithoutPassword } = req.user!;
    res.json(userWithoutPassword);
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const validatedData = resetPasswordSchema.parse(req.body);
      
      const token = await storage.createResetToken(validatedData.email);
      if (!token) {
        // Don't reveal if email exists or not
        return res.json({ message: "If an account with that email exists, we've sent a password reset link." });
      }

      // In a real app, you would send an email with the reset link
      // For demo purposes, we'll just return the token
      res.json({ 
        message: "Password reset link sent to your email",
        // In production, remove this line:
        resetToken: token 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Failed to process password reset" });
    }
  });

  app.post("/api/auth/new-password", async (req, res) => {
    try {
      const validatedData = newPasswordSchema.parse(req.body);
      
      const success = await storage.resetPassword(validatedData.token, validatedData.password);
      if (!success) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("New password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Trade routes (require authentication)
  app.get("/api/trades", requireAuth, async (req, res) => {
    try {
      const trades = await storage.getTrades(req.user!.id);
      res.json(trades);
    } catch (error) {
      console.error("Get trades error:", error);
      res.status(500).json({ message: "Failed to fetch trades" });
    }
  });

  // Get single trade
  app.get("/api/trades/:id", requireAuth, async (req, res) => {
    try {
      const trade = await storage.getTrade(req.params.id, req.user!.id);
      if (!trade) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.json(trade);
    } catch (error) {
      console.error("Get trade error:", error);
      res.status(500).json({ message: "Failed to fetch trade" });
    }
  });

  // Create trade with optional image upload
  app.post("/api/trades", requireAuth, upload.array('tradeImages', 5), async (req, res) => {
    try {
      const validatedData = insertTradeSchema.parse(req.body);
      
      // Handle uploaded images
      const tradeImages = (req.files as Express.Multer.File[])?.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: `/uploads/${file.filename}`,
        size: file.size,
        uploadedAt: new Date().toISOString()
      })) || [];

      const trade = await storage.createTrade({ 
        ...validatedData, 
        userId: req.user!.id,
        tradeImages: tradeImages.length > 0 ? tradeImages : null
      });
      
      res.status(201).json(trade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade data", errors: error.errors });
      }
      console.error("Create trade error:", error);
      res.status(500).json({ message: "Failed to create trade" });
    }
  });

  // Update trade with optional image upload
  app.patch("/api/trades/:id", requireAuth, upload.array('tradeImages', 5), async (req, res) => {
    try {
      const validatedData = updateTradeSchema.parse(req.body);
      
      // Handle uploaded images
      const newImages = (req.files as Express.Multer.File[])?.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: `/uploads/${file.filename}`,
        size: file.size,
        uploadedAt: new Date().toISOString()
      })) || [];

      // If new images are uploaded, add them to existing images
      if (newImages.length > 0) {
        const existingTrade = await storage.getTrade(req.params.id, req.user!.id);
        const existingImages = (existingTrade?.tradeImages as any[]) || [];
        validatedData.tradeImages = [...existingImages, ...newImages];
      }

      const trade = await storage.updateTrade(req.params.id, req.user!.id, validatedData);
      if (!trade) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.json(trade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid trade data", errors: error.errors });
      }
      console.error("Update trade error:", error);
      res.status(500).json({ message: "Failed to update trade" });
    }
  });

  // Delete trade
  app.delete("/api/trades/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteTrade(req.params.id, req.user!.id);
      if (!success) {
        return res.status(404).json({ message: "Trade not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Delete trade error:", error);
      res.status(500).json({ message: "Failed to delete trade" });
    }
  });

  // Get analytics/metrics
  app.get("/api/analytics", requireAuth, async (req, res) => {
    try {
      const trades = await storage.getTrades(req.user!.id);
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
      console.error("Analytics error:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
