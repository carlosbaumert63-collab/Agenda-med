// Generado desde el proyecto Supabase "agenda-med". No editar a mano:
// regenerar cuando cambie el esquema.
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      citas: {
        Row: {
          consulta_id: string
          created_at: string
          created_by: string | null
          duracion_min: number
          estado: Database["public"]["Enums"]["estado_cita"]
          id: string
          inicio: string
          motivo: string | null
          notas: string | null
          paciente_id: string
          updated_at: string
        }
        Insert: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          duracion_min?: number
          estado?: Database["public"]["Enums"]["estado_cita"]
          id?: string
          inicio: string
          motivo?: string | null
          notas?: string | null
          paciente_id: string
          updated_at?: string
        }
        Update: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          duracion_min?: number
          estado?: Database["public"]["Enums"]["estado_cita"]
          id?: string
          inicio?: string
          motivo?: string | null
          notas?: string | null
          paciente_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "citas_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      consultas: {
        Row: {
          created_at: string
          id: string
          nombre: string
        }
        Insert: {
          created_at?: string
          id?: string
          nombre: string
        }
        Update: {
          created_at?: string
          id?: string
          nombre?: string
        }
        Relationships: []
      }
      controles: {
        Row: {
          cita_id: string | null
          consulta_id: string
          created_at: string
          created_by: string | null
          dias_aviso: number
          estado: Database["public"]["Enums"]["estado_control"]
          examenes: string | null
          fecha_objetivo: string
          id: string
          paciente_id: string
          updated_at: string
        }
        Insert: {
          cita_id?: string | null
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          dias_aviso?: number
          estado?: Database["public"]["Enums"]["estado_control"]
          examenes?: string | null
          fecha_objetivo: string
          id?: string
          paciente_id: string
          updated_at?: string
        }
        Update: {
          cita_id?: string | null
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          dias_aviso?: number
          estado?: Database["public"]["Enums"]["estado_control"]
          examenes?: string | null
          fecha_objetivo?: string
          id?: string
          paciente_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "controles_cita_id_consulta_id_fkey"
            columns: ["cita_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "citas"
            referencedColumns: ["id", "consulta_id"]
          },
          {
            foreignKeyName: "controles_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      fichas_clinicas: {
        Row: {
          alergias: string | null
          antecedentes: string | null
          consulta_id: string
          diagnosticos: string | null
          paciente_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          alergias?: string | null
          antecedentes?: string | null
          consulta_id?: string
          diagnosticos?: string | null
          paciente_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          alergias?: string | null
          antecedentes?: string | null
          consulta_id?: string
          diagnosticos?: string | null
          paciente_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fichas_clinicas_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      invitaciones: {
        Row: {
          aceptada_at: string | null
          consulta_id: string
          creada_por: string | null
          created_at: string
          email: string
          id: string
          rol: Database["public"]["Enums"]["rol_miembro"]
        }
        Insert: {
          aceptada_at?: string | null
          consulta_id?: string
          creada_por?: string | null
          created_at?: string
          email: string
          id?: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
        }
        Update: {
          aceptada_at?: string | null
          consulta_id?: string
          creada_por?: string | null
          created_at?: string
          email?: string
          id?: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
        }
        Relationships: [
          {
            foreignKeyName: "invitaciones_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      miembros: {
        Row: {
          consulta_id: string
          created_at: string
          email: string
          id: string
          nombre_completo: string
          rol: Database["public"]["Enums"]["rol_miembro"]
        }
        Insert: {
          consulta_id: string
          created_at?: string
          email: string
          id: string
          nombre_completo: string
          rol: Database["public"]["Enums"]["rol_miembro"]
        }
        Update: {
          consulta_id?: string
          created_at?: string
          email?: string
          id?: string
          nombre_completo?: string
          rol?: Database["public"]["Enums"]["rol_miembro"]
        }
        Relationships: [
          {
            foreignKeyName: "miembros_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_clinicas: {
        Row: {
          autor_id: string | null
          consulta_id: string
          contenido: string
          created_at: string
          fecha: string
          id: string
          paciente_id: string
        }
        Insert: {
          autor_id?: string | null
          consulta_id?: string
          contenido: string
          created_at?: string
          fecha?: string
          id?: string
          paciente_id: string
        }
        Update: {
          autor_id?: string | null
          consulta_id?: string
          contenido?: string
          created_at?: string
          fecha?: string
          id?: string
          paciente_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_clinicas_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      pacientes: {
        Row: {
          acepta_recordatorios: boolean
          apellidos: string
          busqueda: string | null
          comuna: string | null
          consentimiento_at: string | null
          consulta_id: string
          created_at: string
          created_by: string | null
          direccion: string | null
          email: string | null
          fecha_nacimiento: string | null
          id: string
          nombres: string
          prevision: string | null
          rut: string
          sexo: string | null
          telefono: string | null
          updated_at: string
        }
        Insert: {
          acepta_recordatorios?: boolean
          apellidos: string
          busqueda?: never
          comuna?: string | null
          consentimiento_at?: string | null
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          email?: string | null
          fecha_nacimiento?: string | null
          id?: string
          nombres: string
          prevision?: string | null
          rut: string
          sexo?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          acepta_recordatorios?: boolean
          apellidos?: string
          busqueda?: never
          comuna?: string | null
          consentimiento_at?: string | null
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          email?: string | null
          fecha_nacimiento?: string | null
          id?: string
          nombres?: string
          prevision?: string | null
          rut?: string
          sexo?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      estado_cita:
        | "agendada"
        | "confirmada"
        | "atendida"
        | "no_asistio"
        | "cancelada"
      estado_control: "pendiente" | "agendado" | "realizado" | "cancelado"
      rol_miembro: "medico" | "secretaria"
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

export const Constants = {
  public: {
    Enums: {
      estado_cita: [
        "agendada",
        "confirmada",
        "atendida",
        "no_asistio",
        "cancelada",
      ],
      estado_control: ["pendiente", "agendado", "realizado", "cancelado"],
      rol_miembro: ["medico", "secretaria"],
    },
  },
} as const
