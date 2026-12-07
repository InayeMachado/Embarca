const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

// Os 6 indicadores: as mesmas consultas SQL da apresentação.
// Só líder e admin podem consultar.
router.use(autenticar, autorizar('LIDER', 'ADMIN'));

const SQL = {
  confirmacao: `SELECT ROUND(100.0 *
  COUNT(DISTINCT c.id_estudante) /
  NULLIF(COUNT(DISTINCT ve.id_estudante),0),2)
  AS taxa_confirmacao
FROM viagem_estudantes ve
LEFT JOIN confirmacoes c
  ON c.id_viagem = ve.id_viagem
 AND c.id_estudante = ve.id_estudante
WHERE ve.id_viagem = $1;`,
  semResposta: `SELECT e.id_estudante, e.nome
FROM viagem_estudantes ve
JOIN estudantes e
  ON e.id_estudante = ve.id_estudante
WHERE ve.id_viagem = $1
  AND NOT EXISTS (
    SELECT 1 FROM confirmacoes c
    WHERE c.id_viagem = ve.id_viagem
      AND c.id_estudante = ve.id_estudante)
ORDER BY e.nome;`,
  utilizacao: `SELECT ROUND(100.0 *
  COUNT(em.id_estudante) /
  NULLIF(COUNT(ve.id_estudante),0),2)
  AS taxa_utilizacao
FROM viagem_estudantes ve
LEFT JOIN embarques em
  ON em.id_viagem = ve.id_viagem
 AND em.id_estudante = ve.id_estudante
WHERE ve.id_viagem = $1;`,
  pontualidade: `SELECT ROUND(100.0 * COUNT(*) FILTER (
  WHERE saida_real <= horario_limite)
  / NULLIF(COUNT(*),0),2)
  AS percentual_pontualidade
FROM viagens
WHERE saida_real IS NOT NULL;`,
  tempoMedio: `WITH primeiras AS (
  SELECT id_viagem, id_estudante,
    MIN(data_resposta) AS primeira
  FROM confirmacoes
  GROUP BY id_viagem, id_estudante)
SELECT ROUND(AVG(EXTRACT(EPOCH FROM
  (p.primeira - v.abertura_confirmacao))
  / 60.0)::NUMERIC, 2) AS tempo_medio_min
FROM primeiras p
JOIN viagens v ON v.id_viagem = p.id_viagem
WHERE p.primeira >= v.abertura_confirmacao;`,
  motivos: `WITH ultima AS (
  SELECT DISTINCT ON (id_viagem, id_estudante)
    situacao, motivo_ausencia
  FROM confirmacoes
  ORDER BY id_viagem, id_estudante,
    data_resposta DESC, id_confirmacao DESC)
SELECT COALESCE(motivo_ausencia,'Nao informado')
    AS motivo,
  COUNT(*) AS quantidade,
  ROUND(100.0 * COUNT(*) /
    SUM(COUNT(*)) OVER (), 2) AS percentual
FROM ultima
WHERE situacao = 'NAO_VAI'
GROUP BY 1
ORDER BY quantidade DESC;`
};

const num = (v) => (v === null || v === undefined ? null : Number(v));
const texto = (sql, id) => sql.replace(/\$1/g, String(id)); // SQL pronto para colar no DBeaver

function idDaViagem(req, res) {
  const id = parseInt(req.params.idViagem, 10);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ erro: 'Informe o id da viagem na URL' });
    return null;
  }
  return id;
}

// 1 - Taxa de confirmação (por viagem)
router.get('/taxa-confirmacao/:idViagem', async (req, res) => {
  const id = idDaViagem(req, res); if (!id) return;
  const r = await db.query(SQL.confirmacao, [id]);
  res.json({ indicador: 'Taxa de confirmação', id_viagem: id,
    taxa_confirmacao: num(r.rows[0].taxa_confirmacao), consulta_sql: texto(SQL.confirmacao, id) });
});

// 2 - Alunos sem resposta (por viagem)
router.get('/sem-resposta/:idViagem', async (req, res) => {
  const id = idDaViagem(req, res); if (!id) return;
  const r = await db.query(SQL.semResposta, [id]);
  res.json({ indicador: 'Alunos sem resposta', id_viagem: id,
    quantidade: r.rows.length, alunos: r.rows, consulta_sql: texto(SQL.semResposta, id) });
});

// 3 - Taxa de utilização (por viagem)
router.get('/taxa-utilizacao/:idViagem', async (req, res) => {
  const id = idDaViagem(req, res); if (!id) return;
  const r = await db.query(SQL.utilizacao, [id]);
  res.json({ indicador: 'Taxa de utilização', id_viagem: id,
    taxa_utilizacao: num(r.rows[0].taxa_utilizacao), consulta_sql: texto(SQL.utilizacao, id) });
});

// 4 - Pontualidade do ônibus (todas as viagens realizadas)
router.get('/pontualidade', async (req, res) => {
  const r = await db.query(SQL.pontualidade);
  res.json({ indicador: 'Pontualidade do ônibus',
    percentual_pontualidade: num(r.rows[0].percentual_pontualidade), consulta_sql: SQL.pontualidade });
});

// 5 - Tempo médio de resposta (todas as viagens)
router.get('/tempo-medio-resposta', async (req, res) => {
  const r = await db.query(SQL.tempoMedio);
  res.json({ indicador: 'Tempo médio de resposta',
    tempo_medio_minutos: num(r.rows[0].tempo_medio_min), consulta_sql: SQL.tempoMedio });
});

// 6 - Motivos de ausência (todas as viagens)
router.get('/motivos-ausencia', async (req, res) => {
  const r = await db.query(SQL.motivos);
  res.json({ indicador: 'Motivos de ausência',
    motivos: r.rows.map((m) => ({ motivo: m.motivo, quantidade: num(m.quantidade), percentual: num(m.percentual) })),
    consulta_sql: SQL.motivos });
});

module.exports = router;
