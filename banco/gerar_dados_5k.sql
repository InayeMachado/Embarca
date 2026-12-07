-- =====================================================================
-- GERADOR DE DADOS FICTÍCIOS (mais de 5.000 linhas por tabela)
-- Banco: transporte   |   Executar com ALT + X no DBeaver (script inteiro)
--
-- ATENÇÃO: o script apaga os dados de teste de onibus, viagens,
-- viagem_estudantes, confirmacoes e embarques (os 4 usuários de teste
-- continuam). Pode ser executado de novo quantas vezes quiser.
-- =====================================================================

SELECT setseed(0.42);   -- deixa os números aleatórios repetíveis

-- 1) Limpeza -----------------------------------------------------------
TRUNCATE confirmacoes, embarques, viagem_estudantes, viagens, onibus RESTART IDENTITY CASCADE;
DELETE FROM estudantes WHERE email LIKE '%@sintetico.com';

-- 2) onibus: 5.000 linhas ---------------------------------------------
INSERT INTO onibus (identificacao, destino)
SELECT 'Onibus ' || LPAD(g::text, 4, '0'),
       (ARRAY['Xanxere','Xaxim','Concordia','Pinhalzinho','Palmitos','Seara',
              'Quilombo','Guatambu','Coronel Freitas','Nova Erechim'])[1 + g % 10]
FROM generate_series(1, 5000) AS g
ORDER BY g;

-- 3) estudantes: 5.000 linhas novas (senha de todos: 123456) -----------
INSERT INTO estudantes (nome, matricula, email, senha_hash, perfil)
SELECT (ARRAY['Ana','Bruno','Carla','Daniel','Eduarda','Felipe','Gabriela','Henrique',
              'Isabela','Joao','Karina','Lucas','Mariana','Nicolas','Olivia','Pedro',
              'Rafaela','Samuel','Tatiane','Vinicius'])[1 + g % 20]
       || ' ' ||
       (ARRAY['Silva','Souza','Oliveira','Santos','Pereira','Costa','Rodrigues','Almeida',
              'Nascimento','Lima','Araujo','Fernandes','Carvalho','Gomes','Martins','Rocha',
              'Ribeiro','Alves','Monteiro','Mendes','Barros','Freitas','Barbosa','Pinto','Moreira'])[1 + (g / 20) % 25],
       'S' || LPAD(g::text, 6, '0'),
       'aluno' || LPAD(g::text, 5, '0') || '@sintetico.com',
       (SELECT senha_hash FROM estudantes WHERE email = 'maria@teste.com'),
       'ESTUDANTE'
FROM generate_series(1, 5000) AS g
ORDER BY g;

-- numeração 1..5000 dos estudantes fictícios (usada para ligar as tabelas)
DROP TABLE IF EXISTS tmp_est;
CREATE TEMP TABLE tmp_est AS
SELECT id_estudante, ROW_NUMBER() OVER (ORDER BY id_estudante) AS n
FROM estudantes WHERE email LIKE '%@sintetico.com';

-- 4) viagens: 6.000 linhas ---------------------------------------------
-- Datas espalhadas pelo último ano. Saída real: ~87% pontual, ~11% atrasada,
-- ~2% sem saída registrada (viagem não realizada).
INSERT INTO viagens (id_onibus, data_viagem, abertura_confirmacao, horario_limite, saida_real)
SELECT ((g - 1) % 5000) + 1,
       d,
       d + TIME '21:30',
       d + TIME '22:15',
       CASE WHEN r < 0.02 THEN NULL
            WHEN r < 0.13 THEN d + TIME '22:15' + (1 + floor(random() * 20)) * INTERVAL '1 minute'
            ELSE               d + TIME '22:15' - (floor(random() * 9)) * INTERVAL '1 minute'
       END
FROM (SELECT g, (CURRENT_DATE - ((g - 1) % 365))::date AS d, random() AS r
      FROM generate_series(1, 6000) AS g) t
ORDER BY g;

-- 5) viagem_estudantes: 120.000 linhas (20 passageiros por viagem) ------
INSERT INTO viagem_estudantes (id_viagem, id_estudante)
SELECT v.id_viagem, e.id_estudante
FROM viagens v
CROSS JOIN generate_series(0, 19) AS k
JOIN tmp_est e ON e.n = ((v.id_viagem * 7 + k * 251) % 5000) + 1;

-- 6) confirmacoes: ~90% dos previstos respondem (primeira resposta) -----
WITH base AS MATERIALIZED (
  SELECT ve.id_viagem, ve.id_estudante, v.abertura_confirmacao,
         random() AS r_resp, random() AS r_sit, random() AS r_min, random() AS r_mot
  FROM viagem_estudantes ve
  JOIN viagens v ON v.id_viagem = ve.id_viagem
)
INSERT INTO confirmacoes (id_viagem, id_estudante, situacao, data_resposta, motivo_ausencia)
SELECT id_viagem, id_estudante,
       CASE WHEN r_sit < 0.70 THEN 'LIBERADO'
            WHEN r_sit < 0.80 THEN 'EM_AULA'
            ELSE 'NAO_VAI' END,
       abertura_confirmacao + (1 + r_min * 44) * INTERVAL '1 minute',
       CASE WHEN r_sit >= 0.80 THEN
            CASE WHEN r_mot < 0.10 THEN NULL
                 WHEN r_mot < 0.35 THEN 'Falta a faculdade'
                 WHEN r_mot < 0.60 THEN 'Transporte proprio'
                 WHEN r_mot < 0.80 THEN 'Compromisso pessoal'
                 WHEN r_mot < 0.92 THEN 'Problema de saude'
                 ELSE 'Outros' END
       END
FROM base
WHERE r_resp < 0.90;

-- quem respondeu "Em aula" e depois mudou para "Liberado" (histórico preservado)
INSERT INTO confirmacoes (id_viagem, id_estudante, situacao, data_resposta, motivo_ausencia)
SELECT id_viagem, id_estudante, 'LIBERADO', data_resposta + INTERVAL '20 minutes', NULL
FROM confirmacoes
WHERE situacao = 'EM_AULA' AND random() < 0.70;

-- 7) embarques: ~93% de quem ficou "Liberado" embarca ------------------
WITH ultima AS (
  SELECT DISTINCT ON (id_viagem, id_estudante) id_viagem, id_estudante, situacao
  FROM confirmacoes
  ORDER BY id_viagem, id_estudante, data_resposta DESC, id_confirmacao DESC
), cand AS MATERIALIZED (
  SELECT u.id_viagem, u.id_estudante, v.horario_limite,
         random() AS r_emb, random() AS r_min
  FROM ultima u JOIN viagens v ON v.id_viagem = u.id_viagem
  WHERE u.situacao = 'LIBERADO'
)
INSERT INTO embarques (id_viagem, id_estudante, horario_embarque)
SELECT id_viagem, id_estudante, horario_limite - (1 + r_min * 19) * INTERVAL '1 minute'
FROM cand
WHERE r_emb < 0.93;

-- 8) Atualiza estatísticas e mostra a contagem de cada tabela ----------
ANALYZE;

SELECT 'estudantes' AS tabela, COUNT(*) AS linhas FROM estudantes
UNION ALL SELECT 'onibus', COUNT(*) FROM onibus
UNION ALL SELECT 'viagens', COUNT(*) FROM viagens
UNION ALL SELECT 'viagem_estudantes', COUNT(*) FROM viagem_estudantes
UNION ALL SELECT 'confirmacoes', COUNT(*) FROM confirmacoes
UNION ALL SELECT 'embarques', COUNT(*) FROM embarques;
