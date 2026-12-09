import {
  ARENA,
  GAME_DEFAULTS,
  ARENA_BG,
  RETICLE,
  TELEGRAPH_RENDER,
  INDICATOR_RENDER,
  WAVE_BANNER,
  AREA_BLAST,
  DROP_CHANCES,
  MAGNET_PULSE,
  VAMPIRE_HEAL,
  OVERDRIVE,
  COMBO,
  HUD,
  DIFFICULTY_PRESETS,
  ZOMBIE_SPAWN,
  PARTICLE_DEFAULTS,
  ZOMBIE_ARCHETYPES,
  ZOMBIE_BEHAVIOR,
  BULLET_DEFAULTS,
  BULLET_UPGRADE_TABLES,
  SUPPLY_DROP,
  OBSTACLE_DEFAULTS,
  ARENA_OBSTACLES,
  PLAYER_DEFAULTS,
  PLAYER_RENDER,
  ZOMBIE_RENDER,
  BOSS_ARCHETYPE,
  BOSS_RENDER,
  WAVE_MUTATORS,
  WEAPONS,
  WEAPON_LIST
} from './config.js';

import { AudioSystem } from './audio.js';
import { StorageSystem } from './storage.js';

import { ParticleSystem, FloatingText } from './particles.js';

import { Obstacle, Bullet, SupplyDrop, Zombie, Player, Boss, EnemyProjectile } from './entities.js';

import { ShopSystem } from './shop.js';

export class GameEngine {
  constructor() {
    this.wrapper = document.getElementById('game-wrapper');
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.ARENA_W = ARENA.WIDTH;
    this.ARENA_H = ARENA.HEIGHT;
    this.WALL_PAD = ARENA.WALL_PAD;

    this.sound = AudioSystem;
    this.particles = new ParticleSystem();
    this.shop = new ShopSystem();
    this.player = new Player(this.ARENA_W / 2, this.ARENA_H / 2);

    this.obstacles = this._buildArenaObstacles();
    this.bullets = [];
    this.zombies = [];
    this.supplyDrops = [];
    this.floatingTexts = [];
    this.spawnTelegraphs = [];
    this.spawnQueue = [];
    this.enemyProjectiles = [];
    this.boss = null;
    this.bossSpawned = false;
    this.activeMutator = null;
    this.lastMutatorId = null;

    this.state = 'MENU';
    this.difficulty = 'NORMAL';

    this.wave = GAME_DEFAULTS.START_WAVE;
    this.coins = GAME_DEFAULTS.START_COINS;
    this.score = GAME_DEFAULTS.START_SCORE;
    this.totalKills = 0;
    this.comboCount = 0;
    this.maxComboMult = GAME_DEFAULTS.MAX_COMBO_MULT;
    this.comboTimer = 0;
    this.comboMaxTime = GAME_DEFAULTS.COMBO_MAX_TIME;

    this.spawnTimer = 0;
    this.waveClearDelay = 0;
    this.waveBannerTimer = 0;
    this.waveBannerText = '';

    this.shakeMagnitude = 0;
    this.shakeKickX = 0;
    this.shakeKickY = 0;

    this.input = { keys: new Set() };
    this.mouse = { x: this.ARENA_W / 2, y: this.ARENA_H / 2, down: false };

    this.ambientTime = 0;
    this.lastTimestamp = 0;

    this._fitViewport();
    this._bindEvents();
    this.setState('MENU');
  }

  _buildArenaObstacles() {
    return ARENA_OBSTACLES.map(o => new Obstacle(o.x, o.y, o.w, o.h));
  }

  _fitViewport() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / this.ARENA_W, vh / this.ARENA_H);
    const displayW = Math.floor(this.ARENA_W * scale);
    const displayH = Math.floor(this.ARENA_H * scale);

    this.wrapper.style.width = `${displayW}px`;
    this.wrapper.style.height = `${displayH}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.ARENA_W * dpr;
    this.canvas.height = this.ARENA_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._fitViewport());

    const blockDefault = (e) => e.preventDefault();
    window.addEventListener('contextmenu', blockDefault);
    document.addEventListener('contextmenu', blockDefault);
    this.canvas.addEventListener('contextmenu', blockDefault);
    window.addEventListener('dragstart', blockDefault);
    window.addEventListener('selectstart', blockDefault);

    const unlockAudio = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });

    const updateMousePos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scaleX = this.ARENA_W / rect.width;
      const scaleY = this.ARENA_H / rect.height;
      this.mouse.x = Math.max(0, Math.min(this.ARENA_W, (e.clientX - rect.left) * scaleX));
      this.mouse.y = Math.max(0, Math.min(this.ARENA_H, (e.clientY - rect.top) * scaleY));
    };

    window.addEventListener('pointermove', updateMousePos);
    window.addEventListener('mousemove', updateMousePos);

    const handlePointerDown = (e) => {
      if (e.button === 0) {
        e.preventDefault();
        updateMousePos(e);
        this.mouse.down = true;
      }
    };

    const handlePointerUp = (e) => {
      if (e.button === 0) {
        this.mouse.down = false;
      }
    };

    this.canvas.addEventListener('pointerdown', handlePointerDown);
    this.canvas.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('pointercancel', () => {
      this.mouse.down = false;
    });

    window.addEventListener('blur', () => {
      this.input.keys.clear();
      this.mouse.down = false;
    });

    window.addEventListener('keydown', (e) => {
      this.input.keys.add(e.code);

      if (e.code === 'KeyM') {
        this._toggleMuteUI();
      }

      if (e.code === 'KeyR' && this.state === 'PLAYING') {
        this.player.startReload(this.sound);
      }

      if (
        (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
        this.state === 'PLAYING'
      ) {
        e.preventDefault();
        this.player.triggerDash(this.input, this.sound, this.particles);
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'PLAYING') {
          this.setState('PAUSED');
        } else if (this.state === 'PAUSED') {
          this.setState('PLAYING');
        }
      }

      if (this.state === 'PLAYING') {
        if (e.code === 'Digit1') {
          this._switchWeapon('RIFLE');
        } else if (e.code === 'Digit2') {
          this._switchWeapon('SHOTGUN');
        } else if (e.code === 'Digit3') {
          this._switchWeapon('RAILGUN');
        }
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.state !== 'PLAYING') return;
      e.preventDefault();
      const weapons = this.player.unlockedWeapons;
      if (weapons.length <= 1) return;
      const currentIndex = weapons.indexOf(this.player.currentWeaponId);
      const nextIndex = e.deltaY > 0
        ? (currentIndex + 1) % weapons.length
        : (currentIndex - 1 + weapons.length) % weapons.length;
      this._switchWeapon(weapons[nextIndex]);
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      this.input.keys.delete(e.code);
    });

    document.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficulty = btn.dataset.diff;
        this._refreshMenuRecords();
      });
    });

    document.getElementById('btn-start-game').addEventListener('click', () => this.startNewGame());
    document.getElementById('btn-next-wave').addEventListener('click', () => this.startNextWave());
    document.getElementById('btn-resume').addEventListener('click', () => this.setState('PLAYING'));
    document.getElementById('btn-pause-restart').addEventListener('click', () => this.startNewGame());
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.returnToMenu());
    document.getElementById('btn-play-again').addEventListener('click', () => this.startNewGame());
    document.getElementById('btn-gameover-menu').addEventListener('click', () => this.returnToMenu());
    document.getElementById('btn-mute').addEventListener('click', () => this._toggleMuteUI());
    document.getElementById('btn-pause').addEventListener('click', () => {
      if (this.state === 'PLAYING') this.setState('PAUSED');
    });
  }

  _toggleMuteUI() {
    const muted = this.sound.toggleMute();
    document.getElementById('btn-mute').textContent = muted ? '🔇' : '🔊';
  }

  _switchWeapon(weaponId) {
    if (this.player.switchWeapon(weaponId, this.sound)) {
      this.updateHUD();
    }
  }

  _refreshMenuRecords() {
    const records = StorageSystem.getRecords(this.difficulty);
    const global = StorageSystem.getGlobalStats();
    const diffLabel = document.getElementById('menu-records-diff-label');
    if (diffLabel) diffLabel.textContent = this.difficulty;
    document.getElementById('menu-record-wave').textContent = records.bestWave;
    document.getElementById('menu-record-score').textContent = records.bestScore;
    document.getElementById('menu-record-kills').textContent = global.totalKills;
  }

  setState(newState) {
    const wasPlaying = this.state === 'PLAYING';
    this.state = newState;
    this.mouse.down = false;

    if (wasPlaying && newState !== 'PLAYING' && newState !== 'PAUSED') {
      this._resetPlayerMutatorEffects();
      this.activeMutator = null;
      this._hideMutatorBadge();
    }

    const hud = document.getElementById('hud-layer');
    const menu = document.getElementById('screen-menu');
    const shop = document.getElementById('screen-shop');
    const pause = document.getElementById('screen-pause');
    const gameover = document.getElementById('screen-gameover');

    hud.classList.toggle('hidden', newState !== 'PLAYING');
    menu.classList.toggle('hidden', newState !== 'MENU');
    shop.classList.toggle('hidden', newState !== 'SHOP');
    pause.classList.toggle('hidden', newState !== 'PAUSED');
    gameover.classList.toggle('hidden', newState !== 'GAME_OVER');

    this.canvas.classList.toggle('playing-mode', newState === 'PLAYING');

    if (newState === 'MENU') {
      this._refreshMenuRecords();
    } else if (newState === 'SHOP') {
      this.shop.render(this);
    } else if (newState === 'GAME_OVER') {
      this._handleGameOverRecords();
    }
  }

  _handleGameOverRecords() {
    const result = StorageSystem.recordGameResult({
      difficulty: this.difficulty,
      wave: this.wave,
      score: this.score,
      maxCombo: this.maxComboMult,
      kills: this.totalKills
    });

    const records = StorageSystem.getRecords(this.difficulty);
    const global = StorageSystem.getGlobalStats();

    document.getElementById('go-wave').textContent = this.wave;
    document.getElementById('go-kills').textContent = this.totalKills;
    document.getElementById('go-max-combo').textContent = `x${this.maxComboMult.toFixed(1)}`;
    document.getElementById('go-score').textContent = this.score;

    const waveNewEl = document.getElementById('go-wave-new');
    const comboNewEl = document.getElementById('go-combo-new');
    const scoreNewEl = document.getElementById('go-score-new');

    if (waveNewEl) waveNewEl.classList.toggle('hidden', !result.isNewBestWave);
    if (comboNewEl) comboNewEl.classList.toggle('hidden', !result.isNewBestCombo);
    if (scoreNewEl) scoreNewEl.classList.toggle('hidden', !result.isNewBestScore);

    const historyLabel = document.querySelector('#go-records-history .section-label');
    if (historyLabel) historyLabel.innerHTML = `RÉCORDS HISTÓRICOS (${this.difficulty})`;

    document.getElementById('go-record-wave').textContent = records.bestWave;
    document.getElementById('go-record-score').textContent = records.bestScore;
    document.getElementById('go-record-combo').textContent = `x${records.bestCombo.toFixed(1)}`;

    if (result.isNewBestWave || result.isNewBestScore || result.isNewBestCombo) {
      this.sound.playShopPurchase();
    }
  }

  returnToMenu() {
    this.input.keys.clear();
    this.mouse.down = false;
    this.bullets.length = 0;
    this.zombies.length = 0;
    this.supplyDrops.length = 0;
    this.floatingTexts.length = 0;
    this.spawnTelegraphs.length = 0;
    this.spawnQueue.length = 0;
    this.enemyProjectiles.length = 0;
    this.boss = null;
    this.bossSpawned = false;
    this.activeMutator = null;
    this.lastMutatorId = null;
    this._hideBossBar();
    this._hideMutatorBadge();
    this.particles.clear();
    this.shakeMagnitude = 0;
    this.setState('MENU');
  }

  startNewGame() {
    this.sound.unlock();
    this.wave = GAME_DEFAULTS.START_WAVE;
    this.coins = GAME_DEFAULTS.START_COINS;
    this.score = GAME_DEFAULTS.START_SCORE;
    this.totalKills = 0;
    this.comboCount = 0;
    this.maxComboMult = GAME_DEFAULTS.MAX_COMBO_MULT;
    this.comboTimer = 0;

    this.bullets.length = 0;
    this.zombies.length = 0;
    this.supplyDrops.length = 0;
    this.floatingTexts.length = 0;
    this.spawnTelegraphs.length = 0;
    this.spawnQueue.length = 0;
    this.enemyProjectiles.length = 0;
    this.boss = null;
    this.bossSpawned = false;
    this.activeMutator = null;
    this.lastMutatorId = null;
    this._hideBossBar();
    this._hideMutatorBadge();
    this.particles.clear();
    this.shop.reset();

    this.player.reset(this.ARENA_W / 2, this.ARENA_H / 2);
    this.shakeMagnitude = 0;
    this.waveClearDelay = 0;

    this._prepareWave(this.wave);
    this.setState('PLAYING');
    this.updateHUD();
    this.sound.playWaveTransition(false);
  }

  startNextWave() {
    this._resetPlayerMutatorEffects();
    this.activeMutator = null;
    this._hideMutatorBadge();
    this.wave += 1;
    this.bullets.length = 0;
    this.waveClearDelay = 0;
    this._prepareWave(this.wave);
    this.setState('PLAYING');
    this.updateHUD();
    this.sound.playWaveTransition(false);
  }

  _getDifficultyMultipliers() {
    return DIFFICULTY_PRESETS[this.difficulty] || DIFFICULTY_PRESETS.NORMAL;
  }

  _prepareWave(waveNum) {
    const isBossWave = waveNum % 5 === 0;
    this.activeMutator = null;

    if (isBossWave) {
      this.waveBannerText = `OLEADA DE JEFE`;
      this.waveBannerTimer = WAVE_BANNER.FADE_SPEED * 3;
      this.bossSpawned = false;
      this._spawnBoss(waveNum);
    } else {
      this._rollMutator(waveNum);

      const totalZombies = Math.round((ZOMBIE_SPAWN.BASE_COUNT + Math.floor(waveNum * ZOMBIE_SPAWN.PER_WAVE)) * this._getMutatorEnemyCountMult());
      const queue = [];

      for (let i = 0; i < totalZombies; i++) {
        let type = 'WALKER';
        const roll = Math.random();

        const runnerChance = ZOMBIE_SPAWN.RUNNER_CHANCE_WAVE2 + this._getMutatorRunnerChanceBonus();
        const walkerChanceBonus = this._getMutatorWalkerChanceBonus();

        if (waveNum >= ZOMBIE_SPAWN.TANK_START_WAVE && i > 0 && i % ZOMBIE_SPAWN.TANK_INTERVAL === 0) {
          type = 'TANK';
        } else if (waveNum >= ZOMBIE_SPAWN.VOLATILE_START_WAVE && i > 1 && i % ZOMBIE_SPAWN.VOLATILE_INTERVAL === 0) {
          type = 'VOLATILE';
        } else if (waveNum >= ZOMBIE_SPAWN.VOLATILE_START_WAVE && roll < ZOMBIE_SPAWN.VOLATILE_CHANCE_WAVE5) {
          type = 'VOLATILE';
        } else if (waveNum >= 4 && roll < ZOMBIE_SPAWN.TANK_CHANCE_WAVE4) {
          type = 'TANK';
        } else if (waveNum >= 2 && roll < runnerChance) {
          type = 'RUNNER';
        } else if (waveNum === 1 && roll < ZOMBIE_SPAWN.RUNNER_CHANCE_WAVE1) {
          type = 'RUNNER';
        }
        queue.push(type);
      }

      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }

      this.spawnQueue = queue;
      this.spawnTimer = ZOMBIE_SPAWN.INITIAL_SPAWN_DELAY * this._getMutatorSpawnIntervalMult();

      const bannerText = this.activeMutator
        ? `OLEADA ${waveNum} · ${this.activeMutator.name}`
        : `OLEADA ${waveNum}`;
      this.waveBannerText = bannerText;
      this.waveBannerTimer = WAVE_BANNER.FADE_SPEED * 2;

      if (this.activeMutator) {
        this._showMutatorBadge();
        this._applyPlayerMutatorEffects();
      } else {
        this._hideMutatorBadge();
        this._resetPlayerMutatorEffects();
      }
    }
  }

  _applyPlayerMutatorEffects() {
    const playerSpeedMult = this._getMutatorPlayerSpeedMult();
    const dashCooldownMult = this._getMutatorDashCooldownMult();

    if (playerSpeedMult !== 1.0) {
      this.player.moveSpeed = Math.round(this.player.moveSpeed * playerSpeedMult);
    }
    if (dashCooldownMult !== 1.0) {
      this.player.dashMaxCooldown = this.player.dashMaxCooldown * dashCooldownMult;
      if (this.player.dashCooldown > 0) {
        this.player.dashCooldown = this.player.dashCooldown * dashCooldownMult;
      }
    }
  }

  _resetPlayerMutatorEffects() {
    const playerSpeedMult = this._getMutatorPlayerSpeedMult();
    const dashCooldownMult = this._getMutatorDashCooldownMult();

    if (playerSpeedMult !== 1.0) {
      this.player.moveSpeed = Math.round(this.player.moveSpeed / playerSpeedMult);
    }
    if (dashCooldownMult !== 1.0) {
      this.player.dashMaxCooldown = this.player.dashMaxCooldown / dashCooldownMult;
      if (this.player.dashCooldown > 0) {
        this.player.dashCooldown = this.player.dashCooldown / dashCooldownMult;
      }
    }
  }

  _rollMutator(waveNum) {
    if (waveNum < WAVE_MUTATORS.MIN_WAVE) return;
    if (this.lastMutatorId && waveNum - this.lastMutatorWave < WAVE_MUTATORS.COOLDOWN_WAVES) return;
    if (Math.random() > WAVE_MUTATORS.CHANCE) return;

    const availableMutators = WAVE_MUTATORS.LIST.filter(m => m.id !== this.lastMutatorId);
    if (availableMutators.length === 0) return;

    const mutator = availableMutators[Math.floor(Math.random() * availableMutators.length)];
    this.activeMutator = mutator;
    this.lastMutatorId = mutator.id;
    this.lastMutatorWave = waveNum;
  }

  _getMutatorEnemyCountMult() {
    if (this.activeMutator?.id === 'SWARM') return this.activeMutator.enemyCountMult;
    return 1.0;
  }

  _getMutatorSpawnIntervalMult() {
    if (this.activeMutator?.id === 'SWARM') return this.activeMutator.spawnIntervalMult;
    return 1.0;
  }

  _getMutatorRunnerChanceBonus() {
    if (this.activeMutator?.id === 'SWARM') return this.activeMutator.runnerChanceBonus;
    return 0;
  }

  _getMutatorWalkerChanceBonus() {
    if (this.activeMutator?.id === 'SWARM') return this.activeMutator.walkerChanceBonus;
    return 0;
  }

  _getMutatorHpMult() {
    if (this.activeMutator?.id === 'SWARM') return this.activeMutator.hpMult;
    return 1.0;
  }

  _getMutatorDropChanceMult() {
    if (this.activeMutator?.id === 'GOLD_RUSH') return this.activeMutator.dropChanceMult;
    return 1.0;
  }

  _getMutatorSupplyDropChanceMult() {
    if (this.activeMutator?.id === 'GOLD_RUSH') return this.activeMutator.supplyDropChanceMult;
    return 1.0;
  }

  _getMutatorPlayerSpeedMult() {
    if (this.activeMutator?.id === 'ADRENALINE') return this.activeMutator.playerSpeedMult;
    return 1.0;
  }

  _getMutatorZombieSpeedMult() {
    if (this.activeMutator?.id === 'ADRENALINE') return this.activeMutator.zombieSpeedMult;
    return 1.0;
  }

  _getMutatorDashCooldownMult() {
    if (this.activeMutator?.id === 'ADRENALINE') return this.activeMutator.dashCooldownMult;
    return 1.0;
  }

  _getMutatorScoreBonus() {
    if (this.activeMutator?.id === 'BLACKOUT') return this.activeMutator.scoreBonus;
    return 0;
  }

  _getMutatorCoinBonus() {
    if (this.activeMutator?.id === 'BLACKOUT') return this.activeMutator.coinBonus;
    return 0;
  }

  _showMutatorBadge() {
    const badge = document.getElementById('hud-mutator-badge');
    const icon = document.getElementById('hud-mutator-icon');
    const name = document.getElementById('hud-mutator-name');
    if (badge && icon && name && this.activeMutator) {
      badge.classList.remove('hidden');
      badge.style.background = this.activeMutator.bgColor;
      badge.style.borderColor = this.activeMutator.borderColor;
      badge.style.color = this.activeMutator.color;
      icon.textContent = this.activeMutator.id === 'BLACKOUT' ? '🌑' :
                        this.activeMutator.id === 'SWARM' ? '🐜' :
                        this.activeMutator.id === 'GOLD_RUSH' ? '💰' : '⚡';
      name.textContent = this.activeMutator.shortName;
    }
  }

  _hideMutatorBadge() {
    const badge = document.getElementById('hud-mutator-badge');
    if (badge) badge.classList.add('hidden');
  }

  _spawnBoss(waveNum) {
    const diffMult = this._getDifficultyMultipliers();
    const pt = this._pickPerimeterSpawnPoint();
    this.boss = new Boss(pt.x, pt.y, waveNum, diffMult);
    this.bossSpawned = true;
    this._showBossBar();
    this.sound.playBossSpawn();

    const escortCount = Math.max(2, Math.floor(waveNum / 5));
    for (let i = 0; i < escortCount; i++) {
      const escortPt = this._pickPerimeterSpawnPoint();
      const escortType = i === 0 ? 'TANK' : 'VOLATILE';
      this.zombies.push(new Zombie(escortPt.x, escortPt.y, escortType, waveNum, diffMult));
    }
  }

  _showBossBar() {
    const bossBar = document.getElementById('hud-boss-bar');
    const bossName = document.getElementById('hud-boss-name');
    const bossPhase = document.getElementById('hud-boss-phase');
    if (bossBar) bossBar.classList.remove('hidden');
    if (bossName) bossName.textContent = BOSS_RENDER.NAME;
    if (bossPhase) {
      bossPhase.textContent = 'FASE 1';
      bossPhase.classList.remove('phase2');
    }
  }

  _hideBossBar() {
    const bossBar = document.getElementById('hud-boss-bar');
    if (bossBar) bossBar.classList.add('hidden');
  }

  _updateBossBar() {
    if (!this.boss) return;

    const hpFill = document.getElementById('hud-boss-hp-fill');
    const bossPhase = document.getElementById('hud-boss-phase');
    const hpTrack = hpFill?.parentElement;

    if (hpFill) {
      const ratio = Math.max(0, this.boss.hp / this.boss.maxHp);
      hpFill.style.width = `${ratio * 100}%`;
      hpTrack?.classList.toggle('low', ratio <= 0.25);
    }

    if (bossPhase && this.boss.inPhase2) {
      bossPhase.textContent = 'FASE 2';
      bossPhase.classList.add('phase2');
    }
  }

  _pickPerimeterSpawnPoint() {
    const margin = this.WALL_PAD + ZOMBIE_SPAWN.PERIMETER_MARGIN;
    const side = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = margin + Math.random() * (this.ARENA_W - margin * 2);
      y = margin;
    } else if (side === 1) {
      x = this.ARENA_W - margin;
      y = margin + Math.random() * (this.ARENA_H - margin * 2);
    } else if (side === 2) {
      x = margin + Math.random() * (this.ARENA_W - margin * 2);
      y = this.ARENA_H - margin;
    } else {
      x = margin;
      y = margin + Math.random() * (this.ARENA_H - margin * 2);
    }
    return { x, y };
  }

  addShake(magnitude, kickX = 0, kickY = 0) {
    this.shakeMagnitude = Math.min(GAME_DEFAULTS.MAX_SHAKE_MAGNITUDE, this.shakeMagnitude + magnitude);
    this.shakeKickX += kickX;
    this.shakeKickY += kickY;
  }

  _addFloatingText(x, y, text, color, size = 14) {
    if (this.floatingTexts.length > GAME_DEFAULTS.MAX_FLOATING_TEXTS) {
      this.floatingTexts.shift();
    }
    this.floatingTexts.push(new FloatingText(x, y, text, color, size));
  }

  getRemainingZombiesCount() {
    let count = this.spawnQueue.length + this.spawnTelegraphs.length + this.zombies.length;
    if (this.boss) count += 1;
    return count;
  }

  getComboMultiplier() {
    if (this.comboCount <= 1) return COMBO.BASE;
    return Math.min(COMBO.MAX, COMBO.BASE + (this.comboCount - 1) * COMBO.INCREMENT);
  }

  updateHUD() {
    const p = this.player;
    const hpRatio = Math.max(0, p.hp / p.maxHp);
    const hpFill = document.getElementById('hud-hp-fill');
    hpFill.style.width = `${hpRatio * 100}%`;
    hpFill.classList.toggle('low', hpRatio <= HUD.LOW_HP_THRESHOLD);

    document.getElementById('hud-hp-text').textContent = `${p.hp} / ${p.maxHp}`;
    document.getElementById('hud-coins').textContent = this.coins;
    document.getElementById('hud-score').textContent = this.score;
    document.getElementById('hud-wave-title').textContent = `OLEADA ${this.wave}`;
    document.getElementById('hud-zombies-left').textContent = this.getRemainingZombiesCount();

    const comboEl = document.getElementById('hud-combo-badge');
    const mult = this.getComboMultiplier();
    if (this.comboTimer > 0 && mult > COMBO.BASE) {
      comboEl.textContent = `x${mult.toFixed(1)} COMBO`;
      comboEl.classList.add('active');
    } else {
      comboEl.classList.remove('active');
    }

    const dashBox = document.getElementById('hud-dash-box');
    const dashLabel = document.getElementById('hud-dash-label');
    const dashFill = document.getElementById('hud-dash-fill');
    if (p.dashCooldown <= 0) {
      dashBox.className = 'hud-tactical-pill ready';
      dashLabel.textContent = 'DASH [ESPACIO]';
      dashFill.style.width = '100%';
    } else {
      dashBox.className = 'hud-tactical-pill cooling';
      dashLabel.textContent = `DASH ${p.dashCooldown.toFixed(1)}s`;
      const ratio = 1 - p.dashCooldown / p.dashMaxCooldown;
      dashFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    }

    const odBox = document.getElementById('hud-overdrive-box');
    const odFill = document.getElementById('hud-overdrive-fill');
    if (p.overdriveTimer > 0) {
      odBox.classList.remove('hidden');
      odFill.style.width = `${(p.overdriveTimer / p.overdriveMaxTime) * 100}%`;
    } else {
      odBox.classList.add('hidden');
    }

    const ammoTextEl = document.getElementById('hud-ammo-text');
    const pipsEl = document.getElementById('hud-ammo-pips');

    if (p.isReloading) {
      ammoTextEl.textContent = 'RECARGANDO...';
      ammoTextEl.classList.add('reloading');
    } else {
      ammoTextEl.textContent = `${p.ammo} / ${p.maxAmmo}`;
      ammoTextEl.classList.remove('reloading');
    }

    const displayPips = Math.min(p.maxAmmo, HUD.MAX_AMMO_PIPS_DISPLAY);
    if (pipsEl.childElementCount !== displayPips) {
      pipsEl.innerHTML = '';
      for (let i = 0; i < displayPips; i++) {
        const pip = document.createElement('div');
        pip.className = 'ammo-pip';
        pipsEl.appendChild(pip);
      }
    }
    const filledPips = Math.ceil((p.ammo / p.maxAmmo) * displayPips);
    for (let i = 0; i < displayPips; i++) {
      pipsEl.children[i].classList.toggle('empty', i >= filledPips);
    }

    this._updateWeaponSelector();
  }

  _updateWeaponSelector() {
    const p = this.player;
    WEAPON_LIST.forEach(id => {
      const slot = document.getElementById(`hud-weapon-slot-${id}`);
      if (!slot) return;
      const w = WEAPONS[id];
      const unlocked = p.unlockedWeapons.includes(id);
      const equipped = p.currentWeaponId === id;

      slot.classList.toggle('locked', !unlocked);
      slot.classList.toggle('equipped', equipped);
      slot.classList.toggle('unlocked', unlocked);

      const nameEl = slot.querySelector('.weapon-slot-name');
      const ammoEl = slot.querySelector('.weapon-slot-ammo');
      if (nameEl) nameEl.textContent = w.shortName;
      if (ammoEl) {
        const ws = p._getWeaponState(id);
        ammoEl.textContent = `${ws.ammo}/${ws.maxAmmo}`;
        ammoEl.classList.toggle('low', ws.ammo <= Math.max(1, ws.maxAmmo * 0.25));
      }
    });
  }

  _updatePlaying(dt) {
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    this.shakeMagnitude *= Math.pow(GAME_DEFAULTS.SHAKE_DECAY, dt * 60);
    this.shakeKickX *= Math.pow(GAME_DEFAULTS.SHAKE_KICK_DECAY, dt * 60);
    this.shakeKickY *= Math.pow(GAME_DEFAULTS.SHAKE_KICK_DECAY, dt * 60);

    if (!this.boss) {
      if (this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const type = this.spawnQueue.shift();
          const pt = this._pickPerimeterSpawnPoint();
          this.spawnTelegraphs.push({
            x: pt.x,
            y: pt.y,
            type,
            timer: ZOMBIE_SPAWN.TELEGRAPH_DURATION,
            maxTimer: ZOMBIE_SPAWN.TELEGRAPH_DURATION
          });
          const interval = Math.max(ZOMBIE_SPAWN.MIN_SPAWN_INTERVAL, ZOMBIE_SPAWN.BASE_SPAWN_INTERVAL - this.wave * ZOMBIE_SPAWN.INTERVAL_DECAY);
          this.spawnTimer = interval;
        }
      }

      const diffMult = this._getDifficultyMultipliers();
      const hpMult = this._getMutatorHpMult();
      const zombieSpeedMult = this._getMutatorZombieSpeedMult();
      for (let i = this.spawnTelegraphs.length - 1; i >= 0; i--) {
        const tel = this.spawnTelegraphs[i];
        tel.timer -= dt;
        if (tel.timer <= 0) {
          const zombie = new Zombie(tel.x, tel.y, tel.type, this.wave, diffMult);
          if (hpMult !== 1.0) {
            zombie.maxHp = Math.round(zombie.maxHp * hpMult);
            zombie.hp = zombie.maxHp;
          }
          if (zombieSpeedMult !== 1.0) {
            zombie.speed = Math.round(zombie.speed * zombieSpeedMult);
          }
          this.zombies.push(zombie);
          this.spawnTelegraphs.splice(i, 1);
        }
      }
    }

    this.player.update(
      dt,
      this.input,
      this.mouse,
      this.obstacles,
      this.ARENA_W,
      this.ARENA_H,
      this.WALL_PAD,
      this.sound,
      this.bullets,
      this.particles,
      (m, kx, ky) => this.addShake(m, kx, ky)
    );

    if (this.boss) {
      this.boss.update(
        dt,
        this.player,
        this.obstacles,
        this.ARENA_W,
        this.ARENA_H,
        this.WALL_PAD,
        this.particles,
        this.enemyProjectiles,
        this.sound
      );
      this._updateBossBar();

      const bossDist = Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y);
      if (bossDist < this.boss.radius + this.player.radius - 2) {
        const wasInvuln = this.player.invulnTimer > 0;
        const isDead = this.player.takeDamage(this.boss.damage, this.sound, (m, kx, ky) =>
          this.addShake(m, kx, ky)
        );
        if (!wasInvuln) {
          this._addFloatingText(this.player.x, this.player.y - 24, `-${this.boss.damage} HP`, '#ff4757', 16);
          this.particles.spawnBlood(
            this.player.x,
            this.player.y,
            Math.atan2(this.player.y - this.boss.y, this.player.x - this.boss.x),
            12,
            '#ff4757',
            false
          );
        }
        if (isDead) {
          this.updateHUD();
          this.sound.playGameOver();
          this.setState('GAME_OVER');
          return;
        }
      }
    }

    const cryoSlowTable = BULLET_UPGRADE_TABLES.CRYO_SLOW;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.update(dt, this.obstacles, this.ARENA_W, this.ARENA_H, this.WALL_PAD, this.particles, this.sound);

      if (!b.alive) {
        this.bullets.splice(i, 1);
        continue;
      }

      if (this.boss && b.alive) {
        if (!b.hitZombies.has(this.boss)) {
          const dist = Math.hypot(b.x - this.boss.x, b.y - this.boss.y);
          if (dist <= this.boss.radius + b.radius) {
            b.hitZombies.add(this.boss);

            if (b.cryoLevel > 0) {
              this.boss.applySlow(cryoSlowTable[b.cryoLevel] || BULLET_UPGRADE_TABLES.CRYO_SLOW[1], 2.2);
              this.sound.playCryoHit();
            }

            if (b.explosiveChance > 0 && Math.random() < b.explosiveChance) {
              this._triggerAreaBlast(b.x, b.y, AREA_BLAST.TANK_EXPLOSION.radius, Math.round(b.damage * AREA_BLAST.TANK_EXPLOSION.damage), AREA_BLAST.TANK_EXPLOSION.knockForce, AREA_BLAST.TANK_EXPLOSION.color, AREA_BLAST.TANK_EXPLOSION.hurtPlayer);
            }

            const killed = this.boss.takeDamage(b.damage, b.angle, 195);
            this.particles.spawnBlood(b.x, b.y, b.angle, 10, this.boss.bloodColor, false);
            this._addFloatingText(
              this.boss.x,
              this.boss.y - this.boss.radius - 10,
              `-${b.damage}`,
              b.cryoLevel > 0 ? '#7dd3fc' : '#ffffff',
              16
            );

            if (killed) {
              this._handleBossKilled(b.angle);
              b.alive = false;
            } else {
              this.sound.playZombieHit();
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
              b.damage = Math.max(BULLET_UPGRADE_TABLES.MIN_PIERCE_DAMAGE, Math.round(b.damage * BULLET_UPGRADE_TABLES.PIERCE_DAMAGE_MULT));
            } else {
              b.alive = false;
            }
          }
        }
      }

      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const z = this.zombies[j];
        if (b.hitZombies.has(z)) continue;

        const dist = Math.hypot(b.x - z.x, b.y - z.y);
        if (dist <= z.radius + b.radius) {
          b.hitZombies.add(z);

          if (b.cryoLevel > 0) {
            z.applySlow(cryoSlowTable[b.cryoLevel] || BULLET_UPGRADE_TABLES.CRYO_SLOW[1], 2.2);
            this.sound.playCryoHit();
          }

          if (b.explosiveChance > 0 && Math.random() < b.explosiveChance) {
            this._triggerAreaBlast(b.x, b.y, AREA_BLAST.TANK_EXPLOSION.radius, Math.round(b.damage * AREA_BLAST.TANK_EXPLOSION.damage), AREA_BLAST.TANK_EXPLOSION.knockForce, AREA_BLAST.TANK_EXPLOSION.color, AREA_BLAST.TANK_EXPLOSION.hurtPlayer);
          }

          const killed = z.takeDamage(b.damage, b.angle, 195);
          this.particles.spawnBlood(b.x, b.y, b.angle, 7, z.bloodColor, false);
          this._addFloatingText(
            z.x,
            z.y - z.radius - 6,
            `-${b.damage}`,
            b.cryoLevel > 0 ? '#7dd3fc' : '#ffffff',
            14
          );

          if (killed) {
            this._handleZombieKilled(j, b.angle);
          } else {
            this.sound.playZombieHit();
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft -= 1;
            b.damage = Math.max(BULLET_UPGRADE_TABLES.MIN_PIERCE_DAMAGE, Math.round(b.damage * BULLET_UPGRADE_TABLES.PIERCE_DAMAGE_MULT));
          } else {
            b.alive = false;
            break;
          }
        }
      }

      if (!b.alive) {
        this.bullets.splice(i, 1);
      }
    }

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      z.update(
        dt,
        this.player,
        this.obstacles,
        this.zombies,
        this.ARENA_W,
        this.ARENA_H,
        this.WALL_PAD,
        this.particles
      );

      const distToPlayer = Math.hypot(z.x - this.player.x, z.y - this.player.y);
      if (distToPlayer < z.radius + this.player.radius - 2) {
        const wasInvuln = this.player.invulnTimer > 0;
        const isDead = this.player.takeDamage(z.damage, this.sound, (m, kx, ky) =>
          this.addShake(m, kx, ky)
        );
        if (!wasInvuln) {
          this._addFloatingText(this.player.x, this.player.y - 24, `-${z.damage} HP`, '#ff4757', 16);
          this.particles.spawnBlood(
            this.player.x,
            this.player.y,
            Math.atan2(this.player.y - z.y, this.player.x - z.x),
            10,
            '#ff4757',
            false
          );

          if (this.player.magnetPulseLevel > 0 && this.player.pulseCooldown <= 0) {
            this.player.pulseCooldown = this.player.pulseMaxCooldown;
            this._triggerAreaBlast(
              this.player.x,
              this.player.y,
              MAGNET_PULSE.PULSE_RADIUS,
              MAGNET_PULSE.PULSE_DAMAGE_PER_LEVEL * this.player.magnetPulseLevel,
              MAGNET_PULSE.PULSE_KNOCK,
              MAGNET_PULSE.PULSE_COLOR,
              false
            );
          }
        }
        if (isDead) {
          this.updateHUD();
          this.sound.playGameOver();
          this.setState('GAME_OVER');
          return;
        }
      }
    }

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.update(dt, this.obstacles, this.ARENA_W, this.ARENA_H, this.WALL_PAD, this.particles);

      if (!ep.alive) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      const distToPlayer = Math.hypot(ep.x - this.player.x, ep.y - this.player.y);
      if (distToPlayer <= ep.radius + this.player.radius) {
        const wasInvuln = this.player.invulnTimer > 0;
        const isDead = this.player.takeDamage(ep.damage, this.sound, (m, kx, ky) =>
          this.addShake(m, kx, ky)
        );
        if (!wasInvuln) {
          this._addFloatingText(this.player.x, this.player.y - 24, `-${ep.damage} ÁCIDO`, '#a855f7', 14);
          this.particles.spawnBlood(
            this.player.x,
            this.player.y,
            Math.atan2(this.player.y - ep.y, this.player.x - ep.x),
            8,
            '#a855f7',
            false
          );
        }
        ep.alive = false;
        this.enemyProjectiles.splice(i, 1);
        if (isDead) {
          this.updateHUD();
          this.sound.playGameOver();
          this.setState('GAME_OVER');
          return;
        }
      }
    }

    for (let i = this.supplyDrops.length - 1; i >= 0; i--) {
      const drop = this.supplyDrops[i];
      drop.update(dt, this.player);
      if (drop.life <= 0) {
        this.supplyDrops.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(drop.x - this.player.x, drop.y - this.player.y);
      if (dist <= drop.radius + this.player.radius + 5) {
        this.sound.playPickup();
        if (drop.type === 'MEDKIT') {
          const healed = Math.min(this.player.maxHp - this.player.hp, SUPPLY_DROP.MEDKIT.healAmount);
          this.player.hp += healed;
          this._addFloatingText(this.player.x, this.player.y - 24, `+${healed || SUPPLY_DROP.MEDKIT.healAmount} HP`, '#2ecc71', 15);
        } else if (drop.type === 'OVERDRIVE') {
          this.player.overdriveTimer = this.player.overdriveMaxTime;
          this._addFloatingText(this.player.x, this.player.y - 24, '¡SOBRECARGA!', '#00f3ff', 15);
        } else if (drop.type === 'COIN_BAG') {
          const lootMult = 1 + this.player.magnetPulseLevel * MAGNET_PULSE.COIN_BONUS_PER_LEVEL;
          const bonus = Math.round(SUPPLY_DROP.COIN_BAG.baseAmount * lootMult);
          this.coins += bonus;
          this._addFloatingText(this.player.x, this.player.y - 24, `+${bonus} 🪙`, '#f1c40f', 15);
        }
        this.supplyDrops.splice(i, 1);
      }
    }

    this.particles.update(dt);
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].update(dt);
      if (this.floatingTexts[i].life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    const remainingZombies = this.getRemainingZombiesCount();
    const bossAlive = this.boss !== null;

    if (remainingZombies === 0 && !bossAlive) {
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= GAME_DEFAULTS.WAVE_CLEAR_DELAY) {
        this.sound.playWaveTransition(true);
        this.setState('SHOP');
        return;
      }
    }

    this.updateHUD();
  }

  _handleBossKilled(hitAngle) {
    this.sound.playBossDeath();
    this.particles.spawnBlood(this.boss.x, this.boss.y, hitAngle, 40, this.boss.bloodColor, true);
    this.particles.spawnShockwave(this.boss.x, this.boss.y, this.boss.radius * 3, this.boss.secondaryColor);
    this.addShake(20, 0, 0);

    this._addFloatingText(this.boss.x, this.boss.y - this.boss.radius - 30, `+${this.boss.coinReward} 🪙`, '#f1c40f', 20);
    this._addFloatingText(this.boss.x, this.boss.y - this.boss.radius - 50, `JEFE DERROTADO`, '#ff2e63', 24);

    const lootMult = 1 + this.player.magnetPulseLevel * MAGNET_PULSE.COIN_BONUS_PER_LEVEL;
    const finalCoins = Math.round(this.boss.coinReward * lootMult);
    const finalScore = Math.round(this.boss.scoreReward * this.getComboMultiplier());

    this.coins += finalCoins;
    this.score += finalScore;
    this.totalKills += 1;

    const dropRoll = Math.random();
    if (dropRoll < 0.5) {
      this.supplyDrops.push(new SupplyDrop(this.boss.x, this.boss.y, 'MEDKIT'));
    } else if (dropRoll < 0.8) {
      this.supplyDrops.push(new SupplyDrop(this.boss.x, this.boss.y, 'OVERDRIVE'));
    } else {
      this.supplyDrops.push(new SupplyDrop(this.boss.x, this.boss.y, 'COIN_BAG'));
    }

    this.boss = null;
    this._hideBossBar();
  }

  _handleZombieKilled(zombieIndex, hitAngle) {
    const z = this.zombies[zombieIndex];
    if (!z) return;

    const isTank = z.type === 'TANK';
    const isVolatile = z.type === 'VOLATILE';

    this.comboCount += 1;
    this.comboTimer = this.comboMaxTime;
    const comboMult = this.getComboMultiplier();
    if (comboMult > this.maxComboMult) {
      this.maxComboMult = comboMult;
    }

    const lootMult = 1 + this.player.magnetPulseLevel * MAGNET_PULSE.COIN_BONUS_PER_LEVEL;
    const dropChanceMult = this._getMutatorDropChanceMult();
    const scoreBonus = this._getMutatorScoreBonus();
    const coinBonus = this._getMutatorCoinBonus();

    let finalCoins = Math.round(z.coinReward * lootMult);
    let finalScore = Math.round(z.scoreReward * comboMult);

    if (coinBonus > 0) {
      finalCoins = Math.round(finalCoins * (1 + coinBonus));
    }
    if (scoreBonus > 0) {
      finalScore = Math.round(finalScore * (1 + scoreBonus));
    }

    this.sound.playZombieDeath(isTank);
    this.particles.spawnBlood(z.x, z.y, hitAngle, isTank ? 24 : 14, z.bloodColor, true);
    this._addFloatingText(z.x, z.y - z.radius - 20, `+${finalCoins} 🪙`, '#f1c40f', 15);

    if (this.player.vampireLevel > 0 && this.player.hp < this.player.maxHp) {
      const healAmount = this.player.vampireLevel * VAMPIRE_HEAL.PER_LEVEL;
      const actualHeal = Math.min(this.player.maxHp - this.player.hp, healAmount);
      if (actualHeal > 0) {
        this.player.hp += actualHeal;
        this._addFloatingText(this.player.x, this.player.y - 22, `+${actualHeal} HP`, '#2ecc71', 13);
      }
    }

    const tankDropChance = DROP_CHANCES.TANK.chance * dropChanceMult;
    const volatileDropChance = DROP_CHANCES.VOLATILE.chance * dropChanceMult;

    if (isTank && Math.random() < tankDropChance) {
      const types = DROP_CHANCES.TANK.types;
      this.supplyDrops.push(new SupplyDrop(z.x, z.y, types[Math.floor(Math.random() * types.length)]));
    } else if (isVolatile && Math.random() < volatileDropChance) {
      const types = DROP_CHANCES.VOLATILE.types;
      this.supplyDrops.push(new SupplyDrop(z.x, z.y, types[Math.floor(Math.random() * types.length)]));
    }

    this.coins += finalCoins;
    this.score += finalScore;
    this.totalKills += 1;
    this.zombies.splice(zombieIndex, 1);

    if (isTank) {
      this.addShake(9, 0, 0);
    }

    if (isVolatile) {
      this._triggerAreaBlast(z.x, z.y, AREA_BLAST.VOLATILE_DEATH.radius, AREA_BLAST.VOLATILE_DEATH.damage, AREA_BLAST.VOLATILE_DEATH.knockForce, AREA_BLAST.VOLATILE_DEATH.color, AREA_BLAST.VOLATILE_DEATH.hurtPlayer);
    }
  }

  _triggerAreaBlast(x, y, radius, damage, knockForce, color, hurtPlayer = false) {
    this.sound.playExplosion();
    this.particles.spawnShockwave(x, y, radius, color);
    this.addShake(hurtPlayer ? 10 : 5, 0, 0);

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const other = this.zombies[i];
      const dx = other.x - x;
      const dy = other.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + other.radius) {
        const ang = dist > 0.1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
        const killed = other.takeDamage(damage, ang, knockForce);
        this._addFloatingText(other.x, other.y - other.radius - 6, `-${damage}`, color, 14);
        if (killed) {
          this._handleZombieKilled(i, ang);
        }
      }
    }

    if (hurtPlayer) {
      const pdx = this.player.x - x;
      const pdy = this.player.y - y;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist <= radius + this.player.radius) {
        const wasInvuln = this.player.invulnTimer > 0;
        const pDmg = AREA_BLAST.VOLATILE_PLAYER_DAMAGE;
        const dead = this.player.takeDamage(pDmg, this.sound, (m, kx, ky) =>
          this.addShake(m, kx, ky)
        );
        if (!wasInvuln) {
          this._addFloatingText(this.player.x, this.player.y - 24, `-${pDmg} ÁCIDO`, '#a3e635', 15);
        }
        if (dead) {
          this.updateHUD();
          this.sound.playGameOver();
          this.setState('GAME_OVER');
        }
      }
    }
  }

  _drawArenaBackground(ctx) {
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, this.ARENA_W, this.ARENA_H);

    const gridSize = ARENA_BG.GRID_SIZE;
    ctx.strokeStyle = ARENA_BG.GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = this.WALL_PAD; x <= this.ARENA_W - this.WALL_PAD; x += gridSize) {
      ctx.moveTo(x, this.WALL_PAD);
      ctx.lineTo(x, this.ARENA_H - this.WALL_PAD);
    }
    for (let y = this.WALL_PAD; y <= this.ARENA_H - this.WALL_PAD; y += gridSize) {
      ctx.moveTo(this.WALL_PAD, y);
      ctx.lineTo(this.ARENA_W - this.WALL_PAD, y);
    }
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = ARENA_BG.CENTER_CIRCLE_COLOR;
    ctx.lineWidth = ARENA_BG.CENTER_CIRCLE_WIDTH;
    ctx.beginPath();
    ctx.arc(this.ARENA_W / 2, this.ARENA_H / 2, ARENA_BG.CENTER_CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = ARENA_BG.SECTOR_FONT;
    ctx.fillStyle = ARENA_BG.SECTOR_COLOR;
    ctx.textAlign = 'center';
    ctx.fillText(ARENA_BG.SECTOR_TEXT, this.ARENA_W / 2, this.ARENA_H / 2 + ARENA_BG.SECTOR_Y_OFFSET);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = ARENA_BG.WALL_COLOR;
    ctx.lineWidth = ARENA_BG.WALL_WIDTH;
    ctx.strokeRect(
      this.WALL_PAD,
      this.WALL_PAD,
      this.ARENA_W - this.WALL_PAD * 2,
      this.ARENA_H - this.WALL_PAD * 2
    );
    ctx.restore();
  }

  _drawSpawnTelegraphs(ctx) {
    for (let i = 0; i < this.spawnTelegraphs.length; i++) {
      const tel = this.spawnTelegraphs[i];
      const pulse = 0.5 + 0.5 * Math.sin(this.ambientTime * TELEGRAPH_RENDER.PULSE_SPEED);
      const color =
        tel.type === 'TANK' ? TELEGRAPH_RENDER.TANK_COLOR : tel.type === 'VOLATILE' ? TELEGRAPH_RENDER.VOLATILE_COLOR : TELEGRAPH_RENDER.DEFAULT_COLOR;

      ctx.save();
      ctx.translate(tel.x, tel.y);
      ctx.globalAlpha = TELEGRAPH_RENDER.BASE_ALPHA + pulse * TELEGRAPH_RENDER.PULSE_ALPHA;
      ctx.strokeStyle = color;
      ctx.lineWidth = TELEGRAPH_RENDER.STROKE_WIDTH;
      ctx.beginPath();
      ctx.arc(0, 0, TELEGRAPH_RENDER.BASE_RADIUS + pulse * TELEGRAPH_RENDER.PULSE_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = TELEGRAPH_RENDER.MARKER_FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(TELEGRAPH_RENDER.MARKER_TEXT, 0, 1);
      ctx.restore();
    }
  }

  _drawRemainingZombieIndicators(ctx) {
    const remaining = this.getRemainingZombiesCount();
    if (remaining === 0 || remaining > 5) return;

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      const dx = z.x - this.player.x;
      const dy = z.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < INDICATOR_RENDER.MAX_DISTANCE) continue;

      const ang = Math.atan2(dy, dx);
      const indicatorDist = INDICATOR_RENDER.INDICATOR_DIST;
      const ix = this.player.x + Math.cos(ang) * indicatorDist;
      const iy = this.player.y + Math.sin(ang) * indicatorDist;

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle =
        z.type === 'TANK'
          ? INDICATOR_RENDER.TANK_COLOR
          : z.type === 'VOLATILE'
          ? INDICATOR_RENDER.VOLATILE_COLOR
          : INDICATOR_RENDER.DEFAULT_COLOR;
      ctx.beginPath();
      INDICATOR_RENDER.TRIANGLE_POINTS.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _drawReticle(ctx) {
    if (this.state !== 'PLAYING') return;
    const mx = this.mouse.x;
    const my = this.mouse.y;
    const isReloading = this.player.isReloading;
    const spread = isReloading ? RETICLE.RELOAD_SPREAD : RETICLE.BASE_SPREAD + this.player.recoilKick * RETICLE.RECOIL_MULT;

    ctx.save();
    ctx.translate(mx, my);

    ctx.strokeStyle = isReloading ? RETICLE.RELOAD_COLOR : RETICLE.DEFAULT_COLOR;
    ctx.lineWidth = RETICLE.LINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-spread - RETICLE.ARM_LENGTH, 0);
    ctx.lineTo(-spread + RETICLE.GAP, 0);
    ctx.moveTo(spread - RETICLE.GAP, 0);
    ctx.lineTo(spread + RETICLE.ARM_LENGTH, 0);
    ctx.moveTo(0, -spread - RETICLE.ARM_LENGTH);
    ctx.lineTo(0, -spread + RETICLE.GAP);
    ctx.moveTo(0, spread - RETICLE.GAP);
    ctx.lineTo(0, spread + RETICLE.ARM_LENGTH);
    ctx.stroke();

    ctx.fillStyle = RETICLE.CENTER_DOT_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, RETICLE.CENTER_DOT_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    if (isReloading) {
      const prog = this.player.getReloadProgress();
      ctx.strokeStyle = RETICLE.RELOAD_ARC_COLOR;
      ctx.lineWidth = RETICLE.RELOAD_ARC_WIDTH;
      ctx.beginPath();
      ctx.arc(0, 0, RETICLE.RELOAD_ARC_RADIUS, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.stroke();
    }

    ctx.restore();
  }

  _renderBlackoutEffect(ctx) {
    const mutator = this.activeMutator;
    if (!mutator) return;

    const playerX = this.player.x;
    const playerY = this.player.y;
    const aimAngle = this.player.angle;
    const visibilityRadius = mutator.visibilityRadius;
    const flashlightAngle = mutator.flashlightAngle;

    ctx.save();

    const gradient = ctx.createRadialGradient(
      playerX, playerY, 0,
      playerX, playerY, Math.max(this.ARENA_W, this.ARENA_H)
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.15)');
    gradient.addColorStop(0.6, 'rgba(0, 0, 0, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.95)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.ARENA_W, this.ARENA_H);

    ctx.globalCompositeOperation = 'destination-out';

    const flashlightGradient = ctx.createRadialGradient(
      playerX, playerY, 0,
      playerX, playerY, visibilityRadius
    );
    flashlightGradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
    flashlightGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.8)');
    flashlightGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = flashlightGradient;

    ctx.beginPath();
    ctx.moveTo(playerX, playerY);
    ctx.arc(playerX, playerY, visibilityRadius, aimAngle - flashlightAngle / 2, aimAngle + flashlightAngle / 2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(playerX, playerY, visibilityRadius * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';

    const pulseAlpha = 0.3 + 0.2 * Math.sin(this.ambientTime * 5);
    ctx.strokeStyle = `rgba(0, 243, 255, ${pulseAlpha})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 5]);
    ctx.lineDashOffset = -this.ambientTime * 30;

    ctx.beginPath();
    ctx.arc(playerX, playerY, visibilityRadius * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(playerX, playerY);
    ctx.arc(playerX, playerY, visibilityRadius, aimAngle - flashlightAngle / 2, aimAngle + flashlightAngle / 2);
    ctx.closePath();
    ctx.stroke();

    ctx.setLineDash([]);

    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.state === 'PLAYING' && (this.shakeMagnitude > 0.1 || Math.abs(this.shakeKickX) > 0.05)) {
      const sx = (Math.random() - 0.5) * this.shakeMagnitude + this.shakeKickX;
      const sy = (Math.random() - 0.5) * this.shakeMagnitude + this.shakeKickY;
      ctx.translate(sx, sy);
    }

    this._drawArenaBackground(ctx);
    this.particles.drawFloorStains(ctx);

    for (let i = 0; i < this.obstacles.length; i++) {
      this.obstacles[i].draw(ctx);
    }

    this._drawSpawnTelegraphs(ctx);

    for (let i = 0; i < this.supplyDrops.length; i++) {
      this.supplyDrops[i].draw(ctx);
    }

    if (this.state === 'PLAYING') {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.player.x, this.player.y);
      ctx.lineTo(this.mouse.x, this.mouse.y);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < this.bullets.length; i++) {
      this.bullets[i].draw(ctx);
    }

    for (let i = 0; i < this.zombies.length; i++) {
      this.zombies[i].draw(ctx);
    }

    for (let i = 0; i < this.enemyProjectiles.length; i++) {
      this.enemyProjectiles[i].draw(ctx);
    }

    if (this.boss) {
      this.boss.draw(ctx);
    }

    this.player.draw(ctx);
    this._drawRemainingZombieIndicators(ctx);
    this.particles.drawParticles(ctx);

    for (let i = 0; i < this.floatingTexts.length; i++) {
      this.floatingTexts[i].draw(ctx);
    }

    if (this.activeMutator?.id === 'BLACKOUT' && this.state === 'PLAYING') {
      this._renderBlackoutEffect(ctx);
    }

    if (this.waveBannerTimer > 0 && this.state === 'PLAYING') {
      const alpha = Math.min(1, this.waveBannerTimer * WAVE_BANNER.FADE_SPEED);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = WAVE_BANNER.FONT;
      ctx.textAlign = 'center';
      ctx.fillStyle = WAVE_BANNER.COLOR;
      ctx.shadowColor = WAVE_BANNER.SHADOW_COLOR;
      ctx.shadowBlur = WAVE_BANNER.SHADOW_BLUR;
      ctx.fillText(this.waveBannerText, this.ARENA_W / 2, WAVE_BANNER.Y_POS);
      ctx.restore();
    }

    this._drawReticle(ctx);
    ctx.restore();
  }

  loop(timestamp) {
    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);

    this.ambientTime += dt;

    if (this.state === 'PLAYING') {
      this._updatePlaying(dt);
    }

    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  start() {
    requestAnimationFrame((ts) => this.loop(ts));
  }
}