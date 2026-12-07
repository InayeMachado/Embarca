// Prepara o banco: cria as tabelas (se ainda não existirem) e os usuários de teste.
// É seguro rodar várias vezes. No Render roda antes de ligar a API (npm run setup).
const fs = require('fs');
const path = require('path');
const db = require('./db');

(async () => {
  try {
    const r = await db.query("SELECT to_regclass('public.estudantes') AS t");
    if (!r.rows[0].t) {
      await db.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));
      console.log('Tabelas criadas.');
    } else {
      console.log('Tabelas já existem.');
    }
    require('./seed'); // cria os usuários de teste (não duplica) e encerra a conexão
  } catch (e) {
    console.error('Falha ao preparar o banco:', e.message);
    process.exit(1);
  }
})();
