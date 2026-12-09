import {
  SHOP_STAT_UPGRADES,
  SHOP_PERK_UPGRADES,
  SHOP_COST_SCALING,
  WEAPONS,
  WEAPON_LIST
} from './config.js';

import { AudioSystem } from './audio.js';

export class ShopSystem {
  constructor() {
    this.statUpgrades = SHOP_STAT_UPGRADES.map(u => ({ ...u }));
    this.perkUpgrades = SHOP_PERK_UPGRADES.map(u => ({ ...u }));
  }

  reset() {
    this.statUpgrades.forEach((u) => {
      u.level = 0;
    });
    this.perkUpgrades.forEach((u) => {
      u.level = 0;
    });
  }

  getCost(upgrade) {
    if (Array.isArray(upgrade.levelCosts)) {
      return upgrade.levelCosts[Math.min(upgrade.level, upgrade.levelCosts.length - 1)];
    }
    return Math.round(upgrade.baseCost * Math.pow(SHOP_COST_SCALING, upgrade.level));
  }

  purchase(upgradeId, engine) {
    const upg =
      this.statUpgrades.find((u) => u.id === upgradeId) ||
      this.perkUpgrades.find((u) => u.id === upgradeId);
    if (!upg) return false;
    if (upg.maxLevel && upg.level >= upg.maxLevel) return false;

    const cost = this.getCost(upg);
    if (engine.coins < cost) return false;

    engine.coins -= cost;
    upg.level += 1;
    upg.apply(engine.player);
    engine.sound.playShopPurchase();
    this.render(engine);
    engine.updateHUD();
    return true;
  }

  _renderUpgradeList(containerEl, list, engine, isPerk) {
    containerEl.innerHTML = '';
    list.forEach((u) => {
      const isMaxed = Boolean(u.maxLevel && u.level >= u.maxLevel);
      const cost = this.getCost(u);
      const canAfford = !isMaxed && engine.coins >= cost;
      const lvlBadge = u.maxLevel ? `NV. ${u.level}/${u.maxLevel}` : `NV. ${u.level}`;

      const card = document.createElement('div');
      card.className = isPerk ? 'upgrade-card perk-card' : 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <div class="upgrade-icon-name">
              <span>${u.icon}</span>
              <span>${u.name}</span>
            </div>
            <span class="upgrade-lvl">${lvlBadge}</span>
          </div>
          <p class="upgrade-desc">${u.desc}</p>
        </div>
        <button type="button" class="buy-btn" ${canAfford ? '' : 'disabled'}>
          ${
            isMaxed
              ? '<span>✓ NIVEL MÁXIMO</span>'
              : `<span>🪙</span><span>MEJORAR · ${cost}</span>`
          }
        </button>
      `;

      const btn = card.querySelector('.buy-btn');
      btn.addEventListener('click', () => {
        this.purchase(u.id, engine);
      });

      containerEl.appendChild(card);
    });
  }

  _renderArsenal(engine) {
    const container = document.getElementById('shop-arsenal-grid');
    if (!container) return;
    container.innerHTML = '';

    WEAPON_LIST.forEach(id => {
      const w = WEAPONS[id];
      const unlocked = engine.player.unlockedWeapons.includes(id);
      const equipped = engine.player.currentWeaponId === id;

      const card = document.createElement('div');
      card.className = 'upgrade-card weapon-card' + (equipped ? ' equipped' : '');

      let btnHtml = '';
      if (!unlocked) {
        const canAfford = engine.coins >= w.unlockCost;
        btnHtml = `
          <button type="button" class="buy-btn" ${canAfford ? '' : 'disabled'} data-weapon="${id}" data-action="unlock">
            <span>🪙</span><span>DESBLOQUEAR · ${w.unlockCost}</span>
          </button>
        `;
      } else if (!equipped) {
        btnHtml = `
          <button type="button" class="buy-btn" data-weapon="${id}" data-action="equip">
            <span>✦</span><span>EQUIPAR</span>
          </button>
        `;
      } else {
        btnHtml = `
          <button type="button" class="buy-btn" disabled>
            <span>✓</span><span>EQUIPADA</span>
          </button>
        `;
      }

      card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <div class="upgrade-icon-name">
              <span>${w.icon}</span>
              <span>${w.name}</span>
            </div>
            <span class="upgrade-lvl" style="background: ${w.bgColor}; color: ${w.color}; border-color: ${w.borderColor};">${w.shortName}</span>
          </div>
          <p class="upgrade-desc">${w.description}</p>
          <div class="weapon-stats" style="font-family: var(--font-mono); font-size: 10px; color: var(--text-secondary); margin-top: 6px; display: flex; gap: 12px; justify-content: center;">
            <span>DMG: ${Math.round(100 * w.baseDamage)}%</span>
            <span>SPD: ${Math.round(100 / w.baseFireInterval)}%</span>
            <span>REC: ${Math.round(100 / w.baseReloadDuration)}%</span>
            <span>AMMO: ${Math.round(100 * w.baseMaxAmmo)}%</span>
          </div>
        </div>
        ${btnHtml}
      `;

      const btn = card.querySelector('.buy-btn');
      if (btn) {
        btn.addEventListener('click', () => {
          const weaponId = btn.dataset.weapon;
          const action = btn.dataset.action;
          if (action === 'unlock') {
            const cost = WEAPONS[weaponId].unlockCost;
            if (engine.coins >= cost) {
              engine.coins -= cost;
              engine.player.unlockWeapon(weaponId);
              engine.sound.playShopPurchase();
              this.render(engine);
              engine.updateHUD();
            }
          } else if (action === 'equip') {
            if (engine.player.switchWeapon(weaponId, engine.sound)) {
              engine.sound.playWeaponSwitch();
              this.render(engine);
              engine.updateHUD();
            }
          }
        });
      }

      container.appendChild(card);
    });
  }

  render(engine) {
    const coinsEl = document.getElementById('shop-coins-display');
    const subtitleEl = document.getElementById('shop-wave-subtitle');
    const statsEl = document.getElementById('shop-stats-strip');
    const statsGridEl = document.getElementById('shop-stats-grid');
    const perksGridEl = document.getElementById('shop-perks-grid');

    coinsEl.textContent = engine.coins;
    subtitleEl.textContent = `Oleada ${engine.wave} completada. Prepárate para la Oleada ${engine.wave + 1}.`;

    const p = engine.player;
    const rps = (1 / p.fireInterval).toFixed(1);
    statsEl.innerHTML = `
      <span>HP: <strong>${p.hp}/${p.maxHp}</strong></span>
      <span>DAÑO: <strong>${p.bulletDamage}</strong></span>
      <span>PROY./DISP.: <strong>${p.getProjectileCount()}</strong></span>
      <span>CADENCIA: <strong>${rps}/s</strong></span>
      <span>RECARGA: <strong>${p.reloadDuration.toFixed(2)}s</strong></span>
      <span>CARGADOR: <strong>${p.maxAmmo}</strong></span>
      <span>VELOCIDAD: <strong>${p.moveSpeed}</strong></span>
    `;

    this._renderArsenal(engine);
    this._renderUpgradeList(statsGridEl, this.statUpgrades, engine, false);
    this._renderUpgradeList(perksGridEl, this.perkUpgrades, engine, true);
  }
}