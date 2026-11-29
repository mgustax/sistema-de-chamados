# Meu Chamado

Interface web para cadastro e acompanhamento de chamados de manutenção em condomínios. O projeto foi desenvolvido para uma demonstração ao vivo de CRUD com persistência no PostgreSQL do Supabase.

## Stack

- React 18, TypeScript e Vite
- Supabase Auth + `@supabase/supabase-js`
- PostgreSQL com Row-Level Security (RLS)
- CSS responsivo, fonte Inter local e ícones Lucide

## Rodar localmente

Pré-requisitos: Node.js 20 ou superior e um projeto no Supabase.

```bash
npm install
copy .env.example .env
npm run dev
```

No PowerShell, `Copy-Item .env.example .env` faz a mesma cópia. Preencha no `.env`:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICAVEL
```

Use somente a chave publicável (`anon`/publishable) no frontend. Nunca coloque `service_role` no Vite: qualquer variável `VITE_*` é enviada ao navegador.

No Supabase SQL Editor, execute [supabase/schema.sql](supabase/schema.sql) para criar o contrato de referência, o gatilho de perfil, índices e políticas RLS. Em **Authentication > URL Configuration**, inclua a URL local e a URL da Vercel nos redirects permitidos.

## Contrato do banco

A aplicação segue o modelo conceitual e lógico acadêmico. O campo `Auth_Id` é o único atributo técnico adicional e relaciona o usuário do modelo com `auth.users` do Supabase:

| Tabela | Campos usados pela aplicação |
| --- | --- |
| `Usuario` | `Id_Usuario`, `Auth_Id`, `Cpf`, `Nome`, `Telefone` |
| `Morador` | `Id_Usuario`, `Residencia` |
| `Zelador` | `Id_Usuario` |
| `Eletricista` | `Id_Usuario` |
| `Sindico` | `Id_Usuario` |
| `Local` | `Id_Local`, `Nome` |
| `Chamado` | `Id_Chamado`, `Data_Abertura`, `Requisicao`, `Status`, `Id_Usuario_Atendente`, `Id_Usuario_Morador`, `Id_Local` |

O SQL usa especialização total e disjunta: todo `Usuario` deve estar em exatamente uma das tabelas `Morador`, `Zelador`, `Eletricista` ou `Sindico`. O cadastro público sempre cria um morador.

Para transformar uma conta cadastrada em atendente, obtenha seu `Id_Usuario`, remova sua especialização de morador e insira a especialização correta. Exemplo:

```sql
delete from public."Morador" where "Id_Usuario" = 2;
insert into public."Eletricista" ("Id_Usuario") values (2);
```

## Fluxos implementados

- Login e cadastro de morador com Supabase Auth, incluindo CPF, telefone e residência.
- Registro em `Usuario` e especialização em `Morador` criados por gatilho.
- Morador: lista, busca, filtro, detalhes, criação, edição e exclusão com confirmação.
- Chamado novo sempre nasce `Aberto` e sem atendente.
- Zelador, eletricista e síndico: fila aberta, aceite dos chamados compatíveis com sua função e conclusão do atendimento.
- Aceite atômico por `UPDATE ... WHERE status = 'Aberto' AND atendente_id IS NULL`; apenas uma atualização concorrente retorna uma linha.
- RLS por especialização e trigger de validação das transições de estado.
- Estados de carregamento, vazio, erro, sucesso e configuração pendente.
- Layout lateral no desktop e cartões/cabeçalho adaptados para celular.

As operações de banco relacionadas aos chamados estão centralizadas em [src/services/chamados.ts](src/services/chamados.ts), facilitando a apresentação do fluxo.

## Verificações e build

```bash
npm run lint
npm run build
npm run preview
```

Um roteiro recomendado para a apresentação:

1. criar/entrar com um morador;
2. abrir um chamado e confirmar que aparece na lista e no Table Editor;
3. editar e excluir um chamado ainda aberto;
4. entrar como zelador, eletricista ou síndico;
5. aceitar o chamado e marcá-lo como feito;
6. voltar ao morador e confirmar o novo status.

## Publicar na Vercel

Importe o repositório na Vercel com framework **Vite**, build `npm run build` e diretório de saída `dist`. Cadastre as duas variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. O `vercel.json` já redireciona rotas da SPA para `index.html`.
