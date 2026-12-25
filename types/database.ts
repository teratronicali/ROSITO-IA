export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bill_payments: {
        Row: {
          actual_amount: number | null
          bill_id: string
          created_at: string
          id: string
          notes: string | null
          paid_by: string | null
          paid_on: string | null
          period_month: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_amount?: number | null
          bill_id: string
          created_at?: string
          id?: string
          notes?: string | null
          paid_by?: string | null
          paid_on?: string | null
          period_month: string
          status?: string
          updated_at?: string
        }
        Update: {
          actual_amount?: number | null
          bill_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          paid_by?: string | null
          paid_on?: string | null
          period_month?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_payments_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "recurring_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bill_payments_paid_by_fkey"
            columns: ["paid_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          created_at: string
          created_by: string | null
          event_date: string
          event_time: string | null
          event_type: string
          gift_idea: string | null
          id: string
          is_recurring_yearly: boolean
          member_id: string | null
          notes: string | null
          reminder_days_before: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_date: string
          event_time?: string | null
          event_type?: string
          gift_idea?: string | null
          id?: string
          is_recurring_yearly?: boolean
          member_id?: string | null
          notes?: string | null
          reminder_days_before?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_date?: string
          event_time?: string | null
          event_type?: string
          gift_idea?: string | null
          id?: string
          is_recurring_yearly?: boolean
          member_id?: string | null
          notes?: string | null
          reminder_days_before?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      child_profiles: {
        Row: {
          birth_date: string | null
          created_at: string
          diaper_size: string | null
          id: string
          member_id: string | null
          name: string
          notes: string | null
          pediatrician: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          diaper_size?: string | null
          id?: string
          member_id?: string | null
          name: string
          notes?: string | null
          pediatrician?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          diaper_size?: string | null
          id?: string
          member_id?: string | null
          name?: string
          notes?: string | null
          pediatrician?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "child_profiles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      chore_logs: {
        Row: {
          chore_id: string
          created_at: string
          done_at: string
          done_by: string | null
          id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          chore_id: string
          created_at?: string
          done_at?: string
          done_by?: string | null
          id?: string
          notes?: string | null
        }
        Update: {
          chore_id?: string
          created_at?: string
          done_at?: string
          done_by?: string | null
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chore_logs_chore_id_fkey"
            columns: ["chore_id"]
            isOneToOne: false
            referencedRelation: "chore_freshness"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chore_logs_chore_id_fkey"
            columns: ["chore_id"]
            isOneToOne: false
            referencedRelation: "household_chores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chore_logs_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      diaper_inventory: {
        Row: {
          child_id: string
          created_at: string
          id: string
          low_threshold: number
          quantity: number
          size: string
          units_per_pack: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          low_threshold?: number
          quantity?: number
          size: string
          units_per_pack?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          low_threshold?: number
          quantity?: number
          size?: string
          units_per_pack?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diaper_inventory_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "child_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diaper_inventory_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          bill_payment_id: string | null
          category: string
          created_at: string
          description: string
          id: string
          is_extra: boolean
          notes: string | null
          paid_by: string | null
          spent_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bill_payment_id?: string | null
          category?: string
          created_at?: string
          description: string
          id?: string
          is_extra?: boolean
          notes?: string | null
          paid_by?: string | null
          spent_on?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          bill_payment_id?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_extra?: boolean
          notes?: string | null
          paid_by?: string | null
          spent_on?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_bill_payment_id_fkey"
            columns: ["bill_payment_id"]
            isOneToOne: false
            referencedRelation: "bill_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_paid_by_fkey"
            columns: ["paid_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          access_email: string | null
          auth_user_id: string | null
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          photo_url: string | null
          pin_hash: string | null
          ring_color: string
          role: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_email?: string | null
          auth_user_id?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          photo_url?: string | null
          pin_hash?: string | null
          ring_color?: string
          role: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          access_email?: string | null
          auth_user_id?: string | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          photo_url?: string | null
          pin_hash?: string | null
          ring_color?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      household_chores: {
        Row: {
          assigned_to: string | null
          created_at: string
          frequency: string
          icon: string | null
          id: string
          interval_days: number
          is_active: boolean
          last_done_at: string | null
          last_done_by: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          frequency: string
          icon?: string | null
          id?: string
          interval_days: number
          is_active?: boolean
          last_done_at?: string | null
          last_done_by?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          frequency?: string
          icon?: string | null
          id?: string
          interval_days?: number
          is_active?: boolean
          last_done_at?: string | null
          last_done_by?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_chores_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_chores_last_done_by_fkey"
            columns: ["last_done_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      income_entries: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          member_id: string | null
          notes: string | null
          period: string
          received_on: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          period?: string
          received_on?: string
          source: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string | null
          notes?: string | null
          period?: string
          received_on?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "income_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "income_entries_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          notes: string | null
          quantity: number | null
          status: string
          status_changed_at: string
          status_changed_by: string | null
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          quantity?: number | null
          status?: string
          status_changed_at?: string
          status_changed_by?: string | null
          unit?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          quantity?: number | null
          status?: string
          status_changed_at?: string
          status_changed_by?: string | null
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_status_changed_by_fkey"
            columns: ["status_changed_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          created_at: string
          created_by: string | null
          day_of_week: number
          id: string
          ingredients: string[]
          meal_type: string
          notes: string | null
          title: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day_of_week: number
          id?: string
          ingredients?: string[]
          meal_type: string
          notes?: string | null
          title: string
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_of_week?: number
          id?: string
          ingredients?: string[]
          meal_type?: string
          notes?: string | null
          title?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_appointments: {
        Row: {
          created_at: string
          created_by: string | null
          doctor: string | null
          id: string
          kind: string
          location: string | null
          member_id: string | null
          notes: string | null
          pet_id: string | null
          reminder_days_before: number
          scheduled_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          doctor?: string | null
          id?: string
          kind?: string
          location?: string | null
          member_id?: string | null
          notes?: string | null
          pet_id?: string | null
          reminder_days_before?: number
          scheduled_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          doctor?: string | null
          id?: string
          kind?: string
          location?: string | null
          member_id?: string | null
          notes?: string | null
          pet_id?: string | null
          reminder_days_before?: number
          scheduled_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_appointments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_appointments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_appointments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_feedings: {
        Row: {
          created_at: string
          fed_at: string
          fed_by: string | null
          fed_on: string
          id: string
          notes: string | null
          pet_id: string
          slot: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fed_at?: string
          fed_by?: string | null
          fed_on?: string
          id?: string
          notes?: string | null
          pet_id: string
          slot: string
        }
        Update: {
          created_at?: string
          fed_at?: string
          fed_by?: string | null
          fed_on?: string
          id?: string
          notes?: string | null
          pet_id?: string
          slot?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_feedings_fed_by_fkey"
            columns: ["fed_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_feedings_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          avatar_url: string | null
          created_at: string
          daily_consumption_kg: number | null
          food_bag_kg: number
          food_low_threshold_kg: number
          food_stock_kg: number
          id: string
          is_active: boolean
          name: string
          portion_notes: string | null
          species: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          daily_consumption_kg?: number | null
          food_bag_kg?: number
          food_low_threshold_kg?: number
          food_stock_kg?: number
          id?: string
          is_active?: boolean
          name: string
          portion_notes?: string | null
          species?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          daily_consumption_kg?: number | null
          food_bag_kg?: number
          food_low_threshold_kg?: number
          food_stock_kg?: number
          id?: string
          is_active?: boolean
          name?: string
          portion_notes?: string | null
          species?: string
          updated_at?: string
        }
        Relationships: []
      }
      recurring_bills: {
        Row: {
          category: string
          created_at: string
          due_day: number
          estimated_amount: number
          icon: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          due_day: number
          estimated_amount: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          due_day?: number
          estimated_amount?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shopping_list_items: {
        Row: {
          added_by: string | null
          category: string
          checked_at: string | null
          checked_by: string | null
          completed_trip_at: string | null
          created_at: string
          id: string
          inventory_item_id: string | null
          is_checked: boolean
          name: string
          quantity: number
          source: string
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          category?: string
          checked_at?: string | null
          checked_by?: string | null
          completed_trip_at?: string | null
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          is_checked?: boolean
          name: string
          quantity?: number
          source?: string
          unit?: string | null
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          category?: string
          checked_at?: string | null
          checked_by?: string | null
          completed_trip_at?: string | null
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          is_checked?: boolean
          name?: string
          quantity?: number
          source?: string
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_list_items_checked_by_fkey"
            columns: ["checked_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_list_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          completed_at: string | null
          created_at: string
          day_of_week: number
          details: string | null
          duration_minutes: number | null
          id: string
          is_completed: boolean
          member_id: string
          updated_at: string
          week_start: string
          workout_type: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          day_of_week: number
          details?: string | null
          duration_minutes?: number | null
          id?: string
          is_completed?: boolean
          member_id: string
          updated_at?: string
          week_start: string
          workout_type: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          day_of_week?: number
          details?: string | null
          duration_minutes?: number | null
          id?: string
          is_completed?: boolean
          member_id?: string
          updated_at?: string
          week_start?: string
          workout_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      calendar_feed: {
        Row: {
          event_date: string | null
          event_time: string | null
          event_type: string | null
          id: string | null
          is_recurring_yearly: boolean | null
          member_id: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      chore_freshness: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          days_since: number | null
          frequency: string | null
          freshness: string | null
          icon: string | null
          id: string | null
          interval_days: number | null
          is_active: boolean | null
          last_done_at: string | null
          last_done_by: string | null
          name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          days_since?: never
          frequency?: string | null
          freshness?: never
          icon?: string | null
          id?: string | null
          interval_days?: number | null
          is_active?: boolean | null
          last_done_at?: string | null
          last_done_by?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          days_since?: never
          frequency?: string | null
          freshness?: never
          icon?: string | null
          id?: string | null
          interval_days?: number | null
          is_active?: boolean | null
          last_done_at?: string | null
          last_done_by?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "household_chores_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_chores_last_done_by_fkey"
            columns: ["last_done_by"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_inventory_to_shopping: {
        Args: { p_inventory_item_id: string; p_member_id: string }
        Returns: {
          added_by: string | null
          category: string
          checked_at: string | null
          checked_by: string | null
          completed_trip_at: string | null
          created_at: string
          id: string
          inventory_item_id: string | null
          is_checked: boolean
          name: string
          quantity: number
          source: string
          unit: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "shopping_list_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      adjust_diapers: {
        Args: { p_delta: number; p_diaper_id: string; p_member_id: string }
        Returns: {
          child_id: string
          created_at: string
          id: string
          low_threshold: number
          quantity: number
          size: string
          units_per_pack: number
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "diaper_inventory"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_family_member: { Args: Record<PropertyKey, never>; Returns: string }
      finish_shopping_trip: {
        Args: { p_member_id: string; p_total?: number }
        Returns: number
      }
      open_new_food_bag: {
        Args: { p_pet_id: string }
        Returns: {
          avatar_url: string | null
          created_at: string
          daily_consumption_kg: number | null
          food_bag_kg: number
          food_low_threshold_kg: number
          food_stock_kg: number
          id: string
          is_active: boolean
          name: string
          portion_notes: string | null
          species: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "pets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      today_bogota: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
