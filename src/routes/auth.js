const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

// POST /auth/register -> cria uma conta de ESTUDANTE
router.post('/register', async (req, res) => {
  const { nome, matricula, email, senha } = req.body;
  if (!nome || !matricula || !email || !senha) {
    return res.status(400).json({ erro: 'Informe nome, matricula, email e senha' });
  }
  if (senha.length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter ao menos 6 caracteres' });
  }
  const senhaHash = await bcrypt.hash(senha, 10); // nunca guardamos a senha pura
  try {
    const r = await db.query(
      `INSERT INTO estudantes (nome, matricula, email, senha_hash)
       VALUES ($1,$2,$3,$4)
       RETURNING id_estudante, nome, matricula, email, perfil`,
      [nome, matricula, email, senhaHash]
    );
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Email ou matrícula já cadastrados' });
    throw e;
  }
});

// POST /auth/login -> devolve o token JWT
router.post('/login', async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) return res.status(400).json({ erro: 'Informe email e senha' });

  const r = await db.query('SELECT * FROM estudantes WHERE email = $1', [email]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(senha, u.senha_hash))) {
    return res.status(401).json({ erro: 'Email ou senha inválidos' });
  }
  const token = jwt.sign({ id: u.id_estudante, perfil: u.perfil }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, perfil: u.perfil });
});

module.exports = router;
