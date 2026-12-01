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
          direccion: string | null
          email_contacto: string | null
          id: string
          nombre: string
          recordatorios_activos: boolean
          telefono: string | null
        }
        Insert: {
          created_at?: string
          direccion?: string | null
          email_contacto?: string | null
          id?: string
          nombre: string
          recordatorios_activos?: boolean
          telefono?: string | null
        }
        Update: {
          created_at?: string
          direccion?: string | null
          email_contacto?: string | null
          id?: string
          nombre?: string
          recordatorios_activos?: boolean
          telefono?: string | null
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
      recordatorios: {
        Row: {
          consulta_id: string
          control_id: string | null
          created_at: string
          detalle: string | null
          email: string
          estado: Database["public"]["Enums"]["estado_recordatorio"]
          fecha_control: string
          id: string
          paciente_id: string
          proveedor_id: string | null
        }
        Insert: {
          consulta_id: string
          control_id?: string | null
          created_at?: string
          detalle?: string | null
          email: string
          estado: Database["public"]["Enums"]["estado_recordatorio"]
          fecha_control: string
          id?: string
          paciente_id: string
          proveedor_id?: string | null
        }
        Update: {
          consulta_id?: string
          control_id?: string | null
          created_at?: string
          detalle?: string | null
          email?: string
          estado?: Database["public"]["Enums"]["estado_recordatorio"]
          fecha_control?: string
          id?: string
          paciente_id?: string
          proveedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recordatorios_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_control_id_fkey"
            columns: ["control_id"]
            isOneToOne: false
            referencedRelation: "controles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      citas_por_dia: {
        Args: { p_desde: string; p_hasta: string }
        Returns: {
          cantidad: number
          dia: string
        }[]
      }
      recordatorios_pendientes: {
        Args: { p_token: string }
        Returns: {
          cita_inicio: string | null
          consulta_direccion: string | null
          consulta_email: string | null
          consulta_nombre: string
          consulta_telefono: string | null
          control_id: string
          examenes: string | null
          fecha_control: string
          paciente_email: string
          paciente_nombres: string
        }[]
      }
      registrar_recordatorio: {
        Args: {
          p_control_id: string
          p_detalle: string | null
          p_enviado: boolean
          p_fecha_control: string
          p_proveedor_id: string | null
          p_token: string
        }
        Returns: undefined
      }
    }
    Enums: {
      estado_cita:
        | "agendada"
        | "confirmada"
        | "atendida"
        | "no_asistio"
        | "cancelada"
      estado_control: "pendiente" | "agendado" | "realizado" | "cancelado"
      estado_recordatorio: "enviado" | "error"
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
      estado_recordatorio: ["enviado", "error"],
      rol_miembro: ["medico", "secretaria"],
    },
  },
} as const
