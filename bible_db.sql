-- =========================================================
-- BANCO DE DADOS RELACIONAL — ARENA & PALAVRA ONLINE
-- Compatível com MySQL / MariaDB / PostgreSQL / SQLite
-- =========================================================

CREATE TABLE testamentos (
  id INT PRIMARY KEY,
  nome VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE categorias (
  id INT PRIMARY KEY,
  testamento_id INT NOT NULL,
  nome VARCHAR(60) NOT NULL,
  FOREIGN KEY (testamento_id) REFERENCES testamentos(id)
);

CREATE TABLE livros (
  id INT PRIMARY KEY,
  nome VARCHAR(60) NOT NULL UNIQUE,
  abreviacao VARCHAR(10) NOT NULL,
  capitulos INT NOT NULL,
  categoria_id INT NOT NULL,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

CREATE TABLE versiculos_nvi (
  id INT PRIMARY KEY,
  livro_id INT NOT NULL,
  capitulo INT NOT NULL,
  versiculo INT NOT NULL,
  texto TEXT NOT NULL,
  palavra_oculta VARCHAR(60) NOT NULL,
  FOREIGN KEY (livro_id) REFERENCES livros(id)
);

CREATE TABLE perguntas (
  id INT PRIMARY KEY,
  livro_id INT,
  tipo VARCHAR(30) NOT NULL,
  nivel VARCHAR(20) DEFAULT 'facil',
  enunciado TEXT NOT NULL,
  resposta VARCHAR(255) NOT NULL,
  referencia VARCHAR(100) NOT NULL,
  FOREIGN KEY (livro_id) REFERENCES livros(id)
);
