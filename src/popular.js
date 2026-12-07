// Gera os dados fictícios (mais de 5 mil linhas por tabela) no banco apontado por DATABASE_URL.
// Uso: npm run popular
const fs = require('fs');
const path = require('path');
const db = require('./db');

(async () => {
  try {
    const u = await db.query("SELECT COUNT(*)::int AS n FROM estudantes WHERE email = 'maria@teste.com'").catch(() => null);
    if (!u || !u.rows[0].n) {
      console.error('Os usuários de teste não existem. Rode antes: npm run setup (ou faça o deploy da API).');
      process.exit(1);
    }
    console.log('Gerando os dados... pode levar de 10 a 60 segundos.');
    const res = await db.query(fs.readFileSync(path.join(__dirname, '..', 'banco', 'gerar_dados_5k.sql'), 'utf8'));
    const ultimo = Array.isArray(res) ? res[res.length - 1] : res;
    console.table(ultimo.rows);
    await db.end();
  } catch (e) {
    console.error('Falha ao gerar os dados:', e.message);
    process.exit(1);
  }
})();
