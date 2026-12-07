const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

// Todas as rotas de embarque exigem login E perfil LIDER ou ADMIN
router.use('/viagens/:id/embarques', autenticar, autorizar('LIDER', 'ADMIN'));

// Líder registra que o aluno entrou no ônibus
router.post('/viagens/:id/embarques', async (req, res) => {
  const { id_estudante } = req.body;
  if (!id_estudante) return res.status(400).json({ erro: 'Informe id_estudante' });
  try {
    const r = await db.query(
      'INSERT INTO embarques (id_viagem, id_estudante) VALUES ($1,$2) RETURNING *',
      [req.params.id, id_estudante]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Embarque já registrado' });
    if (e.code === '23503') return res.status(400).json({ erro: 'Estudante não está na lista desta viagem' });
    throw e;
  }
});

router.get('/viagens/:id/embarques', async (req, res) => {
  const r = await db.query(
    `SELECT em.*, e.nome FROM embarques em
       JOIN estudantes e ON e.id_estudante = em.id_estudante
      WHERE em.id_viagem=$1 ORDER BY em.horario_embarque`,
    [req.params.id]
  );
  res.json(r.rows);
});

router.delete('/viagens/:id/embarques/:idEstudante', async (req, res) => {
  const r = await db.query(
    'DELETE FROM embarques WHERE id_viagem=$1 AND id_estudante=$2',
    [req.params.id, req.params.idEstudante]
  );
  if (!r.rowCount) return res.status(404).json({ erro: 'Embarque não encontrado' });
  res.status(204).send();
});

module.exports = router;
