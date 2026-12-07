const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

router.use(autenticar);

// Todas as viagens: só líder e admin
router.get('/', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const r = await db.query('SELECT * FROM viagens ORDER BY data_viagem DESC, id_viagem DESC');
  res.json(r.rows);
});

// Viagens em que o usuário logado é passageiro previsto (precisa vir antes de /:id)
router.get('/minhas', async (req, res) => {
  const r = await db.query(
    `SELECT v.* FROM viagens v
       JOIN viagem_estudantes ve ON ve.id_viagem = v.id_viagem
      WHERE ve.id_estudante = $1
      ORDER BY v.data_viagem DESC, v.id_viagem DESC LIMIT 100`,
    [req.usuario.id]
  );
  res.json(r.rows);
});

router.get('/:id', async (req, res) => {
  if (req.usuario.perfil === 'ESTUDANTE') {
    const m = await db.query(
      'SELECT 1 FROM viagem_estudantes WHERE id_viagem=$1 AND id_estudante=$2',
      [req.params.id, req.usuario.id]
    );
    if (!m.rows[0]) return res.status(403).json({ erro: 'Você não está na lista desta viagem' });
  }
  const r = await db.query('SELECT * FROM viagens WHERE id_viagem=$1', [req.params.id]);
  if (!r.rows[0]) return res.status(404).json({ erro: 'Viagem não encontrada' });
  res.json(r.rows[0]);
});

router.post('/', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const { id_onibus, data_viagem, abertura_confirmacao, horario_limite } = req.body;
  if (!id_onibus || !data_viagem || !abertura_confirmacao || !horario_limite) {
    return res.status(400).json({ erro: 'Informe id_onibus, data_viagem, abertura_confirmacao e horario_limite' });
  }
  try {
    const r = await db.query(
      `INSERT INTO viagens (id_onibus, data_viagem, abertura_confirmacao, horario_limite)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [id_onibus, data_viagem, abertura_confirmacao, horario_limite]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23503') return res.status(400).json({ erro: 'Ônibus inexistente' });
    throw e;
  }
});

// Atualiza horários; é aqui que o líder registra a saida_real do ônibus
router.put('/:id', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const { abertura_confirmacao, horario_limite, saida_real } = req.body;
  const r = await db.query(
    `UPDATE viagens SET
       abertura_confirmacao = COALESCE($1, abertura_confirmacao),
       horario_limite       = COALESCE($2, horario_limite),
       saida_real           = COALESCE($3, saida_real)
     WHERE id_viagem=$4 RETURNING *`,
    [abertura_confirmacao || null, horario_limite || null, saida_real || null, req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ erro: 'Viagem não encontrada' });
  res.json(r.rows[0]);
});

router.delete('/:id', autorizar('ADMIN'), async (req, res) => {
  const r = await db.query('DELETE FROM viagens WHERE id_viagem=$1', [req.params.id]);
  if (!r.rowCount) return res.status(404).json({ erro: 'Viagem não encontrada' });
  res.status(204).send();
});

// Inclui um estudante na lista de passageiros previstos
router.post('/:id/estudantes', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const { id_estudante } = req.body;
  if (!id_estudante) return res.status(400).json({ erro: 'Informe id_estudante' });
  try {
    await db.query(
      'INSERT INTO viagem_estudantes (id_viagem, id_estudante) VALUES ($1,$2)',
      [req.params.id, id_estudante]
    );
    res.status(201).json({ id_viagem: Number(req.params.id), id_estudante });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Estudante já está na viagem' });
    if (e.code === '23503') return res.status(404).json({ erro: 'Viagem ou estudante inexistente' });
    throw e;
  }
});

// INDICADOR: alunos sem resposta (mesma lógica do SQL 2 da outra matéria)
router.get('/:id/pendentes', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const r = await db.query(
    `SELECT e.id_estudante, e.nome
       FROM viagem_estudantes ve
       JOIN estudantes e ON e.id_estudante = ve.id_estudante
      WHERE ve.id_viagem = $1
        AND NOT EXISTS (SELECT 1 FROM confirmacoes c
                         WHERE c.id_viagem = ve.id_viagem AND c.id_estudante = ve.id_estudante)
      ORDER BY e.nome`,
    [req.params.id]
  );
  res.json(r.rows);
});

// INDICADOR: resumo da viagem (considera só a resposta mais recente de cada aluno)
router.get('/:id/resumo', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const r = await db.query(
    `WITH ultima AS (
       SELECT DISTINCT ON (id_estudante) id_estudante, situacao
         FROM confirmacoes WHERE id_viagem = $1
        ORDER BY id_estudante, data_resposta DESC, id_confirmacao DESC)
     SELECT (SELECT COUNT(*) FROM viagem_estudantes WHERE id_viagem = $1)::int AS previstos,
            COUNT(*)::int AS responderam,
            COUNT(*) FILTER (WHERE situacao='LIBERADO')::int AS liberados,
            COUNT(*) FILTER (WHERE situacao='EM_AULA')::int  AS em_aula,
            COUNT(*) FILTER (WHERE situacao='NAO_VAI')::int  AS nao_vao
       FROM ultima`,
    [req.params.id]
  );
  const x = r.rows[0];
  res.json({
    ...x,
    sem_resposta: x.previstos - x.responderam,
    taxa_confirmacao: x.previstos ? Number((100 * x.responderam / x.previstos).toFixed(2)) : 0
  });
});

module.exports = router;
