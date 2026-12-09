export const ARENA = {
  WIDTH: 1280,
  HEIGHT: 760,
  WALL_PAD: 26
};

export const PLAYER_DEFAULTS = {
  MAX_HP: 100,
  MOVE_SPEED: 275,
  BULLET_DAMAGE: 22,
  FIRE_INTERVAL: 0.17,
  RELOAD_DURATION: 1.35,
  MAX_AMMO: 12,
  RADIUS: 17,
  DASH_MAX_COOLDOWN: 2.2,
  DASH_DURATION: 0.17,
  DASH_SPEED: 800,
  INVULN_DURATION: 0.65,
  OVERDRIVE_MAX_TIME: 8.0,
  PULSE_MAX_COOLDOWN: 7.0,
  MAX_FIRE_INTERVAL: 0.055,
  MIN_RELOAD_DURATION: 0.35,
  MAX_MOVE_SPEED: 480
};

export const DIFFICULTY_PRESETS = {
  NORMAL: { hp: 1.0, speed: 1.0, damage: 1.0, coins: 1.0 },
  HARD: { hp: 1.35, speed: 1.18, damage: 1.2, coins: 1.2 }
};

export const ZOMBIE_ARCHETYPES = {
  WALKER: {
    radius: 18,
    baseHp: 45,
    hpPerWave: 6,
    baseSpeed: 106,
    speedPerWave: 3,
    speedCap: 45,
    baseDamage: 16,
    baseCoinReward: 10,
    scoreReward: 100,
    knockResist: 1.0,
    primaryColor: '#2ecc71',
    secondaryColor: '#1abc9c',
    bloodColor: '#27ae60',
    runTrail: false
  },
  RUNNER: {
    radius: 14,
    baseHp: 26,
    hpPerWave: 3.5,
    baseSpeed: 196,
    speedPerWave: 4,
    speedCap: 65,
    baseDamage: 12,
    baseCoinReward: 14,
    scoreReward: 150,
    knockResist: 1.15,
    primaryColor: '#ff4757',
    secondaryColor: '#ff6b35',
    bloodColor: '#c0392b',
    runTrail: true,
    trailInterval: 0.05,
    trailColor: 'rgba(255, 71, 87, 0.25)'
  },
  TANK: {
    radius: 28,
    baseHp: 225,
    hpPerWave: 34,
    baseSpeed: 64,
    speedPerWave: 1.5,
    speedCap: 24,
    baseDamage: 30,
    baseCoinReward: 38,
    scoreReward: 450,
    knockResist: 0.22,
    primaryColor: '#9b59b6',
    secondaryColor: '#f1c40f',
    bloodColor: '#8e44ad',
    runTrail: false,
    hpBarColor: '#f1c40f'
  },
  VOLATILE: {
    radius: 19,
    baseHp: 56,
    hpPerWave: 7,
    baseSpeed: 126,
    speedPerWave: 3.2,
    speedCap: 46,
    baseDamage: 18,
    baseCoinReward: 22,
    scoreReward: 260,
    knockResist: 0.95,
    primaryColor: '#a3e635',
    secondaryColor: '#65a30d',
    bloodColor: '#84cc16',
    runTrail: false,
    sacPulseSpeed: 1.4,
    sacPulseAmount: 0.14,
    hpBarColor: '#ff4757'
  }
};

export const ZOMBIE_SPAWN = {
  BASE_COUNT: 5,
  PER_WAVE: 2.5,
  TANK_START_WAVE: 3,
  TANK_INTERVAL: 5,
  VOLATILE_START_WAVE: 5,
  VOLATILE_INTERVAL: 4,
  VOLATILE_CHANCE_WAVE5: 0.16,
  TANK_CHANCE_WAVE4: 0.28,
  RUNNER_CHANCE_WAVE2: 0.48,
  RUNNER_CHANCE_WAVE1: 0.22,
  MIN_SPAWN_INTERVAL: 0.35,
  BASE_SPAWN_INTERVAL: 1.05,
  INTERVAL_DECAY: 0.045,
  INITIAL_SPAWN_DELAY: 0.45,
  TELEGRAPH_DURATION: 1.0,
  PERIMETER_MARGIN: 22
};

export const ZOMBIE_BEHAVIOR = {
  SEPARATION_FORCE: 120,
  SEPARATION_EXTRA_PADDING: 4,
  KNOCKBACK_DECAY: 0.84,
  SLOW_MAX_FACTOR: 0.75,
  HIT_FLASH_DURATION: 0.1,
  ENTER_ARENA_CHECK: true
};

export const BULLET_DEFAULTS = {
  SPEED: 1200,
  RADIUS: 3.5,
  LIFE: 1.25,
  BASE_PIERCE: 0,
  BASE_CRYO_LEVEL: 0,
  BASE_EXPLOSIVE_CHANCE: 0,
  UPDATE_STEPS: 2,
  TAIL_LENGTH: 26,
  HEAD_RADIUS: 2.6
};

export const BULLET_UPGRADE_TABLES = {
  EXPLOSIVE_CHANCE: [0, 0.2, 0.35, 0.5],
  CRYO_SLOW: [0, 0.22, 0.38, 0.5],
  PIERCE_DAMAGE_MULT: 0.8,
  MIN_PIERCE_DAMAGE: 1
};

export const PARTICLE_LIMITS = {
  MAX_PARTICLES: 320,
  MAX_STAINS: 110
};

export const PARTICLE_DEFAULTS = {
  BLOOD: {
    SPREAD: 1.4,
    MIN_SPEED: 70,
    MAX_SPEED: 240,
    MIN_LIFE: 0.25,
    MAX_LIFE: 0.3,
    SIZE_MIN: 2.2,
    SIZE_MAX: 3.2,
    DRAG: 0.9
  },
  SPARKS: {
    SPREAD: 1.6,
    MIN_SPEED: 110,
    MAX_SPEED: 260,
    MIN_LIFE: 0.16,
    MAX_LIFE: 0.18,
    SIZE_MIN: 1.8,
    SIZE_MAX: 2.2,
    DRAG: 0.88,
    DEFAULT_COLOR: '#00f3ff'
  },
  SHELL_CASING: {
    EJECT_ANGLE_OFFSET: Math.PI * 0.55,
    EJECT_ANGLE_SPREAD: 0.35,
    MIN_SPEED: 75,
    MAX_SPEED: 65,
    SIZE: 4,
    COLOR: '#f1c40f',
    LIFE: 0.45,
    VROT_RANGE: 24,
    DRAG: 0.91
  },
  TRAIL: {
    LIFE: 0.2,
    DRAG: 1,
    DEFAULT_COLOR: 'rgba(255, 71, 87, 0.3)',
    DEFAULT_RADIUS: 10
  },
  SHOCKWAVE: {
    INITIAL_SIZE: 8,
    LIFE: 0.28,
    DRAG: 1,
    DEFAULT_COLOR: '#ff6b35',
    LINE_WIDTH_MULT: 3.5
  },
  STAIN: {
    POSITION_JITTER: 12,
    MIN_RADIUS: 10,
    MAX_RADIUS: 14,
    ALPHA: 0.24
  }
};

export const FLOATING_TEXT = {
  INITIAL_VY: -48,
  LIFE: 0.72,
  DRAG: 0.94,
  ALPHA_MULT: 1.4,
  SHADOW_OFFSET: 1.5,
  FONT: '800 14px "JetBrains Mono", Consolas, monospace'
};

export const OBSTACLE_DEFAULTS = {
  SHADOW_OFFSET_X: 6,
  SHADOW_OFFSET_Y: 8,
  CORNER_RADIUS: 10,
  GRADIENT_START: '#131c2e',
  GRADIENT_END: '#0c1220',
  BORDER_COLOR: 'rgba(0, 243, 255, 0.34)',
  BORDER_WIDTH: 2,
  INNER_BORDER_COLOR: 'rgba(255, 255, 255, 0.05)',
  INNER_BORDER_WIDTH: 1,
  INNER_CORNER_RADIUS: 6,
  INNER_PADDING: 6,
  ACCENT_COLOR: 'rgba(241, 196, 15, 0.45)',
  ACCENT_RECT_W: 18,
  ACCENT_RECT_H: 4,
  ACCENT_1_X: 12,
  ACCENT_1_Y: 10,
  ACCENT_2_X_OFFSET: 30,
  ACCENT_2_Y_OFFSET: 14
};

export const ARENA_OBSTACLES = [
  { x: 270, y: 175, w: 130, h: 56 },
  { x: 880, y: 175, w: 130, h: 56 },
  { x: 270, y: 529, w: 130, h: 56 },
  { x: 880, y: 529, w: 130, h: 56 },
  { x: 460, y: 315, w: 48, h: 130 },
  { x: 772, y: 315, w: 48, h: 130 }
];

export const SUPPLY_DROP = {
  RADIUS: 14,
  LIFE: 15.0,
  BOB_SPEED: 4.5,
  BOB_AMPLITUDE: 2.5,
  MAGNET_BASE_RANGE: 95,
  MAGNET_PER_LEVEL: 55,
  PULL_BASE_SPEED: 160,
  PULL_PER_LEVEL: 75,
  BLINK_THRESHOLD: 3.0,
  BLINK_RATE: 10,
  MEDKIT: { color: '#2ecc71', symbol: '✚', healAmount: 25 },
  OVERDRIVE: { color: '#00f3ff', symbol: '⚡', duration: 8.0 },
  COIN_BAG: { color: '#f1c40f', symbol: '🪙', baseAmount: 25 }
};

export const SHOP_STAT_UPGRADES = [
  {
    id: 'damage',
    icon: '💥',
    name: 'Daño de Bala',
    desc: 'Aumenta +6 el daño por impacto de cada proyectil.',
    baseCost: 30,
    level: 0,
    apply: (player) => { player.bulletDamage += 6; }
  },
  {
    id: 'fireRate',
    icon: '⚡',
    name: 'Cadencia de Disparo',
    desc: 'Reduce un 12% el intervalo entre disparos automáticos.',
    baseCost: 35,
    level: 0,
    apply: (player) => { player.fireInterval = Math.max(0.055, player.fireInterval * 0.88); }
  },
  {
    id: 'reloadSpeed',
    icon: '🔄',
    name: 'Velocidad de Recarga',
    desc: 'Reduce un 15% el tiempo necesario para recargar.',
    baseCost: 25,
    level: 0,
    apply: (player) => { player.reloadDuration = Math.max(0.35, player.reloadDuration * 0.85); }
  },
  {
    id: 'magSize',
    icon: '🔋',
    name: 'Capacidad del Cargador',
    desc: 'Añade +4 balas máximas al cargador y lo rellena al instante.',
    baseCost: 30,
    level: 0,
    apply: (player) => {
      player.maxAmmo += 4;
      player.ammo = player.maxAmmo;
      player.reloading = false;
    }
  },
  {
    id: 'moveSpeed',
    icon: '👟',
    name: 'Velocidad de Movimiento',
    desc: 'Incrementa un 8% la agilidad y velocidad de desplazamiento.',
    baseCost: 25,
    level: 0,
    apply: (player) => { player.moveSpeed = Math.min(480, Math.round(player.moveSpeed * 1.08)); }
  },
  {
    id: 'vitality',
    icon: '✚',
    name: 'Botiquín / Vida Máxima',
    desc: 'Aumenta +20 HP Máx. y restaura +40 HP al instante.',
    baseCost: 30,
    level: 0,
    apply: (player) => {
      player.maxHp += 20;
      player.hp = Math.min(player.maxHp, player.hp + 40);
    }
  }
];

export const SHOP_PERK_UPGRADES = [
  {
    id: 'multiShot',
    icon: '🔱',
    name: 'Cañón Múltiple',
    desc: 'Nv.1: Doble disparo paralelo. Nv.2: Triple disparo en abanico cerrado.',
    levelCosts: [110, 240],
    maxLevel: 2,
    level: 0,
    apply: (player) => { player.multiShotLevel += 1; }
  },
  {
    id: 'pierce',
    icon: '🗡️',
    name: 'Munición Perforante',
    desc: 'Las balas atraviesan +1 enemigo adicional por nivel.',
    levelCosts: [85, 140, 210],
    maxLevel: 3,
    level: 0,
    apply: (player) => { player.pierceLevel += 1; }
  },
  {
    id: 'cryo',
    icon: '❄️',
    name: 'Proyectiles Criogénicos',
    desc: 'Ralentizan a los zombis un 22% / 38% / 50% durante 2.2s.',
    levelCosts: [75, 125, 185],
    maxLevel: 3,
    level: 0,
    apply: (player) => { player.cryoLevel += 1; }
  },
  {
    id: 'explosive',
    icon: '💣',
    name: 'Munición Explosiva',
    desc: '20% / 35% / 50% de probabilidad de detonar en área al impactar.',
    levelCosts: [100, 165, 245],
    maxLevel: 3,
    level: 0,
    apply: (player) => { player.explosiveLevel += 1; }
  },
  {
    id: 'vampire',
    icon: '🩸',
    name: 'Sifón Vampírico',
    desc: 'Restaura +3 / +6 / +9 HP por cada zombi eliminado.',
    levelCosts: [90, 150, 220],
    maxLevel: 3,
    level: 0,
    apply: (player) => { player.vampireLevel += 1; }
  },
  {
    id: 'magnetPulse',
    icon: '🧲',
    name: 'Imán y Pulso Defensivo',
    desc: '+20% / +40% monedas obtenidas y emite onda repulsora al recibir daño.',
    levelCosts: [80, 145],
    maxLevel: 2,
    level: 0,
    apply: (player) => { player.magnetPulseLevel += 1; }
  }
];

export const SHOP_COST_SCALING = 1.4;

export const GAME_DEFAULTS = {
  START_WAVE: 1,
  START_COINS: 0,
  START_SCORE: 0,
  COMBO_MAX_TIME: 3.2,
  COMBO_INCREMENT: 0.2,
  MAX_COMBO_MULT: 5.0,
  WAVE_CLEAR_DELAY: 0.7,
  WAVE_BANNER_DURATION: 2.0,
  MAX_FLOATING_TEXTS: 60,
  SHAKE_DECAY: 0.82,
  SHAKE_KICK_DECAY: 0.78,
  MAX_SHAKE_MAGNITUDE: 20
};

export const ARENA_BG = {
  GRID_SIZE: 40,
  GRID_OPACITY: 0.045,
  GRID_COLOR: 'rgba(0, 243, 255, 0.045)',
  CENTER_CIRCLE_RADIUS: 130,
  CENTER_CIRCLE_OPACITY: 0.08,
  CENTER_CIRCLE_WIDTH: 2,
  CENTER_CIRCLE_COLOR: 'rgba(0, 243, 255, 0.08)',
  SECTOR_TEXT: 'SECTOR // DELTA-09',
  SECTOR_FONT: '700 12px "JetBrains Mono", Consolas, monospace',
  SECTOR_COLOR: 'rgba(0, 243, 255, 0.14)',
  SECTOR_Y_OFFSET: 152,
  WALL_OPACITY: 0.35,
  WALL_WIDTH: 3,
  WALL_COLOR: 'rgba(0, 243, 255, 0.35)'
};

export const RETICLE = {
  BASE_SPREAD: 10,
  RELOAD_SPREAD: 16,
  RECOIL_MULT: 1.4,
  ARM_LENGTH: 6,
  GAP: 2,
  CENTER_DOT_RADIUS: 2.5,
  CENTER_DOT_COLOR: '#ff4757',
  RELOAD_ARC_RADIUS: 14,
  RELOAD_ARC_WIDTH: 2.5,
  RELOAD_ARC_COLOR: '#f1c40f',
  DEFAULT_COLOR: '#00f3ff',
  RELOAD_COLOR: '#f1c40f',
  LINE_WIDTH: 2
};

export const PLAYER_RENDER = {
  SHADOW_OFFSET_X: 3,
  SHADOW_OFFSET_Y: 5,
  SHADOW_OPACITY: 0.4,
  DASH_RING_OPACITY: 0.65,
  DASH_RING_WIDTH: 2.5,
  DASH_RING_RADIUS_OFFSET: 7,
  DASH_RING_COLOR: 'rgba(0, 243, 255, 0.65)',
  GUN_KICK_MAX: 4.5,
  GUN_KICK_DECAY: 28,
  GUN_BODY_COLOR: '#1e293b',
  GUN_BORDER_COLOR: '#00f3ff',
  GUN_BORDER_WIDTH: 1.6,
  GUN_CORNER_RADIUS: 2,
  GUN_CORNER_RADIUS_BIG: 2.5,
  SINGLE_GUN_W: 18,
  SINGLE_GUN_H: 8,
  SINGLE_GUN_X: 10,
  SINGLE_GUN_Y: -4,
  DUAL_GUN_W: 17,
  DUAL_GUN_H: 5,
  DUAL_GUN_X: 10,
  DUAL_GUN_Y_OFFSET: -8,
  TRIPLE_GUN_TOP_W: 16,
  TRIPLE_GUN_TOP_H: 4.5,
  TRIPLE_GUN_TOP_X: 10,
  TRIPLE_GUN_TOP_Y: -9,
  TRIPLE_GUN_MID_W: 19,
  TRIPLE_GUN_MID_H: 5,
  TRIPLE_GUN_MID_X: 11,
  TRIPLE_GUN_MID_Y: -2.5,
  TRIPLE_GUN_BOT_W: 16,
  TRIPLE_GUN_BOT_H: 4.5,
  TRIPLE_GUN_BOT_X: 10,
  TRIPLE_GUN_BOT_Y: 4.5,
  MUZZLE_FLASH_DURATION: 0.045,
  MUZZLE_FLASH_OPACITY: 0.9,
  MUZZLE_FLASH_COLOR: 'rgba(0, 243, 255, 0.9)',
  MUZZLE_FLASH_TIP: 29,
  MUZZLE_FLASH_WING: 42,
  MUZZLE_FLASH_WING_SPREAD: 7,
  TORSO_COLOR: '#0f172a',
  TORSO_BORDER_COLOR: '#00f3ff',
  TORSO_BORDER_WIDTH: 2.5,
  VISOR_COLOR: '#00f3ff',
  VISOR_X: 4,
  VISOR_Y: -7,
  VISOR_W: 8,
  VISOR_H: 14,
  VISOR_RADIUS: 4,
  RELOAD_RING_RADIUS_OFFSET: 9,
  RELOAD_RING_BG_OPACITY: 0.25,
  RELOAD_RING_BG_COLOR: 'rgba(241, 196, 15, 0.25)',
  RELOAD_RING_BG_WIDTH: 3.5,
  RELOAD_RING_FG_COLOR: '#f1c40f',
  RELOAD_RING_FG_WIDTH: 3.5,
  INVULN_BLINK_RATE: 24,
  INVULN_OPACITY: 0.55
};

export const ZOMBIE_RENDER = {
  SHADOW_OFFSET_X: 3,
  SHADOW_OFFSET_Y: 5,
  SHADOW_OPACITY: 0.36,
  HP_BAR_MIN_WIDTH: 28,
  HP_BAR_HEIGHT: 4,
  HP_BAR_RADIUS_MULT: 1.9,
  HP_BAR_Y_OFFSET: 12,
  HP_BAR_BG_OPACITY: 0.72,
  TANK_HP_BAR_COLOR: '#f1c40f',
  DEFAULT_HP_BAR_COLOR: '#ff4757',
  FLASH_COLOR: '#ffffff',
  CHILLED_COLOR: '#0284c7',
  CHILLED_STROKE: '#bae6fd',
  SWAY_AMPLITUDE_WALKER_TANK: 3.5,
  SWAY_AMPLITUDE_RUNNER: 5,
  TANK: {
    ARMOR_COLOR: '#6c3483',
    ARMOR_CHILLED: '#0284c7',
    ARMOR_RECT_W: 20,
    ARMOR_RECT_H: 10,
    ARMOR_RECT_RADIUS: 4,
    ARMOR_X: 6,
    ARMOR_Y_TOP: -3,
    ARMOR_Y_BOT: -7,
    BODY_STROKE_WIDTH: 3,
    BODY_STROKE_COLOR: '#f1c40f',
    SIDE_PANEL_COLOR: '#f1c40f',
    SIDE_PANEL_W: 18,
    SIDE_PANEL_H: 9,
    SIDE_PANEL_RADIUS: 3,
    SIDE_PANEL_X: -10,
    SIDE_PANEL_Y_TOP: 2,
    SIDE_PANEL_Y_BOT: -11,
    EYE_COLOR: '#fff3cd',
    EYE_RADIUS: 3.2,
    EYE_X: 14,
    EYE_Y_OFFSET: 7
  },
  VOLATILE: {
    TENTACLE_STROKE_WIDTH: 4,
    TENTACLE_STROKE_COLOR: '#4d7c0f',
    TENTACLE_CHILLED: '#0284c7',
    TENTACLE_CAP: 'round',
    TENTACLE_1_START_X: 4,
    TENTACLE_1_START_Y: -11,
    TENTACLE_1_END_X_OFFSET: 6,
    TENTACLE_1_END_Y: -8,
    TENTACLE_2_START_X: 4,
    TENTACLE_2_START_Y: 11,
    TENTACLE_2_END_X_OFFSET: 6,
    TENTACLE_2_END_Y: 8,
    BODY_STROKE_WIDTH: 2.5,
    BODY_STROKE_COLOR: '#ecfccb',
    CORE_COLOR: '#fef08a',
    CORE_RADIUS_MULT: 6.5,
    CORE_X: -2,
    EYE_COLOR: '#ffffff',
    EYE_RADIUS: 2.4,
    EYE_X: 9,
    EYE_Y_OFFSET: 5
  },
  RUNNER: {
    LEG_STROKE_WIDTH: 3.5,
    LEG_STROKE_COLOR: '#ff6b35',
    LEG_CHILLED: '#7dd3fc',
    LEG_CAP: 'round',
    LEG_1_START_X: 4,
    LEG_1_START_Y: -8,
    LEG_1_END_X_OFFSET: 8,
    LEG_1_END_Y: -5,
    LEG_2_START_X: 4,
    LEG_2_START_Y: 8,
    LEG_2_END_X_OFFSET: 8,
    LEG_2_END_Y: 5,
    BODY_COLOR: '#ff4757',
    BODY_POINTS: [
      { x: 3, y: 0 },
      { x: -1, y: -0.95 },
      { x: -0.55, y: 0 },
      { x: -1, y: 0.95 }
    ],
    EYE_COLOR: '#ffeaa7',
    EYE_RADIUS: 2.1,
    EYE_X: 5,
    EYE_Y_OFFSET: 3.5
  },
  WALKER: {
    ARM_STROKE_WIDTH: 4.5,
    ARM_STROKE_COLOR: '#1e8449',
    ARM_CHILLED: '#0284c7',
    ARM_CAP: 'round',
    ARM_1_START_X: 4,
    ARM_1_START_Y: -11,
    ARM_1_END_X_OFFSET: 7,
    ARM_1_END_Y: -8,
    ARM_2_START_X: 4,
    ARM_2_START_Y: 11,
    ARM_2_END_X_OFFSET: 7,
    ARM_2_END_Y: 8,
    BODY_STROKE_WIDTH: 2,
    BODY_STROKE_COLOR: '#145a32',
    EYE_COLOR: '#e8f8f5',
    EYE_RADIUS: 2.4,
    EYE_X: 8,
    EYE_Y_OFFSET: 5
  }
};

export const TELEGRAPH_RENDER = {
  PULSE_SPEED: 22,
  BASE_ALPHA: 0.45,
  PULSE_ALPHA: 0.5,
  BASE_RADIUS: 14,
  PULSE_RADIUS: 5,
  STROKE_WIDTH: 2.5,
  MARKER_FONT: '900 13px "JetBrains Mono", monospace',
  MARKER_TEXT: '!',
  TANK_COLOR: '#f1c40f',
  VOLATILE_COLOR: '#a3e635',
  DEFAULT_COLOR: '#ff4757'
};

export const INDICATOR_RENDER = {
  MAX_DISTANCE: 140,
  INDICATOR_DIST: 56,
  TANK_COLOR: 'rgba(241, 196, 15, 0.85)',
  VOLATILE_COLOR: 'rgba(163, 230, 53, 0.85)',
  DEFAULT_COLOR: 'rgba(255, 71, 87, 0.8)',
  TRIANGLE_POINTS: [
    { x: 8, y: 0 },
    { x: -5, y: -5 },
    { x: -2, y: 0 },
    { x: -5, y: 5 }
  ]
};

export const WAVE_BANNER = {
  FONT: '900 34px "JetBrains Mono", Consolas, monospace',
  COLOR: '#00f3ff',
  SHADOW_COLOR: 'rgba(0, 243, 255, 0.6)',
  SHADOW_BLUR: 16,
  Y_POS: 118,
  FADE_SPEED: 1.4
};

export const AREA_BLAST = {
  TANK_EXPLOSION: { radius: 80, damage: 0.6, knockForce: 240, color: '#ff6b35', hurtPlayer: false },
  VOLATILE_DEATH: { radius: 95, damage: 40, knockForce: 340, color: '#a3e635', hurtPlayer: true },
  MAGNET_PULSE: { radius: 155, damage: 18, knockForce: 450, color: '#00f3ff', hurtPlayer: false },
  VOLATILE_PLAYER_DAMAGE: 18
};

export const DROP_CHANCES = {
  TANK: { chance: 0.5, types: ['MEDKIT', 'OVERDRIVE', 'COIN_BAG'] },
  VOLATILE: { chance: 0.35, types: ['OVERDRIVE', 'COIN_BAG'] }
};

export const BOSS_ARCHETYPE = {
  OVERLORD: {
    radius: 40,
    baseHp: 1800,
    hpPerCycle: 600,
    baseSpeed: 70,
    speedPerCycle: 4,
    speedCap: 110,
    baseDamage: 45,
    baseCoinReward: 300,
    scoreReward: 3000,
    knockResist: 0.15,
    cryoResist: 0.4,
    primaryColor: '#ff2e63',
    secondaryColor: '#a855f7',
    bloodColor: '#ff6b9d',
    chargeCooldown: 4.5,
    chargeWindup: 1.2,
    chargeSpeed: 480,
    chargeDuration: 0.8,
    novaCooldown: 8.0,
    novaProjectiles: 16,
    novaProjectileSpeed: 280,
    novaProjectileDamage: 18,
    phase2HpThreshold: 0.5,
    phase2NovaCooldown: 5.0,
    phase2ChargeCooldown: 3.0,
    phase2SpeedMult: 1.15
  }
};

export const BOSS_RENDER = {
  CORE_PULSE_SPEED: 3.5,
  CORE_PULSE_AMOUNT: 0.08,
  ARMOR_SEGMENTS: 8,
  ARMOR_GLOW_INTENSITY: 0.6,
  PHASE2_GLOW_COLOR: '#a855f7',
  PHASE2_PULSE_SPEED: 6,
  PHASE2_PULSE_AMOUNT: 0.12,
  CHARGE_TELEGRAPH_WIDTH: 12,
  CHARGE_TELEGRAPH_ALPHA: 0.35,
  CHARGE_TELEGRAPH_PULSE_SPEED: 8,
  NAME: 'OVERLORD',
  HP_BAR_HEIGHT: 14,
  HP_BAR_GLOW_BLUR: 12
};

export const MAGNET_PULSE = {
  COIN_BONUS_PER_LEVEL: 0.2,
  PULSE_COOLDOWN: 7.0,
  PULSE_DAMAGE_PER_LEVEL: 18,
  PULSE_RADIUS: 155,
  PULSE_KNOCK: 450,
  PULSE_COLOR: '#00f3ff'
};

export const VAMPIRE_HEAL = {
  PER_LEVEL: 3
};

export const OVERDRIVE = {
  FIRE_INTERVAL_MULT: 0.62
};

export const COMBO = {
  BASE: 1.0,
  INCREMENT: 0.2,
  MAX: 5.0
};

export const HUD = {
  MAX_AMMO_PIPS_DISPLAY: 28,
  LOW_HP_THRESHOLD: 0.3
};

export const WEAPONS = {
  RIFLE: {
    id: 'RIFLE',
    name: 'CARABINA DE PULSO',
    shortName: 'RIFLE',
    icon: '🔫',
    key: '1',
    unlocked: true,
    unlockCost: 0,
    color: '#00f3ff',
    bgColor: 'rgba(0, 243, 255, 0.12)',
    borderColor: 'rgba(0, 243, 255, 0.4)',
    baseDamage: 1.0,
    baseFireInterval: 1.0,
    baseReloadDuration: 1.0,
    baseMaxAmmo: 1.0,
    pelletCount: 1,
    spreadAngle: 0,
    projectileSpeed: 1.0,
    pierceBonus: 0,
    knockbackMult: 1.0,
    recoilMult: 1.0,
    trailColor: 'rgba(0, 243, 255, 0.9)',
    description: 'Equilibrada · Cadencia media-alta · Cargador estándar'
  },
  SHOTGUN: {
    id: 'SHOTGUN',
    name: 'ESCOPETA DISPERSORA',
    shortName: 'ESCPTA',
    icon: '🔫',
    key: '2',
    unlocked: false,
    unlockCost: 140,
    color: '#ff6b35',
    bgColor: 'rgba(255, 107, 53, 0.12)',
    borderColor: 'rgba(255, 107, 53, 0.4)',
    baseDamage: 0.65,
    baseFireInterval: 2.2,
    baseReloadDuration: 1.4,
    baseMaxAmmo: 0.67,
    pelletCount: 5,
    spreadAngle: 0.35,
    projectileSpeed: 0.75,
    pierceBonus: 0,
    knockbackMult: 2.5,
    recoilMult: 1.8,
    trailColor: 'rgba(255, 107, 53, 0.9)',
    description: 'Abanico de 5 perdigones · Corto alcance · Alto retroceso'
  },
  RAILGUN: {
    id: 'RAILGUN',
    name: 'RIFLE DE RIEL',
    shortName: 'RIEL',
    icon: '⚡',
    key: '3',
    unlocked: false,
    unlockCost: 220,
    color: '#a855f7',
    bgColor: 'rgba(168, 85, 247, 0.12)',
    borderColor: 'rgba(168, 85, 247, 0.4)',
    baseDamage: 2.8,
    baseFireInterval: 2.8,
    baseReloadDuration: 1.8,
    baseMaxAmmo: 0.5,
    pelletCount: 1,
    spreadAngle: 0,
    projectileSpeed: 2.2,
    pierceBonus: 3,
    knockbackMult: 1.5,
    recoilMult: 2.2,
    trailColor: 'rgba(168, 85, 247, 0.95)',
    description: 'Proyectil ultrarrápido · Perforación nativa +3 · Cargador reducido'
  }
};

export const WEAPON_LIST = ['RIFLE', 'SHOTGUN', 'RAILGUN'];

export const WAVE_MUTATORS = {
  CHANCE: 0.45,
  MIN_WAVE: 2,
  COOLDOWN_WAVES: 1,
  LIST: [
    {
      id: 'BLACKOUT',
      name: 'APAGÓN TÁCTICO',
      shortName: 'BLACKOUT',
      color: '#00f3ff',
      bgColor: 'rgba(0, 243, 255, 0.12)',
      borderColor: 'rgba(0, 243, 255, 0.4)',
      desc: 'Visibilidad reducida · +25% Puntuación y Monedas',
      scoreBonus: 0.25,
      coinBonus: 0.25,
      visibilityRadius: 180,
      flashlightAngle: Math.PI / 3
    },
    {
      id: 'SWARM',
      name: 'PROTOCOLO ENJAMBRE',
      shortName: 'ENJAMBRE',
      color: '#ff4757',
      bgColor: 'rgba(255, 71, 87, 0.12)',
      borderColor: 'rgba(255, 71, 87, 0.4)',
      desc: '+35% Enemigos · Corredores/Caminantes priorizados · -20% Vida',
      enemyCountMult: 1.35,
      hpMult: 0.8,
      runnerChanceBonus: 0.25,
      walkerChanceBonus: 0.15,
      spawnIntervalMult: 0.85
    },
    {
      id: 'GOLD_RUSH',
      name: 'FIEBRE DEL ORO',
      shortName: 'ORO',
      color: '#f1c40f',
      bgColor: 'rgba(241, 196, 15, 0.12)',
      borderColor: 'rgba(241, 196, 15, 0.4)',
      desc: 'x2 Prob. Botín · x2 Cápsulas · Borde arena dorado',
      dropChanceMult: 2.0,
      supplyDropChanceMult: 2.0,
      arenaTintColor: 'rgba(241, 196, 15, 0.18)'
    },
    {
      id: 'ADRENALINE',
      name: 'SOBRECARGA CINÉTICA',
      shortName: 'ADRENALINA',
      color: '#a3e635',
      bgColor: 'rgba(163, 230, 53, 0.12)',
      borderColor: 'rgba(163, 230, 53, 0.4)',
      desc: '+20% Vel. Jugador/Zombis · -25% CD Dash',
      playerSpeedMult: 1.2,
      zombieSpeedMult: 1.2,
      dashCooldownMult: 0.75
    }
  ]
};