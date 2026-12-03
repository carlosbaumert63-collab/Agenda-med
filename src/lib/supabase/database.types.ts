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
      avisos_cita: {
        Row: {
          cita_id: string
          confirmada_at: string | null
          consulta_id: string
          created_at: string
          detalle: string | null
          email: string
          estado: Database["public"]["Enums"]["estado_recordatorio"]
          id: string
          inicio: string
          proveedor_id: string | null
          token_hash: string | null
        }
        Insert: {
          cita_id: string
          confirmada_at?: string | null
          consulta_id: string
          created_at?: string
          detalle?: string | null
          email: string
          estado: Database["public"]["Enums"]["estado_recordatorio"]
          id?: string
          inicio: string
          proveedor_id?: string | null
          token_hash?: string | null
        }
        Update: {
          cita_id?: string
          confirmada_at?: string | null
          consulta_id?: string
          created_at?: string
          detalle?: string | null
          email?: string
          estado?: Database["public"]["Enums"]["estado_recordatorio"]
          id?: string
          inicio?: string
          proveedor_id?: string | null
          token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avisos_cita_cita_id_fkey"
            columns: ["cita_id"]
            isOneToOne: false
            referencedRelation: "citas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_cita_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      citas: {
        Row: {
          color: string | null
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
          color?: string | null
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
          color?: string | null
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
          comuna: string | null
          created_at: string
          direccion: string | null
          email_contacto: string | null
          especialidad: string | null
          etiquetas_color: Json
          firma_actualizada_at: string | null
          id: string
          medico_registro: string | null
          medico_rut: string | null
          nombre: string
          plantilla_examen_fisico: string | null
          previsiones: string[]
          recordatorios_activos: boolean
          tamano_receta: string
          telefono: string | null
          valor_consulta: number | null
          visible_en_buscador: boolean
        }
        Insert: {
          comuna?: string | null
          created_at?: string
          direccion?: string | null
          email_contacto?: string | null
          especialidad?: string | null
          etiquetas_color?: Json
          firma_actualizada_at?: string | null
          id?: string
          medico_registro?: string | null
          medico_rut?: string | null
          nombre: string
          plantilla_examen_fisico?: string | null
          previsiones?: string[]
          recordatorios_activos?: boolean
          tamano_receta?: string
          telefono?: string | null
          valor_consulta?: number | null
          visible_en_buscador?: boolean
        }
        Update: {
          comuna?: string | null
          created_at?: string
          direccion?: string | null
          email_contacto?: string | null
          especialidad?: string | null
          etiquetas_color?: Json
          firma_actualizada_at?: string | null
          id?: string
          medico_registro?: string | null
          medico_rut?: string | null
          nombre?: string
          plantilla_examen_fisico?: string | null
          previsiones?: string[]
          recordatorios_activos?: boolean
          tamano_receta?: string
          telefono?: string | null
          valor_consulta?: number | null
          visible_en_buscador?: boolean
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
      cuentas_paciente: {
        Row: {
          apellidos: string
          created_at: string
          email: string
          id: string
          nombres: string
          rut: string
          telefono: string | null
        }
        Insert: {
          apellidos: string
          created_at?: string
          email: string
          id: string
          nombres: string
          rut: string
          telefono?: string | null
        }
        Update: {
          apellidos?: string
          created_at?: string
          email?: string
          id?: string
          nombres?: string
          rut?: string
          telefono?: string | null
        }
        Relationships: []
      }
      resultados_examenes: {
        Row: {
          consulta_id: string
          created_at: string
          created_by: string | null
          examen: string
          fecha: string
          id: string
          paciente_id: string
          unidad: string | null
          valor: number
        }
        Insert: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          examen: string
          fecha: string
          id?: string
          paciente_id: string
          unidad?: string | null
          valor: number
        }
        Update: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          examen?: string
          fecha?: string
          id?: string
          paciente_id?: string
          unidad?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "resultados_examenes_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      solicitudes: {
        Row: {
          acepta_recordatorios: boolean
          cita_id: string | null
          comentario: string | null
          consulta_id: string
          created_at: string
          dias: string[]
          estado: Database["public"]["Enums"]["estado_solicitud"]
          franja: string
          id: string
          motivo: string
          paciente_cuenta_id: string
          paciente_id: string | null
          respondida_at: string | null
          respondida_por: string | null
          respuesta: string | null
        }
        Insert: {
          acepta_recordatorios?: boolean
          cita_id?: string | null
          comentario?: string | null
          consulta_id: string
          created_at?: string
          dias?: string[]
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          franja?: string
          id?: string
          motivo: string
          paciente_cuenta_id: string
          paciente_id?: string | null
          respondida_at?: string | null
          respondida_por?: string | null
          respuesta?: string | null
        }
        Update: {
          acepta_recordatorios?: boolean
          cita_id?: string | null
          comentario?: string | null
          consulta_id?: string
          created_at?: string
          dias?: string[]
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          franja?: string
          id?: string
          motivo?: string
          paciente_cuenta_id?: string
          paciente_id?: string | null
          respondida_at?: string | null
          respondida_por?: string | null
          respuesta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_cita_id_consulta_id_fkey"
            columns: ["cita_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "citas"
            referencedColumns: ["id", "consulta_id"]
          },
          {
            foreignKeyName: "solicitudes_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_paciente_cuenta_id_fkey"
            columns: ["paciente_cuenta_id"]
            isOneToOne: false
            referencedRelation: "cuentas_paciente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
          },
        ]
      }
      documentos: {
        Row: {
          consulta_id: string
          created_at: string
          created_by: string | null
          datos: Json
          fecha: string
          huella: string
          id: string
          paciente_id: string
          tipo: string
          titulo: string
        }
        Insert: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          datos: Json
          fecha: string
          huella: string
          id?: string
          paciente_id: string
          tipo: string
          titulo: string
        }
        Update: {
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          datos?: Json
          fecha?: string
          huella?: string
          id?: string
          paciente_id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_paciente_id_consulta_id_fkey"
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
          morbidos: string | null
          quirurgicos: string | null
          gineco_obstetricos: string | null
          familiares: string | null
          laborales: string | null
          tabaco: string | null
          alcohol: string | null
          drogas: string | null
          updated_by: string | null
        }
        Insert: {
          alergias?: string | null
          antecedentes?: string | null
          consulta_id?: string
          diagnosticos?: string | null
          paciente_id: string
          updated_at?: string
          morbidos?: string | null
          quirurgicos?: string | null
          gineco_obstetricos?: string | null
          familiares?: string | null
          laborales?: string | null
          tabaco?: string | null
          alcohol?: string | null
          drogas?: string | null
          updated_by?: string | null
        }
        Update: {
          alergias?: string | null
          antecedentes?: string | null
          consulta_id?: string
          diagnosticos?: string | null
          paciente_id?: string
          updated_at?: string
          morbidos?: string | null
          quirurgicos?: string | null
          gineco_obstetricos?: string | null
          familiares?: string | null
          laborales?: string | null
          tabaco?: string | null
          alcohol?: string | null
          drogas?: string | null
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
          contenido: string | null
          created_at: string
          diagnostico: string | null
          examen_fisico: string | null
          fecha: string
          id: string
          indicaciones: string | null
          motivo: string | null
          paciente_id: string
        }
        Insert: {
          autor_id?: string | null
          consulta_id?: string
          contenido?: string | null
          created_at?: string
          diagnostico?: string | null
          examen_fisico?: string | null
          fecha?: string
          id?: string
          indicaciones?: string | null
          motivo?: string | null
          paciente_id: string
        }
        Update: {
          autor_id?: string | null
          consulta_id?: string
          contenido?: string | null
          created_at?: string
          diagnostico?: string | null
          examen_fisico?: string | null
          fecha?: string
          id?: string
          indicaciones?: string | null
          motivo?: string | null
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
          cuenta_id: string | null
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
          cuenta_id?: string | null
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
          cuenta_id?: string | null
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
            foreignKeyName: "pacientes_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "cuentas_paciente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pacientes_consulta_id_fkey"
            columns: ["consulta_id"]
            isOneToOne: false
            referencedRelation: "consultas"
            referencedColumns: ["id"]
          },
        ]
      }
      plantillas_examenes: {
        Row: {
          cada_meses: number
          consulta_id: string
          created_at: string
          examenes: string
          id: string
          medicamento: string
        }
        Insert: {
          cada_meses?: number
          consulta_id?: string
          created_at?: string
          examenes: string
          id?: string
          medicamento: string
        }
        Update: {
          cada_meses?: number
          consulta_id?: string
          created_at?: string
          examenes?: string
          id?: string
          medicamento?: string
        }
        Relationships: []
      }
      recetas: {
        Row: {
          anulada_at: string | null
          con_firma: boolean
          consulta_id: string
          created_at: string
          created_by: string | null
          cronica: boolean
          diagnostico: string | null
          fecha: string
          id: string
          indicaciones: string | null
          medicamentos: Json
          paciente_id: string
          vence_el: string | null
          vigencia_meses: number | null
        }
        Insert: {
          anulada_at?: string | null
          con_firma?: boolean
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          cronica?: boolean
          diagnostico?: string | null
          fecha?: string
          id?: string
          indicaciones?: string | null
          medicamentos: Json
          paciente_id: string
          vence_el?: never
          vigencia_meses?: number | null
        }
        Update: {
          anulada_at?: string | null
          con_firma?: boolean
          consulta_id?: string
          created_at?: string
          created_by?: string | null
          cronica?: boolean
          diagnostico?: string | null
          fecha?: string
          id?: string
          indicaciones?: string | null
          medicamentos?: Json
          paciente_id?: string
          vence_el?: never
          vigencia_meses?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "recetas_paciente_id_consulta_id_fkey"
            columns: ["paciente_id", "consulta_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id", "consulta_id"]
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
      estadisticas_consulta: { Args: Record<PropertyKey, never>; Returns: Json }
      avisos_cita_pendientes: {
        Args: { p_token: string }
        Returns: {
          cita_id: string
          consulta_direccion: string | null
          consulta_email: string | null
          consulta_nombre: string
          consulta_telefono: string | null
          estado: Database["public"]["Enums"]["estado_cita"]
          inicio: string
          motivo: string | null
          paciente_email: string
          paciente_nombres: string
        }[]
      }
      confirmar_asistencia_cita: {
        Args: { p_enlace: string }
        Returns: Database["public"]["Enums"]["estado_cita"]
      }
      registrar_aviso_cita: {
        Args: {
          p_cita_id: string
          p_detalle: string | null
          p_enviado: boolean
          p_inicio: string
          p_proveedor_id: string | null
          p_token: string
          p_token_hash: string | null
        }
        Returns: undefined
      }
      ver_confirmacion_cita: {
        Args: { p_enlace: string }
        Returns: {
          consulta_direccion: string | null
          consulta_nombre: string
          consulta_telefono: string | null
          duracion_min: number
          estado: Database["public"]["Enums"]["estado_cita"]
          inicio: string
          paciente_nombre: string
        }[]
      }
      aceptar_solicitud: {
        Args: {
          p_duracion: number
          p_inicio: string
          p_respuesta: string | null
          p_solicitud: string
        }
        Returns: string
      }
      aviso_nueva_solicitud: {
        Args: { p_solicitud: string; p_token: string }
        Returns: {
          comentario: string | null
          consulta_nombre: string
          dias: string[]
          email_aviso: string | null
          franja: string
          motivo: string
          paciente_nombre: string
        }[]
      }
      buscar_medicos: {
        Args: {
          p_comuna?: string | null
          p_consulta?: string | null
          p_especialidad?: string | null
          p_prevision?: string | null
          p_texto?: string | null
          p_valor_max?: number | null
        }
        Returns: {
          comuna: string | null
          consulta_id: string
          consulta_nombre: string
          direccion: string | null
          especialidad: string
          medico_nombre: string
          previsiones: string[]
          valor_consulta: number | null
        }[]
      }
      cancelar_solicitud: { Args: { p_solicitud: string }; Returns: undefined }
      citas_por_dia: {
        Args: { p_desde: string; p_hasta: string }
        Returns: {
          cantidad: number
          dia: string
        }[]
      }
      desvincular_cuenta_ficha: { Args: { p_paciente: string }; Returns: undefined }
      estado_cuenta_ficha: {
        Args: { p_paciente: string }
        Returns: {
          email_cuenta: string | null
          hay_cuenta: boolean
          vinculada: boolean
        }[]
      }
      mis_citas: {
        Args: Record<PropertyKey, never>
        Returns: {
          cita_id: string
          comuna: string | null
          consulta_nombre: string
          direccion: string | null
          duracion_min: number
          especialidad: string | null
          estado: Database["public"]["Enums"]["estado_cita"]
          inicio: string
          medico_nombre: string | null
          motivo: string | null
          telefono: string | null
        }[]
      }
      mis_controles: {
        Args: Record<PropertyKey, never>
        Returns: {
          cita_inicio: string | null
          consulta_nombre: string
          control_id: string
          especialidad: string | null
          estado: Database["public"]["Enums"]["estado_control"]
          examenes: string | null
          fecha_objetivo: string
          medico_nombre: string | null
          telefono: string | null
        }[]
      }
      mis_solicitudes: {
        Args: Record<PropertyKey, never>
        Returns: {
          cita_estado: Database["public"]["Enums"]["estado_cita"] | null
          cita_id: string | null
          cita_inicio: string | null
          comentario: string | null
          comuna: string | null
          consulta_id: string
          consulta_nombre: string
          created_at: string
          dias: string[]
          direccion: string | null
          especialidad: string | null
          estado: Database["public"]["Enums"]["estado_solicitud"]
          franja: string
          id: string
          medico_nombre: string | null
          motivo: string
          respondida_at: string | null
          respuesta: string | null
          telefono: string | null
        }[]
      }
      necesita_codigo: { Args: Record<PropertyKey, never>; Returns: boolean }
      opciones_buscador: {
        Args: Record<PropertyKey, never>
        Returns: {
          tipo: string
          valor: string
        }[]
      }
      pedir_hora: {
        Args: {
          p_acepta_recordatorios: boolean
          p_comentario: string | null
          p_consulta: string
          p_dias: string[]
          p_franja: string
          p_motivo: string
        }
        Returns: string
      }
      rechazar_solicitud: {
        Args: { p_respuesta: string | null; p_solicitud: string }
        Returns: undefined
      }
      recetas_por_vencer: {
        Args: { p_dias?: number }
        Returns: {
          fecha: string
          medicamentos: Json
          paciente_id: string
          paciente_nombre: string
          receta_id: string
          vence_el: string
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
      vincular_cuenta_ficha: { Args: { p_paciente: string }; Returns: undefined }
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
      estado_solicitud: "pendiente" | "aceptada" | "rechazada" | "cancelada"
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
      estado_solicitud: ["pendiente", "aceptada", "rechazada", "cancelada"],
      rol_miembro: ["medico", "secretaria"],
    },
  },
} as const
