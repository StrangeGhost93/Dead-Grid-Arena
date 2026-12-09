import {
  PARTICLE_LIMITS,
  PARTICLE_DEFAULTS,
  FLOATING_TEXT
} from './config.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floorStains = [];
    this.MAX_PARTICLES = PARTICLE_LIMITS.MAX_PARTICLES;
    this.MAX_STAINS = PARTICLE_LIMITS.MAX_STAINS;
  }

  clear() {
    this.particles.length = 0;
    this.floorStains.length = 0;
  }

  _pushParticle(p) {
    if (this.particles.length >= this.MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  spawnBlood(x, y, angle, count, color, leaveStain = false) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * PARTICLE_DEFAULTS.BLOOD.SPREAD;
      const speed = PARTICLE_DEFAULTS.BLOOD.MIN_SPEED + Math.random() * (PARTICLE_DEFAULTS.BLOOD.MAX_SPEED - PARTICLE_DEFAULTS.BLOOD.MIN_SPEED);
      const life = PARTICLE_DEFAULTS.BLOOD.MIN_LIFE + Math.random() * (PARTICLE_DEFAULTS.BLOOD.MAX_LIFE - PARTICLE_DEFAULTS.BLOOD.MIN_LIFE);
      this._pushParticle({
        type: 'dot',
        x,
        y,
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed,
        size: PARTICLE_DEFAULTS.BLOOD.SIZE_MIN + Math.random() * (PARTICLE_DEFAULTS.BLOOD.SIZE_MAX - PARTICLE_DEFAULTS.BLOOD.SIZE_MIN),
        color,
        life,
        maxLife: life,
        drag: PARTICLE_DEFAULTS.BLOOD.DRAG
      });
    }

    if (leaveStain) {
      if (this.floorStains.length >= this.MAX_STAINS) {
        this.floorStains.shift();
      }
      this.floorStains.push({
        x: x + (Math.random() - 0.5) * PARTICLE_DEFAULTS.STAIN.POSITION_JITTER,
        y: y + (Math.random() - 0.5) * PARTICLE_DEFAULTS.STAIN.POSITION_JITTER,
        radius: PARTICLE_DEFAULTS.STAIN.MIN_RADIUS + Math.random() * (PARTICLE_DEFAULTS.STAIN.MAX_RADIUS - PARTICLE_DEFAULTS.STAIN.MIN_RADIUS),
        color,
        alpha: PARTICLE_DEFAULTS.STAIN.ALPHA
      });
    }
  }

  spawnSparks(x, y, angle, count = 6, color = PARTICLE_DEFAULTS.SPARKS.DEFAULT_COLOR) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * PARTICLE_DEFAULTS.SPARKS.SPREAD;
      const speed = PARTICLE_DEFAULTS.SPARKS.MIN_SPEED + Math.random() * (PARTICLE_DEFAULTS.SPARKS.MAX_SPEED - PARTICLE_DEFAULTS.SPARKS.MIN_SPEED);
      const life = PARTICLE_DEFAULTS.SPARKS.MIN_LIFE + Math.random() * (PARTICLE_DEFAULTS.SPARKS.MAX_LIFE - PARTICLE_DEFAULTS.SPARKS.MIN_LIFE);
      this._pushParticle({
        type: 'dot',
        x,
        y,
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed,
        size: PARTICLE_DEFAULTS.SPARKS.SIZE_MIN + Math.random() * (PARTICLE_DEFAULTS.SPARKS.SIZE_MAX - PARTICLE_DEFAULTS.SPARKS.SIZE_MIN),
        color,
        life,
        maxLife: life,
        drag: PARTICLE_DEFAULTS.SPARKS.DRAG
      });
    }
  }

  spawnShellCasing(x, y, gunAngle) {
    const ejectAngle = gunAngle + PARTICLE_DEFAULTS.SHELL_CASING.EJECT_ANGLE_OFFSET + (Math.random() - 0.5) * PARTICLE_DEFAULTS.SHELL_CASING.EJECT_ANGLE_SPREAD;
    const speed = PARTICLE_DEFAULTS.SHELL_CASING.MIN_SPEED + Math.random() * PARTICLE_DEFAULTS.SHELL_CASING.MAX_SPEED;
    this._pushParticle({
      type: 'shell',
      x,
      y,
      vx: Math.cos(ejectAngle) * speed,
      vy: Math.sin(ejectAngle) * speed,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * PARTICLE_DEFAULTS.SHELL_CASING.VROT_RANGE,
      size: PARTICLE_DEFAULTS.SHELL_CASING.SIZE,
      color: PARTICLE_DEFAULTS.SHELL_CASING.COLOR,
      life: PARTICLE_DEFAULTS.SHELL_CASING.LIFE,
      maxLife: PARTICLE_DEFAULTS.SHELL_CASING.LIFE,
      drag: PARTICLE_DEFAULTS.SHELL_CASING.DRAG
    });
  }

  spawnTrail(x, y, color = PARTICLE_DEFAULTS.TRAIL.DEFAULT_COLOR, radius = PARTICLE_DEFAULTS.TRAIL.DEFAULT_RADIUS) {
    this._pushParticle({
      type: 'trail',
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius,
      color,
      life: PARTICLE_DEFAULTS.TRAIL.LIFE,
      maxLife: PARTICLE_DEFAULTS.TRAIL.LIFE,
      drag: PARTICLE_DEFAULTS.TRAIL.DRAG
    });
  }

  spawnShockwave(x, y, maxRadius, color = PARTICLE_DEFAULTS.SHOCKWAVE.DEFAULT_COLOR) {
    this._pushParticle({
      type: 'shockwave',
      x,
      y,
      vx: 0,
      vy: 0,
      size: PARTICLE_DEFAULTS.SHOCKWAVE.INITIAL_SIZE,
      maxRadius,
      color,
      life: PARTICLE_DEFAULTS.SHOCKWAVE.LIFE,
      maxLife: PARTICLE_DEFAULTS.SHOCKWAVE.LIFE,
      drag: PARTICLE_DEFAULTS.SHOCKWAVE.DRAG
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      if (p.type === 'shell') {
        p.rot += p.vRot * dt;
      }
    }
  }

  drawFloorStains(ctx) {
    for (let i = 0; i < this.floorStains.length; i++) {
      const s = this.floorStains[i];
      ctx.save();
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;

      if (p.type === 'shell') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-3, -1.5, 6, 3);
      } else if (p.type === 'shockwave') {
        const progress = 1 - ratio;
        const currentR = p.size + (p.maxRadius - p.size) * progress;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = PARTICLE_DEFAULTS.SHOCKWAVE.LINE_WIDTH_MULT * ratio;
        ctx.beginPath();
        ctx.arc(p.x, p.y, currentR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.type === 'trail' ? ratio : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

export class FloatingText {
  constructor(x, y, text, color = '#ffffff', size = 14) {
    this.x = x;
    this.y = y;
    this.vy = FLOATING_TEXT.INITIAL_VY;
    this.text = text;
    this.color = color;
    this.size = size;
    this.life = FLOATING_TEXT.LIFE;
    this.maxLife = FLOATING_TEXT.LIFE;
  }

  update(dt) {
    this.life -= dt;
    this.y += this.vy * dt;
    this.vy *= Math.pow(FLOATING_TEXT.DRAG, dt * 60);
  }

  draw(ctx) {
    if (this.life <= 0) return;
    const alpha = Math.min(1, (this.life / this.maxLife) * FLOATING_TEXT.ALPHA_MULT);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${FLOATING_TEXT.FONT.replace('14px', `${this.size}px`)}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#050810';
    ctx.fillText(this.text, this.x + FLOATING_TEXT.SHADOW_OFFSET, this.y + FLOATING_TEXT.SHADOW_OFFSET);
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}