-- Execute este script no banco "transporte" (DBeaver ou psql)

CREATE TABLE estudantes (
    id_estudante BIGSERIAL PRIMARY KEY,
    nome         VARCHAR(150) NOT NULL,
    matricula    VARCHAR(30)  UNIQUE NOT NULL,
    email        VARCHAR(150) UNIQUE NOT NULL,
    senha_hash   VARCHAR(100) NOT NULL,
    perfil       VARCHAR(10)  NOT NULL DEFAULT 'ESTUDANTE'
                 CHECK (perfil IN ('ESTUDANTE', 'LIDER', 'ADMIN'))
);

CREATE TABLE onibus (
    id_onibus     BIGSERIAL PRIMARY KEY,
    identificacao VARCHAR(50)  NOT NULL,
    destino       VARCHAR(100) NOT NULL
);

CREATE TABLE viagens (
    id_viagem            BIGSERIAL PRIMARY KEY,
    id_onibus            BIGINT NOT NULL REFERENCES onibus(id_onibus),
    data_viagem          DATE NOT NULL,
    abertura_confirmacao TIMESTAMP NOT NULL,
    horario_limite       TIMESTAMP NOT NULL,
    saida_real           TIMESTAMP
);

CREATE TABLE viagem_estudantes (
    id_viagem    BIGINT NOT NULL REFERENCES viagens(id_viagem) ON DELETE CASCADE,
    id_estudante BIGINT NOT NULL REFERENCES estudantes(id_estudante) ON DELETE CASCADE,
    PRIMARY KEY (id_viagem, id_estudante)
);

CREATE TABLE confirmacoes (
    id_confirmacao  BIGSERIAL PRIMARY KEY,
    id_viagem       BIGINT NOT NULL,
    id_estudante    BIGINT NOT NULL,
    situacao        VARCHAR(20) NOT NULL
                    CHECK (situacao IN ('LIBERADO', 'EM_AULA', 'NAO_VAI')),
    data_resposta   TIMESTAMP NOT NULL DEFAULT NOW(),
    motivo_ausencia VARCHAR(100),
    FOREIGN KEY (id_viagem, id_estudante)
        REFERENCES viagem_estudantes(id_viagem, id_estudante) ON DELETE CASCADE
);

CREATE TABLE embarques (
    id_viagem        BIGINT NOT NULL,
    id_estudante     BIGINT NOT NULL,
    horario_embarque TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id_viagem, id_estudante),
    FOREIGN KEY (id_viagem, id_estudante)
        REFERENCES viagem_estudantes(id_viagem, id_estudante) ON DELETE CASCADE
);
