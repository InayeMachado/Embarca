// Cria usuários e dados de exemplo. Rode com: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

async function main() {
  const senha = process.env.SEED_SENHA || '123456'; // no Render, defina SEED_SENHA para trocar a senha de teste
  const hash = await bcrypt.hash(senha, 10);
  const usuarios = [
    ['Administrador', '0001', 'admin@teste.com', 'ADMIN'],
    ['Lider da Turma', '0002', 'lider@teste.com', 'LIDER'],
    ['Aluna Maria', '0003', 'maria@teste.com', 'ESTUDANTE'],
    ['Aluno Joao', '0004', 'joao@teste.com', 'ESTUDANTE']
  ];
  for (const [nome, mat, email, perfil] of usuarios) {
    await db.query(
      `INSERT INTO estudantes (nome, matricula, email, senha_hash, perfil)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING`,
      [nome, mat, email, hash, perfil]
    );
  }
  console.log('Usuários criados' + (process.env.SEED_SENHA ? '.' : ' (senha de todos: 123456)'));
  console.log('  admin@teste.com | lider@teste.com | maria@teste.com | joao@teste.com');
  await db.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
