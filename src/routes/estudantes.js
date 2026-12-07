const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

const CAMPOS = 'id_estudante, nome, matricula, email, perfil';

router.use(autenticar);

// Lista todos (líder e admin)
router.get('/', autorizar('LIDER', 'ADMIN'), async (req, res) => {
  const r = await db.query(`SELECT ${CAMPOS} FROM estudantes ORDER BY nome`);
  res.json(r.rows);
});

// Busca um (o próprio estudante, líder ou admin)
router.get('/:id', async (req, res) => {
  if (req.usuario.perfil === 'ESTUDANTE' && String(req.usuario.id) !== req.params.id) {
    return res.status(403).json({ erro: 'Sem permissão' });
  }
  const r = await db.query(`SELECT ${CAMPOS} FROM estudantes WHERE id_estudante = $1`, [req.params.id]);
  if (!r.rows[0]) return res.status(404).json({ erro: 'Estudante não encontrado' });
  res.json(r.rows[0]);
});

// Atualiza nome/email (o próprio estudante ou admin)
router.put('/:id', async (req, res) => {
  if (req.usuario.perfil !== 'ADMIN' && String(req.usuario.id) !== req.params.id) {
    return res.status(403).json({ erro: 'Sem permissão' });
  }
  const { nome, email } = req.body;
  if (!nome || !email) return res.status(400).json({ erro: 'Informe nome e email' });
  const r = await db.query(
    `UPDATE estudantes SET nome=$1, email=$2 WHERE id_estudante=$3 RETURNING ${CAMPOS}`,
    [nome, email, req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ erro: 'Estudante não encontrado' });
  res.json(r.rows[0]);
});

// Muda o perfil (somente admin)
router.patch('/:id/perfil', autorizar('ADMIN'), async (req, res) => {
  const { perfil } = req.body;
  if (!['ESTUDANTE', 'LIDER', 'ADMIN'].includes(perfil)) {
    return res.status(400).json({ erro: 'Perfil deve ser ESTUDANTE, LIDER ou ADMIN' });
  }
  const r = await db.query(
    `UPDATE estudantes SET perfil=$1 WHERE id_estudante=$2 RETURNING ${CAMPOS}`,
    [perfil, req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ erro: 'Estudante não encontrado' });
  res.json(r.rows[0]);
});

// Exclui (somente admin)
router.delete('/:id', autorizar('ADMIN'), async (req, res) => {
  const r = await db.query('DELETE FROM estudantes WHERE id_estudante=$1', [req.params.id]);
  if (!r.rowCount) return res.status(404).json({ erro: 'Estudante não encontrado' });
  res.status(204).send();
});

module.exports = router;
