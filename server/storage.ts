import { type User, type InsertUser, type Trade, type InsertTrade, type UpdateTrade, users, trades } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: { email: string; firstName: string; lastName: string; password: string }): Promise<User>;
  verifyPassword(user: User, password: string): Promise<boolean>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  createResetToken(email: string): Promise<string | null>;
  resetPassword(token: string, newPassword: string): Promise<boolean>;
  
  // Trade operations
  getTrades(userId: string): Promise<Trade[]>;
  getTrade(id: string, userId: string): Promise<Trade | undefined>;
  createTrade(trade: InsertTrade & { userId: string }): Promise<Trade>;
  updateTrade(id: string, userId: string, updates: UpdateTrade): Promise<Trade | undefined>;
  deleteTrade(id: string, userId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(userData: { email: string; firstName: string; lastName: string; password: string }): Promise<User> {
    const passwordHash = await bcrypt.hash(userData.password, 12);
    const [user] = await db
      .insert(users)
      .values({
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        passwordHash,
      })
      .returning();
    return user;
  }

  async verifyPassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async createResetToken(email: string): Promise<string | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;

    const resetToken = nanoid(32);
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

    await db
      .update(users)
      .set({ resetToken, resetTokenExpiry })
      .where(eq(users.id, user.id));

    return resetToken;
  }

  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.resetToken, token));

    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      return false;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db
      .update(users)
      .set({
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    return true;
  }

  // Trade operations
  async getTrades(userId: string): Promise<Trade[]> {
    return await db
      .select()
      .from(trades)
      .where(eq(trades.userId, userId))
      .orderBy(trades.createdAt);
  }

  async getTrade(id: string, userId: string): Promise<Trade | undefined> {
    const [trade] = await db
      .select()
      .from(trades)
      .where(eq(trades.id, id) && eq(trades.userId, userId));
    return trade || undefined;
  }

  async createTrade(tradeData: InsertTrade & { userId: string }): Promise<Trade> {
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

    const [trade] = await db
      .insert(trades)
      .values({
        ...tradeData,
        pnl,
        marginUsed,
        isActive: !tradeData.exitPrice,
      })
      .returning();

    return trade;
  }

  async updateTrade(id: string, userId: string, updates: UpdateTrade): Promise<Trade | undefined> {
    // First check if trade exists and belongs to user
    const existingTrade = await this.getTrade(id, userId);
    if (!existingTrade) return undefined;

    // Recalculate derived values if necessary
    let calculatedUpdates: any = { ...updates };
    
    if (updates.exitPrice || updates.entryPrice || updates.positionSize || updates.leverage || updates.direction) {
      const entryPrice = parseFloat(updates.entryPrice || existingTrade.entryPrice);
      const exitPrice = updates.exitPrice ? parseFloat(updates.exitPrice) : null;
      
      if (exitPrice) {
        const positionSize = parseFloat(updates.positionSize || existingTrade.positionSize);
        const leverage = parseFloat(updates.leverage || existingTrade.leverage);
        const direction = updates.direction || existingTrade.direction;
        
        const priceDiff = direction === 'long' 
          ? exitPrice - entryPrice 
          : entryPrice - exitPrice;
        
        calculatedUpdates.pnl = ((priceDiff / entryPrice) * positionSize * leverage).toFixed(2);
        calculatedUpdates.isActive = false;
      } else {
        calculatedUpdates.pnl = "0";
        calculatedUpdates.isActive = true;
      }

      // Recalculate margin used
      const positionSize = parseFloat(updates.positionSize || existingTrade.positionSize);
      const leverage = parseFloat(updates.leverage || existingTrade.leverage);
      calculatedUpdates.marginUsed = (positionSize / leverage).toFixed(2);
    }

    const [trade] = await db
      .update(trades)
      .set({ ...calculatedUpdates, updatedAt: new Date() })
      .where(eq(trades.id, id) && eq(trades.userId, userId))
      .returning();

    return trade || undefined;
  }

  async deleteTrade(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(trades)
      .where(eq(trades.id, id) && eq(trades.userId, userId));
    
    return (result.rowCount || 0) > 0;
  }
}

export const storage = new DatabaseStorage();
