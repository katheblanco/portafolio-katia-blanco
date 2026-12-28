(() => {
  const dialog = document.querySelector('#flight-game');
  if (!dialog) return;
  const canvas = dialog.querySelector('#flight-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const overlay = dialog.querySelector('#game-overlay');
  const start = dialog.querySelector('#game-start');
  const restart = dialog.querySelector('#game-restart');
  const pause = dialog.querySelector('#game-pause');
  const sound = dialog.querySelector('#game-sound');
  const scoreEl = dialog.querySelector('#game-score');
  const bestEl = dialog.querySelector('#game-best');
  const status = dialog.querySelector('#game-status');
  const label = dialog.querySelector('#game-state-label');
  const title = dialog.querySelector('#game-state-title');
  const description = dialog.querySelector('#game-state-text');
  const W = 720, H = 420, FLOOR = 392, PLAYER_X = 145, GAP = 160, WIDTH = 64;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const pilot = new Image();
  pilot.src = 'assets/proyectos/radio-8-9/katia-astronauta.png';
  let state = 'ready', score = 0, best = 0, y = 205, velocity = 0;
  let obstacles = [], distance = 0, lastTime = 0, frame = 0;
  let audioEnabled = true, audioContext, opener;
  let musicBus, musicTimer, nextBeat = 0, musicStep = 0;
  try { best = Math.max(0, Number(localStorage.getItem('katia-flight-best')) || 0); } catch {}
  bestEl.textContent = best;
  const colors = ['#b56bdb', '#ec80ae', '#639fd8', '#71b9ad'];
  const rounded = (x, top, width, height, radius, color) => {
    if (height <= 0) return;
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, top);
    ctx.arcTo(x + width, top, x + width, top + height, r);
    ctx.arcTo(x + width, top + height, x, top + height, r);
    ctx.arcTo(x, top + height, x, top, r);
    ctx.arcTo(x, top, x + width, top, r);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const getAudio = () => {
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    } catch { return null; }
  };
  // Original eight-bar melody, played as a soft music box with a warm accompaniment.
  const melody = [
    [74, null, 78, 81, null, 78, 76, null],
    [73, 76, null, 78, 76, null, 71, null],
    [71, null, 74, 78, 76, null, 74, 71],
    [69, null, 73, 76, null, 73, 71, null],
    [78, null, 81, 83, 81, null, 78, 76],
    [74, 78, null, 81, 78, null, 76, null],
    [74, null, 71, 74, 76, null, 74, 71],
    [73, 76, null, 73, 74, null, null, null]
  ];
  const chords = [
    [50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61],
    [50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61]
  ];
  const midiHz = (note) => 440 * Math.pow(2, (note - 69) / 12);
  const musicNote = (note, at, length, volume, type = 'bell') => {
    if (!musicBus || note == null) return;
    const frequency = midiHz(note);
    const partials = type === 'bell' ? [[1, 1], [2, .18], [3, .045]] : [[1, 1], [2, .12]];
    partials.forEach(([multiple, level]) => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency * multiple;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume * level, at + (type === 'bell' ? .012 : .07));
      gain.gain.exponentialRampToValueAtTime(.0001, at + length);
      osc.connect(gain);
      gain.connect(musicBus);
      osc.start(at);
      osc.stop(at + length + .02);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    });
  };
  const stopMusic = () => {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = null;
    if (musicBus) musicBus.disconnect();
    musicBus = null;
  };
  const startMusic = () => {
    if (!audioEnabled || musicTimer || !getAudio()) return;
    musicBus = audioContext.createGain();
    musicBus.gain.value = .55;
    musicBus.connect(audioContext.destination);
    nextBeat = audioContext.currentTime + .06;
    const stepTime = 60 / 100 / 2;
    const schedule = () => {
      if (!musicBus) return;
      if (nextBeat < audioContext.currentTime) nextBeat = audioContext.currentTime + .04;
      while (nextBeat < audioContext.currentTime + .25) {
        const bar = Math.floor(musicStep / 8) % 8;
        const beat = musicStep % 8;
        const chord = chords[bar];
        musicNote(melody[bar][beat], nextBeat, .52, .055);
        if (beat === 0 || beat === 4) musicNote(chord[0] + (beat ? 12 : 0), nextBeat, .55, .035, 'soft');
        if (beat % 2 === 0) musicNote(chord[1 + (beat / 2) % 3], nextBeat, .42, .018);
        nextBeat += stepTime;
        musicStep = (musicStep + 1) % 64;
      }
    };
    schedule();
    musicTimer = window.setInterval(schedule, 100);
  };
  const tone = (frequency, duration) => {
    if (!audioEnabled || !getAudio()) return;
    try {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch {}
  };
  const drawCloud = (x, top, scale, color) => {
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-42, 12);
    ctx.bezierCurveTo(-48, -2, -30, -12, -18, -8);
    ctx.bezierCurveTo(-12, -32, 20, -32, 25, -9);
    ctx.bezierCurveTo(43, -11, 52, 2, 43, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  const drawBackground = () => {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#9b83d6');
    sky.addColorStop(.58, '#e7b9e2');
    sky.addColorStop(1, '#ffd7bd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff0bd';
    ctx.beginPath();
    ctx.arc(580, 72, 35, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      const x = ((i * 83 + 31 - distance * .09) % 780 + 780) % 780 - 30;
      const top = 18 + (i * 47) % 230;
      ctx.fillStyle = 'rgba(255,248,224,.75)';
      ctx.fillRect(x, top, 2, 2);
    }
    for (let i = 0; i < 5; i++) {
      const x = ((i * 190 + 50 - distance * .16) % 950 + 950) % 950 - 80;
      drawCloud(x, 75 + (i * 67) % 190, .65 + (i % 3) * .18, 'rgba(255,239,250,.53)');
    }
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer ? '#a786c7' : '#c39edb';
      ctx.beginPath();
      ctx.moveTo(0, FLOOR);
      for (let x = 0; x <= W + 8; x += 8) {
        const wave = Math.sin((x + distance * (layer ? .35 : .22)) / (layer ? 65 : 91));
        ctx.lineTo(x, 350 + layer * 20 + wave * (layer ? 15 : 23));
      }
      ctx.lineTo(W, FLOOR);
      ctx.closePath();
      ctx.fill();
    }
  };
  const drawTower = (x, edge, top, color) => {
    const y0 = top ? 0 : edge;
    const height = top ? edge : FLOOR - edge;
    if (height <= 0) return;
    const fill = ctx.createLinearGradient(x, 0, x + WIDTH, 0);
    fill.addColorStop(0, '#654179');
    fill.addColorStop(.18, color);
    fill.addColorStop(.68, color);
    fill.addColorStop(1, '#75477f');
    rounded(x, y0, WIDTH, height, 5, fill);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 8, y0, WIDTH - 16, height);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.24)';
    ctx.lineWidth = 5;
    for (let stripe = y0 - WIDTH; stripe < y0 + height + WIDTH; stripe += 27) {
      ctx.beginPath();
      ctx.moveTo(x + 8, stripe);
      ctx.lineTo(x + WIDTH - 8, stripe + 33);
      ctx.stroke();
    }
    ctx.restore();
    const capY = top ? edge - 14 : edge;
    rounded(x - 4, capY, WIDTH + 8, 14, 4, '#55345f');
    rounded(x - 2, capY + 2, WIDTH + 4, 8, 3, '#f8cb91');
  };
  const draw = () => {
    drawBackground();
    obstacles.forEach((obstacle) => {
      drawTower(obstacle.x, obstacle.center - GAP / 2, true, obstacle.color);
      drawTower(obstacle.x, obstacle.center + GAP / 2, false, obstacle.color);
    });
    ctx.fillStyle = '#76588d';
    ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.fillStyle = '#e5a9d0';
    ctx.fillRect(0, FLOOR, W, 5);
    ctx.fillStyle = '#c58ac2';
    for (let x = -(distance % 30); x < W; x += 30) ctx.fillRect(x, FLOOR + 13, 14, 3);
    ctx.save();
    ctx.translate(PLAYER_X, y);
    ctx.fillStyle = 'rgba(255,241,181,.8)';
    ctx.beginPath();
    ctx.moveTo(-13, 7);
    ctx.lineTo(-32 - Math.min(Math.abs(velocity) / 30, 12), 11);
    ctx.lineTo(-13, 15);
    ctx.fill();
    ctx.rotate(Math.max(-.35, Math.min(.65, velocity / 650)));
    if (pilot.complete && pilot.naturalWidth) {
      const height = 56, width = height * pilot.naturalWidth / pilot.naturalHeight;
      ctx.drawImage(pilot, -width / 2, -height / 2, width, height);
    } else {
      rounded(-15, -15, 30, 30, 14, '#f7d0e8');
    }
    ctx.restore();
  };
  const newObstacle = (x) => ({
    x,
    center: 130 + Math.random() * 135,
    color: colors[Math.floor(Math.random() * colors.length)],
    passed: false
  });
  const updateScores = () => {
    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem('katia-flight-best', String(best)); } catch {}
    }
  };
  const showOverlay = (kind) => {
    overlay.hidden = false;
    restart.hidden = kind !== 'paused';
    if (kind === 'ready') {
      label.textContent = 'LISTA PARA VOLAR';
      title.textContent = '¿Empezamos?';
      description.textContent = 'Pasa entre las torres de color y suma un punto por cada una.';
      start.textContent = 'Comenzar vuelo';
    } else if (kind === 'paused') {
      label.textContent = 'VUELO EN PAUSA';
      title.textContent = 'Un descanso';
      description.textContent = 'Tu partida está guardada mientras sigas en esta página.';
      start.textContent = 'Continuar';
    } else {
      label.textContent = 'FIN DEL VUELO';
      title.textContent = '¡Buen intento!';
      description.textContent = 'Conseguiste ' + score + (score === 1 ? ' punto.' : ' puntos.');
      start.textContent = 'Intentar de nuevo';
    }
  };
  const finish = () => {
    state = 'over';
    stopMusic();
    cancelAnimationFrame(frame);
    pause.disabled = true;
    pause.textContent = 'Pausar';
    status.textContent = 'Fin del vuelo. Puntuación: ' + score + '.';
    tone(180, .25);
    showOverlay('over');
    start.focus({ preventScroll: true });
  };
  const tick = (time) => {
    if (state !== 'running') return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, .04) : 0;
    lastTime = time;
    const speed = Math.min(205, 150 + score * 1.7);
    distance += speed * dt;
    velocity = Math.min(430, velocity + 820 * dt);
    y += velocity * dt;
    obstacles.forEach((obstacle) => {
      obstacle.x -= speed * dt;
      if (!obstacle.passed && obstacle.x + WIDTH < PLAYER_X - 12) {
        obstacle.passed = true;
        score++;
        updateScores();
        status.textContent = 'Puntos: ' + score;
        tone(720, .12);
      }
    });
    obstacles = obstacles.filter((obstacle) => obstacle.x > -WIDTH - 8);
    if (!obstacles.length || obstacles[obstacles.length - 1].x < W - 230) {
      obstacles.push(newObstacle(obstacles.length ? obstacles[obstacles.length - 1].x + 245 : W + 30));
    }
    const hit = y < 17 || y > FLOOR - 17 || obstacles.some((obstacle) =>
      PLAYER_X + 12 > obstacle.x - 4 && PLAYER_X - 12 < obstacle.x + WIDTH + 4 &&
      (y - 16 < obstacle.center - GAP / 2 || y + 16 > obstacle.center + GAP / 2)
    );
    draw();
    if (hit) { finish(); return; }
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    state = 'running';
    startMusic();
    overlay.hidden = true;
    pause.disabled = false;
    pause.textContent = 'Pausar';
    status.textContent = 'Vuelo en curso.';
    lastTime = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
    canvas.focus({ preventScroll: true });
  };
  const newGame = () => {
    musicStep = 0;
    score = 0;
    y = 205;
    velocity = -275;
    distance = 0;
    obstacles = [newObstacle(W + 15)];
    updateScores();
    tone(440, .1);
    run();
  };
  const jump = () => {
    if (state !== 'running') return;
    velocity = -310;
    tone(520, .09);
  };
  const pauseGame = () => {
    if (state !== 'running') return;
    state = 'paused';
    stopMusic();
    cancelAnimationFrame(frame);
    pause.disabled = true;
    status.textContent = 'Vuelo en pausa.';
    showOverlay('paused');
    start.focus({ preventScroll: true });
  };
  document.querySelectorAll('[data-open-game]').forEach((button) => {
    button.addEventListener('click', () => {
      opener = button;
      if (state === 'running') pauseGame();
      if (state !== 'paused') {
        state = 'ready';
        y = 205;
        velocity = 0;
        distance = 0;
        obstacles = [newObstacle(570)];
        score = 0;
        updateScores();
        showOverlay('ready');
      }
      dialog.showModal();
      draw();
      start.focus();
    });
  });
  start.addEventListener('click', () => {
    if (state === 'paused') run();
    else newGame();
  });
  restart.addEventListener('click', newGame);
  pause.addEventListener('click', pauseGame);
  canvas.addEventListener('pointerdown', (event) => {
    if (state === 'running') {
      event.preventDefault();
      jump();
    }
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key.toLowerCase() === 'p' && state === 'running') {
      event.preventDefault();
      pauseGame();
    } else if ((event.code === 'Space' || event.key === 'ArrowUp') && state === 'running' && !event.target.closest('button')) {
      event.preventDefault();
      jump();
    }
  });
  sound.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    sound.setAttribute('aria-pressed', String(audioEnabled));
    sound.textContent = audioEnabled ? 'Música y sonido: sí' : 'Música y sonido: no';
    if (!audioEnabled) stopMusic();
    else {
      tone(520, .1);
      if (state === 'running') startMusic();
    }
  });
  dialog.querySelector('.game-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (state === 'running') pauseGame();
    stopMusic();
    cancelAnimationFrame(frame);
    opener?.focus({ preventScroll: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') pauseGame();
  });
  pilot.addEventListener('load', draw);
})();
