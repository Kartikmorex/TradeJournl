import { type User, type InsertUser, type Trade, type InsertTrade, type UpdateTrade } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Trade operations
  getTrades(userId: string): Promise<Trade[]>;
  getTrade(id: string, userId: string): Promise<Trade | undefined>;
  createTrade(trade: InsertTrade & { userId: string }): Promise<Trade>;
  updateTrade(id: string, userId: string, updates: UpdateTrade): Promise<Trade | undefined>;
  deleteTrade(id: string, userId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private trades: Map<string, Trade>;

  constructor() {
    this.users = new Map();
    this.trades = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getTrades(userId: string): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .filter(trade => trade.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getTrade(id: string, userId: string): Promise<Trade | undefined> {
    const trade = this.trades.get(id);
    return trade && trade.userId === userId ? trade : undefined;
  }

  async createTrade(tradeData: InsertTrade & { userId: string }): Promise<Trade> {
    const id = randomUUID();
    const now = new Date();
    
    // Calculate PnL if exit price is provided
    let pnl = "0";
    if (tradeData.exitPrice) {
      const entryPrice = parseFloat(tradeData.entryPrice);
      const exitPrice = parseFloat(tradeData.exitPrice);
      const positionSize = parseFloat(tradeData.positionSize);
      const leverage = parseFloat(tradeData.leverage);
      
      const priceDiff = tradeData.direction === 'long' 
        ? exitPrice - entryPrice 
        : entryPrice - exitPrice;
      
      pnl = ((priceDiff / entryPrice) * positionSize * leverage).toFixed(2);
    }

    // Calculate margin used
    const marginUsed = (parseFloat(tradeData.positionSize) / parseFloat(tradeData.leverage)).toFixed(2);

    const trade: Trade = {
      ...tradeData,
      id,
      pnl,
      marginUsed,
      isActive: !tradeData.exitPrice,
      createdAt: now,
      updatedAt: now,
    };

    this.trades.set(id, trade);
    return trade;
  }

  async updateTrade(id: string, userId: string, updates: UpdateTrade): Promise<Trade | undefined> {
    const existingTrade = this.trades.get(id);
    if (!existingTrade || existingTrade.userId !== userId) {
      return undefined;
    }

    const updatedTrade = { ...existingTrade, ...updates, updatedAt: new Date() };

    // Recalculate PnL if prices changed
    if (updates.exitPrice || updates.entryPrice || updates.positionSize || updates.leverage || updates.direction) {
      const entryPrice = parseFloat(updatedTrade.entryPrice);
      const exitPrice = updatedTrade.exitPrice ? parseFloat(updatedTrade.exitPrice) : null;
      
      if (exitPrice) {
        const positionSize = parseFloat(updatedTrade.positionSize);
        const leverage = parseFloat(updatedTrade.leverage);
        
        const priceDiff = updatedTrade.direction === 'long' 
          ? exitPrice - entryPrice 
          : entryPrice - exitPrice;
        
        updatedTrade.pnl = ((priceDiff / entryPrice) * positionSize * leverage).toFixed(2);
        updatedTrade.isActive = false;
      } else {
        updatedTrade.pnl = "0";
        updatedTrade.isActive = true;
      }

      // Recalculate margin used
      updatedTrade.marginUsed = (parseFloat(updatedTrade.positionSize) / parseFloat(updatedTrade.leverage)).toFixed(2);
    }

    this.trades.set(id, updatedTrade);
    return updatedTrade;
  }

  async deleteTrade(id: string, userId: string): Promise<boolean> {
    const trade = this.trades.get(id);
    if (!trade || trade.userId !== userId) {
      return false;
    }
    return this.trades.delete(id);
  }
}

export const storage = new MemStorage();
