// Conexão com o PostgreSQL. Todas as rotas importam este arquivo.
require('dotenv').config();
const { Pool } = require('pg');

let url = process.env.DATABASE_URL || '';
// Banco do Render acessado de fora (URL externa) exige conexão segura (TLS).
// Dentro do Render (URL interna) e no seu computador (localhost) não precisa.
const remoto = /render\.com|sslmode=/.test(url);
if (remoto) url = url.split('?')[0];

const pool = new Pool({ connectionString: url, ssl: remoto ? { rejectUnauthorized: false } : undefined });
// Se o banco cair ou reiniciar, a API registra o erro em vez de desligar.
pool.on('error', (e) => console.error('Erro na conexão com o banco:', e.message));

module.exports = pool;
