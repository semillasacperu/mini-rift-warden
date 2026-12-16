export class ImpactFlash {
  constructor(x, y, color = "#fde047") {
    this.x = x;
    this.y = y;
    this.color = color;
    this.elapsed = 0;
    this.duration = 0.24;
    this.maxRadius = 26;
    this.active = true;
  }

  update(dt) {
    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    const progress = Math.min(1, this.elapsed / this.duration);
    const alpha = 1 - progress;
    const radius = 6 + progress * (this.maxRadius - 6);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

export class FriendSpark {
  constructor(x, y, color = "#fde047") {
    this.x = x;
    this.y = y;
    this.color = color;
    this.animTime = Math.random() * Math.PI * 2;
    this.bounceTimer = 0;
  }

  triggerBounce() {
    this.bounceTimer = 0.26;
  }

  update(dt) {
    this.animTime += dt * 4.2;
    if (this.bounceTimer > 0) {
      this.bounceTimer = Math.max(0, this.bounceTimer - dt);
    }
  }

  draw(ctx, x = this.x, y = this.y, scale = 1) {
    const floatY = Math.sin(this.animTime) * 2.5;
    const bounceOffset =
      this.bounceTimer > 0 ? -Math.sin((this.bounceTimer / 0.26) * Math.PI) * 8 : 0;
    const py = y + floatY + bounceOffset;

    ctx.save();
    ctx.translate(x, py);
    ctx.scale(scale, scale);

    // Pequeño amigo chispa con carita alegre
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-2.5, -1, 1.4, 0, Math.PI * 2);
    ctx.arc(2.5, -1, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 1.5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}

export class Warden {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 20;
    this.level = 1;
    this.animTime = Math.random() * Math.PI * 2;
    this.bounceTimer = 0.3;
    this.happyTimer = 0;
    this.buddy = new FriendSpark(x + 22, y - 16, "#fef08a");
  }

  triggerBounce(celebrate = false) {
    this.bounceTimer = 0.28;
    if (celebrate) {
      this.happyTimer = 0.7;
    }
  }

  upgrade() {
    if (this.level >= 2) return false;
    this.level = 2;
    this.triggerBounce(true);
    this.buddy.triggerBounce();
    return true;
  }

  fireAt(target, projectiles, onShoot) {
    this.triggerBounce(true);
    projectiles.push(new Projectile(this.x, this.y, target));
    if (onShoot) onShoot();
  }

  update(dt) {
    this.animTime += dt * 3.5;
    if (this.bounceTimer > 0) {
      this.bounceTimer = Math.max(0, this.bounceTimer - dt);
    }
    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - dt);
    }
    this.buddy.update(dt);
  }

  draw(ctx) {
    // Respiración suave + rebote al invocar/mejorar/disparar
    const breathScale = 1 + Math.sin(this.animTime) * 0.045;
    const bounceY =
      this.bounceTimer > 0 ? -Math.sin((this.bounceTimer / 0.28) * Math.PI) * 9 : 0;
    const cy = this.y + bounceY;

    const bodyColor = this.level === 2 ? "#facc15" : "#38bdf8";
    const borderColor = this.level === 2 ? "#fef08a" : "#e0f2fe";

    ctx.save();
    ctx.translate(this.x, cy);
    ctx.scale(breathScale, breathScale);

    // Orejitas / plumas de Kori
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(-18, -26);
    ctx.lineTo(-4, -18);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, -14);
    ctx.lineTo(18, -26);
    ctx.lineTo(4, -18);
    ctx.closePath();
    ctx.fill();

    // Cuerpo de Kori
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Expresión de Kori (feliz al celebrar o atento)
    ctx.strokeStyle = "#0f172a";
    ctx.fillStyle = "#0f172a";
    ctx.lineWidth = 2;

    if (this.happyTimer > 0) {
      // Ojos felices en arco
      ctx.beginPath();
      ctx.arc(-6, -2, 4, Math.PI, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(6, -2, 4, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-6, -2, 2.5, 0, Math.PI * 2);
      ctx.arc(6, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sonrisa amable y nivel discreto abajo
    ctx.beginPath();
    ctx.arc(0, 3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Nv.${this.level}`, 0, 15);

    ctx.restore();

    // Si es Nivel 2, su amigo chispa acompaña alrededor
    if (this.level >= 2) {
      const orbitAngle = this.animTime * 0.7;
      const bx = this.x + Math.cos(orbitAngle) * 28;
      const by = cy + Math.sin(orbitAngle) * 22;
      this.buddy.draw(ctx, bx, by, 0.85);
    }
  }
}

export class Enemy {
  constructor(startX, targetX, y, wave = 1) {
    this.x = startX;
    this.targetX = targetX;
    this.y = y;
    this.wave = wave;
    this.speed = 190;
    this.radius = wave === 3 ? 21 : 18;
    this.defeated = false;
    this.expression = "idle"; // "idle" | "tryAgain" | "happy"
    this.expressionTimer = 0;
    this.animTime = Math.random() * Math.PI * 2;
  }

  setExpression(nextExpr, duration = 0.9) {
    this.expression = nextExpr;
    this.expressionTimer = duration;
    this.animTime += 0.6;
  }

  update(dt) {
    this.animTime += dt * 3.8;
    if (this.expressionTimer > 0) {
      this.expressionTimer = Math.max(0, this.expressionTimer - dt);
      if (this.expressionTimer === 0 && this.expression === "tryAgain") {
        this.expression = "idle";
      }
    }

    if (this.x > this.targetX) {
      this.x = Math.max(this.targetX, this.x - this.speed * dt);
    }
  }

  draw(ctx) {
    const breath = 1 + Math.sin(this.animTime) * 0.05;
    const hop = Math.abs(Math.sin(this.animTime * 0.8)) * 4;

    const palette =
      this.wave === 1
        ? { fill: "#fb7185", border: "#ffe4e6", label: "Puff" }
        : this.wave === 2
          ? { fill: "#a78bfa", border: "#ede9fe", label: "Boti" }
          : { fill: "#fb923c", border: "#ffedd5", label: "Mimo" };

    ctx.save();
    ctx.translate(this.x, this.y - hop);
    ctx.scale(breath, breath);

    // Antenas o patitas divertidas según personaje
    if (this.wave === 2) {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, -this.radius + 2);
      ctx.lineTo(-12, -this.radius - 9);
      ctx.moveTo(7, -this.radius + 2);
      ctx.lineTo(12, -this.radius - 9);
      ctx.stroke();
    }

    // Cuerpo redondo amigable
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = palette.fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    // Ojos expresivos
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-6, -3, 4.2, 0, Math.PI * 2);
    ctx.arc(5, -3, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    if (this.expression === "happy") {
      ctx.beginPath();
      ctx.arc(-6, -3, 2, 0, Math.PI * 2);
      ctx.arc(5, -3, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-0.5, 3, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (this.expression === "tryAgain") {
      // Mirada juguetona hacia la ficha para invitar a contar
      ctx.beginPath();
      ctx.arc(-4.5, -2.5, 2, 0, Math.PI * 2);
      ctx.arc(6.5, -2.5, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-0.5, 6, 4, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-5.5, -3, 2, 0, Math.PI * 2);
      ctx.arc(5.5, -3, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-0.5, 4, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export class Projectile {
  constructor(x, y, target) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.radius = 7;
    this.speed = 540;
    this.active = true;
    this.animTime = 0;
  }

  update(dt) {
    this.animTime += dt * 14;
    if (!this.target || this.target.defeated) {
      this.active = false;
      return;
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= this.target.radius + this.radius) {
      this.target.defeated = true;
      this.target.setExpression("happy", 0.5);
      this.active = false;
      return;
    }

    this.x += (dx / dist) * this.speed * dt;
    this.y += (dy / dist) * this.speed * dt;
  }

  draw(ctx) {
    const pulse = 1 + Math.sin(this.animTime) * 0.2;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(pulse, pulse);

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.restore();
  }
}