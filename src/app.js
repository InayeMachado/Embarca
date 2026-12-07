require('dotenv').config();
const express = require('express');

// Express 4 não captura erros de funções async (ex.: banco desligado) e a API cairia.
// Este trecho repassa o erro ao tratador do final do arquivo, que responde 500.
const Layer = require('express/lib/router/layer');
Layer.prototype.handle_request = function (req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return next();
  try {
    const r = fn(req, res, next);
    if (r && typeof r.catch === 'function') r.catch(next);
  } catch (e) { next(e); }
};

const app = express();
app.use(express.json());

// Serve o front-end (pasta public) em http://localhost:3000
app.use(express.static(require('path').join(__dirname, '..', 'public')));

app.get('/api', (req, res) => res.json({ mensagem: 'API do Transporte Estudantil no ar' }));

app.use('/auth', require('./routes/auth'));
app.use('/estudantes', require('./routes/estudantes'));
app.use('/onibus', require('./routes/onibus'));
app.use('/viagens', require('./routes/viagens'));
app.use('/indicadores', require('./routes/indicadores'));
app.use(require('./routes/confirmacoes'));
app.use(require('./routes/embarques'));

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// Qualquer erro inesperado cai aqui
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API rodando em http://localhost:${PORT}`));
