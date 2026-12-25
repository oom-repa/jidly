import { boolean, date, integer, jsonb, numeric, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { HistoryEntry } from "./history";
import type { Lightening, RecipeSource } from "./types";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const userSettings = pgTable("user_settings", {
  userId: text("user_id").primaryKey(),
  staplesInitialized: boolean("staples_initialized").notNull().default(false),
});

export const pantryItems = pgTable("pantry_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  isStaple: boolean("is_staple").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

export const recipes = pgTable("recipes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id"),
  title: text("title").notNull(),
  description: text("description"),
  servings: integer("servings").notNull().default(4),
  timeMin: integer("time_min"),
  kcalEstimate: integer("kcal_estimate"),
  source: text("source").$type<RecipeSource>().notNull().default("manual"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  lightening: jsonb("lightening").$type<Lightening>(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

/** Oblíbené ukázkové recepty (migrations/006); vlastní recepty mají recipes.is_favorite. */
export const recipeFavorites = pgTable(
  "recipe_favorites",
  {
    userId: text("user_id").notNull(),
    recipeId: uuid("recipe_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.recipeId] })],
);

export const recipeIngredients = pgTable("recipe_ingredients", {
  id: uuid("id").primaryKey().defaultRandom(),
  recipeId: uuid("recipe_id").notNull(),
  position: integer("position").notNull(),
  name: text("name").notNull(),
  amount: numeric("amount", { mode: "number" }),
  unit: text("unit"),
});

export const recipeSteps = pgTable("recipe_steps", {
  id: uuid("id").primaryKey().defaultRandom(),
  recipeId: uuid("recipe_id").notNull(),
  position: integer("position").notNull(),
  text: text("text").notNull(),
  timerSeconds: integer("timer_seconds"),
});

export const shoppingList = pgTable("shopping_list", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  checked: boolean("checked").notNull().default(false),
  amount: numeric("amount", { mode: "number" }),
  unit: text("unit"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: text("user_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

/** Historie odlehčení (tabulka v migrations/001), limit v lib/history.ts. */
export const lightenHistory = pgTable("lighten_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  input: jsonb("input").$type<HistoryEntry["input"]>().notNull(),
  result: jsonb("result").$type<HistoryEntry["result"]>().notNull(),
  servings: integer("servings").notNull(),
  recipeId: uuid("recipe_id"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

/** Uživatel už dostal ukázková data (lib/demo-data.ts). */
export const demoSeeded = pgTable("demo_seeded", {
  userId: text("user_id").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

/** Odkud účet přišel (?od=), migrations/007. */
export const signupRefs = pgTable("signup_refs", {
  userId: text("user_id").primaryKey(),
  ref: text("ref").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

/** Zpětná vazba z appky (migrations/004_feedback.sql). */
export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  topic: text("topic"),
  subject: text("subject"),
  rating: smallint("rating"),
  reason: text("reason"),
  message: text("message"),
  author: text("author"),
  ref: text("ref"),
  userId: text("user_id"),
  userEmail: text("user_email"),
  pageUrl: text("page_url"),
  appVersion: text("app_version"),
  userAgent: text("user_agent"),
  viewport: text("viewport"),
  lastError: text("last_error"),
  pantryCount: integer("pantry_count"),
  githubIssueUrl: text("github_issue_url"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});
