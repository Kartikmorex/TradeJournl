import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const trades = pgTable("trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  symbol: text("symbol").notNull(),
  direction: text("direction").notNull(), // 'long' | 'short'
  entryPrice: decimal("entry_price", { precision: 20, scale: 8 }).notNull(),
  exitPrice: decimal("exit_price", { precision: 20, scale: 8 }),
  entryTime: timestamp("entry_time").notNull(),
  exitTime: timestamp("exit_time"),
  leverage: decimal("leverage", { precision: 10, scale: 2 }).notNull(),
  positionSize: decimal("position_size", { precision: 20, scale: 2 }).notNull(),
  stopLoss: decimal("stop_loss", { precision: 20, scale: 8 }),
  takeProfit: decimal("take_profit", { precision: 20, scale: 8 }),
  accountBalance: decimal("account_balance", { precision: 20, scale: 2 }),
  riskPercent: decimal("risk_percent", { precision: 5, scale: 2 }),
  strategy: text("strategy").notNull(),
  confidence: integer("confidence").notNull(), // 1-5 scale
  marketCondition: text("market_condition"),
  session: text("session").notNull(), // 'London' | 'New York' | 'Asia' | 'Overlap'
  preTradeNotes: text("pre_trade_notes"),
  postTradeNotes: text("post_trade_notes"),
  emotionBefore: text("emotion_before"),
  emotionAfter: text("emotion_after"),
  screenshots: jsonb("screenshots"), // Array of screenshot URLs/paths
  pnl: decimal("pnl", { precision: 20, scale: 2 }),
  marginUsed: decimal("margin_used", { precision: 20, scale: 2 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertTradeSchema = createInsertSchema(trades).omit({
  id: true,
  userId: true,
  pnl: true,
  marginUsed: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTradeSchema = insertTradeSchema.partial();

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Trade = typeof trades.$inferSelect;
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type UpdateTrade = z.infer<typeof updateTradeSchema>;
