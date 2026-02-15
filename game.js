(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // Game dimensions
  const W = 400;
  const H = 600;
  canvas.width = W;
  canvas.height = H;

  // Colors
  const SKY = '#70c5ce';
  const GROUND_TOP = '#ded895';
  const GROUND_BOT = '#d2b04c';
  const PIPE_GREEN = '#73bf2e';
  const PIPE_GREEN_DARK = '#558b22';
  const PIPE_GREEN_LIGHT = '#8ed73a';
  const BIRD_YELLOW = '#f7dc6f';
  const BIRD_ORANGE = '#e67e22';
  const BIRD_RED = '#e74c3c';
  const BIRD_WHITE = '#fefefe';
  const TEXT_WHITE = '#ffffff';
  const TEXT_SHADOW = '#000000';

  // Physics
  const GRAVITY = 0.45;
  const FLAP_POWER = -7.5;
  const PIPE_SPEED = 2.8;
  const PIPE_GAP = 150;
  const PIPE_WIDTH = 60;
  const PIPE_SPACING = 220;
  const GROUND_HEIGHT = 80;

  // Bird
  const BIRD_SIZE = 28;
  const BIRD_X = 80;

  // State
  let state = 'menu'; // menu, playing, dead
  let bird = { y: H / 2, vel: 0, rotation: 0, flapFrame: 0 };
  let pipes = [];
  let score = 0;
  let bestScore = parseInt(localStorage.getItem('flappyBest') || '0');
  let groundX = 0;
  let frameCount = 0;
  let flashFrames = 0;

  // Particles
  let particles = [];

  function resetGame() {
    bird = { y: H / 2, vel: 0, rotation: 0, flapFrame: 0 };
    pipes = [];
    score = 0;
    particles = [];
    flashFrames = 0;
    frameCount = 0;
  }

  function flap() {
    if (state === 'menu') {
      state = 'playing';
      resetGame();
      bird.vel = FLAP_POWER;
      bird.flapFrame = 8;
    } else if (state === 'playing') {
      bird.vel = FLAP_POWER;
      bird.flapFrame = 8;
    } else if (state === 'dead' && frameCount > 30) {
      state = 'menu';
    }
  }

  // Input
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      flap();
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    flap();
  });

  // Drawing helpers
  function drawRoundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawBird(x, y, rotation, flapFrame) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Wing
    const wingY = flapFrame > 0 ? -10 : 4;
    ctx.fillStyle = BIRD_ORANGE;
    ctx.beginPath();
    ctx.ellipse(-6, wingY, 14, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = BIRD_YELLOW;
    ctx.beginPath();
    ctx.ellipse(0, 0, BIRD_SIZE, BIRD_SIZE * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly
    ctx.fillStyle = '#fdeaa8';
    ctx.beginPath();
    ctx.ellipse(4, 6, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye white
    ctx.fillStyle = BIRD_WHITE;
    ctx.beginPath();
    ctx.arc(12, -6, 10, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(15, -5, 5, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine
    ctx.fillStyle = BIRD_WHITE;
    ctx.beginPath();
    ctx.arc(16.5, -7, 2, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = BIRD_RED;
    ctx.beginPath();
    ctx.moveTo(20, 2);
    ctx.lineTo(34, 6);
    ctx.lineTo(20, 10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPipe(x, topH) {
    const bottomY = topH + PIPE_GAP;
    const capH = 26;
    const capOverhang = 6;

    // Top pipe body
    ctx.fillStyle = PIPE_GREEN;
    ctx.fillRect(x, 0, PIPE_WIDTH, topH);
    // Top pipe highlight
    ctx.fillStyle = PIPE_GREEN_LIGHT;
    ctx.fillRect(x + 4, 0, 10, topH);
    // Top pipe shadow
    ctx.fillStyle = PIPE_GREEN_DARK;
    ctx.fillRect(x + PIPE_WIDTH - 10, 0, 10, topH);

    // Top pipe cap
    ctx.fillStyle = PIPE_GREEN;
    ctx.fillRect(x - capOverhang, topH - capH, PIPE_WIDTH + capOverhang * 2, capH);
    ctx.fillStyle = PIPE_GREEN_LIGHT;
    ctx.fillRect(x - capOverhang + 3, topH - capH, 10, capH);
    ctx.fillStyle = PIPE_GREEN_DARK;
    ctx.fillRect(x + PIPE_WIDTH + capOverhang - 8, topH - capH, 8, capH);
    // Cap border
    ctx.strokeStyle = '#3a6b14';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - capOverhang, topH - capH, PIPE_WIDTH + capOverhang * 2, capH);

    // Bottom pipe body
    const bH = H - GROUND_HEIGHT - bottomY;
    ctx.fillStyle = PIPE_GREEN;
    ctx.fillRect(x, bottomY, PIPE_WIDTH, bH);
    ctx.fillStyle = PIPE_GREEN_LIGHT;
    ctx.fillRect(x + 4, bottomY, 10, bH);
    ctx.fillStyle = PIPE_GREEN_DARK;
    ctx.fillRect(x + PIPE_WIDTH - 10, bottomY, 10, bH);

    // Bottom pipe cap
    ctx.fillStyle = PIPE_GREEN;
    ctx.fillRect(x - capOverhang, bottomY, PIPE_WIDTH + capOverhang * 2, capH);
    ctx.fillStyle = PIPE_GREEN_LIGHT;
    ctx.fillRect(x - capOverhang + 3, bottomY, 10, capH);
    ctx.fillStyle = PIPE_GREEN_DARK;
    ctx.fillRect(x + PIPE_WIDTH + capOverhang - 8, bottomY, 8, capH);
    ctx.strokeStyle = '#3a6b14';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - capOverhang, bottomY, PIPE_WIDTH + capOverhang * 2, capH);
  }

  function drawGround() {
    // Ground fill
    ctx.fillStyle = GROUND_TOP;
    ctx.fillRect(0, H - GROUND_HEIGHT, W, 20);
    ctx.fillStyle = GROUND_BOT;
    ctx.fillRect(0, H - GROUND_HEIGHT + 20, W, GROUND_HEIGHT - 20);

    // Ground stripes
    ctx.strokeStyle = '#c4a23a';
    ctx.lineWidth = 2;
    for (let x = -groundX % 30; x < W; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, H - GROUND_HEIGHT);
      ctx.lineTo(x + 15, H - GROUND_HEIGHT + 18);
      ctx.stroke();
    }
  }

  function drawScore() {
    ctx.textAlign = 'center';

    // Score
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = TEXT_SHADOW;
    ctx.strokeText(score, W / 2, 70);
    ctx.fillStyle = TEXT_WHITE;
    ctx.fillText(score, W / 2, 70);
  }

  function drawText(text, y, size) {
    ctx.textAlign = 'center';
    ctx.font = `bold ${size}px Arial, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = TEXT_SHADOW;
    ctx.strokeText(text, W / 2, y);
    ctx.fillStyle = TEXT_WHITE;
    ctx.fillText(text, W / 2, y);
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function spawnParticles(x, y) {
    const colors = ['#f7dc6f', '#e67e22', '#e74c3c', '#fff'];
    for (let i = 0; i < 12; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        size: 3 + Math.random() * 5,
        life: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  function drawClouds() {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const cx = (-groundX * 0.3) % (W + 200);
    const drawCloud = (bx, by, s) => {
      ctx.beginPath();
      ctx.arc(bx, by, 25 * s, 0, Math.PI * 2);
      ctx.arc(bx + 20 * s, by - 10 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(bx + 40 * s, by, 22 * s, 0, Math.PI * 2);
      ctx.arc(bx + 18 * s, by + 5 * s, 18 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(80 + cx, 100, 1);
    drawCloud(260 + cx, 60, 0.8);
    drawCloud(380 + cx, 130, 0.7);
    drawCloud(150 + cx, 170, 0.6);
  }

  // Collision detection
  function checkCollision() {
    const bx = BIRD_X;
    const by = bird.y;
    const br = BIRD_SIZE * 0.6;

    // Ground / ceiling
    if (by + br > H - GROUND_HEIGHT || by - br < 0) return true;

    // Pipes
    for (const p of pipes) {
      const px = p.x;
      const topH = p.topH;
      const bottomY = topH + PIPE_GAP;
      const capOverhang = 6;

      // Horizontal check (with cap overhang)
      if (bx + br > px - capOverhang && bx - br < px + PIPE_WIDTH + capOverhang) {
        // Vertical check: above gap or below gap
        if (by - br < topH || by + br > bottomY) return true;
      }
    }
    return false;
  }

  function update() {
    frameCount++;

    if (state === 'playing') {
      // Bird physics
      bird.vel += GRAVITY;
      bird.y += bird.vel;
      bird.rotation = Math.min(bird.vel * 0.08, Math.PI / 2.5);
      if (bird.flapFrame > 0) bird.flapFrame--;

      // Ground scroll
      groundX += PIPE_SPEED;

      // Pipes
      if (pipes.length === 0 || pipes[pipes.length - 1].x < W - PIPE_SPACING) {
        const minTop = 60;
        const maxTop = H - GROUND_HEIGHT - PIPE_GAP - 60;
        const topH = minTop + Math.random() * (maxTop - minTop);
        pipes.push({ x: W + 20, topH, scored: false });
      }

      for (const p of pipes) {
        p.x -= PIPE_SPEED;
        if (!p.scored && p.x + PIPE_WIDTH < BIRD_X) {
          p.scored = true;
          score++;
        }
      }

      // Remove off-screen pipes
      pipes = pipes.filter(p => p.x + PIPE_WIDTH + 10 > 0);

      // Collision
      if (checkCollision()) {
        state = 'dead';
        frameCount = 0;
        flashFrames = 6;
        spawnParticles(BIRD_X, bird.y);
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem('flappyBest', bestScore.toString());
        }
      }
    } else if (state === 'menu') {
      // Idle bird bobbing
      bird.y = H / 2 + Math.sin(frameCount * 0.06) * 15;
      bird.rotation = 0;
      bird.flapFrame = Math.sin(frameCount * 0.15) > 0 ? 8 : 0;
      groundX += 1;
    } else if (state === 'dead') {
      // Bird falls
      bird.vel += GRAVITY;
      bird.y += bird.vel;
      bird.rotation = Math.PI / 2.5;
      if (bird.y > H - GROUND_HEIGHT - BIRD_SIZE) {
        bird.y = H - GROUND_HEIGHT - BIRD_SIZE;
        bird.vel = 0;
      }
    }

    // Update particles
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.life -= 0.025;
    }
    particles = particles.filter(p => p.life > 0);

    if (flashFrames > 0) flashFrames--;
  }

  function draw() {
    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H - GROUND_HEIGHT);
    skyGrad.addColorStop(0, '#4ec0ca');
    skyGrad.addColorStop(1, SKY);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Clouds
    drawClouds();

    // Pipes
    for (const p of pipes) {
      drawPipe(p.x, p.topH);
    }

    // Ground
    drawGround();

    // Bird
    drawBird(BIRD_X, bird.y, bird.rotation, bird.flapFrame);

    // Particles
    drawParticles();

    // Score
    if (state === 'playing') {
      drawScore();
    }

    // Flash on death
    if (flashFrames > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flashFrames / 6 * 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Menu screen
    if (state === 'menu') {
      drawText('Flappy Clone', H / 2 - 100, 42);
      drawText('Tap or Press Space', H / 2 + 60, 22);
      if (bestScore > 0) {
        drawText(`Best: ${bestScore}`, H / 2 + 100, 20);
      }
    }

    // Death screen
    if (state === 'dead' && frameCount > 20) {
      // Scoreboard background
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      drawRoundRect(W / 2 - 120, H / 2 - 90, 240, 160, 12);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      drawRoundRect(W / 2 - 120, H / 2 - 90, 240, 160, 12);
      ctx.stroke();

      drawText('Game Over', H / 2 - 55, 32);
      drawText(`Score: ${score}`, H / 2 - 10, 26);
      drawText(`Best: ${bestScore}`, H / 2 + 25, 22);
      if (frameCount > 30) {
        drawText('Tap to Restart', H / 2 + 60, 18);
      }
    }
  }

  function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
  }

  gameLoop();
})();
