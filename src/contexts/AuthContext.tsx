import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, supabaseConfigurado } from '../lib/supabase'
import type { Usuario } from '../types'

interface CadastroInput {
  nome: string
  email: string
  senha: string
  cpf: string
  telefone: string
  residencia: string
}

interface AuthContextValue {
  session: Session | null
  usuario: Usuario | null
  carregando: boolean
  entrar: (email: string, senha: string) => Promise<void>
  cadastrar: (dados: CadastroInput) => Promise<{ confirmarEmail: boolean }>
  sair: () => Promise<void>
  recarregarPerfil: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(true)

  async function carregarPerfil(authId?: string) {
    if (!authId) {
      setUsuario(null)
      return
    }
    const { data, error } = await supabase
      .from('Usuario')
      .select(`
        Id_Usuario, Auth_Id, Cpf, Nome, Telefone,
        morador:Morador!Morador_Id_Usuario_fkey(Residencia),
        zelador:Zelador!Zelador_Id_Usuario_fkey(Id_Usuario),
        eletricista:Eletricista!Eletricista_Id_Usuario_fkey(Id_Usuario),
        sindico:Sindico!Sindico_Id_Usuario_fkey(Id_Usuario)
      `)
      .eq('Auth_Id', authId)
      .single()
    if (error) throw new Error(`Não foi possível carregar o perfil: ${error.message}`)

    const relacao = <T,>(valor: T | T[] | null): T | null =>
      Array.isArray(valor) ? valor[0] ?? null : valor
    const morador = relacao(data.morador as { Residencia: string } | Array<{ Residencia: string }> | null)
    const tipo = morador
      ? 'morador'
      : relacao(data.zelador as object | object[] | null)
        ? 'zelador'
        : relacao(data.eletricista as object | object[] | null)
          ? 'eletricista'
          : relacao(data.sindico as object | object[] | null)
            ? 'sindico'
            : null

    if (!tipo) throw new Error('O usuário não possui especialização cadastrada no banco.')
    setUsuario({
      id: data.Id_Usuario as number,
      auth_id: data.Auth_Id as string,
      cpf: data.Cpf as string,
      nome: data.Nome as string,
      telefone: data.Telefone as string,
      tipo,
      residencia: morador?.Residencia ?? null,
    } satisfies Usuario)
  }

  useEffect(() => {
    if (!supabaseConfigurado) {
      setCarregando(false)
      return
    }

    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      try {
        await carregarPerfil(data.session?.user.id)
      } finally {
        setCarregando(false)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, novaSession) => {
      setSession(novaSession)
      if (!novaSession) setUsuario(null)
      else void carregarPerfil(novaSession.user.id)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function entrar(email: string, senha: string) {
    if (!supabaseConfigurado) throw new Error('Configure o Supabase antes de entrar.')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw new Error(error.message)
    setSession(data.session)
    await carregarPerfil(data.user.id)
  }

  async function cadastrar(dados: CadastroInput) {
    if (!supabaseConfigurado) throw new Error('Configure o Supabase antes de criar uma conta.')
    const { data, error } = await supabase.auth.signUp({
      email: dados.email,
      password: dados.senha,
      options: {
        data: {
          nome: dados.nome,
          cpf: dados.cpf.replace(/\D/g, ''),
          telefone: dados.telefone,
          residencia: dados.residencia,
        },
      },
    })
    if (error) throw new Error(error.message)

    // O gatilho documentado em supabase/schema.sql cria o perfil com segurança.
    if (data.session) {
      setSession(data.session)
      await carregarPerfil(data.user?.id)
    }
    return { confirmarEmail: !data.session }
  }

  async function sair() {
    if (supabaseConfigurado) await supabase.auth.signOut()
    setSession(null)
    setUsuario(null)
  }

  const value = {
    session,
    usuario,
    carregando,
    entrar,
    cadastrar,
    sair,
    recarregarPerfil: () => carregarPerfil(session?.user.id),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider')
  return context
}
