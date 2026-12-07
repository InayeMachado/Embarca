# API – Sistema de Gestão do Transporte Estudantil

API REST em Node.js + Express + PostgreSQL com autenticação JWT e autorização por perfil.

## Como rodar
1. Crie o banco `transporte` no PostgreSQL e execute `schema.sql`.
2. Copie `.env.example` para `.env` e ajuste `DATABASE_URL` e `JWT_SECRET`.
3. `npm install`
4. `npm run seed`  (cria admin, líder e 2 alunos; senha de todos: `123456`)
5. `npm start`  -> http://localhost:3000
6. Importe `Transporte.postman_collection.json` no Postman ou Insomnia.

## Resources
auth, estudantes, onibus, viagens, confirmacoes, embarques

## Perfis
ESTUDANTE, LIDER, ADMIN (ver `src/middlewares/auth.js` e as rotas)

## Front-end, indicadores e perfis
Com a API rodando, abra http://localhost:3000 e entre com email e senha. Cada perfil vê só o que pode usar:
estudante (responder a própria viagem), líder (viagens, embarques, resumo e indicadores) e admin (tudo, mais ônibus e perfis).
Indicadores (líder e admin): GET /indicadores/taxa-confirmacao/:idViagem, /sem-resposta/:idViagem, /taxa-utilizacao/:idViagem,
/pontualidade, /tempo-medio-resposta, /motivos-ausencia (cada resposta traz a consulta SQL em consulta_sql).
Viagens: GET /viagens (líder e admin) e GET /viagens/minhas (viagens do usuário logado).

## Publicar no Render
Build Command: `npm install` · Start Command: `npm run setup && npm start`.
Variáveis de ambiente: `DATABASE_URL` (Internal Database URL do PostgreSQL do Render), `JWT_SECRET` e, opcionalmente, `SEED_SENHA`.
`npm run setup` cria as tabelas (se não existirem) e os usuários de teste; `npm run popular` gera os dados de volume (rodar no computador com `DATABASE_URL` externa).
