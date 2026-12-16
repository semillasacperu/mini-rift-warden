import { Enemy, FriendSpark, ImpactFlash, Warden } from "./entities.js";
import { SoundFX } from "./audio.js";
import { SumChallenge } from "./sumChallenge.js";

export class Game {
  constructor(canvas, onHudUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onHudUpdate = onHudUpdate;
    this.sound = new SoundFX();

    this.maxWaves = 3;
    this.challengesPerWave = 3;
    this.riftX = 65;

    // 6 espacios tácticos a la izquierda para Kori y sus mejoras
    this.slots = [
      { x: 145, y: 110, warden: null },
      { x: 145, y: 185, warden: null },
      { x: 145, y: 260, warden: null },
      { x: 225, y: 110, warden: null },
      { x: 225, y: 185, warden: null },
      { x: 225, y: 260, warden: null },
    ];

    this.tokenHitboxes = [];
    this.optionHitboxes = [];
    this.tokenSparks = new Map();
    this.celebrationBuddy = new FriendSpark(this.riftX - 8, 52, "#4ade80");
    this.celebrationTimer = 0;

    this.reset();
  }

  reset() {
    this.state = "playing"; // "playing" | "victory"
    this.wave = 1;
    this.solvedInWave = 0;
    this.totalStars = 0;
    this.riftHp = 100;
    this.celebrationTimer = 0;

    this.slots.forEach((s) => (s.warden = null));
    this.projectiles = [];
    this.effects = [];
    this.currentEnemy = null;
    this.challenge = null;

    this.prepareNextChallenge();
    this.syncHud();
  }

  prepareNextChallenge() {
    const lanes = [110, 185, 260];
    const laneY = lanes[this.solvedInWave % lanes.length];

    // El enemigo avanza hasta x = 355 y espera pacientemente sin límite de tiempo
    this.currentEnemy = new Enemy(this.canvas.width + 20, 355, laneY, this.wave);

    const hasEmptySlot = this.slots.some((s) => !s.warden);
    const actionType = hasEmptySlot ? "summon" : "upgrade";
    this.challenge = new SumChallenge(this.wave, actionType);
    this.tokenSparks.clear();

    for (let i = 0; i < this.challenge.answer; i++) {
      const color = i < this.challenge.a ? "#38bdf8" : "#facc15";
      this.tokenSparks.set(i, new FriendSpark(0, 0, color));
    }

    this.syncHud();
  }

  handleCanvasClick(mouseX, mouseY) {
    this.sound.unlock();
    if (this.state !== "playing" || !this.challenge) return;

    // 1. Verificar clic sobre fichas visuales para contarlas y hacer rebotar su amigo
    for (const token of this.tokenHitboxes) {
      const dist = Math.hypot(mouseX - token.x, mouseY - token.y);
      if (dist <= token.r + 5) {
        this.challenge.toggleToken(token.index);
        const spark = this.tokenSparks.get(token.index);
        if (spark) spark.triggerBounce();
        this.sound.shoot();
        return;
      }
    }

    // 2. Verificar clic sobre los 3 botones grandes de respuesta
    for (const btn of this.optionHitboxes) {
      const insideX = mouseX >= btn.x && mouseX <= btn.x + btn.w;
      const insideY = mouseY >= btn.y && mouseY <= btn.y + btn.h;
      if (insideX && insideY) {
        const isCorrect = this.challenge.checkAnswer(btn.value);
        if (isCorrect) {
          this.onChallengeSolved();
        } else {
          if (this.currentEnemy) {
            this.currentEnemy.setExpression("tryAgain", 1.1);
          }
          this.sound.riftHit();
        }
        return;
      }
    }
  }

  onChallengeSolved() {
    this.totalStars += this.challenge.answer;
    this.celebrationTimer = 1.0;
    this.celebrationBuddy.triggerBounce();
    this.sound.upgrade();

    let actingWarden = null;
    const emptySlot = this.slots.find((s) => !s.warden);

    if (emptySlot) {
      actingWarden = new Warden(emptySlot.x, emptySlot.y);
      emptySlot.warden = actingWarden;
      this.effects.push(new ImpactFlash(emptySlot.x, emptySlot.y, "#38bdf8"));
    } else {
      const upgradable = this.slots.find((s) => s.warden && s.warden.level < 2);
      if (upgradable) {
        upgradable.warden.upgrade();
        actingWarden = upgradable.warden;
        this.effects.push(new ImpactFlash(actingWarden.x, actingWarden.y, "#facc15"));
      } else {
        actingWarden = this.slots[0].warden;
        actingWarden.triggerBounce(true);
      }
    }

    if (actingWarden && this.currentEnemy) {
      actingWarden.fireAt(this.currentEnemy, this.projectiles, () => {
        this.sound.shoot();
      });
    }

    this.challenge = null;
    this.syncHud();
  }

  update(dt) {
    if (this.state !== "playing") return;

    if (this.celebrationTimer > 0) {
      this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this.celebrationBuddy.update(dt);
    }

    for (const slot of this.slots) {
      if (slot.warden) slot.warden.update(dt);
    }

    for (const spark of this.tokenSparks.values()) {
      spark.update(dt);
    }

    if (this.currentEnemy && !this.currentEnemy.defeated) {
      this.currentEnemy.update(dt);
    }

    for (const proj of this.projectiles) {
      if (proj.active) proj.update(dt);
    }
    this.projectiles = this.projectiles.filter((p) => p.active);

    for (const fx of this.effects) {
      fx.update(dt);
    }
    this.effects = this.effects.filter((fx) => fx.active);

    if (this.currentEnemy && this.currentEnemy.defeated && this.projectiles.length === 0) {
      this.effects.push(new ImpactFlash(this.currentEnemy.x, this.currentEnemy.y, "#4ade80"));
      this.currentEnemy = null;
      this.solvedInWave += 1;

      if (this.solvedInWave >= this.challengesPerWave) {
        if (this.wave < this.maxWaves) {
          this.wave += 1;
          this.solvedInWave = 0;
          this.prepareNextChallenge();
        } else {
          this.state = "victory";
          this.syncHud();
        }
      } else {
        this.prepareNextChallenge();
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Carriles suaves
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    for (const y of [110, 185, 260]) {
      ctx.beginPath();
      ctx.moveTo(this.riftX, y);
      ctx.lineTo(410, y);
      ctx.stroke();
    }

    // Grieta protegida + amigo celebrador al acertar
    ctx.fillStyle = "#8b5cf6";
    ctx.fillRect(this.riftX - 18, 65, 18, 240);

    if (this.celebrationTimer > 0) {
      this.celebrationBuddy.draw(ctx, this.riftX - 8, 46, 1.15);
    }

    // Espacios y Guardianes Kori
    for (const slot of this.slots) {
      if (slot.warden) {
        slot.warden.draw(ctx);
      } else {
        ctx.beginPath();
        ctx.arc(slot.x, slot.y, 20, 0, Math.PI * 2);
        ctx.strokeStyle = "#475569";
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    if (this.currentEnemy && !this.currentEnemy.defeated) {
      this.currentEnemy.draw(ctx);
    }

    for (const proj of this.projectiles) proj.draw(ctx);
    for (const fx of this.effects) fx.draw(ctx);

    // Panel derecho de suma visual con amigos de fichas
    this.drawMathBoard(ctx);

    if (this.state === "victory") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("¡EXCELENTE TRABAJO!", this.canvas.width / 2, this.canvas.height / 2 - 14);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "18px system-ui, sans-serif";
      ctx.fillText(
        `Completaste las 3 oleadas de suma (${this.totalStars} fichas reunidas)`,
        this.canvas.width / 2,
        this.canvas.height / 2 + 24
      );
      ctx.textAlign = "start";
    }
  }

  drawMathBoard(ctx) {
    this.tokenHitboxes = [];
    this.optionHitboxes = [];

    const panelX = 430;
    const panelY = 24;
    const panelW = 346;
    const panelH = 402;

    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 12);
    ctx.fill();
    ctx.stroke();

    if (!this.challenge) return;
    const ch = this.challenge;

    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    const title =
      ch.actionType === "summon"
        ? "Junta las fichas para invocar a Kori"
        : "Junta las fichas para mejorar a Kori";
    ctx.fillText(title, panelX + panelW / 2, panelY + 28);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.fillText(`${ch.a}  +  ${ch.b}  =  ?`, panelX + panelW / 2, panelY + 72);

    if (ch.useTenFrame) {
      this.drawTenFrame(ctx, panelX + 38, panelY + 95, ch);
    } else {
      this.drawTokenGroups(ctx, panelX + 26, panelY + 100, ch);
    }

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(
      `Fichas contadas: ${ch.countedSet.size} (toca cada ficha y su amigo)`,
      panelX + panelW / 2,
      panelY + 258
    );

    if (ch.feedback) {
      ctx.fillStyle = ch.feedbackColor;
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.fillText(ch.feedback, panelX + panelW / 2, panelY + 288);
    }

    const btnW = 86;
    const btnH = 62;
    const gap = 18;
    const startX = panelX + (panelW - (btnW * 3 + gap * 2)) / 2;
    const btnY = panelY + 312;

    ch.options.forEach((value, idx) => {
      const bx = startX + idx * (btnW + gap);
      this.optionHitboxes.push({ x: bx, y: btnY, w: btnW, h: btnH, value });

      ctx.fillStyle = "#4f46e5";
      ctx.beginPath();
      ctx.roundRect(bx, btnY, btnW, btnH, 10);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px system-ui, sans-serif";
      ctx.fillText(String(value), bx + btnW / 2, btnY + 41);
    });

    ctx.textAlign = "start";
  }

  drawTokenGroups(ctx, startX, startY, ch) {
    const r = 13;
    const spacing = 34;
    const cols = 5;

    for (let i = 0; i < ch.a; i++) {
      const cx = startX + 20 + (i % cols) * spacing;
      const cy = startY + 22 + Math.floor(i / cols) * spacing;
      this.drawSingleToken(ctx, cx, cy, r, "#38bdf8", i, ch.countedSet.has(i));
    }

    const offsetY = ch.a > 5 ? 78 : 46;
    for (let j = 0; j < ch.b; j++) {
      const globalIdx = ch.a + j;
      const cx = startX + 20 + (j % cols) * spacing;
      const cy = startY + 22 + offsetY + Math.floor(j / cols) * spacing;
      this.drawSingleToken(ctx, cx, cy, r, "#facc15", globalIdx, ch.countedSet.has(globalIdx));
    }
  }

  drawTenFrame(ctx, startX, startY, ch) {
    const cellW = 54;
    const cellH = 54;
    const r = 15;

    for (let i = 0; i < 10; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = startX + col * cellW;
      const y = startY + row * cellH;

      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cellW, cellH);

      if (i < ch.answer) {
        const color = i < ch.a ? "#38bdf8" : "#facc15";
        this.drawSingleToken(
          ctx,
          x + cellW / 2,
          y + cellH / 2,
          r,
          color,
          i,
          ch.countedSet.has(i)
        );
      }
    }
  }

  drawSingleToken(ctx, x, y, r, color, index, isCounted) {
    this.tokenHitboxes.push({ x, y, r, index });

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    if (isCounted) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      const spark = this.tokenSparks.get(index);
      if (spark) {
        spark.draw(ctx, x + 10, y - 10, 0.72);
      }
    }
  }

  syncHud() {
    this.onHudUpdate({
      wave: `${this.wave} / ${this.maxWaves}`,
      gold: this.totalStars,
      riftHp: this.riftHp,
    });
  }
}