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
      autores: {
        Row: {
          ano_morte: number | null
          ano_nascimento: number | null
          bio: string | null
          criado_em: string
          id: number
          nacionalidade: string | null
          nome: string
          nome_ordenacao: string
          slug: string
          wikidata_id: string | null
        }
        Insert: {
          ano_morte?: number | null
          ano_nascimento?: number | null
          bio?: string | null
          criado_em?: string
          id?: never
          nacionalidade?: string | null
          nome: string
          nome_ordenacao: string
          slug: string
          wikidata_id?: string | null
        }
        Update: {
          ano_morte?: number | null
          ano_nascimento?: number | null
          bio?: string | null
          criado_em?: string
          id?: never
          nacionalidade?: string | null
          nome?: string
          nome_ordenacao?: string
          slug?: string
          wikidata_id?: string | null
        }
        Relationships: []
      }
      capitulos: {
        Row: {
          id: number
          livro_id: number
          minutos_leitura: number | null
          ordem: number
          palavras: number
          texto_atual: string
          texto_original: string
          titulo: string | null
        }
        Insert: {
          id?: never
          livro_id: number
          minutos_leitura?: number | null
          ordem: number
          palavras?: number
          texto_atual: string
          texto_original: string
          titulo?: string | null
        }
        Update: {
          id?: never
          livro_id?: number
          minutos_leitura?: number | null
          ordem?: number
          palavras?: number
          texto_atual?: string
          texto_original?: string
          titulo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "capitulos_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capitulos_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias: {
        Row: {
          id: number
          nome: string
          ordem: number
          slug: string
        }
        Insert: {
          id?: never
          nome: string
          ordem?: number
          slug: string
        }
        Update: {
          id?: never
          nome?: string
          ordem?: number
          slug?: string
        }
        Relationships: []
      }
      estante: {
        Row: {
          adicionado_em: string
          estado: Database["public"]["Enums"]["estado_estante"]
          iniciado_em: string | null
          livro_id: number
          terminado_em: string | null
          user_id: string
        }
        Insert: {
          adicionado_em?: string
          estado?: Database["public"]["Enums"]["estado_estante"]
          iniciado_em?: string | null
          livro_id: number
          terminado_em?: string | null
          user_id: string
        }
        Update: {
          adicionado_em?: string
          estado?: Database["public"]["Enums"]["estado_estante"]
          iniciado_em?: string | null
          livro_id?: number
          terminado_em?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estante_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estante_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      livros: {
        Row: {
          ano_publicacao: number | null
          atualizado_em: string
          busca: unknown
          capa_variante: Database["public"]["Enums"]["variante_capa"]
          capitulos_qtd: number
          colecao_id: number | null
          criado_em: string
          dominio_publico_desde: number | null
          flesch_pt: number | null
          fonte: string
          fonte_id: string | null
          forcada_em: string | null
          forcada_por: string | null
          id: number
          idioma_original: string
          media_palavras_frase: number | null
          minutos_leitura: number | null
          motivo_forcada: string | null
          nivel_linguagem: number | null
          ordem_colecao: number | null
          palavras: number
          pct_vocab_raro: number | null
          publicacao_forcada: boolean
          sinopse: string | null
          slug: string
          status: Database["public"]["Enums"]["status_livro"]
          subtitulo: string | null
          tipo: Database["public"]["Enums"]["tipo_obra"]
          titulo: string
        }
        Insert: {
          ano_publicacao?: number | null
          atualizado_em?: string
          busca?: unknown
          capa_variante?: Database["public"]["Enums"]["variante_capa"]
          capitulos_qtd?: number
          colecao_id?: number | null
          criado_em?: string
          dominio_publico_desde?: number | null
          flesch_pt?: number | null
          fonte?: string
          fonte_id?: string | null
          forcada_em?: string | null
          forcada_por?: string | null
          id?: never
          idioma_original?: string
          media_palavras_frase?: number | null
          minutos_leitura?: number | null
          motivo_forcada?: string | null
          nivel_linguagem?: number | null
          ordem_colecao?: number | null
          palavras?: number
          pct_vocab_raro?: number | null
          publicacao_forcada?: boolean
          sinopse?: string | null
          slug: string
          status?: Database["public"]["Enums"]["status_livro"]
          subtitulo?: string | null
          tipo: Database["public"]["Enums"]["tipo_obra"]
          titulo: string
        }
        Update: {
          ano_publicacao?: number | null
          atualizado_em?: string
          busca?: unknown
          capa_variante?: Database["public"]["Enums"]["variante_capa"]
          capitulos_qtd?: number
          colecao_id?: number | null
          criado_em?: string
          dominio_publico_desde?: number | null
          flesch_pt?: number | null
          fonte?: string
          fonte_id?: string | null
          forcada_em?: string | null
          forcada_por?: string | null
          id?: never
          idioma_original?: string
          media_palavras_frase?: number | null
          minutos_leitura?: number | null
          motivo_forcada?: string | null
          nivel_linguagem?: number | null
          ordem_colecao?: number | null
          palavras?: number
          pct_vocab_raro?: number | null
          publicacao_forcada?: boolean
          sinopse?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["status_livro"]
          subtitulo?: string | null
          tipo?: Database["public"]["Enums"]["tipo_obra"]
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "livros_colecao_id_fkey"
            columns: ["colecao_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_colecao_id_fkey"
            columns: ["colecao_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      livros_autores: {
        Row: {
          autor_id: number
          livro_id: number
          ordem: number
          papel: Database["public"]["Enums"]["papel_contribuidor"]
        }
        Insert: {
          autor_id: number
          livro_id: number
          ordem?: number
          papel?: Database["public"]["Enums"]["papel_contribuidor"]
        }
        Update: {
          autor_id?: number
          livro_id?: number
          ordem?: number
          papel?: Database["public"]["Enums"]["papel_contribuidor"]
        }
        Relationships: [
          {
            foreignKeyName: "livros_autores_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_autores_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores_vitrine"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_autores_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_autores_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      livros_categorias: {
        Row: {
          categoria_id: number
          livro_id: number
        }
        Insert: {
          categoria_id: number
          livro_id: number
        }
        Update: {
          categoria_id?: number
          livro_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "livros_categorias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_categorias_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_categorias_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      preferencias_leitor: {
        Row: {
          alto_contraste: boolean
          atualizado_em: string
          grafia: Database["public"]["Enums"]["grafia_leitor"]
          modo_foco: boolean
          tamanho_fonte: number
          tema: Database["public"]["Enums"]["tema_leitor"]
          user_id: string
        }
        Insert: {
          alto_contraste?: boolean
          atualizado_em?: string
          grafia?: Database["public"]["Enums"]["grafia_leitor"]
          modo_foco?: boolean
          tamanho_fonte?: number
          tema?: Database["public"]["Enums"]["tema_leitor"]
          user_id: string
        }
        Update: {
          alto_contraste?: boolean
          atualizado_em?: string
          grafia?: Database["public"]["Enums"]["grafia_leitor"]
          modo_foco?: boolean
          tamanho_fonte?: number
          tema?: Database["public"]["Enums"]["tema_leitor"]
          user_id?: string
        }
        Relationships: []
      }
      progresso: {
        Row: {
          atualizado_em: string
          capitulo_id: number
          lido_em: string
          livro_id: number
          pct_livro: number
          posicao: number
          user_id: string
        }
        Insert: {
          atualizado_em?: string
          capitulo_id: number
          lido_em?: string
          livro_id: number
          pct_livro?: number
          posicao?: number
          user_id: string
        }
        Update: {
          atualizado_em?: string
          capitulo_id?: number
          lido_em?: string
          livro_id?: number
          pct_livro?: number
          posicao?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progresso_capitulo_id_fkey"
            columns: ["capitulo_id"]
            isOneToOne: false
            referencedRelation: "capitulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      sessoes_leitura: {
        Row: {
          anonima: boolean
          capitulo_fim: number | null
          capitulo_inicio: number | null
          dispositivo: string | null
          fim: string
          id: number
          inicio: string
          livro_id: number
          modo_foco: boolean
          palavras_lidas: number
          segundos: number | null
          user_id: string
        }
        Insert: {
          anonima?: boolean
          capitulo_fim?: number | null
          capitulo_inicio?: number | null
          dispositivo?: string | null
          fim: string
          id?: never
          inicio: string
          livro_id: number
          modo_foco?: boolean
          palavras_lidas?: number
          segundos?: number | null
          user_id: string
        }
        Update: {
          anonima?: boolean
          capitulo_fim?: number | null
          capitulo_inicio?: number | null
          dispositivo?: string | null
          fim?: string
          id?: never
          inicio?: string
          livro_id?: number
          modo_foco?: boolean
          palavras_lidas?: number
          segundos?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessoes_leitura_capitulo_fim_fkey"
            columns: ["capitulo_fim"]
            isOneToOne: false
            referencedRelation: "capitulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessoes_leitura_capitulo_inicio_fkey"
            columns: ["capitulo_inicio"]
            isOneToOne: false
            referencedRelation: "capitulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessoes_leitura_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessoes_leitura_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      trilhas: {
        Row: {
          descricao: string | null
          id: number
          ordem: number
          publicada: boolean
          slug: string
          titulo: string
        }
        Insert: {
          descricao?: string | null
          id?: never
          ordem?: number
          publicada?: boolean
          slug: string
          titulo: string
        }
        Update: {
          descricao?: string | null
          id?: never
          ordem?: number
          publicada?: boolean
          slug?: string
          titulo?: string
        }
        Relationships: []
      }
      trilhas_livros: {
        Row: {
          livro_id: number
          ordem: number
          trilha_id: number
        }
        Insert: {
          livro_id: number
          ordem: number
          trilha_id: number
        }
        Update: {
          livro_id?: number
          ordem?: number
          trilha_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "trilhas_livros_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trilhas_livros_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trilhas_livros_trilha_id_fkey"
            columns: ["trilha_id"]
            isOneToOne: false
            referencedRelation: "trilhas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      autores_vitrine: {
        Row: {
          ano_morte: number | null
          ano_nascimento: number | null
          contos: number | null
          id: number | null
          menor_leitura_min: number | null
          nacionalidade: string | null
          nome: string | null
          obras: number | null
          slug: string | null
        }
        Relationships: []
      }
      continuar_lendo: {
        Row: {
          autores: string | null
          capa_variante: Database["public"]["Enums"]["variante_capa"] | null
          capitulo_id: number | null
          capitulo_ordem: number | null
          capitulo_titulo: string | null
          lido_em: string | null
          livro_id: number | null
          minutos_restantes: number | null
          pct: number | null
          posicao: number | null
          slug: string | null
          titulo: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "progresso_capitulo_id_fkey"
            columns: ["capitulo_id"]
            isOneToOne: false
            referencedRelation: "capitulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_livro_id_fkey"
            columns: ["livro_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
      metrica_norte: {
        Row: {
          leitoras_anonimas: number | null
          leitoras_com_conta: number | null
          livros_por_leitora: number | null
          livros_terminados_com_conta: number | null
          livros_terminados_total: number | null
          mes: string | null
        }
        Relationships: []
      }
      vitrine_livros: {
        Row: {
          ano_publicacao: number | null
          autores: string | null
          capa_variante: Database["public"]["Enums"]["variante_capa"] | null
          capitulos_qtd: number | null
          colecao_id: number | null
          colecao_titulo: string | null
          id: number | null
          leitura_curta: boolean | null
          minutos_leitura: number | null
          nivel_linguagem: number | null
          ordem_colecao: number | null
          sinopse: string | null
          slug: string | null
          subtitulo: string | null
          tipo: Database["public"]["Enums"]["tipo_obra"] | null
          titulo: string | null
          tradutores: string | null
        }
        Relationships: [
          {
            foreignKeyName: "livros_colecao_id_fkey"
            columns: ["colecao_id"]
            isOneToOne: false
            referencedRelation: "livros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livros_colecao_id_fkey"
            columns: ["colecao_id"]
            isOneToOne: false
            referencedRelation: "vitrine_livros"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      buscar_livros: {
        Args: { p_max_minutos?: number; p_nivel?: number; q: string }
        Returns: {
          ano_publicacao: number | null
          autores: string | null
          capa_variante: Database["public"]["Enums"]["variante_capa"] | null
          capitulos_qtd: number | null
          colecao_id: number | null
          colecao_titulo: string | null
          id: number | null
          leitura_curta: boolean | null
          minutos_leitura: number | null
          nivel_linguagem: number | null
          ordem_colecao: number | null
          sinopse: string | null
          slug: string | null
          subtitulo: string | null
          tipo: Database["public"]["Enums"]["tipo_obra"] | null
          titulo: string | null
          tradutores: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "vitrine_livros"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      calcular_dominio_publico: { Args: { p_livro: number }; Returns: number }
      is_admin: { Args: never; Returns: boolean }
      is_anonima: { Args: never; Returns: boolean }
      sem_acento: { Args: { t: string }; Returns: string }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      estado_estante: "quero_ler" | "lendo" | "lido"
      grafia_leitor: "atual" | "original"
      papel_contribuidor: "autor" | "tradutor" | "organizador"
      status_livro: "rascunho" | "publicado" | "retido"
      tema_leitor: "claro" | "escuro" | "sepia"
      tipo_obra:
        | "romance"
        | "novela"
        | "conto"
        | "cronica"
        | "poesia"
        | "teatro"
        | "ensaio"
      variante_capa: "brand" | "deep" | "paper"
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
      estado_estante: ["quero_ler", "lendo", "lido"],
      grafia_leitor: ["atual", "original"],
      papel_contribuidor: ["autor", "tradutor", "organizador"],
      status_livro: ["rascunho", "publicado", "retido"],
      tema_leitor: ["claro", "escuro", "sepia"],
      tipo_obra: [
        "romance",
        "novela",
        "conto",
        "cronica",
        "poesia",
        "teatro",
        "ensaio",
      ],
      variante_capa: ["brand", "deep", "paper"],
    },
  },
} as const
