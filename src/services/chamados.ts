import { exigirSupabaseConfigurado, supabase } from '../lib/supabase'
import type { Chamado, ChamadoInput, LocalCondominio, StatusChamado } from '../types'

const CAMPOS_CHAMADO = `
  Id_Chamado,
  Data_Abertura,
  Requisicao,
  Status,
  Id_Local,
  Id_Usuario_Morador,
  Id_Usuario_Atendente,
  local:Local!Chamado_Id_Local_fkey(Id_Local, Nome),
  morador:Morador!Chamado_Id_Usuario_Morador_fkey(
    Id_Usuario,
    Residencia,
    usuario:Usuario!Morador_Id_Usuario_fkey(Id_Usuario, Nome)
  ),
  atendente:Usuario!Chamado_Id_Usuario_Atendente_fkey(Id_Usuario, Nome)
`

interface RegistroChamado {
  Id_Chamado: number
  Data_Abertura: string
  Requisicao: string
  Status: StatusChamado
  Id_Local: number
  Id_Usuario_Morador: number
  Id_Usuario_Atendente: number | null
  local?: { Id_Local: number; Nome: string } | null
  morador?: {
    Id_Usuario: number
    Residencia: string
    usuario?: { Id_Usuario: number; Nome: string } | null
  } | null
  atendente?: { Id_Usuario: number; Nome: string } | null
}

function verificar(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

function mapearChamado(registro: RegistroChamado): Chamado {
  return {
    id: registro.Id_Chamado,
    requisicao: registro.Requisicao,
    status: registro.Status,
    data_abertura: registro.Data_Abertura,
    morador_id: registro.Id_Usuario_Morador,
    local_id: registro.Id_Local,
    atendente_id: registro.Id_Usuario_Atendente,
    local: registro.local ? { id: registro.local.Id_Local, nome: registro.local.Nome } : null,
    morador: registro.morador ? {
      id: registro.morador.Id_Usuario,
      nome: registro.morador.usuario?.Nome ?? 'Morador',
      residencia: registro.morador.Residencia,
    } : null,
    atendente: registro.atendente ? {
      id: registro.atendente.Id_Usuario,
      nome: registro.atendente.Nome,
    } : null,
  }
}

export async function listarLocais(): Promise<LocalCondominio[]> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase.from('Local').select('Id_Local, Nome').order('Nome')
  verificar(error)
  return (data ?? []).map((local) => ({ id: local.Id_Local as number, nome: local.Nome as string }))
}

export async function listarMeusChamados(moradorId: number): Promise<Chamado[]> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .select(CAMPOS_CHAMADO)
    .eq('Id_Usuario_Morador', moradorId)
    .order('Data_Abertura', { ascending: false })
  verificar(error)
  return (data ?? []).map((item) => mapearChamado(item as unknown as RegistroChamado))
}

export async function buscarChamado(id: number | string): Promise<Chamado> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .select(CAMPOS_CHAMADO)
    .eq('Id_Chamado', id)
    .single()
  verificar(error)
  return mapearChamado(data as unknown as RegistroChamado)
}

export async function criarChamado(moradorId: number, chamado: ChamadoInput): Promise<Chamado> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .insert({
      Requisicao: chamado.requisicao,
      Id_Local: chamado.local_id,
      Id_Usuario_Morador: moradorId,
      Status: 'Aberto' satisfies StatusChamado,
      Id_Usuario_Atendente: null,
    })
    .select(CAMPOS_CHAMADO)
    .single()
  verificar(error)
  return mapearChamado(data as unknown as RegistroChamado)
}

export async function editarChamado(
  id: number | string,
  moradorId: number,
  chamado: ChamadoInput,
): Promise<Chamado> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .update({ Requisicao: chamado.requisicao, Id_Local: chamado.local_id })
    .eq('Id_Chamado', id)
    .eq('Id_Usuario_Morador', moradorId)
    .eq('Status', 'Aberto')
    .select(CAMPOS_CHAMADO)
    .single()
  verificar(error)
  return mapearChamado(data as unknown as RegistroChamado)
}

export async function excluirChamado(id: number, moradorId: number): Promise<void> {
  exigirSupabaseConfigurado()
  const { error } = await supabase
    .from('Chamado')
    .delete()
    .eq('Id_Chamado', id)
    .eq('Id_Usuario_Morador', moradorId)
    .eq('Status', 'Aberto')
  verificar(error)
}

export async function listarFilaDaEquipe(funcionarioId: number): Promise<Chamado[]> {
  exigirSupabaseConfigurado()
  const [disponiveis, assumidos] = await Promise.all([
    supabase.from('Chamado').select(CAMPOS_CHAMADO).eq('Status', 'Aberto').order('Data_Abertura'),
    supabase
      .from('Chamado')
      .select(CAMPOS_CHAMADO)
      .eq('Id_Usuario_Atendente', funcionarioId)
      .order('Data_Abertura', { ascending: false }),
  ])
  verificar(disponiveis.error)
  verificar(assumidos.error)
  const unicos = new Map<number, Chamado>()
  for (const item of [...(disponiveis.data ?? []), ...(assumidos.data ?? [])]) {
    const chamado = mapearChamado(item as unknown as RegistroChamado)
    unicos.set(chamado.id, chamado)
  }
  return [...unicos.values()]
}

export async function aceitarChamado(id: number, funcionarioId: number): Promise<Chamado> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .update({ Id_Usuario_Atendente: funcionarioId, Status: 'Aceito' satisfies StatusChamado })
    .eq('Id_Chamado', id)
    .eq('Status', 'Aberto')
    .is('Id_Usuario_Atendente', null)
    .select(CAMPOS_CHAMADO)
    .maybeSingle()
  verificar(error)
  if (!data) throw new Error('Este chamado acabou de ser assumido por outro atendente.')
  return mapearChamado(data as unknown as RegistroChamado)
}

export async function marcarComoFeito(id: number, funcionarioId: number): Promise<Chamado> {
  exigirSupabaseConfigurado()
  const { data, error } = await supabase
    .from('Chamado')
    .update({ Status: 'Feito' satisfies StatusChamado })
    .eq('Id_Chamado', id)
    .eq('Status', 'Aceito')
    .eq('Id_Usuario_Atendente', funcionarioId)
    .select(CAMPOS_CHAMADO)
    .single()
  verificar(error)
  return mapearChamado(data as unknown as RegistroChamado)
}
