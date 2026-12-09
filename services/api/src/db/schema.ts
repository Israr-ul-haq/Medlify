import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import type { Hospital } from "../modules/hospitals/hospital.schema.ts";

export const organizations = pgTable("organizations", {
  id: uuid().defaultRandom().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  platformProfile: jsonb("platform_profile").$type<Hospital>(),
});

export const platformPlans = pgTable("platform_plans", {
  id: text().primaryKey(),
  payload: jsonb().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const platformProfiles = pgTable("platform_profiles", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull(),
  timezone: text().notNull(),
});

export const platformBootstrap = pgTable("platform_bootstrap", {
  id: text().primaryKey(),
});

export const platformUsers = pgTable("platform_users", {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const platformSessions = pgTable("platform_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => platformUsers.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("platform_sessions_expires_at_idx").on(table.expiresAt)]);
