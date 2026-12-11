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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          by_name: string | null
          created_at: string
          id: string
          school_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          by_name?: string | null
          created_at?: string
          id?: string
          school_id?: string | null
        }
        Update: {
          action?: string
          by_name?: string | null
          created_at?: string
          id?: string
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string
          created_at: string
          district_id: string | null
          id: string
          kind: string
          target_all: boolean
          target_school_ids: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          district_id?: string | null
          id?: string
          kind?: string
          target_all?: boolean
          target_school_ids?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          district_id?: string | null
          id?: string
          kind?: string
          target_all?: boolean
          target_school_ids?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      department_members: {
        Row: {
          address: string
          code: string
          created_at: string
          district_id: string
          hire_date: string | null
          id: string
          name: string
          phone: string
          specialty: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          code?: string
          created_at?: string
          district_id?: string
          hire_date?: string | null
          id?: string
          name?: string
          phone?: string
          specialty?: string
        }
        Update: {
          address?: string
          code?: string
          created_at?: string
          district_id?: string
          hire_date?: string | null
          id?: string
          name?: string
          phone?: string
          specialty?: string
        }
        Relationships: [
          {
            foreignKeyName: "department_members_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      directorate_announcements: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          target_all: boolean
          target_district_ids: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          target_all?: boolean
          target_district_ids?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          target_all?: boolean
          target_district_ids?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      directorate_settings: {
        Row: {
          academic_year: string
          address: string
          department_head_name: string
          deputy_name: string
          directorate_name: string
          general_education_name: string
          general_manager_name: string
          id: number
          phone: string
          section_manager_name: string
          undersecretary_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          address?: string
          department_head_name?: string
          deputy_name?: string
          directorate_name?: string
          general_education_name?: string
          general_manager_name?: string
          id?: number
          phone?: string
          section_manager_name?: string
          undersecretary_name?: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          address?: string
          department_head_name?: string
          deputy_name?: string
          directorate_name?: string
          general_education_name?: string
          general_manager_name?: string
          id?: number
          phone?: string
          section_manager_name?: string
          undersecretary_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      district_credentials: {
        Row: {
          district_id: string
          password: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          district_id: string
          password: string
          updated_at?: string
        }
        Update: {
          district_id?: string
          password?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "district_credentials_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: true
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      district_plans: {
        Row: {
          created_at: string
          district_id: string
          id: string
          month: string
          path: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district_id?: string
          id?: string
          month: string
          path: string
          title?: string
        }
        Update: {
          created_at?: string
          district_id?: string
          id?: string
          month?: string
          path?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "district_plans_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      district_reports: {
        Row: {
          created_at: string
          district_id: string
          id: string
          notes: string
          payload: NonNullable<Json>
          sent_by_name: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district_id: string
          id?: string
          notes?: string
          payload?: NonNullable<Json>
          sent_by_name?: string | null
          title?: string
        }
        Update: {
          created_at?: string
          district_id?: string
          id?: string
          notes?: string
          payload?: NonNullable<Json>
          sent_by_name?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "district_reports_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      districts: {
        Row: {
          academic_year: string
          active: boolean
          address: string
          created_at: string
          deputy_name: string
          directorate_name: string
          followup_manager_name: string
          general_education_name: string
          head_name: string
          id: string
          manager_name: string
          name: string
          phone: string
          plan_image_path: string
          section_manager_name: string
          undersecretary_name: string
          updated_at: string
          user_id: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          active?: boolean
          address?: string
          created_at?: string
          deputy_name?: string
          directorate_name?: string
          followup_manager_name?: string
          general_education_name?: string
          head_name?: string
          id?: string
          manager_name?: string
          name: string
          phone?: string
          plan_image_path?: string
          section_manager_name?: string
          undersecretary_name?: string
          updated_at?: string
          user_id?: string | null
          username: string
        }
        Update: {
          academic_year?: string
          active?: boolean
          address?: string
          created_at?: string
          deputy_name?: string
          directorate_name?: string
          followup_manager_name?: string
          general_education_name?: string
          head_name?: string
          id?: string
          manager_name?: string
          name?: string
          phone?: string
          plan_image_path?: string
          section_manager_name?: string
          undersecretary_name?: string
          updated_at?: string
          user_id?: string | null
          username?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          body: string
          created_at: string
          created_by_name: string | null
          id: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by_name?: string | null
          id?: string
          school_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by_name?: string | null
          id?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_achievements: {
        Row: {
          activity_name: string
          ben_parents: number
          ben_schools: number
          ben_students: number
          ben_teachers: number
          created_at: string
          created_by_name: string | null
          duration: string
          end_date: string | null
          funder: string
          funding_amount: number
          goal: string
          id: string
          notice_date: string | null
          notice_number: string
          place: string
          school_id: string
          start_date: string | null
          submitted_at: string | null
          supporter_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_name?: string
          ben_parents?: number
          ben_schools?: number
          ben_students?: number
          ben_teachers?: number
          created_at?: string
          created_by_name?: string | null
          duration?: string
          end_date?: string | null
          funder?: string
          funding_amount?: number
          goal?: string
          id?: string
          notice_date?: string | null
          notice_number?: string
          place?: string
          school_id: string
          start_date?: string | null
          submitted_at?: string | null
          supporter_name?: string
          updated_at?: string
        }
        Update: {
          activity_name?: string
          ben_parents?: number
          ben_schools?: number
          ben_students?: number
          ben_teachers?: number
          created_at?: string
          created_by_name?: string | null
          duration?: string
          end_date?: string | null
          funder?: string
          funding_amount?: number
          goal?: string
          id?: string
          notice_date?: string | null
          notice_number?: string
          place?: string
          school_id?: string
          start_date?: string | null
          submitted_at?: string | null
          supporter_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_achievements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_credentials: {
        Row: {
          password: string
          school_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          password: string
          school_id: string
          updated_at?: string
        }
        Update: {
          password?: string
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_credentials_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: true
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          academic_year: string
          active: boolean
          address: string
          code: string
          created_at: string
          data: NonNullable<Json>
          deputy_name: string
          deputy_phone: string
          district_id: string | null
          id: string
          name: string
          officer_address: string
          officer_name: string
          officer_national_id: string
          officer_phone: string
          officer_title: string
          phone: string
          principal_name: string
          principal_phone: string
          progress: number
          school_type: string
          stage: string
          submitted_at: string | null
          updated_at: string
          updated_by_name: string | null
          user_id: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          active?: boolean
          address?: string
          code: string
          created_at?: string
          data?: NonNullable<Json>
          deputy_name?: string
          deputy_phone?: string
          district_id?: string | null
          id?: string
          name: string
          officer_address?: string
          officer_name?: string
          officer_national_id?: string
          officer_phone?: string
          officer_title?: string
          phone?: string
          principal_name?: string
          principal_phone?: string
          progress?: number
          school_type?: string
          stage?: string
          submitted_at?: string | null
          updated_at?: string
          updated_by_name?: string | null
          user_id?: string | null
          username: string
        }
        Update: {
          academic_year?: string
          active?: boolean
          address?: string
          code?: string
          created_at?: string
          data?: NonNullable<Json>
          deputy_name?: string
          deputy_phone?: string
          district_id?: string | null
          id?: string
          name?: string
          officer_address?: string
          officer_name?: string
          officer_national_id?: string
          officer_phone?: string
          officer_title?: string
          phone?: string
          principal_name?: string
          principal_phone?: string
          progress?: number
          school_type?: string
          stage?: string
          submitted_at?: string | null
          updated_at?: string
          updated_by_name?: string | null
          user_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "schools_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          actions: string
          created_at: string
          created_by_name: string | null
          id: string
          items: NonNullable<Json>
          next_followup: string | null
          notes: string
          officer_name: string
          principal_name: string
          recommendations: string
          school_id: string
          updated_at: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          actions?: string
          created_at?: string
          created_by_name?: string | null
          id?: string
          items?: NonNullable<Json>
          next_followup?: string | null
          notes?: string
          officer_name?: string
          principal_name?: string
          recommendations?: string
          school_id: string
          updated_at?: string
          visit_date?: string
        }
        Update: {
          actions?: string
          created_at?: string
          created_by_name?: string | null
          id?: string
          items?: NonNullable<Json>
          next_followup?: string | null
          notes?: string
          officer_name?: string
          principal_name?: string
          recommendations?: string
          school_id?: string
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      footer_settings: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_district_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_school_id: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      app_role: "admin" | "school" | "directorate"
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
    Enums: {
      app_role: ["admin", "school", "directorate"],
    },
  },
} as const
