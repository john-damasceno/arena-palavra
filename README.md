# Arena & Palavra Online

Plataforma web multiplayer (2 a 8 jogadores) com placar de **0 a 10 pontos**, tema automático **Claro/Escuro**, áudio via **Web Audio API**, design system em **Tailwind CSS** e bases expandidas em JavaScript.

## Estrutura de Arquivos
- `index.html` — Estrutura principal da plataforma
- `css/style.css` — Paleta oficial (`#f4a942`, `#d08a31`, `#ab6b21`, `#864c10`, `#612d00`, `#faead7`), animações e estilos de Damas 8×8
- `sql/bible_db.sql` — Schema relacional SQL (66 livros da Bíblia + NVI)
- `js/data.js` — Base principal (66 livros, versículos NVI, memória, linha do tempo, stop)
- `js/curiosities_db.js` — 200 perguntas em 4 níveis (`facil`, `medio`, `dificil`, `hardcore` — 50 por nível)
- `js/quotes_db.js` — 300 frases bíblicas para o jogo **Quem Disse Isso?**
- `js/app.js` — Motor dos 15 jogos jogáveis, placar, áudio e timer do Host

## Como Executar
1. Extraia o arquivo `arena-e-palavra.zip`.
2. Abra a pasta no **VS Code**.
3. Execute `index.html` com o **Live Server** (ou abra direto no navegador).
