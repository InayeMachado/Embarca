const router = require('express').Router();
const db = require('../db');
const { autenticar, autorizar } = require('../middlewares/auth');

router.use(autenticar);

router.get('/', async (req, res) => {
  const r = await db.query('SELECT * FROM onibus ORDER BY id_onibus');
  res.json(r.rows);
});

router.get('/:id', async (req, res) => {
  const r = await db.query('SELECT * FROM onibus WHERE id_onibus=$1', [req.params.id]);
  if (!r.rows[0]) return res.status(404).json({ erro: 'Ônibus não encontrado' });
  res.json(r.rows[0]);
});

router.post('/', autorizar('ADMIN'), async (req, res) => {
  const { identificacao, destino } = req.body;
  if (!identificacao || !destino) return res.status(400).json({ erro: 'Informe identificacao e destino' });
  const r = await db.query(
    'INSERT INTO onibus (identificacao, destino) VALUES ($1,$2) RETURNING *',
    [identificacao, destino]
  );
  res.status(201).json(r.rows[0]);
});

router.put('/:id', autorizar('ADMIN'), async (req, res) => {
  const { identificacao, destino } = req.body;
  if (!identificacao || !destino) return res.status(400).json({ erro: 'Informe identificacao e destino' });
  const r = await db.query(
    'UPDATE onibus SET identificacao=$1, destino=$2 WHERE id_onibus=$3 RETURNING *',
    [identificacao, destino, req.params.id]
  );
  if (!r.rows[0]) return res.status(404).json({ erro: 'Ônibus não encontrado' });
  res.json(r.rows[0]);
});

router.delete('/:id', autorizar('ADMIN'), async (req, res) => {
  try {
    const r = await db.query('DELETE FROM onibus WHERE id_onibus=$1', [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ erro: 'Ônibus não encontrado' });
    res.status(204).send();
  } catch (e) {
    if (e.code === '23503') return res.status(409).json({ erro: 'Ônibus possui viagens cadastradas' });
    throw e;
  }
});

module.exports = router;
