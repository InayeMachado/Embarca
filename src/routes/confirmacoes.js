const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

const SITUACOES = ['LIBERADO', 'EM_AULA', 'NAO_VAI'];

router.use(autenticar);

// O aluno informa a PRÓPRIA situação (o id vem do token, não do corpo da requisição)
router.post('/viagens/:id/confirmacoes', async (req, res) => {
  const { situacao, motivo_ausencia } = req.body;
  if (!SITUACOES.includes(situacao)) {
    return res.status(400).json({ erro: 'situacao deve ser LIBERADO, EM_AULA ou NAO_VAI' });
  }
  const prev = await db.query(
    'SELECT 1 FROM viagem_estudantes WHERE id_viagem=$1 AND id_estudante=$2',
    [req.params.id, req.usuario.id]
  );
  if (!prev.rows[0]) return res.status(403).json({ erro: 'Você não está na lista desta viagem' });

  const r = await db.query(
    `INSERT INTO confirmacoes (id_viagem, id_estudante, situacao, motivo_ausencia)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.params.id, req.usuario.id, situacao, situacao === 'NAO_VAI' ? motivo_ausencia || null : null]
  );
  res.status(201).json(r.rows[0]);
});

// Todas as respostas da viagem (líder e admin)
router.get('/viagens/:id/confirmacoes', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const r = await db.query(
    `SELECT c.*, e.nome FROM confirmacoes c
       JOIN estudantes e ON e.id_estudante = c.id_estudante
      WHERE c.id_viagem=$1 ORDER BY c.data_resposta DESC`,
    [req.params.id]
  );
  res.json(r.rows);
});

// Minhas respostas
router.get('/confirmacoes/minhas', async (req, res) => {
  const r = await db.query(
    'SELECT * FROM confirmacoes WHERE id_estudante=$1 ORDER BY data_resposta DESC',
    [req.usuario.id]
  );
  res.json(r.rows);
});

// Alterar uma resposta: somente o dono dela
router.put('/confirmacoes/:id', async (req, res) => {
  const { situacao, motivo_ausencia } = req.body;
  if (!SITUACOES.includes(situacao)) {
    return res.status(400).json({ erro: 'situacao deve ser LIBERADO, EM_AULA ou NAO_VAI' });
  }
  const r = await db.query(
    `UPDATE confirmacoes SET situacao=$1, motivo_ausencia=$2, data_resposta=NOW()
      WHERE id_confirmacao=$3 AND id_estudante=$4 RETURNING *`,
    [situacao, situacao === 'NAO_VAI' ? motivo_ausencia || null : null, req.params.id, req.usuario.id]
  );
  if (!r.rows[0]) return res.status(404).json({ erro: 'Confirmação não encontrada (ou não é sua)' });
  res.json(r.rows[0]);
});

router.delete('/confirmacoes/:id', autorizar('ADMIN'), async (req, res) => {
  const r = await db.query('DELETE FROM confirmacoes WHERE id_confirmacao=$1', [req.params.id]);
  if (!r.rowCount) return res.status(404).json({ erro: 'Confirmação não encontrada' });
  res.status(204).send();
});

module.exports = router;
