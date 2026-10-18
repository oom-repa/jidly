import type { Lightening, RecipeSource } from "@/lib/types";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Ručně udržované typy schématu `jidly` (viz supabase/migrations). */
export type Database = {
  jidly: {
    Tables: {
      ingredient_catalog: {
        Row: { id: number; name: string; category: string; is_staple_default: boolean };
        Insert: { id?: number; name: string; category: string; is_staple_default?: boolean };
        Update: { id?: number; name?: string; category?: string; is_staple_default?: boolean };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          staples_initialized: boolean;
          default_servings: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          staples_initialized?: boolean;
          default_servings?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          staples_initialized?: boolean;
          default_servings?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pantry_items: {
        Row: { id: string; user_id: string; name: string; is_staple: boolean; created_at: string };
        Insert: { id?: string; user_id: string; name: string; is_staple?: boolean; created_at?: string };
        Update: { id?: string; user_id?: string; name?: string; is_staple?: boolean; created_at?: string };
        Relationships: [];
      };
      recipes: {
        Row: {
          id: string;
          user_id: string | null;
          title: string;
          description: string | null;
          servings: number;
          time_min: number | null;
          kcal_estimate: number | null;
          source: RecipeSource;
          is_favorite: boolean;
          lightening: Lightening | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string | null;
          title: string;
          description?: string | null;
          servings?: number;
          time_min?: number | null;
          kcal_estimate?: number | null;
          source?: RecipeSource;
          is_favorite?: boolean;
          lightening?: Lightening | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          title?: string;
          description?: string | null;
          servings?: number;
          time_min?: number | null;
          kcal_estimate?: number | null;
          source?: RecipeSource;
          is_favorite?: boolean;
          lightening?: Lightening | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recipe_ingredients: {
        Row: {
          id: string;
          recipe_id: string;
          position: number;
          name: string;
          amount: number | null;
          unit: string | null;
        };
        Insert: {
          id?: string;
          recipe_id: string;
          position?: number;
          name: string;
          amount?: number | null;
          unit?: string | null;
        };
        Update: {
          id?: string;
          recipe_id?: string;
          position?: number;
          name?: string;
          amount?: number | null;
          unit?: string | null;
        };
        Relationships: [];
      };
      recipe_steps: {
        Row: {
          id: string;
          recipe_id: string;
          position: number;
          text: string;
          timer_seconds: number | null;
        };
        Insert: {
          id?: string;
          recipe_id: string;
          position: number;
          text: string;
          timer_seconds?: number | null;
        };
        Update: {
          id?: string;
          recipe_id?: string;
          position?: number;
          text?: string;
          timer_seconds?: number | null;
        };
        Relationships: [];
      };
      shopping_list: {
        Row: { id: string; user_id: string; name: string; checked: boolean; created_at: string };
        Insert: { id?: string; user_id: string; name: string; checked?: boolean; created_at?: string };
        Update: { id?: string; user_id?: string; name?: string; checked?: boolean; created_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type { Json };
