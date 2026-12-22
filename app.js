(() => {
  const DATA = window.ARENA_DATA;
  const CURIOSITIES = window.CURIOSITIES_DB || { facil: [], medio: [], dificil: [], hardcore: [] };
  const QUOTES = window.QUOTES_DB || [];

  const state = {
    sound: true,
    timerSec: 10,
    players: [
      { id: 1, name: "Jogador 1 (Host)", side: DATA.sides[0], color: DATA.colors[0], score: 0 },
      { id: 2, name: "Jogador 2", side: DATA.sides[1], color: DATA.colors[1], score: 0 }
    ]
  };

  let activeInterval = null;
  let audioCtx = null;

  function clearAllTimers() {
    if (activeInterval) {
      clearInterval(activeInterval);
      activeInterval = null;
    }
    const badge = document.getElementById("quizTimerBadge");
    if (badge) badge.classList.add("hidden");
  }

  function startCountdown(onTick, onExpire) {
    clearAllTimers();
    let left = state.timerSec || 10;
    const badge = document.getElementById("quizTimerBadge");
    if (badge) {
      badge.textContent = `⏱️ ${left}s`;
      badge.classList.remove("hidden");
    }
    if (typeof onTick === "function") onTick(left);

    activeInterval = setInterval(() => {
      left -= 1;
      if (badge) badge.textContent = `⏱️ ${Math.max(0, left)}s`;
      if (typeof onTick === "function") onTick(left);
      if (left <= 3 && left > 0) playTone(520, 0.06, "square");
      if (left <= 0) {
        clearAllTimers();
        playTone(190, 0.25, "sawtooth");
        if (typeof onExpire === "function") onExpire();
      }
    }, 1000);
  }

  function playTone(freq = 440, dur = 0.12, type = "sine") {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function awardPoint(playerIndex) {
    const p = state.players[playerIndex];
    if (!p) return;
    if (p.score < 10) {
      p.score += 1;
      playTone(784, 0.14);
      renderScoreboard();
      if (p.score >= 10) {
        showCenterAnswer(`🏆 ${p.name} atingiu 10 pontos!`, `Campeão da temporada (${p.side})`, "FIM DE TEMPORADA");
      }
    }
  }

  // Tema Claro / Escuro
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const savedTheme = localStorage.getItem("arena_theme");
  if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
    document.documentElement.classList.add("dark");
  }

  document.getElementById("btnTheme").addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("arena_theme", isDark ? "dark" : "light");
    playTone(520, 0.08);
  });

  document.getElementById("btnSound").addEventListener("click", (e) => {
    state.sound = !state.sound;
    e.currentTarget.textContent = state.sound ? "🔊 Som: ON" : "🔇 Som: OFF";
  });

  const timerInput = document.getElementById("timerInput");
  const timerLabel = document.getElementById("timerLabel");
  timerInput.addEventListener("input", () => {
    state.timerSec = Number(timerInput.value);
    timerLabel.textContent = `${state.timerSec}s`;
  });

  function showCenterAnswer(title, ref, badge = "RESPOSTA") {
    playTone(660, 0.16, "triangle");
    document.getElementById("overlayBadge").textContent = badge;
    document.getElementById("overlayTitle").textContent = title;
    document.getElementById("overlayRef").textContent = ref || "";
    const ov = document.getElementById("centerAnswerOverlay");
    ov.classList.remove("hidden");
    ov.classList.add("flex");
  }

  document.getElementById("btnCloseOverlay").addEventListener("click", () => {
    const ov = document.getElementById("centerAnswerOverlay");
    ov.classList.add("hidden");
    ov.classList.remove("flex");
  });

  function renderScoreboard() {
    const el = document.getElementById("scoreboard");
    const maxScore = Math.max(...state.players.map(p => p.score), 0);
    el.innerHTML = state.players.map((p, idx) => `
      <div class="p-2.5 rounded-xl border border-amber/30 bg-cream/60 dark:bg-[#1e120a] space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="w-3 h-3 rounded-full shrink-0" style="background:${p.color}"></span>
              <span class="font-bold text-sm truncate">${p.score === maxScore && maxScore > 0 ? "👑 " : ""}${p.name}</span>
            </div>
            <span class="text-[11px] opacity-70">${p.side}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="font-black text-base text-bronze dark:text-gold">${p.score}/10</span>
            <button data-win="${idx}" class="px-2 py-0.5 rounded bg-gold text-espresso text-xs font-bold hover:bg-amber">+1</button>
          </div>
        </div>
        <div class="score-bar-track">
          <div class="score-bar-fill" style="width:${(p.score / 10) * 100}%; background:${p.color}"></div>
        </div>
      </div>
    `).join("");
    el.querySelectorAll("[data-win]").forEach(btn => {
      btn.addEventListener("click", () => awardPoint(Number(btn.dataset.win)));
    });
  }

  document.getElementById("btnAddPlayer").addEventListener("click", () => {
    if (state.players.length >= 8) return;
    const idx = state.players.length;
    state.players.push({ id: Date.now(), name: `Jogador ${idx + 1}`, side: DATA.sides[idx], color: DATA.colors[idx], score: 0 });
    playTone(580, 0.08);
    renderScoreboard();
  });

  document.getElementById("btnRemovePlayer").addEventListener("click", () => {
    if (state.players.length <= 2) return;
    state.players.pop();
    playTone(340, 0.08);
    renderScoreboard();
  });

  document.getElementById("btnResetScores").addEventListener("click", () => {
    state.players.forEach(p => (p.score = 0));
    playTone(300, 0.12);
    renderScoreboard();
  });

  // 1. FORCA BÍBLICA (2 Jogadores — palavra secreta)
  function renderForca(container) {
    let step = "setup", target = "", hint = "", ref = "";
    const guessed = new Set();
    let errors = 0;
    const maxErrors = 6;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const normalizeWord = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]/g, "");

    function draw() {
      if (step === "setup") {
        container.innerHTML = `
          <div class="max-w-md mx-auto space-y-4 text-center py-2">
            <div class="inline-block px-3 py-1 rounded-full bg-gold/25 text-xs font-bold">MODO 2 JOGADORES</div>
            <h4 class="text-lg font-black">Quem desafia escolhe a palavra secreta</h4>
            <input id="forcaSecretInput" type="password" placeholder="Ex: Jerusalém, Davi, Pentecostes..." class="w-full px-4 py-2.5 rounded-xl border-2 border-amber/40 bg-white dark:bg-[#1e120a] text-sm font-bold focus:outline-none focus:border-gold" />
            <input id="forcaHintInput" type="text" placeholder="Dica opcional (ex: Cidade santa)" class="w-full px-4 py-2 rounded-xl border border-amber/30 bg-white dark:bg-[#1e120a] text-xs" />
            <input id="forcaRefInput" type="text" placeholder="Referência opcional (ex: 2 Samuel 5:6)" class="w-full px-4 py-2 rounded-xl border border-amber/30 bg-white dark:bg-[#1e120a] text-xs" />
            <button id="btnStartForca" class="w-full py-2.5 rounded-xl bg-gold text-espresso font-extrabold hover:bg-amber transition">🔒 Esconder Palavra e Iniciar</button>
          </div>`;
        container.querySelector("#btnStartForca").onclick = () => {
          target = normalizeWord(container.querySelector("#forcaSecretInput").value.trim());
          if (target.length < 2) { playTone(180, 0.14, "sawtooth"); return; }
          hint = container.querySelector("#forcaHintInput").value.trim() || "Sem dica extra";
          ref = container.querySelector("#forcaRefInput").value.trim() || "Desafio entre jogadores";
          guessed.clear(); errors = 0; step = "play"; playTone(580, 0.08); draw();
        };
        return;
      }
      const displayWord = target.split("").map(ch => (guessed.has(ch) ? ch : "_")).join(" ");
      const won = target.split("").every(ch => guessed.has(ch));
      const lost = errors >= maxErrors;
      container.innerHTML = `
        <div class="text-center space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold px-2">
            <span class="px-2.5 py-1 rounded-full bg-gold/25 text-espresso dark:text-gold">Erros: ${errors}/${maxErrors}</span>
            <span class="opacity-75">Dica: ${hint}</span>
          </div>
          <svg viewBox="0 0 120 110" class="w-32 h-28 mx-auto stroke-espresso dark:stroke-cream" fill="none" stroke-width="4" stroke-linecap="round">
            <line x1="10" y1="100" x2="70" y2="100" /><line x1="30" y1="100" x2="30" y2="10" /><line x1="30" y1="10" x2="80" y2="10" /><line x1="80" y1="10" x2="80" y2="25" />
            ${errors >= 1 ? '<circle cx="80" cy="35" r="10" stroke="#d08a31" />' : ""}
            ${errors >= 2 ? '<line x1="80" y1="45" x2="80" y2="70" stroke="#d08a31" />' : ""}
            ${errors >= 3 ? '<line x1="80" y1="52" x2="65" y2="62" stroke="#d08a31" />' : ""}
            ${errors >= 4 ? '<line x1="80" y1="52" x2="95" y2="62" stroke="#d08a31" />' : ""}
            ${errors >= 5 ? '<line x1="80" y1="70" x2="68" y2="88" stroke="#d08a31" />' : ""}
            ${errors >= 6 ? '<line x1="80" y1="70" x2="92" y2="88" stroke="#d08a31" />' : ""}
          </svg>
          <div class="text-2xl sm:text-3xl font-black tracking-widest text-bronze dark:text-gold">${displayWord}</div>
          <div class="grid grid-cols-7 sm:grid-cols-9 gap-1.5 max-w-md mx-auto pt-2">
            ${alphabet.map(l => {
              const used = guessed.has(l), isHit = used && target.includes(l);
              const cls = !used ? "bg-white dark:bg-[#1e120a] border-amber/40 hover:bg-gold/30" : isHit ? "bg-gold text-espresso border-gold" : "bg-copper/30 opacity-45 border-copper/20";
              return `<button data-letter="${l}" ${used || won || lost ? "disabled" : ""} class="py-2 rounded-lg border text-xs font-bold transition ${cls}">${l}</button>`;
            }).join("")}
          </div>
          ${won || lost ? `<div class="pt-3"><button id="btnNewForca" class="px-5 py-2 rounded-xl bg-gold text-espresso font-bold hover:bg-amber transition">🔄 Nova Rodada</button></div>` : ""}
        </div>`;
      container.querySelectorAll("[data-letter]").forEach(btn => {
        btn.addEventListener("click", () => {
          const l = btn.dataset.letter; guessed.add(l);
          if (target.includes(l)) playTone(620, 0.08, "triangle"); else { errors += 1; playTone(220, 0.14, "sawtooth"); }
          draw();
          if (target.split("").every(ch => guessed.has(ch))) showCenterAnswer(target, ref, "VOCÊ ACERTOU! 🎉");
          else if (errors >= maxErrors) showCenterAnswer(target, ref, "FIM DE JOGO");
        });
      });
      const btnNew = container.querySelector("#btnNewForca");
      if (btnNew) btnNew.onclick = () => { step = "setup"; draw(); };
    }
    draw();
  }

  // 2. BATALHA NAVAL 8x8 (Posicionamento Independente)
  function renderBatalhaNaval(container) {
    const SIZE = 8, SHIP_SIZES = [3, 2, 2];
    const empty = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    let phase = "place1", horiz = true, shipIdx = 0;
    const p1Ships = empty(), p2Ships = empty(), p1Shots = empty(), p2Shots = empty();
    let turn = 1, p1Hits = 0, p2Hits = 0, gameOver = false;
    const total = SHIP_SIZES.reduce((a, b) => a + b, 0);
    let lastMsg = "Posicione seus navios!";

    const canPlace = (b, r, c, len, h) => {
      for (let i = 0; i < len; i++) {
        const nr = h ? r : r + i, nc = h ? c + i : c;
        if (nr >= SIZE || nc >= SIZE || b[nr][nc] !== null) return false;
      }
      return true;
    };
    const placeShip = (b, r, c, len, h) => {
      for (let i = 0; i < len; i++) b[h ? r : r + i][h ? c + i : c] = "ship";
    };

    function draw() {
      if (phase === "pass") {
        container.innerHTML = `<div class="text-center space-y-4 py-8"><p class="text-xl font-black">✅ Jogador 1 posicionou a frota!</p><p class="text-sm opacity-75">Passe para o <strong>Jogador 2 (Lado B)</strong>.</p><button id="btnGoP2" class="px-6 py-2.5 rounded-xl bg-gold text-espresso font-extrabold">👉 Posicionar Navios do Jogador 2</button></div>`;
        container.querySelector("#btnGoP2").onclick = () => { phase = "place2"; shipIdx = 0; horiz = true; draw(); };
        return;
      }
      if (phase === "place1" || phase === "place2") {
        const b = phase === "place1" ? p1Ships : p2Ships, len = SHIP_SIZES[shipIdx];
        container.innerHTML = `
          <div class="space-y-3 text-center">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold px-2">
              <span class="px-2.5 py-1 rounded-full bg-gold text-espresso">${phase === "place1" ? "Jogador 1 (Lado A)" : "Jogador 2 (Lado B)"}</span>
              <span>Navio ${shipIdx + 1}/${SHIP_SIZES.length} (tam ${len})</span>
              <button id="btnRot" class="px-2.5 py-1 rounded bg-amber/20 border border-amber/40">🔄 ${horiz ? "Horizontal" : "Vertical"}</button>
            </div>
            <div class="grid grid-cols-8 gap-1 max-w-xs mx-auto p-2 rounded-xl bg-copper/20 border-2 border-espresso">
              ${b.map((row, r) => row.map((cell, c) => `<button data-pr="${r}" data-pc="${c}" class="aspect-square rounded border border-amber/30 text-xs font-black flex items-center justify-center ${cell === "ship" ? "bg-copper text-cream" : "bg-white/85 dark:bg-[#1e120a] hover:bg-gold/40"}">${cell === "ship" ? "🚢" : ""}</button>`).join("")).join("")}
            </div>
          </div>`;
        container.querySelector("#btnRot").onclick = () => { horiz = !horiz; playTone(460, 0.05); draw(); };
        container.querySelectorAll("[data-pr]").forEach(btn => {
          btn.addEventListener("click", () => {
            const r = Number(btn.dataset.pr), c = Number(btn.dataset.pc);
            if (!canPlace(b, r, c, len, horiz)) { playTone(190, 0.14, "sawtooth"); return; }
            placeShip(b, r, c, len, horiz); playTone(620, 0.08, "triangle"); shipIdx++;
            if (shipIdx >= SHIP_SIZES.length) { phase = phase === "place1" ? "pass" : "battle"; lastMsg = "Frotas prontas! Jogador 1 começa."; }
            draw();
          });
        });
        return;
      }
      const activeShots = turn === 1 ? p1Shots : p2Shots;
      container.innerHTML = `
        <div class="space-y-3 text-center">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold px-2">
            <span class="px-2.5 py-1 rounded-full ${turn === 1 ? "bg-gold text-espresso" : "bg-amber/20"}">Lado A: ${p1Hits}/${total}</span>
            <span class="px-2.5 py-1 rounded-full ${turn === 2 ? "bg-gold text-espresso" : "bg-amber/20"}">Lado B: ${p2Hits}/${total}</span>
            <button id="btnResetBN" class="px-2.5 py-1 rounded bg-amber/20 border border-amber/30">Reiniciar</button>
          </div>
          <div class="text-sm font-extrabold">${gameOver ? "🏁 Partida encerrada!" : `Vez de: Jogador ${turn}`}</div>
          <p class="text-xs opacity-75">${lastMsg}</p>
          <div class="grid grid-cols-8 gap-1 max-w-xs mx-auto p-2 rounded-xl bg-copper/20 border-2 border-espresso">
            ${activeShots.map((row, r) => row.map((cell, c) => {
              const bg = cell === "hit" ? "bg-red-600 text-white" : cell === "miss" ? "bg-sky-200 dark:bg-sky-900/60" : "bg-white/85 dark:bg-[#1e120a] hover:bg-gold/40";
              return `<button data-r="${r}" data-c="${c}" ${cell || gameOver ? "disabled" : ""} class="aspect-square rounded border border-amber/30 text-xs font-black flex items-center justify-center ${bg}">${cell === "hit" ? "🔥" : cell === "miss" ? "•" : ""}</button>`;
            }).join("")).join("")}
          </div>
        </div>`;
      container.querySelector("#btnResetBN").onclick = () => renderBatalhaNaval(container);
      container.querySelectorAll("[data-r]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (gameOver) return;
          const r = Number(btn.dataset.r), c = Number(btn.dataset.c);
          const shots = turn === 1 ? p1Shots : p2Shots, target = turn === 1 ? p2Ships : p1Ships;
          if (target[r][c] === "ship") {
            shots[r][c] = "hit"; if (turn === 1) p1Hits++; else p2Hits++;
            playTone(740, 0.14, "triangle"); lastMsg = `🎯 Acertou! Jogador ${turn} atira de novo.`;
            if (p1Hits >= total || p2Hits >= total) { gameOver = true; draw(); awardPoint(turn - 1); showCenterAnswer(`Jogador ${turn} venceu! (+1 pt)`, "Todos os navios afundados.", "BATALHA NAVAL"); return; }
          } else { shots[r][c] = "miss"; playTone(220, 0.12); turn = turn === 1 ? 2 : 1; lastMsg = `🌊 Água! Vez do Jogador ${turn}.`; }
          draw();
        });
      });
    }
    draw();
  }

  // 3. QUEM EU SOU? (Personagem personalizado — 1 campo)
  function renderQuemEuSou(container) {
    let savedName = "", started = false;
    function draw() {
      if (!started) {
        container.innerHTML = `
          <div class="max-w-md mx-auto text-center space-y-4 py-4">
            <div class="inline-block px-3 py-1 rounded-full bg-gold/25 text-xs font-bold">QUEM EU SOU?</div>
            <p class="text-sm font-semibold">Escreva o nome do personagem secreto e dê as dicas verbalmente!</p>
            <input id="qesInput" type="password" placeholder="Nome do personagem bíblico..." class="w-full px-4 py-2.5 rounded-xl border-2 border-amber/40 bg-white dark:bg-[#1e120a] text-sm font-bold text-center focus:outline-none focus:border-gold" />
            <button id="btnStartQes" class="w-full py-2.5 rounded-xl bg-gold text-espresso font-extrabold hover:bg-amber">🔒 Salvar e Iniciar Timer</button>
          </div>`;
        container.querySelector("#btnStartQes").onclick = () => {
          const val = container.querySelector("#qesInput").value.trim();
          if (!val) { playTone(180, 0.14, "sawtooth"); return; }
          savedName = val; started = true; playTone(580, 0.08); draw();
          startCountdown(null, () => showCenterAnswer(savedName, "Tempo esgotado!", "QUEM EU SOU?"));
        };
        return;
      }
      container.innerHTML = `
        <div class="text-center space-y-4 py-6">
          <p class="text-lg font-black">🎤 Dê as dicas para os outros jogadores!</p>
          <div class="flex justify-center gap-2">
            <button id="btnRevealQes" class="px-5 py-2.5 rounded-xl bg-gold text-espresso font-extrabold">👁️ Revelar Personagem</button>
            <button id="btnNewQes" class="px-5 py-2.5 rounded-xl bg-amber/20 border border-amber/30 font-bold">🔄 Novo Personagem</button>
          </div>
        </div>`;
      container.querySelector("#btnRevealQes").onclick = () => { clearAllTimers(); showCenterAnswer(savedName, "Personagem revelado", "QUEM EU SOU?"); };
      container.querySelector("#btnNewQes").onclick = () => { clearAllTimers(); started = false; savedName = ""; draw(); };
    }
    draw();
  }

  // 4. CURIOSIDADES BÍBLICAS (4 níveis: Fácil, Médio, Difícil, Hardcore)
  function renderCuriosidades(container) {
    let level = "facil";
    function ask() {
      const list = CURIOSITIES[level] || [];
      const item = list[Math.floor(Math.random() * list.length)] || { q: "Pergunta", ans: "—", ref: "" };
      container.innerHTML = `
        <div class="text-center space-y-4 py-2">
          <div class="flex flex-wrap justify-center gap-1.5">
            ${["facil", "medio", "dificil", "hardcore"].map(lv => `
              <button data-lv="${lv}" class="px-3 py-1 rounded-full text-xs font-extrabold border transition ${level === lv ? "bg-gold text-espresso border-gold" : "bg-white dark:bg-[#1e120a] border-amber/30"}">
                ${lv.toUpperCase()} (${(CURIOSITIES[lv] || []).length})
              </button>`).join("")}
          </div>
          <p class="text-lg font-bold max-w-xl mx-auto pt-2">${item.q}</p>
          <div class="flex justify-center gap-2">
            <button id="btnRevCur" class="px-5 py-2.5 rounded-xl bg-gold text-espresso font-bold">Revelar Resposta</button>
            <button id="btnNextCur" class="px-4 py-2.5 rounded-xl bg-amber/20 border border-amber/30 font-bold">🔄 Próxima</button>
          </div>
        </div>`;
      startCountdown(null, () => showCenterAnswer(item.ans, item.ref, `CURIOSIDADE (${level.toUpperCase()})`));
      container.querySelectorAll("[data-lv]").forEach(btn => { btn.onclick = () => { level = btn.dataset.lv; ask(); }; });
      container.querySelector("#btnRevCur").onclick = () => { clearAllTimers(); showCenterAnswer(item.ans, item.ref, `CURIOSIDADE (${level.toUpperCase()})`); };
      container.querySelector("#btnNextCur").onclick = () => ask();
    }
    ask();
  }

  // 5. DAMAS BRASILEIRAS 8x8
  function renderDamas(container) {
    const SIZE = 8;
    let board = [], turn = 1, selected = null, validMoves = [], lastMove = null, mustChain = null, captures = { 1: 0, 2: 0 }, moveCount = 0, gameOver = false, statusMsg = "";
    const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
    const label = (p) => `${state.players[p - 1]?.name || "Jogador " + p} (${p === 1 ? "Ouro" : "Café"})`;

    function init() {
      board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if ((r + c) % 2 === 1) { if (r < 3) board[r][c] = { player: 2, king: false }; else if (r > 4) board[r][c] = { player: 1, king: false }; }
      turn = 1; selected = null; validMoves = []; lastMove = null; mustChain = null; captures = { 1: 0, 2: 0 }; moveCount = 0; gameOver = false; statusMsg = `Vez de ${label(1)}`;
      timer(); draw();
    }
    function timer() {
      startCountdown((left) => {
        const fill = container.querySelector("#dmTimerFill");
        if (fill) { fill.style.width = `${Math.max(0, (left / (state.timerSec || 10)) * 100)}%`; fill.classList.toggle("is-danger", left <= 3); }
      }, () => {
        if (gameOver) return; mustChain = null; selected = null; validMoves = []; turn = turn === 1 ? 2 : 1; statusMsg = `⏱️ Tempo esgotado! Vez de ${label(turn)}`; timer(); draw();
      });
    }
    function getMoves(r, c, capOnly = false) {
      const p = board[r][c]; if (!p) return [];
      const res = [], dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of dirs) {
        if (p.king) {
          let nr = r + dr, nc = c + dc, enemy = null;
          while (inside(nr, nc)) {
            const cell = board[nr][nc];
            if (!cell) { if (!enemy && !capOnly) res.push({ r: nr, c: nc, capture: null }); else if (enemy) res.push({ r: nr, c: nc, capture: enemy }); }
            else if (cell.player === p.player) break;
            else { if (enemy) break; enemy = { r: nr, c: nc }; }
            nr += dr; nc += dc;
          }
        } else {
          const er = r + dr, ec = c + dc, lr = r + dr * 2, lc = c + dc * 2;
          if (inside(lr, lc) && board[er][ec] && board[er][ec].player !== p.player && !board[lr][lc]) res.push({ r: lr, c: lc, capture: { r: er, c: ec } });
          if (!capOnly && dr === (p.player === 1 ? -1 : 1) && inside(er, ec) && !board[er][ec]) res.push({ r: er, c: ec, capture: null });
        }
      }
      return res;
    }
    const hasCap = (pl) => board.some((row, r) => row.some((p, c) => p?.player === pl && getMoves(r, c, true).length > 0));
    const countP = (pl) => board.flat().filter(p => p?.player === pl).length;
    const hasAny = (pl) => { const f = hasCap(pl); return board.some((row, r) => row.some((p, c) => p?.player === pl && getMoves(r, c, f).length > 0)); };

    function draw() {
      container.innerHTML = `
        <div class="checkers-wrapper">
          <div class="checkers-hud">
            <div class="checkers-player-badge ${turn === 1 && !gameOver ? "is-active" : ""}"><span>🟡 Lado A</span><span>${countP(1)} pçs</span></div>
            <button id="dmResetBtn" class="px-3 py-1.5 rounded-xl bg-amber/20 border border-amber/40 text-xs font-black">🔄 Reiniciar</button>
            <div class="checkers-player-badge ${turn === 2 && !gameOver ? "is-active" : ""}"><span>🟤 Lado B</span><span>${countP(2)} pçs</span></div>
          </div>
          <div class="checkers-timer-track"><div id="dmTimerFill" class="checkers-timer-fill"></div></div>
          <div class="text-xs font-extrabold text-center opacity-85">${statusMsg}</div>
          <div id="dmBoard" class="checkers-board">
            ${board.map((row, r) => row.map((piece, c) => {
              const isDark = (r + c) % 2 === 1, isSel = selected && selected.r === r && selected.c === c, mv = validMoves.find(m => m.r === r && m.c === c);
              const isLast = lastMove && ((lastMove.fr === r && lastMove.fc === c) || (lastMove.tr === r && lastMove.tc === c));
              const cls = ["checkers-sq", isDark ? "dark" : "light", isLast ? "last-move" : "", isSel ? "selected" : "", mv ? (mv.capture ? "valid-capture" : "valid-move") : ""].filter(Boolean).join(" ");
              return `<button type="button" class="${cls}" data-dmr="${r}" data-dmc="${c}">${piece ? `<span class="checker-piece ${piece.player === 1 ? "p1" : "p2"}">${piece.king ? "♛" : ""}</span>` : ""}</button>`;
            }).join("")).join("")}
          </div>
          <div class="flex items-center justify-between w-full text-[11px] font-bold opacity-75 px-1"><span>Capturas A: ${captures[1]} | B: ${captures[2]}</span><span>Lances: ${moveCount}</span></div>
        </div>`;
      container.querySelector("#dmResetBtn").onclick = init;
      container.querySelectorAll("[data-dmr]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (gameOver) return;
          const r = Number(btn.dataset.dmr), c = Number(btn.dataset.dmc), piece = board[r][c], mv = validMoves.find(m => m.r === r && m.c === c);
          if (selected && mv) {
            const moving = board[selected.r][selected.c];
            board[selected.r][selected.c] = null; board[r][c] = moving;
            lastMove = { fr: selected.r, fc: selected.c, tr: r, tc: c }; moveCount++;
            if (mv.capture) { board[mv.capture.r][mv.capture.c] = null; captures[turn]++; playTone(720, 0.1, "triangle"); const ch = getMoves(r, c, true); if (ch.length > 0) { mustChain = { r, c }; selected = { r, c }; validMoves = ch; statusMsg = "🔥 Captura múltipla!"; timer(); draw(); return; } }
            else playTone(360, 0.08, "triangle");
            if (!moving.king && ((moving.player === 1 && r === 0) || (moving.player === 2 && r === SIZE - 1))) moving.king = true;
            mustChain = null; selected = null; validMoves = [];
            const next = turn === 1 ? 2 : 1;
            if (countP(next) === 0 || !hasAny(next)) { gameOver = true; clearAllTimers(); awardPoint(turn - 1); statusMsg = `🏆 Vitória de ${label(turn)}!`; draw(); showCenterAnswer(`${label(turn)} venceu! (+1 pt)`, `Lances: ${moveCount}`, "DAMAS BRASILEIRAS"); return; }
            turn = next; statusMsg = `Vez de ${label(turn)}`; timer(); draw(); return;
          }
          if (piece && piece.player === turn) {
            if (mustChain && (mustChain.r !== r || mustChain.c !== c)) { playTone(180, 0.12, "sawtooth"); return; }
            const f = hasCap(turn), mvs = getMoves(r, c, f);
            if (!mvs.length) { playTone(180, 0.12, "sawtooth"); return; }
            selected = { r, c }; validMoves = mvs; playTone(520, 0.05); draw();
          }
        });
      });
    }
    init();
  }

  // 6. STOP! RELÂMPAGO
  function renderStop(container) {
    const letters = DATA.stopLetters, categories = DATA.stopCategories;
    let letter = letters[Math.floor(Math.random() * letters.length)], stopped = false;
    function draw() {
      container.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="w-11 h-11 rounded-xl bg-gradient-to-br from-gold to-copper text-white font-black text-2xl flex items-center justify-center shadow">${letter}</span>
            <button id="btnNewStop" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-copper/15 border border-copper/30">🔄 Sortear Letra</button>
          </div>
          <div class="grid sm:grid-cols-2 gap-2.5">
            ${categories.map((cat, idx) => `<div class="p-3 rounded-xl bg-white/85 dark:bg-[#1e120a] border border-amber/30"><label class="block text-xs font-bold text-bronze dark:text-gold mb-1">${cat}</label><input data-cat="${idx}" type="text" placeholder="Começa com ${letter}..." ${stopped ? "disabled" : ""} class="w-full px-3 py-1.5 rounded-lg text-sm bg-cream/60 dark:bg-[#2a190e] border border-amber/30" /></div>`).join("")}
          </div>
          <div class="flex justify-center"><button id="btnCallStop" ${stopped ? "disabled" : ""} class="px-8 py-2.5 rounded-xl bg-red-600 text-white font-black">✋ STOP!</button></div>
        </div>`;
      container.querySelector("#btnNewStop").onclick = () => { letter = letters[Math.floor(Math.random() * letters.length)]; stopped = false; draw(); startCountdown(null, () => { stopped = true; draw(); showCenterAnswer(`Letra: ${letter}`, "Tempo esgotado!", "STOP!"); }); };
      container.querySelector("#btnCallStop").onclick = () => { clearAllTimers(); stopped = true; const filled = [...container.querySelectorAll("[data-cat]")].map((i, idx) => `${categories[idx]}: ${i.value.trim() || "—"}`).join(" | "); draw(); showCenterAnswer(`STOP na letra ${letter}!`, filled, "VALIDAÇÃO"); };
    }
    draw(); startCountdown(null, () => { stopped = true; draw(); showCenterAnswer(`Letra: ${letter}`, "Tempo esgotado!", "STOP!"); });
  }

  // 7. MEMÓRIA BÍBLICA
  function renderMemoria(container) {
    const pairs = DATA.memoryPairs;
    let deck = [];
    pairs.forEach((p, i) => { deck.push({ pairId: i, label: p.a, ref: p.ref, flipped: false, matched: false }); deck.push({ pairId: i, label: p.b, ref: p.ref, flipped: false, matched: false }); });
    deck.sort(() => Math.random() - 0.5);
    let sel = [], lock = false, moves = 0;
    function draw() {
      container.innerHTML = `<div class="space-y-4 text-center"><div class="flex justify-between text-xs font-bold"><span>Tentativas: ${moves}</span><button id="btnResetMem" class="px-2.5 py-1 rounded bg-amber/20">Reiniciar</button></div><div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-w-lg mx-auto">${deck.map((c, i) => `<button data-idx="${i}" ${c.flipped || c.matched ? "disabled" : ""} class="h-20 rounded-xl border-2 text-xs font-extrabold ${c.matched ? "bg-gold/30 border-gold" : c.flipped ? "bg-white dark:bg-[#1e120a] border-amber" : "bg-gradient-to-br from-copper to-espresso text-cream"}">${c.flipped || c.matched ? c.label : "?"}</button>`).join("")}</div></div>`;
      container.querySelector("#btnResetMem").onclick = () => renderMemoria(container);
      container.querySelectorAll("[data-idx]").forEach(btn => btn.addEventListener("click", () => {
        if (lock) return; const c = deck[Number(btn.dataset.idx)]; if (c.flipped || c.matched) return;
        c.flipped = true; sel.push(c); playTone(500, 0.06); draw();
        if (sel.length === 2) { moves++; lock = true; const [a, b] = sel; if (a.pairId === b.pairId) { a.matched = b.matched = true; sel = []; lock = false; draw(); showCenterAnswer(`${a.label} ↔ ${b.label}`, a.ref, "PAR!"); } else setTimeout(() => { a.flipped = b.flipped = false; sel = []; lock = false; draw(); }, 700); }
      }));
    }
    draw();
  }

  // 8. LINHA DO TEMPO
  function renderLinhaTempo(container) {
    const round = [...DATA.timelineEvents].sort(() => Math.random() - 0.5).slice(0, 4), correct = [...round].sort((a, b) => a.order - b.order), chosen = [];
    function draw() {
      const rem = round.filter(e => !chosen.includes(e)), fin = chosen.length === round.length;
      container.innerHTML = `<div class="space-y-4"><div class="grid sm:grid-cols-2 gap-2.5">${rem.map(e => `<button data-o="${e.order}" class="p-3 rounded-xl border-2 border-amber/40 bg-white dark:bg-[#1e120a] font-bold text-sm text-left">📌 ${e.event}</button>`).join("")}</div><div class="p-3 rounded-xl bg-cream/60 dark:bg-[#1e120a] border border-amber/30 space-y-1">${chosen.map((e, i) => `<div class="text-xs font-bold">${i + 1}º — ${e.event}</div>`).join("")}</div><div class="flex justify-center gap-2"><button id="btnResetTL" class="px-4 py-2 rounded-xl bg-amber/20 text-xs font-bold">Nova Rodada</button>${fin ? `<button id="btnCheckTL" class="px-5 py-2 rounded-xl bg-gold text-espresso text-xs font-extrabold">Verificar</button>` : ""}</div></div>`;
      container.querySelector("#btnResetTL").onclick = () => renderLinhaTempo(container);
      container.querySelectorAll("[data-o]").forEach(btn => btn.onclick = () => { chosen.push(round.find(x => x.order === Number(btn.dataset.o))); draw(); });
      const ch = container.querySelector("#btnCheckTL");
      if (ch) ch.onclick = () => { const ok = chosen.every((e, i) => e.order === correct[i].order); showCenterAnswer(ok ? "Ordem perfeita!" : correct.map(e => e.event).join(" → "), correct.map(e => e.ref).join(" • "), ok ? "ACERTOU!" : "ORDEM CORRETA"); };
    }
    draw();
  }

  // 9. VELHA / 10. JOKENPÔ / 11. CÁLCULO / 12. CAMALEÃO
  function renderVelha(container) {
    let b = Array(9).fill(""), t = "X", over = false;
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const chk = () => { for (const [x,y,z] of wins) if (b[x] && b[x]===b[y] && b[x]===b[z]) return b[x]; return b.every(Boolean) ? "D" : null; };
    function draw() {
      container.innerHTML = `<div class="text-center space-y-4"><div class="text-sm font-bold">${over ? "Fim!" : `Vez de: ${t}`}</div><div class="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">${b.map((v,i)=>`<button data-c="${i}" ${v||over?"disabled":""} class="h-20 rounded-xl border-2 border-amber/40 bg-white dark:bg-[#1e120a] text-3xl font-black">${v}</button>`).join("")}</div><button id="rv" class="px-4 py-2 rounded-xl bg-gold text-espresso text-xs font-bold">Reiniciar</button></div>`;
      container.querySelector("#rv").onclick = () => renderVelha(container);
      container.querySelectorAll("[data-c]").forEach(btn => btn.onclick = () => { const i = Number(btn.dataset.c); if (b[i]||over) return; b[i] = t; const r = chk(); if (r) { over = true; draw(); if (r==="D") showCenterAnswer("Empate!","","VELHA"); else { awardPoint(r==="X"?0:1); showCenterAnswer(`${r} venceu! (+1 pt)`,"","VELHA"); } return; } t = t==="X"?"O":"X"; draw(); });
    }
    draw();
  }

  function renderJokenpo(container) {
    let p1=null,p2=null,s=1; const opts=[{id:"pedra",l:"✊ Pedra"},{id:"papel",l:"✋ Papel"},{id:"tesoura",l:"✌️ Tesoura"}];
    function draw() {
      container.innerHTML = `<div class="text-center space-y-4 py-2"><p class="text-sm font-bold">${s===1?"Jogador 1: escolha":s===2?"Jogador 2: escolha":"Fim!"}</p><div class="flex justify-center gap-3">${s<=2?opts.map(o=>`<button data-j="${o.id}" class="px-5 py-3 rounded-xl bg-white dark:bg-[#1e120a] border-2 border-amber/40 font-bold">${o.l}</button>`).join(""):""}</div><button id="rj" class="px-4 py-2 rounded-xl bg-gold text-espresso text-xs font-bold">Nova Rodada</button></div>`;
      container.querySelector("#rj").onclick = () => renderJokenpo(container);
      container.querySelectorAll("[data-j]").forEach(btn => btn.onclick = () => { if (s===1){p1=btn.dataset.j;s=2;draw();} else {p2=btn.dataset.j;s=3;draw(); if(p1===p2) showCenterAnswer("Empate!",`${p1} x ${p2}`,"JOKENPÔ"); else {const w=(p1==="pedra"&&p2==="tesoura")||(p1==="papel"&&p2==="pedra")||(p1==="tesoura"&&p2==="papel"); awardPoint(w?0:1); showCenterAnswer(w?"J1 venceu! (+1 pt)":"J2 venceu! (+1 pt)",`${p1} x ${p2}`,"JOKENPÔ");}} });
    }
    draw();
  }

  function renderCalculo(container) {
    const a=Math.floor(Math.random()*20)+5, b=Math.floor(Math.random()*15)+2, op=["+","-","×"][Math.floor(Math.random()*3)], ans=op==="+"?a+b:op==="-"?a-b:a*b;
    container.innerHTML = `<div class="text-center space-y-4 py-2"><div class="text-4xl font-black text-bronze dark:text-gold">${a} ${op} ${b} = ?</div><div class="flex justify-center gap-2"><input id="ci" type="number" class="w-32 px-3 py-2 rounded-xl border border-amber/40 bg-white dark:bg-[#1e120a] text-center font-bold" /><button id="cc" class="px-4 py-2 rounded-xl bg-gold text-espresso font-bold">OK</button></div><button id="cn" class="px-4 py-1.5 rounded-lg bg-amber/20 text-xs font-bold">Próxima</button></div>`;
    startCountdown(null, () => showCenterAnswer(`Resposta: ${ans}`, `${a} ${op} ${b} = ${ans}`, "TEMPO ESGOTADO"));
    container.querySelector("#cc").onclick = () => { clearAllTimers(); const v = Number(container.querySelector("#ci").value); showCenterAnswer(v===ans?`Correto: ${ans}`:`Errou! Era ${ans}`, `${a} ${op} ${b} = ${ans}`, "CÁLCULO"); };
    container.querySelector("#cn").onclick = () => renderCalculo(container);
  }

  function renderCamaleao(container) {
    const pair = DATA.chameleonPairs[Math.floor(Math.random()*DATA.chameleonPairs.length)], imp = Math.floor(Math.random()*state.players.length);
    let cur = 0, rev = false;
    function draw() {
      const p = state.players[cur];
      container.innerHTML = `<div class="text-center space-y-4 py-2"><p class="text-xs font-bold">Passe para: <strong>${p.name}</strong></p><div class="p-6 rounded-2xl bg-white dark:bg-[#1e120a] border-2 border-amber/40 max-w-sm mx-auto">${!rev?"Toque para ver":cur===imp?`🕵️ VOCÊ É O CAMALEÃO! (${pair.cat})`:`${pair.cat}: <strong>${pair.word}</strong>`}</div><div class="flex justify-center gap-2"><button id="ct" class="px-5 py-2 rounded-xl bg-gold text-espresso font-bold">${rev?"Ocultar":"Ver"}</button>${cur<state.players.length-1?`<button id="cx" class="px-5 py-2 rounded-xl bg-amber text-white font-bold">Próximo</button>`:`<button id="cs" class="px-5 py-2 rounded-xl bg-copper text-white font-bold">Revelar</button>`}</div></div>`;
      container.querySelector("#ct").onclick = () => { rev = !rev; draw(); };
      const nx = container.querySelector("#cx"); if (nx) nx.onclick = () => { cur++; rev=false; draw(); };
      const sh = container.querySelector("#cs"); if (sh) sh.onclick = () => showCenterAnswer(`Impostor: ${state.players[imp].name}`, `Palavra: ${pair.word}`, "CAMALEÃO");
    }
    draw();
  }

  function renderSimpleQuiz(container, { prompt, badge, answer, ref, options = null, onNext }) {
    container.innerHTML = `<div class="text-center space-y-4 py-2"><span class="inline-block px-3 py-1 rounded-full bg-gold/25 text-xs font-bold">${badge}</span><p class="text-lg font-bold max-w-lg mx-auto">${prompt}</p>${options?`<div class="grid sm:grid-cols-2 gap-2.5 max-w-md mx-auto">${options.map(o=>`<button data-opt="${o}" class="p-3 rounded-xl bg-white dark:bg-[#1e120a] border-2 border-amber/30 font-bold text-sm">${o}</button>`).join("")}</div>`:`<button id="rqb" class="px-5 py-2.5 rounded-xl bg-gold text-espresso font-bold">Revelar</button>`}<div><button id="nqb" class="px-4 py-1.5 rounded-lg bg-amber/20 text-xs font-bold">🔄 Próxima</button></div></div>`;
    startCountdown(null, () => showCenterAnswer(answer, ref, "TEMPO ESGOTADO"));
    if (options) container.querySelectorAll("[data-opt]").forEach(btn => btn.onclick = () => { clearAllTimers(); showCenterAnswer(btn.dataset.opt===answer?`Correto: ${answer}`:`Resposta: ${answer}`, ref, badge); });
    else container.querySelector("#rqb").onclick = () => { clearAllTimers(); showCenterAnswer(answer, ref, badge); };
    container.querySelector("#nqb").onclick = onNext;
  }

  const games = [
    { id: "damas", name: "Damas Brasileiras", cat: "Tabuleiro", desc: "8×8 com captura múltipla, partículas e timer." },
    { id: "forca", name: "Forca Bíblica", cat: "Bíblico", desc: "Modo 2 jogadores: palavra secreta personalizada." },
    { id: "batalhanaval", name: "Batalha Naval", cat: "Tabuleiro", desc: "8×8 com posicionamento independente." },
    { id: "quemsou", name: "Quem Eu Sou?", cat: "Bíblico", desc: "1 campo para personagem secreto e dicas livres." },
    { id: "curiosidades", name: "Curiosidades Bíblicas", cat: "Bíblico", desc: "200 perguntas em 4 níveis (Fácil a Hardcore)." },
    { id: "quemdisse", name: "Quem Disse Isso?", cat: "Bíblico", desc: "300 frases bíblicas com múltipla escolha." },
    { id: "stop", name: "Stop! Relâmpago", cat: "Social", desc: "Categorias rápidas com timer do Host." },
    { id: "memoria", name: "Memória Bíblica", cat: "Bíblico", desc: "Encontre os pares e veja a referência." },
    { id: "linhatempo", name: "Linha do Tempo", cat: "Bíblico", desc: "Ordene os eventos na cronologia certa." },
    { id: "velha", name: "Jogo da Velha", cat: "Clássico", desc: "Duelo rápido 3×3 para 2 jogadores." },
    { id: "jokenpo", name: "Jokenpô PvP", cat: "Rápido", desc: "2 jogadores sem máquina." },
    { id: "calculo", name: "Cálculo Rápido", cat: "Educativo", desc: "Aritmética com timer do Host." },
    { id: "camaleao", name: "Camaleão (Impostor)", cat: "Social", desc: "Descubra o impostor da rodada." },
    { id: "livros", name: "Livros da Bíblia", cat: "Bíblico", desc: "Os 66 livros (AT e NT)." },
    { id: "versiculo", name: "Versículo Oculto (NVI)", cat: "Bíblico", desc: "Complete a passagem NVI." }
  ];

  function openGame(game) {
    clearAllTimers();
    document.getElementById("gameTitle").textContent = game.name;
    document.getElementById("gameSubtitle").textContent = `${game.cat} • ${game.desc}`;
    const body = document.getElementById("gameBody");
    if (game.id === "damas") renderDamas(body);
    else if (game.id === "forca") renderForca(body);
    else if (game.id === "batalhanaval") renderBatalhaNaval(body);
    else if (game.id === "quemsou") renderQuemEuSou(body);
    else if (game.id === "curiosidades") renderCuriosidades(body);
    else if (game.id === "quemdisse") { const q = QUOTES[Math.floor(Math.random()*QUOTES.length)]; renderSimpleQuiz(body, { prompt: `"${q.quote}"`, badge: "QUEM DISSE ISSO?", answer: q.ans, ref: q.ref, options: q.options, onNext: () => openGame(game) }); }
    else if (game.id === "stop") renderStop(body);
    else if (game.id === "memoria") renderMemoria(body);
    else if (game.id === "linhatempo") renderLinhaTempo(body);
    else if (game.id === "velha") renderVelha(body);
    else if (game.id === "jokenpo") renderJokenpo(body);
    else if (game.id === "calculo") renderCalculo(body);
    else if (game.id === "camaleao") renderCamaleao(body);
    else if (game.id === "versiculo") { const v = DATA.versesNVI[Math.floor(Math.random()*DATA.versesNVI.length)]; renderSimpleQuiz(body, { prompt: v.txt, badge: "VERSÍCULO NVI", answer: v.ans, ref: v.ref, onNext: () => openGame(game) }); }
    else if (game.id === "livros") { const b = DATA.books66[Math.floor(Math.random()*DATA.books66.length)]; renderSimpleQuiz(body, { prompt: `Qual testamento e categoria pertence o livro: ${b.n}?`, badge: "66 LIVROS", answer: `${b.t} — ${b.c}`, ref: `Livro: ${b.n}`, onNext: () => openGame(game) }); }
    const m = document.getElementById("gameModal"); m.classList.remove("hidden"); m.classList.add("flex");
  }

  function renderGames() {
    document.getElementById("gamesCountLabel").textContent = `${games.length} jogos jogáveis`;
    const grid = document.getElementById("gamesGrid");
    grid.innerHTML = games.map(g => `<button data-game="${g.id}" class="text-left p-4 rounded-2xl bg-white/80 dark:bg-[#2a190e] border border-amber/30 hover:border-gold hover:shadow-md transition"><span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gold/20 text-espresso dark:text-gold">${g.cat}</span><h3 class="font-bold text-base mt-2">${g.name}</h3><p class="text-xs opacity-75 mt-1">${g.desc}</p></button>`).join("");
    grid.querySelectorAll("[data-game]").forEach(btn => btn.addEventListener("click", () => { playTone(480, 0.08); openGame(games.find(x => x.id === btn.dataset.game)); }));
  }

  document.getElementById("btnCloseGame").onclick = () => { clearAllTimers(); const m = document.getElementById("gameModal"); m.classList.add("hidden"); m.classList.remove("flex"); };
  document.getElementById("btnOpenSql").onclick = () => { const m = document.getElementById("sqlModal"); m.classList.remove("hidden"); m.classList.add("flex"); };
  document.getElementById("btnCloseSql").onclick = () => { const m = document.getElementById("sqlModal"); m.classList.add("hidden"); m.classList.remove("flex"); };
  document.getElementById("btnTutorial").onclick = () => { const m = document.getElementById("tutorialModal"); m.classList.remove("hidden"); m.classList.add("flex"); };
  document.getElementById("btnCloseTutorial").onclick = () => { localStorage.setItem("arena_tutorial_done", "1"); const m = document.getElementById("tutorialModal"); m.classList.add("hidden"); m.classList.remove("flex"); };

  renderScoreboard();
  renderGames();
  if (!localStorage.getItem("arena_tutorial_done")) { const m = document.getElementById("tutorialModal"); m.classList.remove("hidden"); m.classList.add("flex"); }
})();
