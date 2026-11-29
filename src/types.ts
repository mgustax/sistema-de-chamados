export type StatusChamado = 'Aberto' | 'Aceito' | 'Feito'
export type TipoUsuario = 'morador' | 'zelador' | 'eletricista' | 'sindico'

export interface Usuario {
  id: number
  auth_id: string
  cpf: string
  nome: string
  telefone: string
  tipo: TipoUsuario
  residencia: string | null
}

export interface LocalCondominio {
  id: number
  nome: string
}

export interface Chamado {
  id: number
  requisicao: string
  status: StatusChamado
  data_abertura: string
  morador_id: number
  local_id: number
  atendente_id: number | null
  local?: LocalCondominio | null
  morador?: Pick<Usuario, 'id' | 'nome' | 'residencia'> | null
  atendente?: Pick<Usuario, 'id' | 'nome'> | null
}

export interface ChamadoInput {
  requisicao: string
  local_id: number | ''
}
