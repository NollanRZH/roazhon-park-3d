/**
 * V2 Categorized SRFC Control Interface:
 * - 6 clean category tabs (Foule, Drapeaux, Chants, Fumigènes, Lumière, Stade)
 * - 7 Matchday Atmosphere Presets (Classique, Derby breton, Grande soirée européenne,
 *   Clapping collectif, Ultra intense, Stade calme, Personnalisée)
 * - 100% independent systems (audio never forces crowd animations!)
 */
export function initUI({ state, audio, cameras, sceneRig, stadium, crowds, flags, effects }) {
  const hud = document.getElementById('hud');
  const panel = document.getElementById('control-panel');
  const camLabel = document.getElementById('hud-cam-label');
  const statCrowd = document.getElementById('stat-crowd');
  const statFps = document.getElementById('stat-fps');
  const presetSelect = document.getElementById('preset-select');
  const btnPlay = document.getElementById('btn-audio-play');
  const btnStop = document.getElementById('btn-audio-stop');
  const btnCinematic = document.getElementById('btn-cinematic');
  const btnFps = document.getElementById('btn-fps');
  const fpsHint = document.getElementById('fps-hint');
  const mobileDpad = document.getElementById('mobile-dpad');
  const btnHideHud = document.getElementById('btn-hide-hud');
  const btnShowHud = document.getElementById('btn-show-hud');

  const beatBars = [
    document.getElementById('beat-bar-1'),
    document.getElementById('beat-bar-2'),
    document.getElementById('beat-bar-3'),
    document.getElementById('beat-bar-4'),
  ];

  if (sceneRig.isMobile) panel.classList.add('collapsed');

  document.getElementById('btn-toggle-panel').addEventListener('click', () => panel.classList.toggle('collapsed'));
  document.getElementById('btn-close-panel').addEventListener('click', () => panel.classList.add('collapsed'));

  // Category Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector(`.tab-pane[data-pane="${btn.dataset.tab}"]`)?.classList.add('active');
    });
  });

  const markCustom = () => {
    presetSelect.value = 'custom';
  };

  // Helper to sync ALL UI controls from state
  function syncAllControls() {
    // Kop animation buttons
    document.querySelectorAll('#kop-anim-grid .anim-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.anim === state.kop.animation);
    });
    document.getElementById('chk-kop-auto').checked = state.kop.autoMode;
    document.getElementById('sl-kop-density').value = Math.round(state.kop.density * 100);
    document.getElementById('val-kop-density').textContent = `${Math.round(state.kop.density * 100)}%`;
    document.getElementById('sl-kop-speed').value = Math.round(state.kop.speed * 100);
    document.getElementById('val-kop-speed').textContent = `${state.kop.speed.toFixed(1)}×`;
    document.getElementById('sl-kop-clap').value = Math.round(state.kop.clapFreq * 100);
    document.getElementById('val-kop-clap').textContent = `${state.kop.clapFreq.toFixed(1)}×`;
    document.getElementById('sl-kop-sync').value = Math.round(state.kop.sync * 100);
    document.getElementById('val-kop-sync').textContent = `${Math.round(state.kop.sync * 100)}%`;
    document.getElementById('sl-kop-part').value = Math.round(state.kop.participation * 100);
    document.getElementById('val-kop-part').textContent = `${Math.round(state.kop.participation * 100)}%`;
    document.getElementById('sl-kop-int').value = Math.round(state.kop.intensity * 100);
    document.getElementById('val-kop-int').textContent = `${state.kop.intensity.toFixed(1)}×`;

    // Visitor crowd
    document.getElementById('chk-vis-enabled').checked = state.visitor.enabled;
    document.getElementById('sel-vis-anim').value = state.visitor.animation;
    document.getElementById('sl-vis-density').value = Math.round(state.visitor.density * 100);
    document.getElementById('val-vis-density').textContent = `${Math.round(state.visitor.density * 100)}%`;

    // Flags
    document.getElementById('chk-flags-enabled').checked = state.flags.enabled;
    document.getElementById('sel-flag-anim').value = state.flags.animation;
    document.getElementById('sl-flag-size').value = Math.round(state.flags.size * 100);
    document.getElementById('val-flag-size').textContent = `${state.flags.size.toFixed(1)}×`;
    document.getElementById('sl-flag-speed').value = Math.round(state.flags.speed * 100);
    document.getElementById('val-flag-speed').textContent = `${state.flags.speed.toFixed(1)}×`;
    document.getElementById('sl-flag-amp').value = Math.round(state.flags.amplitude * 100);
    document.getElementById('val-flag-amp').textContent = `${state.flags.amplitude.toFixed(1)}×`;
    document.getElementById('sl-flag-wind').value = Math.round(state.flags.wind * 100);
    document.getElementById('val-flag-wind').textContent = `${Math.round(state.flags.wind * 100)}%`;

    // Smoke & VFX
    document.getElementById('chk-smoke-enabled').checked = state.smoke.enabled;
    document.getElementById('sel-smoke-zone').value = state.smoke.zone;
    document.getElementById('sel-smoke-color').value = state.smoke.color;
    document.getElementById('btn-torches').classList.toggle('active', state.torches);
    document.getElementById('btn-confetti').classList.toggle('active', state.confetti);

    // DMX Light Show
    document.getElementById('chk-dmx-enabled').checked = state.lightshow.enabled;
    document.getElementById('chk-dmx-fireworks').checked = state.lightshow.fireworks;
    document.getElementById('sel-dmx-seq').value = state.lightshow.sequence;
    document.getElementById('sel-dmx-color').value = state.lightshow.color;
    document.getElementById('chk-dmx-sync').checked = state.lightshow.audioSync;
    document.getElementById('chk-dmx-soft').checked = state.lightshow.reduceFlash;

    // Time buttons
    document.querySelectorAll('#time-selector .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.time === state.timeOfDay);
    });

    statCrowd.textContent = crowds.getTotalActive().toLocaleString('fr-FR');
  }

  // 7 MATCHDAY ATMOSPHERE PRESETS
  const PRESETS = {
    classic: () => {
      state.kop.autoMode = false; state.kop.animation = 'clap_overhead'; state.kop.density = 0.85; state.kop.sync = 1.0;
      state.visitor.enabled = true; state.visitor.animation = 'scarves'; state.visitor.density = 0.65;
      state.flags.enabled = true; state.flags.animation = 'figure8';
      state.smoke.enabled = false; state.torches = false; state.confetti = false;
      state.lightshow.enabled = false; state.lightshow.fireworks = false;
      state.timeOfDay = 'night';
    },
    derby: () => {
      state.kop.autoMode = false; state.kop.animation = 'jump_arms_linked'; state.kop.density = 1.0; state.kop.sync = 1.0; state.kop.intensity = 1.15;
      state.visitor.enabled = true; state.visitor.animation = 'jump_arms_linked'; state.visitor.density = 1.0;
      state.flags.enabled = true; state.flags.animation = 'energetic';
      state.smoke.enabled = true; state.smoke.zone = 'all'; state.smoke.color = 'red_white'; state.smoke.quantity = 0.8;
      state.torches = true; state.confetti = true;
      state.lightshow.enabled = false; state.lightshow.fireworks = false;
      state.timeOfDay = 'night';
    },
    europe: () => {
      state.kop.autoMode = true; state.kop.animation = 'scarves'; state.kop.density = 1.0; state.kop.sync = 1.0;
      state.visitor.enabled = true; state.visitor.animation = 'arms_up'; state.visitor.density = 0.85;
      state.flags.enabled = true; state.flags.animation = 'circle';
      state.smoke.enabled = true; state.smoke.zone = 'core'; state.smoke.color = 'red_white'; state.smoke.quantity = 0.6;
      state.torches = true; state.confetti = false;
      state.lightshow.enabled = true; state.lightshow.sequence = 'opening'; state.lightshow.fireworks = true;
      state.timeOfDay = 'night';
    },
    clapping: () => {
      state.kop.autoMode = false; state.kop.animation = 'clap_overhead'; state.kop.density = 0.95; state.kop.sync = 1.0; state.kop.clapFreq = 1.1;
      state.visitor.enabled = true; state.visitor.animation = 'idle';
      state.flags.enabled = false;
      state.smoke.enabled = false; state.torches = false; state.confetti = false;
      state.lightshow.enabled = false; state.lightshow.fireworks = false;
      state.timeOfDay = 'night';
    },
    ultra: () => {
      state.kop.autoMode = false; state.kop.animation = 'jump_arms_linked'; state.kop.density = 1.0; state.kop.sync = 1.0; state.kop.intensity = 1.3;
      state.visitor.enabled = true; state.visitor.animation = 'jump'; state.visitor.density = 1.0;
      state.flags.enabled = true; state.flags.animation = 'energetic';
      state.smoke.enabled = true; state.smoke.zone = 'all'; state.smoke.color = 'red'; state.smoke.quantity = 0.9;
      state.torches = true; state.confetti = true;
      state.lightshow.enabled = true; state.lightshow.sequence = 'finale'; state.lightshow.fireworks = true;
      state.timeOfDay = 'night';
    },
    calm: () => {
      state.kop.autoMode = false; state.kop.animation = 'idle'; state.kop.density = 0.55;
      state.visitor.enabled = true; state.visitor.animation = 'idle'; state.visitor.density = 0.4;
      state.flags.enabled = true; state.flags.animation = 'rest';
      state.smoke.enabled = false; state.torches = false; state.confetti = false;
      state.lightshow.enabled = false; state.lightshow.fireworks = false;
      state.timeOfDay = 'day';
    },
  };

  function applyPreset(key) {
    if (!PRESETS[key]) return;
    PRESETS[key]();
    crowds.kopCrowd.setDensity(state.kop.density);
    crowds.visitorCrowd.setEnabled(state.visitor.enabled);
    crowds.visitorCrowd.setDensity(state.visitor.density);
    sceneRig.setTimeOfDay(state.timeOfDay);
    stadium.setFloodOpticsGlow(state.timeOfDay !== 'day');
    syncAllControls();
  }

  presetSelect.addEventListener('change', () => applyPreset(presetSelect.value));

  // TAB 1: KOP & VISITOR CROWD
  document.querySelectorAll('#kop-anim-grid .anim-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.kop.autoMode = false;
      state.kop.animation = btn.dataset.anim;
      markCustom();
      syncAllControls();
    });
  });

  document.getElementById('chk-kop-auto').addEventListener('change', (e) => {
    state.kop.autoMode = e.target.checked;
    markCustom();
  });

  const bindSlider = (id, valId, fmt, onChange) => {
    const el = document.getElementById(id);
    const lbl = document.getElementById(valId);
    el.addEventListener('input', () => {
      const v = Number(el.value);
      lbl.textContent = fmt(v);
      onChange(v);
      markCustom();
    });
  };

  bindSlider('sl-kop-density', 'val-kop-density', (v) => `${v}%`, (v) => {
    state.kop.density = v / 100;
    crowds.kopCrowd.setDensity(state.kop.density);
    statCrowd.textContent = crowds.getTotalActive().toLocaleString('fr-FR');
  });
  bindSlider('sl-kop-speed', 'val-kop-speed', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.kop.speed = v / 100));
  bindSlider('sl-kop-clap', 'val-kop-clap', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.kop.clapFreq = v / 100));
  bindSlider('sl-kop-sync', 'val-kop-sync', (v) => `${v}%`, (v) => (state.kop.sync = v / 100));
  bindSlider('sl-kop-part', 'val-kop-part', (v) => `${v}%`, (v) => (state.kop.participation = v / 100));
  bindSlider('sl-kop-int', 'val-kop-int', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.kop.intensity = v / 100));

  document.getElementById('chk-vis-enabled').addEventListener('change', (e) => {
    state.visitor.enabled = e.target.checked;
    crowds.visitorCrowd.setEnabled(state.visitor.enabled);
    statCrowd.textContent = crowds.getTotalActive().toLocaleString('fr-FR');
    markCustom();
  });
  document.getElementById('sel-vis-anim').addEventListener('change', (e) => {
    state.visitor.animation = e.target.value;
    markCustom();
  });
  bindSlider('sl-vis-density', 'val-vis-density', (v) => `${v}%`, (v) => {
    state.visitor.density = v / 100;
    crowds.visitorCrowd.setDensity(state.visitor.density);
    statCrowd.textContent = crowds.getTotalActive().toLocaleString('fr-FR');
  });

  // TAB 2: INTERACTIVE FLAG-BEARER PLACEMENT & PHYSICS
  const placedListEl = document.getElementById('placed-flags-list');
  const placedCountEl = document.getElementById('val-placed-count');
  const btnPlaceMode = document.getElementById('btn-place-flag-mode');
  const placeHintEl = document.getElementById('place-flag-hint');
  const selNewMotif = document.getElementById('sel-new-flag-motif');
  const selNewSize = document.getElementById('sel-new-flag-size');
  let placeFlagMode = false;

  function setPlaceMode(on) {
    placeFlagMode = on;
    btnPlaceMode.textContent = on ? '✕ Annuler le placement' : '📍 Cliquer dans la Mordelles pour placer';
    placeHintEl.classList.toggle('hidden', !on);
    sceneRig.renderer.domElement.style.cursor = on ? 'crosshair' : '';
  }

  function renderPlacedFlagsList() {
    const list = flags.getFlagList();
    placedCountEl.textContent = String(list.length);
    placedListEl.innerHTML = '';
    if (list.length === 0) {
      placedListEl.innerHTML = '<p class="hint-note" style="margin:0;">Aucun porteur placé. Utilise le bouton ci-dessus pour placer un drapeau dans le Kop !</p>';
      return;
    }
    list.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'flag-card';
      card.innerHTML = `
        <div class="flag-card-head">
          <span>#${idx + 1} • ${item.motifName}</span>
          <button class="flag-del-btn" data-del="${item.id}">Suppr.</button>
        </div>
        <div class="two-col">
          <select class="styled-select" data-motif-id="${item.id}" style="padding:4px 6px;font-size:0.7rem;">
            <option value="35ans" ${item.motif === '35ans' ? 'selected' : ''}>🏆 35 Ans RCK</option>
            <option value="blason" ${item.motif === 'blason' ? 'selected' : ''}>🛡️ Emblème RCK</option>
          </select>
          <select class="styled-select" data-size-id="${item.id}" style="padding:4px 6px;font-size:0.7rem;">
            <option value="large" ${item.sizeKey === 'large' ? 'selected' : ''}>Grand</option>
            <option value="giant" ${item.sizeKey === 'giant' ? 'selected' : ''}>Très Grand</option>
            <option value="xxl" ${item.sizeKey === 'xxl' ? 'selected' : ''}>XXL Kop</option>
            <option value="mega" ${item.sizeKey === 'mega' ? 'selected' : ''}>MÉGA Géant</option>
          </select>
        </div>
        <div class="flag-mini-sliders">
          <label>Rangée <b>${item.row}</b><input type="range" min="1" max="16" value="${item.row}" data-row-id="${item.id}" /></label>
          <label>Position Z <b>${item.z}m</b><input type="range" min="-30" max="30" step="0.5" value="${item.z}" data-z-id="${item.id}" /></label>
        </div>
      `;
      placedListEl.appendChild(card);
    });

    placedListEl.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', () => {
        flags.removeFlagBearer(Number(b.dataset.del));
        renderPlacedFlagsList();
      });
    });
    placedListEl.querySelectorAll('[data-motif-id]').forEach((s) => {
      s.addEventListener('change', () => {
        flags.updateFlagBearer(Number(s.dataset.motifId), { motif: s.value });
        renderPlacedFlagsList();
      });
    });
    placedListEl.querySelectorAll('[data-size-id]').forEach((s) => {
      s.addEventListener('change', () => {
        flags.updateFlagBearer(Number(s.dataset.sizeId), { sizeKey: s.value });
      });
    });
    placedListEl.querySelectorAll('[data-row-id]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const val = Number(inp.value);
        inp.previousElementSibling.textContent = String(val);
        flags.updateFlagBearer(Number(inp.dataset.rowId), { row: val });
      });
    });
    placedListEl.querySelectorAll('[data-z-id]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const val = Number(inp.value);
        inp.previousElementSibling.textContent = `${val}m`;
        flags.updateFlagBearer(Number(inp.dataset.zId), { z: val });
      });
    });
  }

  btnPlaceMode.addEventListener('click', () => setPlaceMode(!placeFlagMode));

  document.getElementById('btn-add-flag-quick').addEventListener('click', () => {
    const count = flags.getFlagList().length;
    const zOff = (count % 2 === 0 ? -1 : 1) * (3 + (count % 5) * 3.5);
    const row = 3 + (count % 8);
    flags.addFlagBearer({ row, z: zOff, motif: selNewMotif.value, sizeKey: selNewSize.value });
    state.flags.enabled = true;
    document.getElementById('chk-flags-enabled').checked = true;
    renderPlacedFlagsList();
  });

  document.getElementById('btn-clear-flags').addEventListener('click', () => {
    flags.clearAllFlags();
    renderPlacedFlagsList();
  });

  // 3D Click-to-Place directly onto Mordelles Basse!
  sceneRig.renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!placeFlagMode || e.button !== 0) return;
    const rect = sceneRig.renderer.domElement.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const picked = flags.pickStandPositionFromPointer(ndcX, ndcY, sceneRig.camera);
    if (picked) {
      flags.addFlagBearer({
        row: picked.row,
        z: picked.z,
        motif: selNewMotif.value,
        sizeKey: selNewSize.value,
      });
      state.flags.enabled = true;
      document.getElementById('chk-flags-enabled').checked = true;
      renderPlacedFlagsList();
      setPlaceMode(false);
    }
  });

  document.getElementById('chk-flags-enabled').addEventListener('change', (e) => {
    state.flags.enabled = e.target.checked;
    markCustom();
  });
  document.getElementById('sel-flag-anim').addEventListener('change', (e) => {
    state.flags.animation = e.target.value;
    markCustom();
  });
  bindSlider('sl-flag-size', 'val-flag-size', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.flags.size = v / 100));
  bindSlider('sl-flag-speed', 'val-flag-speed', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.flags.speed = v / 100));
  bindSlider('sl-flag-amp', 'val-flag-amp', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.flags.amplitude = v / 100));
  bindSlider('sl-flag-wind', 'val-flag-wind', (v) => `${v}%`, (v) => (state.flags.wind = v / 100));
  renderPlacedFlagsList();

  // TAB 3: AUDIO (REAL RCK CHANT ONLY, INDEPENDENT OF ANIMATIONS!)
  btnPlay.addEventListener('click', async () => {
    if (audio.isPlaying()) {
      audio.pause();
      btnPlay.textContent = '▶ Lecture';
    } else {
      const ok = await audio.play(0);
      btnPlay.textContent = ok ? '⏸ Pause' : '▶ Lecture';
    }
  });
  btnStop.addEventListener('click', () => {
    audio.stop();
    btnPlay.textContent = '▶ Lecture';
  });
  document.getElementById('chk-audio-loop').addEventListener('change', (e) => audio.setLoop(e.target.checked));
  bindSlider('slider-volume', 'val-volume', (v) => `${v}%`, (v) => audio.setVolume(v / 100));

  // TAB 4: SMOKE, TIFO, TORCHES & CONFETTI
  document.getElementById('chk-smoke-enabled').addEventListener('change', (e) => {
    state.smoke.enabled = e.target.checked;
    markCustom();
  });
  document.getElementById('sel-smoke-zone').addEventListener('change', (e) => { state.smoke.zone = e.target.value; markCustom(); });
  document.getElementById('sel-smoke-color').addEventListener('change', (e) => { state.smoke.color = e.target.value; markCustom(); });
  bindSlider('sl-smoke-qty', 'val-smoke-qty', (v) => `${v}%`, (v) => (state.smoke.quantity = v / 100));
  bindSlider('sl-smoke-dens', 'val-smoke-dens', (v) => `${v}%`, (v) => (state.smoke.density = v / 100));
  bindSlider('sl-smoke-int', 'val-smoke-int', (v) => `${v}%`, (v) => (state.smoke.intensity = v / 100));
  bindSlider('sl-smoke-dur', 'val-smoke-dur', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.smoke.duration = v / 100));
  bindSlider('sl-smoke-wind', 'val-smoke-wind', (v) => `${v}°`, (v) => (state.smoke.windDir = v));

  document.getElementById('btn-torches').addEventListener('click', () => { state.torches = !state.torches; markCustom(); syncAllControls(); });
  document.getElementById('btn-confetti').addEventListener('click', () => { state.confetti = !state.confetti; markCustom(); syncAllControls(); });

  // TAB 5: DMX LIGHT SHOW & FIREWORKS
  document.getElementById('chk-dmx-enabled').addEventListener('change', (e) => { state.lightshow.enabled = e.target.checked; markCustom(); });
  document.getElementById('chk-dmx-fireworks').addEventListener('change', (e) => { state.lightshow.fireworks = e.target.checked; markCustom(); });
  document.getElementById('sel-dmx-seq').addEventListener('change', (e) => { state.lightshow.sequence = e.target.value; markCustom(); });
  document.getElementById('sel-dmx-color').addEventListener('change', (e) => { state.lightshow.color = e.target.value; markCustom(); });
  bindSlider('sl-dmx-speed', 'val-dmx-speed', (v) => `${(v / 100).toFixed(1)}×`, (v) => (state.lightshow.speed = v / 100));
  bindSlider('sl-dmx-int', 'val-dmx-int', (v) => `${v}%`, (v) => (state.lightshow.intensity = v / 100));
  document.getElementById('chk-dmx-sync').addEventListener('change', (e) => (state.lightshow.audioSync = e.target.checked));
  document.getElementById('chk-dmx-soft').addEventListener('change', (e) => (state.lightshow.reduceFlash = e.target.checked));

  // TAB 6: STADIUM, QUALITY & GLOBAL RESET
  document.querySelectorAll('#time-selector .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.timeOfDay = btn.dataset.time;
      sceneRig.setTimeOfDay(state.timeOfDay);
      stadium.setFloodOpticsGlow(state.timeOfDay !== 'day');
      markCustom();
      syncAllControls();
    });
  });

  document.querySelectorAll('#quality-selector .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#quality-selector .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      sceneRig.setQuality(btn.dataset.quality);
      if (btn.dataset.quality === 'mobile') {
        effects.setReduceVfx(true);
        document.getElementById('chk-reduce-vfx').checked = true;
      }
    });
  });
  document.getElementById('chk-reduce-vfx').addEventListener('change', (e) => effects.setReduceVfx(e.target.checked));
  document.getElementById('btn-reset-all').addEventListener('click', () => {
    presetSelect.value = 'classic';
    applyPreset('classic');
    audio.stop();
    btnPlay.textContent = '▶ Lecture';
  });

  // CAMERAS, FPS, CINEMATIC & HIDE HUD
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const label = cameras.goToPreset(btn.dataset.cam);
      if (label) camLabel.textContent = label;
      btnCinematic.classList.remove('active');
      btnFps.classList.remove('active');
      fpsHint.classList.add('hidden');
      mobileDpad.classList.add('hidden');
    });
  });

  btnCinematic.addEventListener('click', () => {
    const next = !cameras.isCinematic();
    cameras.setCinematicMode(next);
    btnCinematic.classList.toggle('active', next);
    btnFps.classList.remove('active');
    fpsHint.classList.add('hidden');
    mobileDpad.classList.add('hidden');
    camLabel.textContent = next ? 'Mode Cinématique | Roazhon Park' : cameras.PRESETS[cameras.getActivePreset()].label;
  });

  btnFps.addEventListener('click', () => {
    const next = !cameras.isFps();
    cameras.setFpsMode(next);
    btnFps.classList.toggle('active', next);
    btnCinematic.classList.remove('active');
    fpsHint.classList.toggle('hidden', !next);
    if (sceneRig.isMobile) mobileDpad.classList.toggle('hidden', !next);
    camLabel.textContent = next ? 'Déplacement Libre 1ère Personne' : cameras.PRESETS[cameras.getActivePreset()].label;
  });

  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); cameras.setMobileDir(dir, true); });
    btn.addEventListener('pointerup', () => cameras.setMobileDir(dir, false));
    btn.addEventListener('pointerleave', () => cameras.setMobileDir(dir, false));
  });

  const toggleHud = (hide) => {
    hud.classList.toggle('hidden-hud', hide);
    btnShowHud.classList.toggle('hidden', !hide);
  };
  btnHideHud.addEventListener('click', () => {
    toggleHud(true);
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });
  btnShowHud.addEventListener('click', () => {
    toggleHud(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'h') toggleHud(!hud.classList.contains('hidden-hud'));
    if (e.key === 'Escape' && cameras.isFps()) {
      cameras.setFpsMode(false);
      btnFps.classList.remove('active');
      fpsHint.classList.add('hidden');
      mobileDpad.classList.add('hidden');
    }
  });

  syncAllControls();

  return {
    syncAllControls,
    updateHud(fps, bands) {
      statFps.textContent = Math.round(fps);
      for (let i = 0; i < 4; i++) {
        if (beatBars[i]) beatBars[i].style.height = `${Math.max(4, Math.round(bands[i] * 16))}px`;
      }
    },
  };
}
