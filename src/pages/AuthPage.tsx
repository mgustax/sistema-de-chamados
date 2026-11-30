import { ArrowLeft, Building2, CheckCircle2, Eye, EyeOff, ShieldCheck, Wrench } from 'lucide-react'
import { FormEvent, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert } from '../components/Feedback'
import { Logo } from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'
import { supabaseConfigurado } from '../lib/supabase'

export function AuthPage() {
  const { session, entrar, cadastrar } = useAuth()
  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [form, setForm] = useState({ nome: '', email: '', senha: '', cpf: '', telefone: '', residencia: '' })

  if (session) return <Navigate to="/" replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    setErro('')
    setSucesso('')
    setEnviando(true)
    try {
      if (modo === 'entrar') {
        await entrar(form.email, form.senha)
      } else {
        const resultado = await cadastrar(form)
        if (resultado.confirmarEmail) {
          setSucesso('Conta criada! Confira seu e-mail para confirmar o cadastro e entrar.')
          setModo('entrar')
        }
      }
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível continuar.')
    } finally {
      setEnviando(false)
    }
  }

  function atualizar(campo: keyof typeof form, valor: string) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
  }

  return (
    <div className="auth-page">
      <section className="auth-brand">
        <Logo />
        <div className="auth-brand-copy">
          <span className="eyebrow"><span /> Cuidado que aproxima</span>
          <h1>Manutenção do condomínio, <em>sem complicação.</em></h1>
          <p>Abra chamados, acompanhe cada etapa e saiba quando tudo estiver resolvido.</p>
          <div className="brand-points">
            <span><CheckCircle2 /> Acompanhamento em tempo real</span>
            <span><ShieldCheck /> Seus dados protegidos</span>
            <span><Wrench /> Atendimento organizado</span>
          </div>
        </div>
        <p className="auth-footer">© 2026 Meu Chamado</p>
      </section>

      <main className="auth-form-area">
        <div className="auth-card">
          <span className="auth-mobile-mark"><Building2 /></span>
          {modo === 'cadastrar' && <button type="button" className="back-link auth-back-link" onClick={() => { setModo('entrar'); setErro(''); setSucesso('') }}><ArrowLeft size={18} /> Voltar para entrar</button>}
          <p className="overline">{modo === 'entrar' ? 'BEM-VINDO DE VOLTA' : 'ÁREA DO MORADOR'}</p>
          <h2>{modo === 'entrar' ? 'Entre na sua conta' : 'Crie sua conta'}</h2>
          <p className="auth-subtitle">{modo === 'entrar' ? 'Acesse para acompanhar seus chamados.' : 'Cadastre-se para solicitar manutenções.'}</p>

          {!supabaseConfigurado && <Alert tipo="aviso">O Supabase ainda não está configurado. Verifique as variáveis do arquivo .env.</Alert>}
          {erro && <Alert tipo="erro">{erro}</Alert>}
          {sucesso && <Alert tipo="sucesso">{sucesso}</Alert>}

          <form onSubmit={submit} className="form-stack">
            {modo === 'cadastrar' && <>
              <label>Nome completo<input autoComplete="name" value={form.nome} onChange={(e) => atualizar('nome', e.target.value)} required placeholder="Como devemos chamar você?" /></label>
              <div className="form-row">
                <label>CPF<input inputMode="numeric" maxLength={14} value={form.cpf} onChange={(e) => atualizar('cpf', e.target.value)} required placeholder="000.000.000-00" /></label>
                <label>Telefone<input type="tel" autoComplete="tel" maxLength={20} value={form.telefone} onChange={(e) => atualizar('telefone', e.target.value)} required placeholder="(81) 99999-9999" /></label>
              </div>
              <label>Residência<input value={form.residencia} onChange={(e) => atualizar('residencia', e.target.value)} required maxLength={100} placeholder="Ex.: Bloco B, apartamento 204" /></label>
            </>}
            <label>E-mail<input type="email" autoComplete="email" value={form.email} onChange={(e) => atualizar('email', e.target.value)} required placeholder="voce@exemplo.com" /></label>
            <label>Senha
              <span className="password-field">
                <input type={mostrarSenha ? 'text' : 'password'} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} minLength={6} value={form.senha} onChange={(e) => atualizar('senha', e.target.value)} required placeholder="Mínimo de 6 caracteres" />
                <button type="button" onClick={() => setMostrarSenha((v) => !v)} aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}>{mostrarSenha ? <EyeOff /> : <Eye />}</button>
              </span>
            </label>
            <button className="button button-primary button-wide" disabled={enviando}>{enviando ? 'Aguarde...' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}</button>
          </form>
          <p className="auth-switch">{modo === 'entrar' ? 'Ainda não tem uma conta?' : 'Já possui uma conta?'} <button onClick={() => { setModo(modo === 'entrar' ? 'cadastrar' : 'entrar'); setErro(''); setSucesso('') }}>{modo === 'entrar' ? 'Cadastre-se' : 'Entrar'}</button></p>
        </div>
      </main>
    </div>
  )
}
