export const AudioSystem = (() => {
  let _ctx = null;
  let _muted = false;
  let _noiseBuffer = null;

  const WEAPON_PRESETS = {
  RIFLE: {
    oscType: 'sawtooth',
    baseFreq: 170,
    endFreq: 38,
    freqDuration: 0.085,
    gainStart: 0.18,
    gainDuration: 0.09,
    noise: {
      filterType: 'bandpass',
      freqStart: 1400,
      freqEnd: 800,
      freqDuration: 0.075,
      q: 1.1,
      gainStart: 0.16,
      gainDuration: 0.075
    }
  },
  SHOTGUN: {
    oscType: 'sawtooth',
    baseFreq: 90,
    endFreq: 28,
    freqDuration: 0.12,
    gainStart: 0.28,
    gainDuration: 0.14,
    noise: {
      filterType: 'lowpass',
      freqStart: 600,
      freqEnd: 80,
      freqDuration: 0.15,
      q: 0.8,
      gainStart: 0.35,
      gainDuration: 0.16
    }
  },
  RAILGUN: {
    oscType: 'square',
    baseFreq: 440,
    endFreq: 2200,
    freqDuration: 0.06,
    gainStart: 0.22,
    gainDuration: 0.08,
    noise: {
      filterType: 'highpass',
      freqStart: 2000,
      freqEnd: 4000,
      freqDuration: 0.07,
      q: 2.5,
      gainStart: 0.18,
      gainDuration: 0.08
    }
  }
};

  function _createNoiseBuffer() {
    if (!_ctx) return;
    const length = _ctx.sampleRate * 1.0;
    const buffer = _ctx.createBuffer(1, length, _ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    _noiseBuffer = buffer;
  }

  function unlock() {
    if (!_ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        _ctx = new AudioCtx();
        _createNoiseBuffer();
      }
    }
    if (_ctx && _ctx.state === 'suspended') {
      _ctx.resume().catch(() => {});
    }
  }

  function toggleMute() {
    _muted = !_muted;
    return _muted;
  }

  function isMuted() {
    return _muted;
  }

  function _canPlay() {
    return !_muted && _ctx && _ctx.state === 'running';
  }

  function playGunshot(weaponId = 'RIFLE', multiLevel = 0) {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;

    const w = WEAPON_PRESETS[weaponId] || WEAPON_PRESETS.RIFLE;

    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = w.oscType;
    osc.frequency.setValueAtTime(w.baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(w.endFreq, now + w.freqDuration);

    gain.gain.setValueAtTime(w.gainStart, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + w.gainDuration);

    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + w.gainDuration + 0.01);

    if (_noiseBuffer && w.noise) {
      const noise = _ctx.createBufferSource();
      noise.buffer = _noiseBuffer;
      const filter = _ctx.createBiquadFilter();
      filter.type = w.noise.filterType;
      filter.frequency.setValueAtTime(w.noise.freqStart, now);
      filter.frequency.exponentialRampToValueAtTime(w.noise.freqEnd, now + w.noise.freqDuration);
      filter.Q.setValueAtTime(w.noise.q, now);

      const nGain = _ctx.createGain();
      nGain.gain.setValueAtTime(w.noise.gainStart, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + w.noise.gainDuration);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(_ctx.destination);
      noise.start(now);
      noise.stop(now + w.noise.gainDuration);
    }

    if (multiLevel >= 1 && weaponId === 'RIFLE') {
      setTimeout(() => {
        if (!_canPlay()) return;
        const t = _ctx.currentTime;
        const osc2 = _ctx.createOscillator();
        const gain2 = _ctx.createGain();
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(180, t);
        osc2.frequency.exponentialRampToValueAtTime(40, t + 0.07);
        gain2.gain.setValueAtTime(0.1, t);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc2.connect(gain2);
        gain2.connect(_ctx.destination);
        osc2.start(t);
        osc2.stop(t + 0.085);
      }, 15);
    }
  }
  RIFLE: {
    oscType: 'sawtooth',
    baseFreq: 170,
    endFreq: 38,
    freqDuration: 0.085,
    gainStart: 0.18,
    gainDuration: 0.09,
    noise: {
      filterType: 'bandpass',
      freqStart: 1400,
      freqEnd: 800,
      freqDuration: 0.075,
      q: 1.1,
      gainStart: 0.16,
      gainDuration: 0.075
    }
  },
  SHOTGUN: {
    oscType: 'sawtooth',
    baseFreq: 90,
    endFreq: 28,
    freqDuration: 0.12,
    gainStart: 0.28,
    gainDuration: 0.14,
    noise: {
      filterType: 'lowpass',
      freqStart: 600,
      freqEnd: 80,
      freqDuration: 0.15,
      q: 0.8,
      gainStart: 0.35,
      gainDuration: 0.16
    }
  },
  RAILGUN: {
    oscType: 'square',
    baseFreq: 440,
    endFreq: 2200,
    freqDuration: 0.06,
    gainStart: 0.22,
    gainDuration: 0.08,
    noise: {
      filterType: 'highpass',
      freqStart: 2000,
      freqEnd: 4000,
      freqDuration: 0.07,
      q: 2.5,
      gainStart: 0.18,
      gainDuration: 0.08
    }
  }
};

  function playWeaponSwitch() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.035;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  function playZombieHit() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playCryoHit() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1250, now);
    osc.frequency.exponentialRampToValueAtTime(1850, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  function playZombieDeath(isTank = false) {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isTank ? 85 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(isTank ? 24 : 32, now + (isTank ? 0.28 : 0.16));
    gain.gain.setValueAtTime(isTank ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isTank ? 0.29 : 0.17));
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + (isTank ? 0.3 : 0.18));
  }

  function playExplosion() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.3);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.33);

    if (_noiseBuffer) {
      const noise = _ctx.createBufferSource();
      noise.buffer = _noiseBuffer;
      const filter = _ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(780, now);
      filter.frequency.exponentialRampToValueAtTime(85, now + 0.3);
      const nGain = _ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(_ctx.destination);
      noise.start(now);
      noise.stop(now + 0.32);
    }
  }

  function playReload(stage) {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'square';
    if (stage === 'start') {
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(320, now + 0.04);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(760, now + 0.045);
    }
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  function playDash() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function playPickup() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    [660, 990].forEach((freq, i) => {
      const t = now + i * 0.05;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  function playPlayerHit() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function playShopPurchase() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  function playWaveTransition(isClear = false) {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const notes = isClear ? [440, 554.37, 659.25, 880] : [329.63, 440, 659.25];
    notes.forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  function playGameOver() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const notes = [293.66, 261.63, 233.08, 146.83];
    notes.forEach((freq, i) => {
      const t = now + i * 0.2;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, t + 0.34);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  function playBossSpawn() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.5);
    osc.frequency.exponentialRampToValueAtTime(27.5, now + 1.2);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 1.6);

    const osc2 = _ctx.createOscillator();
    const gain2 = _ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(110, now + 0.1);
    osc2.frequency.exponentialRampToValueAtTime(70, now + 0.8);
    gain2.gain.setValueAtTime(0.15, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc2.connect(gain2);
    gain2.connect(_ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 1.1);

    if (_noiseBuffer) {
      const noise = _ctx.createBufferSource();
      noise.buffer = _noiseBuffer;
      const filter = _ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + 1.2);
      const nGain = _ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(_ctx.destination);
      noise.start(now);
      noise.stop(now + 1.4);
    }
  }

  function playBossCharge() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const osc = _ctx.createOscillator();
    const gain = _ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.3);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(_ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    if (_noiseBuffer) {
      const noise = _ctx.createBufferSource();
      noise.buffer = _noiseBuffer;
      const filter = _ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(200, now + 0.35);
      filter.Q.setValueAtTime(2, now);
      const nGain = _ctx.createGain();
      nGain.gain.setValueAtTime(0.15, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(_ctx.destination);
      noise.start(now);
      noise.stop(now + 0.4);
    }
  }

  function playBossDeath() {
    if (!_canPlay()) return;
    const now = _ctx.currentTime;
    const notes = [82.41, 61.74, 46.25, 34.65, 27.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.15;
      const osc = _ctx.createOscillator();
      const gain = _ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.85, t + 0.5);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(_ctx.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });

    if (_noiseBuffer) {
      const noise = _ctx.createBufferSource();
      noise.buffer = _noiseBuffer;
      const filter = _ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, now);
      filter.frequency.exponentialRampToValueAtTime(40, now + 1.5);
      const nGain = _ctx.createGain();
      nGain.gain.setValueAtTime(0.25, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(_ctx.destination);
      noise.start(now);
      noise.stop(now + 1.7);
    }
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    playGunshot,
    playZombieHit,
    playCryoHit,
    playZombieDeath,
    playExplosion,
    playReload,
    playDash,
    playPickup,
    playPlayerHit,
    playShopPurchase,
    playWaveTransition,
    playGameOver,
    playBossSpawn,
    playBossCharge,
    playBossDeath,
    playWeaponSwitch
  };
})();