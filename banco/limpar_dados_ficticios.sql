-- Remove os dados fictícios e volta ao estado de demonstração
-- (mantém só os 4 usuários de teste). Executar com ALT + X no DBeaver.
TRUNCATE confirmacoes, embarques, viagem_estudantes, viagens, onibus RESTART IDENTITY CASCADE;
DELETE FROM estudantes WHERE email LIKE '%@sintetico.com';
SELECT setval('estudantes_id_estudante_seq', (SELECT MAX(id_estudante) FROM estudantes));

SELECT 'estudantes' AS tabela, COUNT(*) AS linhas FROM estudantes
UNION ALL SELECT 'onibus', COUNT(*) FROM onibus
UNION ALL SELECT 'viagens', COUNT(*) FROM viagens
UNION ALL SELECT 'viagem_estudantes', COUNT(*) FROM viagem_estudantes
UNION ALL SELECT 'confirmacoes', COUNT(*) FROM confirmacoes
UNION ALL SELECT 'embarques', COUNT(*) FROM embarques;
