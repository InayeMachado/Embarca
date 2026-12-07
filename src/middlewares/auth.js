const jwt = require('jsonwebtoken');

// AUTENTICAÇÃO: "quem é você?" -> confere o token enviado no cabeçalho
function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado' });
  }
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, perfil }
    next();
  } catch (e) {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
}

// AUTORIZAÇÃO: "você pode fazer isso?" -> confere o perfil do usuário
function autorizar(...perfisPermitidos) {
  return (req, res, next) => {
    if (!perfisPermitidos.includes(req.usuario.perfil)) {
      return res.status(403).json({ erro: 'Sem permissão para esta ação' });
    }
    next();
  };
}

module.exports = { autenticar, autorizar };
