import * as THREE from 'three';

/**
 * Spatialized Web Audio Engine anchored at Kop Mordelles (-63, 4.5, 0)
 * Keeps ONLY the real authorized RCK chant from the Roblox project ("Des bords de Vilaine").
 * Zero invented or synthetic replacement tracks.
 * Supports Play, Pause, Stop, Volume, Loop toggle, and optional real-time FFT beat analysis.
 */
export function createSpatialAudioEngine() {
  const TRACKS = [
    { name: 'Des bords de Vilaine', url: './assets/audio/des_bords_de_vilaine.mp3' },
  ];

  let ctx = null;
  let gainNode = null;
  let pannerNode = null;
  let analyser = null;
  let freqData = null;

  let currentTrackIdx = 0;
  let audioEl = null;
  let mediaSource = null;
  let isPlaying = false;
  let volume = 0.8;
  let loopEnabled = true;

  const kopOrigin = new THREE.Vector3(-63, 4.5, 0);
  const camFwd = new THREE.Vector3();
  const camUp = new THREE.Vector3();

  let smoothedEnergy = 0;
  let smoothedBeat = 0;
  let prevBass = 0;

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    pannerNode = ctx.createPanner();
    pannerNode.panningModel = 'HRTF';
    pannerNode.distanceModel = 'exponential';
    pannerNode.refDistance = 24;
    pannerNode.maxDistance = 300;
    pannerNode.rolloffFactor = 0.72;
    pannerNode.positionX.value = kopOrigin.x;
    pannerNode.positionY.value = kopOrigin.y;
    pannerNode.positionZ.value = kopOrigin.z;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    freqData = new Uint8Array(analyser.frequencyBinCount);

    audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.playsInline = true;
    audioEl.setAttribute('playsinline', '');
    audioEl.setAttribute('webkit-playsinline', '');
    audioEl.loop = loopEnabled;
    audioEl.src = TRACKS[currentTrackIdx].url;
    audioEl.addEventListener('ended', () => {
      if (!loopEnabled) isPlaying = false;
    });

    mediaSource = ctx.createMediaElementSource(audioEl);
    mediaSource.connect(analyser);
    analyser.connect(pannerNode);
    pannerNode.connect(gainNode);
    gainNode.connect(ctx.destination);
  }

  async function play(trackIdx = currentTrackIdx) {
    ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (trackIdx !== currentTrackIdx && TRACKS[trackIdx]) {
      currentTrackIdx = trackIdx;
      audioEl.src = TRACKS[currentTrackIdx].url;
    }
    audioEl.loop = loopEnabled;
    try {
      await audioEl.play();
      isPlaying = true;
    } catch (err) {
      console.warn('Audio play blocked until user gesture:', err);
    }
    return isPlaying;
  }

  function pause() {
    if (audioEl) audioEl.pause();
    isPlaying = false;
  }

  function stop() {
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    isPlaying = false;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (gainNode) gainNode.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
  }

  function setLoop(val) {
    loopEnabled = Boolean(val);
    if (audioEl) audioEl.loop = loopEnabled;
  }

  function updateAudio(camera, dt) {
    if (ctx && ctx.listener) {
      const p = camera.position;
      camera.getWorldDirection(camFwd);
      camUp.copy(camera.up).applyQuaternion(camera.quaternion);
      if (ctx.listener.positionX) {
        ctx.listener.positionX.setValueAtTime(p.x, ctx.currentTime);
        ctx.listener.positionY.setValueAtTime(p.y, ctx.currentTime);
        ctx.listener.positionZ.setValueAtTime(p.z, ctx.currentTime);
        ctx.listener.forwardX.setValueAtTime(camFwd.x, ctx.currentTime);
        ctx.listener.forwardY.setValueAtTime(camFwd.y, ctx.currentTime);
        ctx.listener.forwardZ.setValueAtTime(camFwd.z, ctx.currentTime);
        ctx.listener.upX.setValueAtTime(camUp.x, ctx.currentTime);
        ctx.listener.upY.setValueAtTime(camUp.y, ctx.currentTime);
        ctx.listener.upZ.setValueAtTime(camUp.z, ctx.currentTime);
      }
    }

    let rawBass = 0;
    let rawEnergy = 0;
    const bands = [0.08, 0.08, 0.08, 0.08];

    if (analyser && isPlaying) {
      analyser.getByteFrequencyData(freqData);
      let bSum = 0;
      for (let i = 0; i < 8; i++) bSum += freqData[i];
      rawBass = bSum / (8 * 255);

      let eSum = 0;
      for (let i = 0; i < 48; i++) eSum += freqData[i];
      rawEnergy = eSum / (48 * 255);

      for (let b = 0; b < 4; b++) {
        let s = 0;
        for (let k = b * 8; k < (b + 1) * 8; k++) s += freqData[k];
        bands[b] = Math.min(1, (s / (8 * 255)) * 1.45);
      }
    }

    const deltaBass = Math.max(0, rawBass - prevBass);
    prevBass = rawBass * 0.8 + prevBass * 0.2;

    const targetBeat = isPlaying ? Math.min(1, rawBass * 1.35 + deltaBass * 2.8) : 0;
    smoothedBeat += (targetBeat - smoothedBeat) * Math.min(1, dt * 14);
    smoothedEnergy += (rawEnergy - smoothedEnergy) * Math.min(1, dt * 8);

    return {
      isPlaying,
      beat: smoothedBeat,
      energy: smoothedEnergy,
      bands,
      trackName: TRACKS[currentTrackIdx].name,
    };
  }

  return {
    TRACKS,
    play,
    pause,
    stop,
    setVolume,
    setLoop,
    isPlaying: () => isPlaying,
    updateAudio,
  };
}
