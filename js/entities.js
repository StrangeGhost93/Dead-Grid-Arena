import {
  ARENA,
  ZOMBIE_ARCHETYPES,
  ZOMBIE_BEHAVIOR,
  BULLET_DEFAULTS,
  BULLET_UPGRADE_TABLES,
  SUPPLY_DROP,
  OBSTACLE_DEFAULTS,
  ARENA_OBSTACLES,
  PLAYER_DEFAULTS,
  ZOMBIE_SPAWN,
  ZOMBIE_RENDER,
  PLAYER_RENDER,
  PARTICLE_DEFAULTS,
  BOSS_ARCHETYPE,
  BOSS_RENDER,
  WEAPONS,
  WEAPON_LIST
} from './config.js';

import { AudioSystem } from './audio.js';

import { ParticleSystem, FloatingText } from './particles.js';

export class Obstacle {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
  }

  resolveCircleCollision(entity) {
    const closestX = Math.max(this.x, Math.min(entity.x, this.x + this.w));
    const closestY = Math.max(this.y, Math.min(entity.y, this.y + this.h));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entity.radius * entity.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap;
        entity.y += (dy / dist) * overlap;
      } else {
        const leftPen = Math.abs(entity.x - this.x);
        const rightPen = Math.abs(this.x + this.w - entity.x);
        const topPen = Math.abs(entity.y - this.y);
        const botPen = Math.abs(this.y + this.h - entity.y);
        const minPen = Math.min(leftPen, rightPen, topPen, botPen);
        if (minPen === leftPen) entity.x = this.x - entity.radius;
        else if (minPen === rightPen) entity.x = this.x + this.w + entity.radius;
        else if (minPen === topPen) entity.y = this.y - entity.radius;
        else entity.y = this.y + this.h + entity.radius;
      }
      return true;
    }
    return false;
  }

  containsPoint(px, py, pad = 0) {
    return (
      px >= this.x - pad &&
      px <= this.x + this.w + pad &&
      py >= this.y - pad &&
      py <= this.y + this.h + pad
    );
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(this.x + OBSTACLE_DEFAULTS.SHADOW_OFFSET_X, this.y + OBSTACLE_DEFAULTS.SHADOW_OFFSET_Y, this.w, this.h, OBSTACLE_DEFAULTS.CORNER_RADIUS);
    ctx.fill();

    const grad = ctx.createLinearGradient(this.x, this.y, this.x + this.w, this.y + this.h);
    grad.addColorStop(0, OBSTACLE_DEFAULTS.GRADIENT_START);
    grad.addColorStop(1, OBSTACLE_DEFAULTS.GRADIENT_END);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.w, this.h, OBSTACLE_DEFAULTS.CORNER_RADIUS);
    ctx.fill();

    ctx.lineWidth = OBSTACLE_DEFAULTS.BORDER_WIDTH;
    ctx.strokeStyle = OBSTACLE_DEFAULTS.BORDER_COLOR;
    ctx.stroke();

    ctx.strokeStyle = OBSTACLE_DEFAULTS.INNER_BORDER_COLOR;
    ctx.lineWidth = OBSTACLE_DEFAULTS.INNER_BORDER_WIDTH;
    ctx.beginPath();
    ctx.roundRect(this.x + OBSTACLE_DEFAULTS.INNER_PADDING, this.y + OBSTACLE_DEFAULTS.INNER_PADDING, this.w - OBSTACLE_DEFAULTS.INNER_PADDING * 2, this.h - OBSTACLE_DEFAULTS.INNER_PADDING * 2, OBSTACLE_DEFAULTS.INNER_CORNER_RADIUS);
    ctx.stroke();

    ctx.fillStyle = OBSTACLE_DEFAULTS.ACCENT_COLOR;
    ctx.fillRect(this.x + OBSTACLE_DEFAULTS.ACCENT_1_X, this.y + OBSTACLE_DEFAULTS.ACCENT_1_Y, OBSTACLE_DEFAULTS.ACCENT_RECT_W, OBSTACLE_DEFAULTS.ACCENT_RECT_H);
    ctx.fillRect(this.x + this.w - OBSTACLE_DEFAULTS.ACCENT_2_X_OFFSET, this.y + this.h - OBSTACLE_DEFAULTS.ACCENT_2_Y_OFFSET, OBSTACLE_DEFAULTS.ACCENT_RECT_W, OBSTACLE_DEFAULTS.ACCENT_RECT_H);
    ctx.restore();
  }
}

export class Bullet {
  constructor(x, y, angle, damage, options = {}) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    const speed = options.speed || BULLET_DEFAULTS.SPEED;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.radius = options.radius || BULLET_DEFAULTS.RADIUS;
    this.alive = true;
    this.life = options.life || BULLET_DEFAULTS.LIFE;

    this.pierceLeft = options.pierce || BULLET_DEFAULTS.BASE_PIERCE;
    this.cryoLevel = options.cryoLevel || BULLET_DEFAULTS.BASE_CRYO_LEVEL;
    this.explosiveChance = options.explosiveChance || BULLET_DEFAULTS.BASE_EXPLOSIVE_CHANCE;
    this.hitZombies = new Set();
    this.weaponType = options.weaponType || 'RIFLE';
    this.trailColor = options.trailColor || 'rgba(0, 243, 255, 0.9)';
  }

  update(dt, obstacles, arenaW, arenaH, wallPad, particles, sound) {
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    const steps = BULLET_DEFAULTS.UPDATE_STEPS;
    const subDt = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.x += this.vx * subDt;
      this.y += this.vy * subDt;

      if (
        this.x <= wallPad ||
        this.x >= arenaW - wallPad ||
        this.y <= wallPad ||
        this.y >= arenaH - wallPad
      ) {
        this.alive = false;
        particles.spawnSparks(this.x, this.y, this.angle + Math.PI, 5, this.trailColor);
        return;
      }

      for (let i = 0; i < obstacles.length; i++) {
        if (obstacles[i].containsPoint(this.x, this.y, 2)) {
          this.alive = false;
          particles.spawnSparks(this.x, this.y, this.angle + Math.PI, 6, '#f1c40f');
          return;
        }
      }
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    const tailX = this.x - Math.cos(this.angle) * BULLET_DEFAULTS.TAIL_LENGTH;
    const tailY = this.y - Math.sin(this.angle) * BULLET_DEFAULTS.TAIL_LENGTH;
    const grad = ctx.createLinearGradient(tailX, tailY, this.x, this.y);

    if (this.weaponType === 'RAILGUN') {
      grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
      grad.addColorStop(0.3, 'rgba(125, 211, 252, 0.6)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 1)');
    } else if (this.cryoLevel > 0) {
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(1, 'rgba(125, 211, 252, 0.98)');
    } else if (this.explosiveChance > 0) {
      grad.addColorStop(0, 'rgba(255, 107, 53, 0)');
      grad.addColorStop(1, 'rgba(241, 196, 15, 0.98)');
    } else if (this.weaponType === 'SHOTGUN') {
      grad.addColorStop(0, 'rgba(255, 107, 53, 0)');
      grad.addColorStop(1, 'rgba(255, 107, 53, 0.95)');
    } else {
      grad.addColorStop(0, 'rgba(0, 243, 255, 0)');
      grad.addColorStop(1, 'rgba(0, 243, 255, 0.95)');
    }

    ctx.strokeStyle = grad;
    ctx.lineWidth = this.weaponType === 'RAILGUN' ? 4.5 : 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    if (this.weaponType === 'RAILGUN') {
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = this.weaponType === 'RAILGUN' ? '#e9d5ff' : (this.cryoLevel > 0 ? '#bae6fd' : '#ffffff');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.weaponType === 'RAILGUN' ? BULLET_DEFAULTS.HEAD_RADIUS * 1.5 : BULLET_DEFAULTS.HEAD_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class SupplyDrop {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = SUPPLY_DROP.RADIUS;
    this.life = SUPPLY_DROP.LIFE;
    this.bobPhase = Math.random() * Math.PI * 2;
  }

  update(dt, player) {
    this.life -= dt;
    this.bobPhase += dt * SUPPLY_DROP.BOB_SPEED;

    const magnetRange = SUPPLY_DROP.MAGNET_BASE_RANGE + player.magnetPulseLevel * SUPPLY_DROP.MAGNET_PER_LEVEL;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.1 && dist < magnetRange) {
      const pullSpeed = SUPPLY_DROP.PULL_BASE_SPEED + player.magnetPulseLevel * SUPPLY_DROP.PULL_PER_LEVEL;
      this.x += (dx / dist) * pullSpeed * dt;
      this.y += (dy / dist) * pullSpeed * dt;
    }
  }

  draw(ctx) {
    if (this.life <= 0) return;
    if (this.life < SUPPLY_DROP.BLINK_THRESHOLD && Math.floor(this.life * SUPPLY_DROP.BLINK_RATE) % 2 === 0) return;

    const pulse = Math.sin(this.bobPhase) * SUPPLY_DROP.BOB_AMPLITUDE;
    let color = SUPPLY_DROP.MEDKIT.color;
    let symbol = SUPPLY_DROP.MEDKIT.symbol;
    if (this.type === 'OVERDRIVE') {
      color = SUPPLY_DROP.OVERDRIVE.color;
      symbol = SUPPLY_DROP.OVERDRIVE.symbol;
    } else if (this.type === 'COIN_BAG') {
      color = SUPPLY_DROP.COIN_BAG.color;
      symbol = SUPPLY_DROP.COIN_BAG.symbol;
    }

    ctx.save();
    ctx.translate(this.x, this.y + pulse);
    ctx.fillStyle = 'rgba(10, 14, 23, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 13px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(symbol, 0, 1);
    ctx.restore();
  }
}

export class Zombie {
  constructor(x, y, type, wave, diffMult) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.knockVx = 0;
    this.knockVy = 0;
    this.angle = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this.hitFlash = 0;
    this.trailTimer = 0;
    this.enteredArena = false;

    this.slowTimer = 0;
    this.slowFactor = 0;

    const arch = ZOMBIE_ARCHETYPES[type];
    this.radius = arch.radius;
    this.maxHp = Math.round((arch.baseHp + wave * arch.hpPerWave) * diffMult.hp);
    this.speed = (arch.baseSpeed + Math.min(wave * arch.speedPerWave, arch.speedCap)) * diffMult.speed;
    this.damage = Math.round(arch.baseDamage * diffMult.damage);
    this.coinReward = Math.round(arch.baseCoinReward * diffMult.coins);
    this.scoreReward = arch.scoreReward;
    this.knockResist = arch.knockResist;
    this.primaryColor = arch.primaryColor;
    this.secondaryColor = arch.secondaryColor;
    this.bloodColor = arch.bloodColor;
    this.hp = this.maxHp;
    this.runTrail = arch.runTrail || false;
    this.trailInterval = arch.trailInterval || 0;
    this.trailColor = arch.trailColor || '';
    this.hpBarColor = arch.hpBarColor || '';
    this.sacPulseSpeed = arch.sacPulseSpeed || 0;
    this.sacPulseAmount = arch.sacPulseAmount || 0;
  }

  applySlow(factor, duration = 2.2) {
    this.slowFactor = Math.max(this.slowFactor, Math.min(ZOMBIE_BEHAVIOR.SLOW_MAX_FACTOR, factor));
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyKnockback(angle, force) {
    const impulse = force * this.knockResist;
    this.knockVx += Math.cos(angle) * impulse;
    this.knockVy += Math.sin(angle) * impulse;
  }

  takeDamage(amount, hitAngle, knockForce) {
    this.hp -= amount;
    this.hitFlash = ZOMBIE_BEHAVIOR.HIT_FLASH_DURATION;
    this.applyKnockback(hitAngle, knockForce);
    return this.hp <= 0;
  }

  update(dt, player, obstacles, zombies, arenaW, arenaH, wallPad, particles) {
    this.animPhase += dt * (this.type === 'RUNNER' ? 14 : this.type === 'TANK' ? 5 : 8);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer <= 0) this.slowFactor = 0;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const dirX = dx / dist;
    const dirY = dy / dist;

    let sepX = 0;
    let sepY = 0;
    for (let i = 0; i < zombies.length; i++) {
      const other = zombies[i];
      if (other === this) continue;
      const ox = this.x - other.x;
      const oy = this.y - other.y;
      const oDist = Math.hypot(ox, oy);
      const minDist = this.radius + other.radius + ZOMBIE_BEHAVIOR.SEPARATION_EXTRA_PADDING;
      if (oDist > 0.01 && oDist < minDist) {
        const push = ((minDist - oDist) / minDist) * ZOMBIE_BEHAVIOR.SEPARATION_FORCE;
        sepX += (ox / oDist) * push;
        sepY += (oy / oDist) * push;
      }
    }

    const effectiveSpeed = this.speed * (1 - this.slowFactor);
    this.angle = Math.atan2(dirY, dirX);
    this.x += (dirX * effectiveSpeed + sepX + this.knockVx) * dt;
    this.y += (dirY * effectiveSpeed + sepY + this.knockVy) * dt;

    this.knockVx *= Math.pow(ZOMBIE_BEHAVIOR.KNOCKBACK_DECAY, dt * 60);
    this.knockVy *= Math.pow(ZOMBIE_BEHAVIOR.KNOCKBACK_DECAY, dt * 60);

    for (let i = 0; i < obstacles.length; i++) {
      obstacles[i].resolveCircleCollision(this);
    }

    const minX = wallPad + this.radius;
    const maxX = arenaW - wallPad - this.radius;
    const minY = wallPad + this.radius;
    const maxY = arenaH - wallPad - this.radius;

    if (!this.enteredArena) {
      if (this.x >= minX && this.x <= maxX && this.y >= minY && this.y <= maxY) {
        this.enteredArena = true;
      }
    } else {
      this.x = Math.max(minX, Math.min(maxX, this.x));
      this.y = Math.max(minY, Math.min(maxY, this.y));
    }

    if (this.type === 'RUNNER' && this.runTrail) {
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = this.trailInterval;
        particles.spawnTrail(this.x, this.y, this.trailColor, this.radius * 0.75);
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.arc(ZOMBIE_RENDER.SHADOW_OFFSET_X, ZOMBIE_RENDER.SHADOW_OFFSET_Y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    const sway = Math.sin(this.animPhase) * (this.type === 'RUNNER' ? ZOMBIE_RENDER.SWAY_AMPLITUDE_RUNNER : ZOMBIE_RENDER.SWAY_AMPLITUDE_WALKER_TANK);
    const flash = this.hitFlash > 0;
    const chilled = this.slowTimer > 0;

    if (this.type === 'TANK') {
      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_COLOR : ZOMBIE_RENDER.TANK.ARMOR_COLOR;
      ctx.beginPath();
      ctx.roundRect(ZOMBIE_RENDER.TANK.ARMOR_X, -this.radius - 3, ZOMBIE_RENDER.TANK.ARMOR_RECT_W, ZOMBIE_RENDER.TANK.ARMOR_RECT_H, ZOMBIE_RENDER.TANK.ARMOR_RECT_RADIUS);
      ctx.roundRect(ZOMBIE_RENDER.TANK.ARMOR_X, this.radius - 7, ZOMBIE_RENDER.TANK.ARMOR_RECT_W, ZOMBIE_RENDER.TANK.ARMOR_RECT_H, ZOMBIE_RENDER.TANK.ARMOR_RECT_RADIUS);
      ctx.fill();

      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_STROKE : this.primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = ZOMBIE_RENDER.TANK.BODY_STROKE_WIDTH;
      ctx.strokeStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : this.secondaryColor;
      ctx.stroke();

      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : this.secondaryColor;
      ctx.beginPath();
      ctx.roundRect(ZOMBIE_RENDER.TANK.SIDE_PANEL_X, -this.radius + 2, ZOMBIE_RENDER.TANK.SIDE_PANEL_W, ZOMBIE_RENDER.TANK.SIDE_PANEL_H, ZOMBIE_RENDER.TANK.SIDE_PANEL_RADIUS);
      ctx.roundRect(ZOMBIE_RENDER.TANK.SIDE_PANEL_X, this.radius - 11, ZOMBIE_RENDER.TANK.SIDE_PANEL_W, ZOMBIE_RENDER.TANK.SIDE_PANEL_H, ZOMBIE_RENDER.TANK.SIDE_PANEL_RADIUS);
      ctx.fill();

      ctx.fillStyle = '#fff3cd';
      ctx.beginPath();
      ctx.arc(ZOMBIE_RENDER.TANK.EYE_X, -ZOMBIE_RENDER.TANK.EYE_Y_OFFSET, ZOMBIE_RENDER.TANK.EYE_RADIUS, 0, Math.PI * 2);
      ctx.arc(ZOMBIE_RENDER.TANK.EYE_X, ZOMBIE_RENDER.TANK.EYE_Y_OFFSET, ZOMBIE_RENDER.TANK.EYE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'VOLATILE') {
      const sacPulse = 1 + Math.sin(this.animPhase * this.sacPulseSpeed) * this.sacPulseAmount;

      ctx.strokeStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_COLOR : ZOMBIE_RENDER.VOLATILE.TENTACLE_STROKE_COLOR;
      ctx.lineWidth = ZOMBIE_RENDER.VOLATILE.TENTACLE_STROKE_WIDTH;
      ctx.lineCap = ZOMBIE_RENDER.VOLATILE.TENTACLE_CAP;
      ctx.beginPath();
      ctx.moveTo(ZOMBIE_RENDER.VOLATILE.TENTACLE_1_START_X, ZOMBIE_RENDER.VOLATILE.TENTACLE_1_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.VOLATILE.TENTACLE_1_END_X_OFFSET, ZOMBIE_RENDER.VOLATILE.TENTACLE_1_END_Y + sway);
      ctx.moveTo(ZOMBIE_RENDER.VOLATILE.TENTACLE_2_START_X, ZOMBIE_RENDER.VOLATILE.TENTACLE_2_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.VOLATILE.TENTACLE_2_END_X_OFFSET, ZOMBIE_RENDER.VOLATILE.TENTACLE_2_END_Y - sway);
      ctx.stroke();

      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_STROKE : this.primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * sacPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = ZOMBIE_RENDER.VOLATILE.BODY_STROKE_WIDTH;
      ctx.strokeStyle = ZOMBIE_RENDER.VOLATILE.BODY_STROKE_COLOR;
      ctx.stroke();

      ctx.fillStyle = ZOMBIE_RENDER.VOLATILE.CORE_COLOR;
      ctx.beginPath();
      ctx.arc(ZOMBIE_RENDER.VOLATILE.CORE_X, 0, ZOMBIE_RENDER.VOLATILE.CORE_RADIUS_MULT * sacPulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ZOMBIE_RENDER.VOLATILE.EYE_X, -ZOMBIE_RENDER.VOLATILE.EYE_Y_OFFSET, ZOMBIE_RENDER.VOLATILE.EYE_RADIUS, 0, Math.PI * 2);
      ctx.arc(ZOMBIE_RENDER.VOLATILE.EYE_X, ZOMBIE_RENDER.VOLATILE.EYE_Y_OFFSET, ZOMBIE_RENDER.VOLATILE.EYE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'RUNNER') {
      ctx.strokeStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.RUNNER.LEG_CHILLED : this.secondaryColor;
      ctx.lineWidth = ZOMBIE_RENDER.RUNNER.LEG_STROKE_WIDTH;
      ctx.lineCap = ZOMBIE_RENDER.RUNNER.LEG_CAP;
      ctx.beginPath();
      ctx.moveTo(ZOMBIE_RENDER.RUNNER.LEG_1_START_X, ZOMBIE_RENDER.RUNNER.LEG_1_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.RUNNER.LEG_1_END_X_OFFSET, ZOMBIE_RENDER.RUNNER.LEG_1_END_Y + sway * 0.4);
      ctx.moveTo(ZOMBIE_RENDER.RUNNER.LEG_2_START_X, ZOMBIE_RENDER.RUNNER.LEG_2_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.RUNNER.LEG_2_END_X_OFFSET, ZOMBIE_RENDER.RUNNER.LEG_2_END_Y - sway * 0.4);
      ctx.stroke();

      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_STROKE : this.primaryColor;
      ctx.beginPath();
      ctx.moveTo(this.radius + 3, 0);
      ctx.lineTo(-this.radius, -this.radius * 0.95);
      ctx.lineTo(-this.radius * 0.55, 0);
      ctx.lineTo(-this.radius, this.radius * 0.95);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffeaa7';
      ctx.beginPath();
      ctx.arc(ZOMBIE_RENDER.RUNNER.EYE_X, -ZOMBIE_RENDER.RUNNER.EYE_Y_OFFSET, ZOMBIE_RENDER.RUNNER.EYE_RADIUS, 0, Math.PI * 2);
      ctx.arc(ZOMBIE_RENDER.RUNNER.EYE_X, ZOMBIE_RENDER.RUNNER.EYE_Y_OFFSET, ZOMBIE_RENDER.RUNNER.EYE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_COLOR : ZOMBIE_RENDER.WALKER.ARM_STROKE_COLOR;
      ctx.lineWidth = ZOMBIE_RENDER.WALKER.ARM_STROKE_WIDTH;
      ctx.lineCap = ZOMBIE_RENDER.WALKER.ARM_CAP;
      ctx.beginPath();
      ctx.moveTo(ZOMBIE_RENDER.WALKER.ARM_1_START_X, ZOMBIE_RENDER.WALKER.ARM_1_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.WALKER.ARM_1_END_X_OFFSET, ZOMBIE_RENDER.WALKER.ARM_1_END_Y + sway);
      ctx.moveTo(ZOMBIE_RENDER.WALKER.ARM_2_START_X, ZOMBIE_RENDER.WALKER.ARM_2_START_Y);
      ctx.lineTo(this.radius + ZOMBIE_RENDER.WALKER.ARM_2_END_X_OFFSET, ZOMBIE_RENDER.WALKER.ARM_2_END_Y - sway);
      ctx.stroke();

      ctx.fillStyle = flash ? ZOMBIE_RENDER.FLASH_COLOR : chilled ? ZOMBIE_RENDER.CHILLED_STROKE : this.primaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = ZOMBIE_RENDER.WALKER.BODY_STROKE_WIDTH;
      ctx.strokeStyle = chilled ? ZOMBIE_RENDER.CHILLED_STROKE : ZOMBIE_RENDER.WALKER.BODY_STROKE_COLOR;
      ctx.stroke();

      ctx.fillStyle = '#e8f8f5';
      ctx.beginPath();
      ctx.arc(ZOMBIE_RENDER.WALKER.EYE_X, -ZOMBIE_RENDER.WALKER.EYE_Y_OFFSET, ZOMBIE_RENDER.WALKER.EYE_RADIUS, 0, Math.PI * 2);
      ctx.arc(ZOMBIE_RENDER.WALKER.EYE_X, ZOMBIE_RENDER.WALKER.EYE_Y_OFFSET, ZOMBIE_RENDER.WALKER.EYE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (this.hp < this.maxHp && this.hp > 0) {
      const barW = Math.max(ZOMBIE_RENDER.HP_BAR_MIN_WIDTH, this.radius * ZOMBIE_RENDER.HP_BAR_RADIUS_MULT);
      const barH = ZOMBIE_RENDER.HP_BAR_HEIGHT;
      const bx = this.x - barW / 2;
      const by = this.y - this.radius - ZOMBIE_RENDER.HP_BAR_Y_OFFSET;
      const ratio = Math.max(0, this.hp / this.maxHp);

      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${ZOMBIE_RENDER.HP_BAR_BG_OPACITY})`;
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = this.type === 'TANK' ? ZOMBIE_RENDER.TANK_HP_BAR_COLOR : ZOMBIE_RENDER.DEFAULT_HP_BAR_COLOR;
      ctx.fillRect(bx, by, barW * ratio, barH);
      ctx.restore();
    }
  }
}

export class EnemyProjectile {
  constructor(x, y, angle, speed, damage, radius = 8, color = '#a855f7', options = {}) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.radius = radius;
    this.color = color;
    this.alive = true;
    this.life = options.life || 4.0;
    this.pierce = options.pierce || false;
    this.hitEntities = new Set();
    this.trailTimer = 0;
    this.trailInterval = 0.02;
  }

  update(dt, obstacles, arenaW, arenaH, wallPad, particles) {
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = this.trailInterval;
      particles.spawnTrail(this.x, this.y, this.color, this.radius * 0.6);
    }

    if (
      this.x <= wallPad ||
      this.x >= arenaW - wallPad ||
      this.y <= wallPad ||
      this.y >= arenaH - wallPad
    ) {
      this.alive = false;
      particles.spawnSparks(this.x, this.y, this.angle + Math.PI, 6, this.color);
      return;
    }

    for (let i = 0; i < obstacles.length; i++) {
      if (obstacles[i].containsPoint(this.x, this.y, this.radius + 2)) {
        this.alive = false;
        particles.spawnSparks(this.x, this.y, this.angle + Math.PI, 8, this.color);
        return;
      }
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const tailX = -this.radius * 2.5;
    const grad = ctx.createLinearGradient(tailX, 0, this.radius, 0);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.3, this.color + '80');
    grad.addColorStop(1, this.color);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tailX, -this.radius * 0.6);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(tailX, this.radius * 0.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export class Boss {
  constructor(x, y, wave, diffMult) {
    this.x = x;
    this.y = y;
    this.knockVx = 0;
    this.knockVy = 0;
    this.angle = 0;
    this.animPhase = 0;
    this.hitFlash = 0;
    this.enteredArena = false;
    this.dead = false;

    this.slowTimer = 0;
    this.slowFactor = 0;

    const arch = BOSS_ARCHETYPE.OVERLORD;
    const bossCycle = Math.floor(wave / 5);

    this.radius = arch.radius;
    this.maxHp = Math.round((arch.baseHp + bossCycle * arch.hpPerCycle) * diffMult.hp);
    this.speed = Math.min(arch.baseSpeed + bossCycle * arch.speedPerCycle, arch.speedCap) * diffMult.speed;
    this.damage = Math.round(arch.baseDamage * diffMult.damage);
    this.coinReward = Math.round(arch.baseCoinReward * diffMult.coins);
    this.scoreReward = Math.round(arch.scoreReward * diffMult.coins);
    this.knockResist = arch.knockResist;
    this.cryoResist = arch.cryoResist;
    this.primaryColor = arch.primaryColor;
    this.secondaryColor = arch.secondaryColor;
    this.bloodColor = arch.bloodColor;

    this.chargeCooldown = arch.chargeCooldown;
    this.chargeWindup = arch.chargeWindup;
    this.chargeSpeed = arch.chargeSpeed;
    this.chargeDuration = arch.chargeDuration;
    this.chargeTimer = arch.chargeCooldown * 0.5;
    this.chargeWindupTimer = 0;
    this.charging = false;
    this.chargeTargetX = 0;
    this.chargeTargetY = 0;
    this.chargeStartX = 0;
    this.chargeStartY = 0;
    this.chargeProgress = 0;

    this.novaCooldown = arch.novaCooldown;
    this.novaTimer = arch.novaCooldown * 0.3;
    this.novaProjectiles = arch.novaProjectiles;
    this.novaProjectileSpeed = arch.novaProjectileSpeed;
    this.novaProjectileDamage = arch.novaProjectileDamage;

    this.phase2HpThreshold = arch.phase2HpThreshold;
    this.inPhase2 = false;
    this.phase2NovaCooldown = arch.phase2NovaCooldown;
    this.phase2ChargeCooldown = arch.phase2ChargeCooldown;
    this.phase2SpeedMult = arch.phase2SpeedMult;

    this.hp = this.maxHp;
    this.bossCycle = bossCycle;
  }

  applySlow(factor, duration = 2.2) {
    const effectiveFactor = factor * (1 - this.cryoResist);
    this.slowFactor = Math.max(this.slowFactor, Math.min(ZOMBIE_BEHAVIOR.SLOW_MAX_FACTOR, effectiveFactor));
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyKnockback(angle, force) {
    const impulse = force * this.knockResist;
    this.knockVx += Math.cos(angle) * impulse;
    this.knockVy += Math.sin(angle) * impulse;
  }

  takeDamage(amount, hitAngle, knockForce) {
    this.hp -= amount;
    this.hitFlash = ZOMBIE_BEHAVIOR.HIT_FLASH_DURATION;
    this.applyKnockback(hitAngle, knockForce);
    return this.hp <= 0;
  }

  update(dt, player, obstacles, arenaW, arenaH, wallPad, particles, enemyProjectiles, sound) {
    this.animPhase += dt * 4;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer <= 0) this.slowFactor = 0;
    }

    const hpRatio = this.hp / this.maxHp;
    if (!this.inPhase2 && hpRatio <= this.phase2HpThreshold) {
      this.inPhase2 = true;
      this.novaCooldown = this.phase2NovaCooldown;
      this.chargeCooldown = this.phase2ChargeCooldown;
      this.speed *= this.phase2SpeedMult;
      sound.playBossCharge();
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const dirX = dx / dist;
    const dirY = dy / dist;

    if (this.charging) {
      this.chargeProgress += dt / this.chargeDuration;
      if (this.chargeProgress >= 1) {
        this.charging = false;
        this.chargeProgress = 0;
        this.chargeTimer = this.chargeCooldown;
      } else {
        const chargeDist = this.chargeSpeed * dt;
        this.x += dirX * chargeDist;
        this.y += dirY * chargeDist;

        for (let i = 0; i < obstacles.length; i++) {
          if (obstacles[i].resolveCircleCollision(this)) {
            this.charging = false;
            this.chargeProgress = 0;
            this.chargeTimer = this.chargeCooldown * 0.5;
            sound.playExplosion();
            break;
          }
        }

        const minX = wallPad + this.radius;
        const maxX = arenaW - wallPad - this.radius;
        const minY = wallPad + this.radius;
        const maxY = arenaH - wallPad - this.radius;

        if (this.x <= minX || this.x >= maxX || this.y <= minY || this.y >= maxY) {
          this.charging = false;
          this.chargeProgress = 0;
          this.chargeTimer = this.chargeCooldown * 0.5;
          sound.playExplosion();
        }
      }
      return;
    }

    if (this.chargeWindupTimer > 0) {
      this.chargeWindupTimer -= dt;
      if (this.chargeWindupTimer <= 0) {
        this.charging = true;
        this.chargeStartX = this.x;
        this.chargeStartY = this.y;
        this.chargeTargetX = player.x;
        this.chargeTargetY = player.y;
        sound.playBossCharge();
      }
      return;
    }

    this.chargeTimer -= dt;
    this.novaTimer -= dt;

    const effectiveSpeed = this.speed * (1 - this.slowFactor);
    this.angle = Math.atan2(dirY, dirX);
    this.x += (dirX * effectiveSpeed + this.knockVx) * dt;
    this.y += (dirY * effectiveSpeed + this.knockVy) * dt;

    this.knockVx *= Math.pow(ZOMBIE_BEHAVIOR.KNOCKBACK_DECAY, dt * 60);
    this.knockVy *= Math.pow(ZOMBIE_BEHAVIOR.KNOCKBACK_DECAY, dt * 60);

    for (let i = 0; i < obstacles.length; i++) {
      obstacles[i].resolveCircleCollision(this);
    }

    const minX = wallPad + this.radius;
    const maxX = arenaW - wallPad - this.radius;
    const minY = wallPad + this.radius;
    const maxY = arenaH - wallPad - this.radius;

    if (!this.enteredArena) {
      if (this.x >= minX && this.x <= maxX && this.y >= minY && this.y <= maxY) {
        this.enteredArena = true;
      }
    } else {
      this.x = Math.max(minX, Math.min(maxX, this.x));
      this.y = Math.max(minY, Math.min(maxY, this.y));
    }

    if (this.chargeTimer <= 0 && dist > this.radius + 120) {
      this.chargeWindupTimer = this.chargeWindup;
      this.chargeTimer = this.chargeCooldown;
    }

    if (this.novaTimer <= 0) {
      this._fireNova(enemyProjectiles, particles, sound);
      this.novaTimer = this.novaCooldown;
    }
  }

  _fireNova(enemyProjectiles, particles, sound) {
    const count = this.novaProjectiles;
    const angleStep = (Math.PI * 2) / count;
    const baseAngle = Math.random() * angleStep;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + i * angleStep;
      enemyProjectiles.push(new EnemyProjectile(
        this.x,
        this.y,
        angle,
        this.novaProjectileSpeed,
        this.novaProjectileDamage,
        10,
        this.secondaryColor,
        { life: 3.5 }
      ));
    }

    particles.spawnShockwave(this.x, this.y, this.radius * 1.5, this.secondaryColor);
    sound.playExplosion();
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const flash = this.hitFlash > 0;
    const chilled = this.slowTimer > 0;
    const phase2 = this.inPhase2;

    const corePulse = 1 + Math.sin(this.animPhase * BOSS_RENDER.CORE_PULSE_SPEED) * BOSS_RENDER.CORE_PULSE_AMOUNT;
    const phase2Pulse = phase2 ? 1 + Math.sin(this.animPhase * BOSS_RENDER.PHASE2_PULSE_SPEED) * BOSS_RENDER.PHASE2_PULSE_AMOUNT : 1;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.arc(BOSS_RENDER.ARMOR_SEGMENTS * 1.5, BOSS_RENDER.ARMOR_SEGMENTS * 1.5, this.radius + 4, 0, Math.PI * 2);
    ctx.fill();

    const segments = BOSS_RENDER.ARMOR_SEGMENTS;
    const segmentAngle = (Math.PI * 2) / segments;
    const armorRadius = this.radius - 4;

    for (let i = 0; i < segments; i++) {
      const angle = i * segmentAngle + this.animPhase * 0.3;
      const segmentPulse = 1 + Math.sin(this.animPhase * 2 + i) * 0.05;

      ctx.save();
      ctx.rotate(angle);

      const segmentColor = flash ? BOSS_RENDER.PHASE2_GLOW_COLOR :
        chilled ? '#7dd3fc' :
        phase2 ? BOSS_RENDER.PHASE2_GLOW_COLOR : this.primaryColor;

      const glowIntensity = phase2 ? BOSS_RENDER.ARMOR_GLOW_INTENSITY * 1.5 : BOSS_RENDER.ARMOR_GLOW_INTENSITY;

      ctx.fillStyle = segmentColor;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(armorRadius * 0.6, -8 * segmentPulse);
      ctx.lineTo(this.radius + 2, -6 * segmentPulse);
      ctx.lineTo(this.radius + 2, 6 * segmentPulse);
      ctx.lineTo(armorRadius * 0.6, 8 * segmentPulse);
      ctx.closePath();
      ctx.fill();

      if (phase2) {
        ctx.shadowColor = BOSS_RENDER.PHASE2_GLOW_COLOR;
        ctx.shadowBlur = 10;
        ctx.globalAlpha = glowIntensity;
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.globalAlpha = 1;

    const coreColor = flash ? '#ffffff' : chilled ? '#7dd3fc' : phase2 ? BOSS_RENDER.PHASE2_GLOW_COLOR : this.primaryColor;
    const secondaryColor = flash ? '#ffffff' : chilled ? '#bae6fd' : this.secondaryColor;

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.65 * corePulse * phase2Pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.65 * corePulse * phase2Pulse, 0, Math.PI * 2);
    ctx.stroke();

    if (phase2) {
      ctx.shadowColor = BOSS_RENDER.PHASE2_GLOW_COLOR;
      ctx.shadowBlur = 15;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.85 * phase2Pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    const eyeColor = phase2 ? '#f0abfc' : '#ffffff';
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(this.radius * 0.25, -this.radius * 0.15, 4, 0, Math.PI * 2);
    ctx.arc(this.radius * 0.25, this.radius * 0.15, 4, 0, Math.PI * 2);
    ctx.fill();

    if (this.chargeWindupTimer > 0) {
      const windupProgress = 1 - this.chargeWindupTimer / this.chargeWindup;
      const pulseAlpha = 0.3 + 0.4 * Math.sin(this.animPhase * BOSS_RENDER.CHARGE_TELEGRAPH_PULSE_SPEED);

      ctx.strokeStyle = this.secondaryColor;
      ctx.lineWidth = BOSS_RENDER.CHARGE_TELEGRAPH_WIDTH;
      ctx.globalAlpha = BOSS_RENDER.CHARGE_TELEGRAPH_ALPHA * pulseAlpha;
      ctx.setLineDash([20, 10]);
      ctx.lineDashOffset = -this.animPhase * 50;

      const dx = this.chargeTargetX - this.x;
      const dy = this.chargeTargetY - this.y;
      const chargeAngle = Math.atan2(dy, dx) - this.angle;
      const maxDist = Math.hypot(dx, dy);

      ctx.save();
      ctx.rotate(chargeAngle);
      ctx.beginPath();
      ctx.moveTo(this.radius + 10, 0);
      ctx.lineTo(maxDist + 50, 0);
      ctx.stroke();
      ctx.restore();

      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    if (this.charging) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.strokeStyle = this.secondaryColor;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(-this.radius - 5, 0);
      ctx.lineTo(-this.radius - 30, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    if (this.hp < this.maxHp && this.hp > 0) {
      const barW = this.radius * 2.8;
      const barH = 6;
      const bx = this.x - barW / 2;
      const by = this.y - this.radius - 18;
      const ratio = Math.max(0, this.hp / this.maxHp);

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      const grad = ctx.createLinearGradient(bx, by, bx + barW, by);
      if (this.inPhase2) {
        grad.addColorStop(0, '#a855f7');
        grad.addColorStop(1, '#ff2e63');
      } else {
        grad.addColorStop(0, this.primaryColor);
        grad.addColorStop(1, this.secondaryColor);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(bx, by, barW * ratio, barH);

      ctx.shadowColor = this.inPhase2 ? '#a855f7' : this.primaryColor;
      ctx.shadowBlur = 8;
      ctx.fillRect(bx, by, barW * ratio, barH);
      ctx.restore();
    }
  }
}

export class Player {
  constructor(x, y) {
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER_DEFAULTS.RADIUS;
    this.angle = 0;

    this.maxHp = PLAYER_DEFAULTS.MAX_HP;
    this.hp = PLAYER_DEFAULTS.MAX_HP;
    this.moveSpeed = PLAYER_DEFAULTS.MOVE_SPEED;
    this.baseBulletDamage = PLAYER_DEFAULTS.BULLET_DAMAGE;
    this.baseFireInterval = PLAYER_DEFAULTS.FIRE_INTERVAL;
    this.baseReloadDuration = PLAYER_DEFAULTS.RELOAD_DURATION;
    this.baseMaxAmmo = PLAYER_DEFAULTS.MAX_AMMO;

    this.multiShotLevel = 0;
    this.pierceLevel = 0;
    this.cryoLevel = 0;
    this.explosiveLevel = 0;
    this.vampireLevel = 0;
    this.magnetPulseLevel = 0;

    this.fireCooldown = 0;
    this.muzzleFlashTimer = 0;
    this.invulnTimer = 0;
    this.recoilKick = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashMaxCooldown = PLAYER_DEFAULTS.DASH_MAX_COOLDOWN;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashTrailTimer = 0;

    this.overdriveTimer = 0;
    this.overdriveMaxTime = PLAYER_DEFAULTS.OVERDRIVE_MAX_TIME;
    this.pulseCooldown = 0;
    this.pulseMaxCooldown = PLAYER_DEFAULTS.PULSE_MAX_COOLDOWN;

    this.unlockedWeapons = ['RIFLE'];
    this.currentWeaponId = 'RIFLE';
    this.weaponStates = {};
    WEAPON_LIST.forEach(id => {
      const w = WEAPONS[id];
      this.weaponStates[id] = {
        ammo: Math.round(this.baseMaxAmmo * w.baseMaxAmmo),
        maxAmmo: Math.round(this.baseMaxAmmo * w.baseMaxAmmo),
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0
      };
    });
    this._syncWeaponStats();
  }

  _syncWeaponStats() {
    const w = WEAPONS[this.currentWeaponId];
    this.bulletDamage = Math.round(this.baseBulletDamage * w.baseDamage);
    this.fireInterval = this.baseFireInterval * w.baseFireInterval;
    this.reloadDuration = this.baseReloadDuration * w.baseReloadDuration;
    this.maxAmmo = this.weaponStates[this.currentWeaponId].maxAmmo;
  }

  _getWeaponState(weaponId = this.currentWeaponId) {
    return this.weaponStates[weaponId];
  }

  switchWeapon(weaponId, sound) {
    if (!this.unlockedWeapons.includes(weaponId)) return false;
    if (weaponId === this.currentWeaponId) return false;

    this.currentWeaponId = weaponId;
    this._syncWeaponStats();
    this.fireCooldown = this._getWeaponState().fireCooldown;
    if (sound) sound.playWeaponSwitch();
    return true;
  }

  unlockWeapon(weaponId) {
    if (!this.unlockedWeapons.includes(weaponId)) {
      this.unlockedWeapons.push(weaponId);
      const w = WEAPONS[weaponId];
      this.weaponStates[weaponId] = {
        ammo: Math.round(this.baseMaxAmmo * w.baseMaxAmmo),
        maxAmmo: Math.round(this.baseMaxAmmo * w.baseMaxAmmo),
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0
      };
      return true;
    }
    return false;
  }

  getProjectileCount() {
    return 1 + this.multiShotLevel;
  }

  get isReloading() {
    return this._getWeaponState().reloading;
  }

  get ammo() {
    return this._getWeaponState().ammo;
  }

  get maxAmmo() {
    return this._getWeaponState().maxAmmo;
  }

  triggerDash(input, sound, particles) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;

    let dx = 0;
    let dy = 0;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.angle);
      dy = Math.sin(this.angle);
    } else {
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
    }

    this.dashDirX = dx;
    this.dashDirY = dy;
    this.dashTimer = PLAYER_DEFAULTS.DASH_DURATION;
    this.dashCooldown = this.dashMaxCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    sound.playDash();
    particles.spawnSparks(this.x, this.y, Math.atan2(-dy, -dx), 10, '#00f3ff');
    return true;
  }

  startReload(sound) {
    const ws = this._getWeaponState();
    if (ws.reloading || ws.ammo >= ws.maxAmmo) return;
    ws.reloading = true;
    ws.reloadTimer = this.reloadDuration;
    sound.playReload('start');
  }

  getReloadProgress() {
    const ws = this._getWeaponState();
    if (!ws.reloading || this.reloadDuration <= 0) return 0;
    return 1 - Math.max(0, ws.reloadTimer / this.reloadDuration);
  }

  takeDamage(amount, sound, addShake) {
    if (this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = PLAYER_DEFAULTS.INVULN_DURATION;
    sound.playPlayerHit();
    addShake(11, 0, 0);
    return this.hp <= 0;
  }

  update(dt, input, mouse, obstacles, arenaW, arenaH, wallPad, sound, bullets, particles, addShake) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      this._getWeaponState().fireCooldown = this.fireCooldown;
    }
    if (this.recoilKick > 0) this.recoilKick = Math.max(0, this.recoilKick - dt * PLAYER_RENDER.GUN_KICK_DECAY);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);

    const ws = this._getWeaponState();
    if (ws.reloading) {
      ws.reloadTimer -= dt;
      if (ws.reloadTimer <= 0) {
        ws.reloading = false;
        ws.ammo = ws.maxAmmo;
        sound.playReload('end');
      }
      return;
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const dashSpeed = PLAYER_DEFAULTS.DASH_SPEED;
      this.x += this.dashDirX * dashSpeed * dt;
      this.y += this.dashDirY * dashSpeed * dt;
      this.dashTrailTimer -= dt;
      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.025;
        particles.spawnTrail(this.x, this.y, 'rgba(0, 243, 255, 0.36)', this.radius * 0.9);
      }
    } else {
      let moveX = 0;
      let moveY = 0;
      if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) moveY -= 1;
      if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) moveY += 1;
      if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) moveX -= 1;
      if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) moveX += 1;

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        moveX /= len;
        moveY /= len;
      }

      const accel = 16;
      const targetVx = moveX * this.moveSpeed;
      const targetVy = moveY * this.moveSpeed;
      this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
      this.vy += (targetVy - this.vy) * Math.min(1, accel * dt);

      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    for (let i = 0; i < obstacles.length; i++) {
      obstacles[i].resolveCircleCollision(this);
    }

    const minX = wallPad + this.radius;
    const maxX = arenaW - wallPad - this.radius;
    const minY = wallPad + this.radius;
    const maxY = arenaH - wallPad - this.radius;
    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, Math.min(maxY, this.y));

    this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);

    if (mouse.down && this.fireCooldown <= 0) {
      if (ws.ammo > 0) {
        this._fireWeapon(sound, bullets, particles, addShake);
      } else {
        this.startReload(sound);
      }
    }
  }

  _fireWeapon(sound, bullets, particles, addShake) {
    const w = WEAPONS[this.currentWeaponId];
    const ws = this._getWeaponState();

    ws.ammo--;
    const overdriveMult = this.overdriveTimer > 0 ? OVERDRIVE.FIRE_INTERVAL_MULT : 1.0;
    this.fireCooldown = this.fireInterval * overdriveMult;
    ws.fireCooldown = this.fireCooldown;
    this.muzzleFlashTimer = PLAYER_RENDER.MUZZLE_FLASH_DURATION;
    this.recoilKick = PLAYER_RENDER.GUN_KICK_MAX * w.recoilMult;

    const muzzleDist = this.radius + 14;
    const baseSpread = (Math.random() - 0.5) * 0.036;
    const baseAngle = this.angle + baseSpread;
    const muzzleX = this.x + Math.cos(this.angle) * muzzleDist;
    const muzzleY = this.y + Math.sin(this.angle) * muzzleDist;

    const expTable = BULLET_UPGRADE_TABLES.EXPLOSIVE_CHANCE;
    const basePierce = this.pierceLevel + w.pierceBonus;
    const bulletOpts = {
      pierce: basePierce,
      cryoLevel: this.cryoLevel,
      explosiveChance: expTable[this.explosiveLevel] || 0,
      weaponType: this.currentWeaponId,
      trailColor: w.trailColor,
      speed: BULLET_DEFAULTS.SPEED * w.projectileSpeed,
      radius: this.currentWeaponId === 'RAILGUN' ? BULLET_DEFAULTS.RADIUS * 1.2 : BULLET_DEFAULTS.RADIUS,
      life: this.currentWeaponId === 'RAILGUN' ? BULLET_DEFAULTS.LIFE * 1.5 : BULLET_DEFAULTS.LIFE
    };

    const pelletCount = w.pelletCount + (this.currentWeaponId === 'SHOTGUN' ? this.multiShotLevel : 0);
    const spreadAngle = w.spreadAngle;

    for (let i = 0; i < pelletCount; i++) {
      let pelletAngle = baseAngle;
      if (pelletCount > 1) {
        const spreadRange = spreadAngle;
        const step = pelletCount > 1 ? spreadRange / (pelletCount - 1) : 0;
        const startAngle = baseAngle - spreadRange / 2;
        pelletAngle = startAngle + i * step + (Math.random() - 0.5) * 0.02;
      }

      const damage = Math.round(this.bulletDamage * (pelletCount > 1 ? 1.0 : 1.0));
      bullets.push(new Bullet(muzzleX, muzzleY, pelletAngle, damage, bulletOpts));
    }

    particles.spawnShellCasing(
      this.x + Math.cos(this.angle) * 10,
      this.y + Math.sin(this.angle) * 10,
      this.angle
    );

    sound.playGunshot(this.currentWeaponId, this.multiShotLevel);
    addShake(2.6 * w.recoilMult, -Math.cos(this.angle) * 1.8 * w.recoilMult, -Math.sin(this.angle) * 1.8 * w.recoilMult);

    if (ws.ammo <= 0) {
      this.startReload(sound);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * PLAYER_RENDER.INVULN_BLINK_RATE) % 2 === 0) {
      ctx.globalAlpha = PLAYER_RENDER.INVULN_OPACITY;
    }

    if (this.dashTimer > 0) {
      ctx.strokeStyle = PLAYER_RENDER.DASH_RING_COLOR;
      ctx.lineWidth = PLAYER_RENDER.DASH_RING_WIDTH;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + PLAYER_RENDER.DASH_RING_RADIUS_OFFSET, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(0, 0, 0, ${PLAYER_RENDER.SHADOW_OPACITY})`;
    ctx.beginPath();
    ctx.arc(PLAYER_RENDER.SHADOW_OFFSET_X, PLAYER_RENDER.SHADOW_OFFSET_Y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    const kick = this.recoilKick;
    const w = WEAPONS[this.currentWeaponId];
    ctx.fillStyle = PLAYER_RENDER.GUN_BODY_COLOR;
    ctx.strokeStyle = PLAYER_RENDER.GUN_BORDER_COLOR;
    ctx.lineWidth = PLAYER_RENDER.GUN_BORDER_WIDTH;

    const gunColor = w.color;
    ctx.strokeStyle = gunColor;

    if (this.multiShotLevel === 1) {
      ctx.beginPath();
      ctx.roundRect(PLAYER_RENDER.DUAL_GUN_X - kick, PLAYER_RENDER.DUAL_GUN_Y_OFFSET, PLAYER_RENDER.DUAL_GUN_W, PLAYER_RENDER.DUAL_GUN_H, PLAYER_RENDER.GUN_CORNER_RADIUS);
      ctx.roundRect(PLAYER_RENDER.DUAL_GUN_X - kick, PLAYER_RENDER.SINGLE_GUN_Y, PLAYER_RENDER.DUAL_GUN_W, PLAYER_RENDER.DUAL_GUN_H, PLAYER_RENDER.GUN_CORNER_RADIUS);
      ctx.fill();
      ctx.stroke();
    } else if (this.multiShotLevel >= 2) {
      ctx.beginPath();
      ctx.roundRect(PLAYER_RENDER.TRIPLE_GUN_TOP_X - kick, PLAYER_RENDER.TRIPLE_GUN_TOP_Y, PLAYER_RENDER.TRIPLE_GUN_TOP_W, PLAYER_RENDER.TRIPLE_GUN_TOP_H, PLAYER_RENDER.GUN_CORNER_RADIUS);
      ctx.roundRect(PLAYER_RENDER.TRIPLE_GUN_MID_X - kick, PLAYER_RENDER.TRIPLE_GUN_MID_Y, PLAYER_RENDER.TRIPLE_GUN_MID_W, PLAYER_RENDER.TRIPLE_GUN_MID_H, PLAYER_RENDER.GUN_CORNER_RADIUS);
      ctx.roundRect(PLAYER_RENDER.TRIPLE_GUN_BOT_X - kick, PLAYER_RENDER.TRIPLE_GUN_BOT_Y, PLAYER_RENDER.TRIPLE_GUN_BOT_W, PLAYER_RENDER.TRIPLE_GUN_BOT_H, PLAYER_RENDER.GUN_CORNER_RADIUS);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(PLAYER_RENDER.SINGLE_GUN_X - kick, PLAYER_RENDER.SINGLE_GUN_Y, PLAYER_RENDER.SINGLE_GUN_W, PLAYER_RENDER.SINGLE_GUN_H, PLAYER_RENDER.GUN_CORNER_RADIUS_BIG);
      ctx.fill();
      ctx.stroke();
    }

    if (this.muzzleFlashTimer > 0) {
      const flashColor = this.currentWeaponId === 'RAILGUN' ? 'rgba(168, 85, 247, 0.9)' :
                        this.currentWeaponId === 'SHOTGUN' ? 'rgba(255, 107, 53, 0.9)' :
                        'rgba(0, 243, 255, 0.9)';
      ctx.fillStyle = flashColor;
      ctx.beginPath();
      ctx.moveTo(PLAYER_RENDER.MUZZLE_FLASH_TIP - kick, 0);
      ctx.lineTo(PLAYER_RENDER.MUZZLE_FLASH_WING - kick, -PLAYER_RENDER.MUZZLE_FLASH_WING_SPREAD);
      ctx.lineTo(PLAYER_RENDER.MUZZLE_FLASH_WING - kick, 0);
      ctx.lineTo(PLAYER_RENDER.MUZZLE_FLASH_WING - kick, PLAYER_RENDER.MUZZLE_FLASH_WING_SPREAD);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = PLAYER_RENDER.TORSO_COLOR;
    ctx.strokeStyle = PLAYER_RENDER.TORSO_BORDER_COLOR;
    ctx.lineWidth = PLAYER_RENDER.TORSO_BORDER_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PLAYER_RENDER.VISOR_COLOR;
    ctx.beginPath();
    ctx.roundRect(PLAYER_RENDER.VISOR_X, PLAYER_RENDER.VISOR_Y, PLAYER_RENDER.VISOR_W, PLAYER_RENDER.VISOR_H, PLAYER_RENDER.VISOR_RADIUS);
    ctx.fill();

    ctx.restore();

    if (ws.reloading) {
      const prog = this.getReloadProgress();
      ctx.save();
      const ringColor = this.currentWeaponId === 'RAILGUN' ? '#a855f7' :
                       this.currentWeaponId === 'SHOTGUN' ? '#ff6b35' : '#f1c40f';
      ctx.strokeStyle = PLAYER_RENDER.RELOAD_RING_BG_COLOR;
      ctx.lineWidth = PLAYER_RENDER.RELOAD_RING_BG_WIDTH;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + PLAYER_RENDER.RELOAD_RING_RADIUS_OFFSET, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = PLAYER_RENDER.RELOAD_RING_FG_WIDTH;
      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        this.radius + PLAYER_RENDER.RELOAD_RING_RADIUS_OFFSET,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * prog
      );
      ctx.stroke();
      ctx.restore();
    }
  }
}