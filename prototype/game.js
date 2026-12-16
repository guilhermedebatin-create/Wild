window.WildApp = window.WildApp || {};

(function () {
  const canvas = document.getElementById('glCanvas');
  const gfx = window.WildApp.Gfx.initWebGL(canvas);
  if (!gfx) return;

  const { gl, loc } = gfx;
  const M = window.WildApp.Gfx.Math3D;
  const Audio = window.WildApp.Audio;
  const tex = window.WildApp.Textures.createTextures(gl);
  const meshes = window.WildApp.World.createWorld(gl);

  const ROBOT_POS = { x: 8.35, y: 1.31, z: -3.35 };
  const CAMPFIRE_POS = { x: 6.10, y: 1.31, z: 0.35 };
  const BUCKET_POS = { x: 2.35, y: 0.76, z: 0.55 };
  const LEVER_POS = { x: -6.95, y: 0.86, z: -6.25 };
  const GOLEM_POS = { x: -9.6, y: 0.14, z: -7.8 };
  const TROPHY_POS = { x: 9.45, y: 1.31, z: 3.35 };
  const BOAT_POS = { x: 0.12, y: 0.08, z: 5.35 };
  const CARTOGRAPHER_POS = { x: 5.25, y: 1.31, z: 1.75 };
  const RUIN_CLUE_POS = { x: -14.3, y: 1.15, z: 10.4 };
  const BELL_CHIME_POS = { x: -9.5, y: 0.85, z: -4.75 };
  const WATERFALL_POS = { x: -2.2, y: 0.08, z: -9.15 };
  const SHIPYARD_POS = { x: 6.15, y: 1.31, z: -3.25 };
  const SHIPYARD_YAW = 1.24;
  const ENTRANCE_POS = { x: 11.75, y: 1.31, z: 0.25 };
  const BOAT_DOCK_SIDE = { x: 1.42, y: 0.54, z: 5.35 };
  const CANYON_SOUTH_PASSAGE = { x: -4.2, z: 8.65 };
  const SANCTUARY_RETURN_PASSAGE = { x: 11.4, z: 13.8 };
  const WOOD_PLANKS_NEEDED = 4;

  function initGameAudio() {
    Audio.initAudio(() => getTimePhase(), () => game.biome);
  }

  const BOF_SPAM_SEC = 0.34;
  const BOF_SWEET_MIN = 0.58;
  const BOF_SWEET_MAX = 1.24;
  const BOF_BAR_MAX = 1.85;
  const BOF_GRACE_SEC = 2.60;
  const BOF_DECAY_RATE = 0.20;
  const SAVE_KEY = 'wild_waters_save_v1';
  const NORMAL_ZONE = { minX: -11.2, maxX: -0.55, minZ: -4.2, maxZ: 8.2 };
  const LEGEND_ZONES = {
    ruins_abyss: { name: 'Abismo das Ruínas (Oeste)', minX: -15.6, maxX: -11.6, minZ: -4.0, maxZ: 5.5 },
    golem_pool:  { name: 'Santuário Noroeste (Golem)', minX: -11.4, maxX: -6.4, minZ: -8.8, maxZ: -5.2 }
  };

  const RODS = [
    { id:'bamboo', name:'Vara de Bambu', short:'Bambu', price:0, owned:true, maxDist:8.0, tensionMult:1.0, reelMult:1.0, tol:0.14, tint:[0.92,0.76,0.42], desc:'Leve para começar na margem do píer.' },
    { id:'filgaia', name:'Vara Flexível Filgaia', short:'Filgaia', price:240, owned:false, maxDist:11.0, tensionMult:0.85, reelMult:1.15, tol:0.15, tint:[0.45,0.78,0.95], desc:'Mais alcance pelo canal central e controle suave.' },
    { id:'steam', name:'Vara Reforçada a Vapor', short:'Vapor', price:650, owned:false, maxDist:15.5, tensionMult:0.72, reelMult:1.30, tol:0.16, tint:[0.95,0.45,0.25], desc:'Alcança as águas fundas e a borda das ruínas.' },
    { id:'rune', name:'Vara Ancestral das Runas', short:'Runas', price:1650, owned:false, maxDist:21.0, tensionMult:0.58, reelMult:1.45, tol:0.18, tint:[0.22,0.98,0.92], desc:'Relíquia de Filgaia. Alcança todo o lago e os lendários.' }
  ];

  const LURES = [
    {
      id: 'popper', name: 'Popper Flutuante', short: 'Popper', icon: '🔴', zone: 'Superfície',
      price: 0, owned: true, minY: -0.42, maxY: 0.02,
      bonusStyles: ['TWITCHING', 'PULO_DUPLO'], techBonus: 0.18, attractMult: 1.08,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0,
      tint: [1.0, 0.42, 0.35], sonarColor: '#fb7185', zoneBand: [10, 26],
      desc: 'Boia na superfície e espirra forte ao dar Twitch (A↔D) ou Pulo (W).'
    },
    {
      id: 'minnow', name: 'Minnow Meia-Água', short: 'Minnow', icon: '🔵', zone: 'Meia-Água',
      price: 0, owned: true, minY: -0.98, maxY: 0.02,
      bonusStyles: ['ONDA_TRIPLA', 'TWITCHING'], techBonus: 0.18, attractMult: 1.05,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0,
      tint: [0.42, 0.92, 1.0], sonarColor: '#38bdf8', zoneBand: [36, 25],
      desc: 'Mergulha em arco na meia-água ao recolher (ideal p/ Onda Tripla A→S→D e Twitch).'
    },
    {
      id: 'jigger', name: 'Jigger de Fundo', short: 'Jigger', icon: '🟠', zone: 'Fundo',
      price: 320, owned: false, minY: -1.25, maxY: 0.02,
      bonusStyles: ['QUEDA_FUNDO', 'ONDA_TRIPLA'], techBonus: 0.20, attractMult: 1.12,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0.08,
      tint: [1.0, 0.68, 0.25], sonarColor: '#fb923c', zoneBand: [61, 25],
      desc: 'Afunda rápido até o leito e dá saltos no fundo levantando poeira p/ Bagre e Pirarucu.'
    },
    {
      id: 'rune', name: 'Colher Rúnica Ancestral', short: 'Rúnica', icon: '✨', zone: 'Todas',
      price: 950, owned: false, minY: -1.25, maxY: 0.02,
      bonusStyles: ['TWITCHING', 'ONDA_TRIPLA', 'PULO_DUPLO', 'QUEDA_FUNDO'], techBonus: 0.22, attractMult: 1.25,
      sweetMin: 0.34, sweetMax: 0.86, graceBonus: 0.28,
      tint: [0.25, 1.0, 0.92], sonarColor: '#fde047', zoneBand: [10, 76],
      desc: 'Relíquia luminosa de Filgaia: amplia a zona verde de ritmo e facilita TECH 4 em qualquer profundidade.'
    },
    {
      id: 'silk_veil', name: 'Isca Sutil de Seda', short: 'Seda', icon: '🪶', zone: 'Meia-Água / Fundo',
      price: 460, owned: false, minY: -1.18, maxY: -0.06,
      bonusStyles: ['ONDA_TRIPLA', 'QUEDA_FUNDO'], techBonus: 0.19, attractMult: 1.12,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0.08,
      tint: [0.92, 0.90, 1.0], sonarColor: '#e2e8f0', zoneBand: [36, 50],
      behaviorTrait: {
        kind: 'CALM_CAUTIOUS',
        badge: '🪶 Acalma Cautelosos',
        css: 'lure-trait-calm',
        targetProfiles: ['CAUTIOUS', 'APEX'],
        targetSpecies: ['raia_veu_cinzento', 'coroa_de_ambar', 'carp', 'bronze_nautilus', 'sand_trout'],
        signatureSpecies: ['raia_veu_cinzento', 'coroa_de_ambar']
      },
      desc: 'Fitas de seda translúcida que reduzem a desconfiança e evitam fugas súbitas de espécies cautelosas (Raia do Véu Cinzento, Coroa de Âmbar).'
    },
    {
      id: 'bright_rapids', name: 'Isca Correnteza Brilhante', short: 'Correnteza', icon: '💎', zone: 'Superfície / Meia-Água',
      price: 540, owned: false, minY: -0.82, maxY: 0.02,
      bonusStyles: ['TWITCHING', 'PULO_DUPLO'], techBonus: 0.20, attractMult: 1.16,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0.04,
      tint: [0.42, 0.96, 1.0], sonarColor: '#67e8f9', zoneBand: [10, 51],
      behaviorTrait: {
        kind: 'TRIGGER_PREDATOR',
        badge: '💎 Ataque Rápido',
        css: 'lure-trait-predator',
        targetProfiles: ['AGGRESSIVE', 'NIBBLER'],
        targetSpecies: ['riscafio', 'lucio_vidralume', 'trout', 'dorado', 'bass', 'lambari'],
        signatureSpecies: ['riscafio', 'lucio_vidralume']
      },
      desc: 'Lâmina prismática giratória que provoca aproximação veloz e ataques mais rápidos em predadores ágeis (Riscafio, Lúcio de Vidralume).'
    },
    {
      id: 'bronze_bell', name: 'Isca Sino de Bronze', short: 'Sino Bronze', icon: '🔔', zone: 'Fundo / Abismo',
      price: 720, owned: false, minY: -1.25, maxY: -0.14,
      bonusStyles: ['QUEDA_FUNDO', 'ONDA_TRIPLA'], techBonus: 0.21, attractMult: 1.20,
      sweetMin: 0.42, sweetMax: 0.78, graceBonus: 0.12,
      tint: [0.95, 0.72, 0.30], sonarColor: '#d97706', zoneBand: [56, 30],
      behaviorTrait: {
        kind: 'DEEP_VIBRATION',
        badge: '🔔 Vibração Abissal',
        css: 'lure-trait-deep',
        targetProfiles: ['CAUTIOUS', 'APEX'],
        targetSpecies: ['cascudo_campanario', 'soberano_sino_afogado', 'catfish', 'pirarucu', 'bronze_nautilus', 'abyss_lantern', 'stone_guardian', 'leviathan'],
        signatureSpecies: ['cascudo_campanario', 'soberano_sino_afogado']
      },
      desc: 'Ressonador de bronze antigo que emite vibrações graves no leito, atraindo colossos e peixes de profundidade (Cascudo Campanário, Soberano).'
    }
  ];

  const UPGRADES = [
    { key:'bucketLv', name:'Balde Reforçado', max:4, prices:[180, 420, 820, 1450], descFn: lv => `Capacidade: ${[5,8,12,16,20][lv]} → ${[5,8,12,16,20][Math.min(4,lv+1)]} peixes` },
    { key:'reelLv', name:'Carretilha a Vapor', max:4, prices:[220, 480, 920, 1600], descFn: lv => `Recolhimento: +${lv*15}% → +${(lv+1)*15}%` },
    { key:'lineLv', name:'Linha Trançada Rúnica', max:4, prices:[240, 540, 1020, 1750], descFn: lv => `Menos tensão & +${((lv+1)*0.15).toFixed(2)}s reação` },
    { key:'lureLv', name:'Isca Luminescente', max:3, prices:[280, 640, 1200], descFn: lv => `Atração: +${(lv+1)*32}% raio e mordida` },
    { key:'valueLv', name:'Conservador Térmico', max:3, prices:[260, 600, 1150], descFn: lv => `Venda dos peixes: +${lv*20}% → +${(lv+1)*20}% moedas` }
  ];

  const ARK_MATERIALS = [
    { id: 'coffee_beans', name: 'Grãos Torrados de Filgaia', icon: '☕', price: 60, desc: 'Grãos aromáticos do cânion. Usado na Fogueira com Truta Arco-Íris.' },
    { id: 'frontier_herbs', name: 'Ervas da Fronteira', icon: '🌿', price: 110, desc: 'Temperos resistentes do deserto. Usado na Fogueira com Bagre de Canal.' },
    { id: 'ether_salt', name: 'Sal Cristalino de Éter', icon: '💎', price: 220, desc: 'Cristal condensado das ruínas. Usado na Fogueira com Carpa Dourada.' }
  ];

  const CAMPFIRE_RECIPES = [
    { id: 'canyon_roast', name: 'Assado Aromático do Cânion', icon: '☕', fishId: 'trout', fishName: 'Truta Arco-Íris', matId: 'coffee_beans', matName: 'Grãos Torrados de Filgaia', desc: '+0.8s no Combo Timer das técnicas até o próximo descanso.' },
    { id: 'frontier_stew', name: 'Ensopado de Fronteira', icon: '🍲', fishId: 'catfish', fishName: 'Bagre de Canal', matId: 'frontier_herbs', matName: 'Ervas da Fronteira', desc: '-20% tensão da linha na briga até o próximo descanso.' },
    { id: 'ether_broth', name: 'Caldo Real de Éter', icon: '✨', fishId: 'carp', fishName: 'Carpa Dourada', matId: 'ether_salt', matName: 'Sal Cristalino de Éter', desc: '100% foco em Únicos/Lendários + invoca Chuva de Éter por 90s!' }
  ];

  const MAX_ACTIVE_FISH = 15;
  const NORMAL_FISH_CAP = 12;

  // ── Ciclo Amanhecer / Dia / Entardecer / Noite ──
  const TIME_PHASES = ['DAY', 'DUSK', 'NIGHT', 'DAWN'];
  const TIME_PHASE_INFO = {
    DAWN:  { icon: '🌅', label: 'Amanhecer',  nightK: 0.25, badgeCls: 'badge-time-dawn',  faunaHint: 'Riscafio, Lambari, Truta e Lúcio de Vidralume muito ativos ao nascer do sol!' },
    DAY:   { icon: '☀️', label: 'Dia',        nightK: 0.0,  badgeCls: '',                 faunaHint: 'Dourado, Tilápia e espécies solares dominam as corredeiras e o canal central.' },
    DUSK:  { icon: '🌇', label: 'Entardecer', nightK: 0.55, badgeCls: 'badge-time-dusk',  faunaHint: 'Golden Hour! Coroa de Âmbar, Lúcio de Vidralume, Black Bass e Arraia de Éter mais ativos!' },
    NIGHT: { icon: '🌙', label: 'Noite',      nightK: 1.0,  badgeCls: 'badge-time-night', faunaHint: 'Enguia-Runa, Pirarucu Couraçado, Bagre e Peixe-Lanterna Abissal emergem sob o luar!' }
  };
  // Atmosfera por bioma/fase.
  const LIGHT_PRESETS = {
    canyon: {
      DAY:   { fog: [0.76, 0.56, 0.40], fogRain: [0.48, 0.49, 0.52], sunDir: [0.60, 0.75, 0.40], sun: [1.0, 0.88, 0.68], amb: [0.38, 0.35, 0.37], lantern: [0.15, 0.08, 0.0],  sunX: -0.46, sunY: 0.30, sunTint: [1.0, 1.0, 0.96], cloudTint: [1.0, 0.88, 0.76], waterTint: [1.0, 1.0, 1.0],   distTint: [0.92, 0.80, 0.70], glintTint: [1.0, 0.94, 0.68], shaftTint: [1.0, 0.93, 0.76], shaftAlpha: 0.15, lanternScale: 0.22, nightK: 0.0 },
      DAWN:  { fog: [0.82, 0.58, 0.62], fogRain: [0.50, 0.48, 0.56], sunDir: [0.76, 0.34, 0.44], sun: [1.0, 0.74, 0.66], amb: [0.37, 0.33, 0.43], lantern: [0.55, 0.34, 0.10], sunX: -0.24, sunY: 0.13, sunTint: [1.0, 0.82, 0.72], cloudTint: [1.0, 0.78, 0.80], waterTint: [1.02, 0.90, 0.94], distTint: [0.84, 0.66, 0.72], glintTint: [1.0, 0.82, 0.78], shaftTint: [1.0, 0.82, 0.74], shaftAlpha: 0.18, lanternScale: 0.48, nightK: 0.25 },
      DUSK:  { fog: [0.88, 0.47, 0.26], fogRain: [0.52, 0.42, 0.40], sunDir: [0.82, 0.28, 0.42], sun: [1.0, 0.58, 0.28], amb: [0.42, 0.30, 0.30], lantern: [0.76, 0.44, 0.12], sunX: -0.62, sunY: 0.11, sunTint: [1.0, 0.60, 0.26], cloudTint: [1.0, 0.62, 0.38], waterTint: [1.08, 0.82, 0.64], distTint: [0.86, 0.54, 0.40], glintTint: [1.0, 0.70, 0.30], shaftTint: [1.0, 0.68, 0.32], shaftAlpha: 0.25, lanternScale: 0.78, nightK: 0.55 },
      NIGHT: { fog: [0.06, 0.11, 0.20], fogRain: [0.04, 0.08, 0.15], sunDir: [-0.40, 0.80, 0.30], sun: [0.30, 0.42, 0.64], amb: [0.15, 0.20, 0.30], lantern: [1.0, 0.66, 0.22], sunX: -0.42, sunY: 0.36, sunTint: [0.85, 0.95, 1.0], cloudTint: [0.35, 0.45, 0.72], waterTint: [0.90, 0.95, 1.04], distTint: [0.45, 0.56, 0.76], glintTint: [0.65, 0.92, 1.0], shaftTint: [0.60, 0.80, 1.0],  shaftAlpha: 0.0,  lanternScale: 1.0,  nightK: 1.0 }
    },
    sanctuary: {
      DAY:   { fog: [0.38, 0.49, 0.58], fogRain: [0.28, 0.35, 0.44], sunDir: [0.50, 0.80, 0.35], sun: [0.86, 0.92, 0.96], amb: [0.34, 0.40, 0.46], lantern: [0.22, 0.14, 0.04], sunX: -0.46, sunY: 0.30, sunTint: [1.0, 1.0, 0.96], cloudTint: [1.0, 0.88, 0.76], waterTint: [0.84, 0.98, 1.02], distTint: [0.92, 0.80, 0.70], glintTint: [1.0, 0.94, 0.68], shaftTint: [1.0, 0.93, 0.76], shaftAlpha: 0.0, lanternScale: 0.35, nightK: 0.0 },
      DAWN:  { fog: [0.54, 0.52, 0.64], fogRain: [0.34, 0.38, 0.48], sunDir: [0.78, 0.38, 0.40], sun: [0.98, 0.78, 0.82], amb: [0.36, 0.38, 0.48], lantern: [0.50, 0.32, 0.10], sunX: -0.24, sunY: 0.13, sunTint: [1.0, 0.82, 0.76], cloudTint: [1.0, 0.78, 0.82], waterTint: [0.90, 0.92, 1.04], distTint: [0.84, 0.66, 0.72], glintTint: [1.0, 0.82, 0.78], shaftTint: [1.0, 0.82, 0.74], shaftAlpha: 0.0, lanternScale: 0.52, nightK: 0.25 },
      DUSK:  { fog: [0.66, 0.44, 0.38], fogRain: [0.40, 0.36, 0.42], sunDir: [0.80, 0.30, 0.42], sun: [1.0, 0.68, 0.44], amb: [0.38, 0.34, 0.42], lantern: [0.72, 0.46, 0.14], sunX: -0.62, sunY: 0.11, sunTint: [1.0, 0.62, 0.30], cloudTint: [1.0, 0.64, 0.40], waterTint: [0.98, 0.84, 0.76], distTint: [0.86, 0.54, 0.40], glintTint: [1.0, 0.72, 0.34], shaftTint: [1.0, 0.68, 0.32], shaftAlpha: 0.0, lanternScale: 0.75, nightK: 0.55 },
      NIGHT: { fog: [0.04, 0.09, 0.19], fogRain: [0.03, 0.06, 0.14], sunDir: [-0.35, 0.82, 0.35], sun: [0.28, 0.44, 0.72], amb: [0.16, 0.22, 0.34], lantern: [1.0, 0.72, 0.28], sunX: -0.42, sunY: 0.36, sunTint: [0.85, 0.95, 1.0], cloudTint: [0.35, 0.45, 0.72], waterTint: [0.76, 0.92, 1.05], distTint: [0.45, 0.56, 0.76], glintTint: [0.65, 0.92, 1.0], shaftTint: [0.60, 0.80, 1.0],  shaftAlpha: 0.0, lanternScale: 0.95, nightK: 1.0 }
    }
  };

  // ── Micro-habitats do lago ──
  const MICRO_HABITATS = {
    canyon: {
      SHALLOWS: { id: 'SHALLOWS', name: 'Corredeira da Cachoeira', short: 'Corredeira',    icon: '🌊', rect: { minX: -6.2,  maxX: -0.55, minZ: -8.6, maxZ: -2.4 }, hint: 'Águas rasas e oxigenadas — Riscafio & Trutas' },
      ROCKY:    { id: 'ROCKY',    name: 'Fundo Rochoso do Píer',   short: 'Fundo Rochoso', icon: '🪨', rect: { minX: -6.8,  maxX: -0.55, minZ: 1.2,  maxZ: 8.2 },  hint: 'Leito pedregoso — Cascudo Campanário & Bagres' },
      ABYSS:    { id: 'ABYSS',    name: 'Abismo das Ruínas',       short: 'Abismo',        icon: '🕳️', rect: { minX: -15.6, maxX: -11.6, minZ: -4.0, maxZ: 5.5 },  hint: 'Fossa funda a oeste — Raia, Coroa de Âmbar & Lendários' },
      OPEN:     { id: 'OPEN',     name: 'Canal Central',           short: 'Canal Central', icon: '🏞️', rect: { minX: -11.2, maxX: -4.4,  minZ: -4.0, maxZ: 5.0 },  hint: 'Águas abertas — Lúcio de Vidralume & Carpas' }
    },
    sanctuary: {
      SHALLOWS: { id: 'SHALLOWS', name: 'Rasos do Arco Submerso',  short: 'Arco Submerso', icon: '⛩️', rect: { minX: 0.5,   maxX: 11.2,  minZ: -16.2, maxZ: -7.0 }, hint: 'Águas rasas e cristalinas sob o arco' },
      ROCKY:    { id: 'ROCKY',    name: 'Colunata de Pedra',       short: 'Colunata',      icon: '🏛️', rect: { minX: -21.8, maxX: -14.2, minZ: -14.2, maxZ: 6.2 },  hint: 'Leito de colunas antigas e placas' },
      ABYSS:    { id: 'ABYSS',    name: 'Fossa do Sino Afogado',   short: 'Fossa do Sino', icon: '🔔', rect: { minX: -15.0, maxX: -4.0,  minZ: -14.2, maxZ: -2.8 }, hint: 'Profundezas ao redor da Torre do Sino' },
      OPEN:     { id: 'OPEN',     name: 'Bacia do Santuário',      short: 'Bacia',         icon: '🌊', rect: { minX: -13.5, maxX: 12.5,  minZ: -7.0,  maxZ: 12.5 }, hint: 'Águas centrais do santuário' }
    }
  };
  // habitat preferido, multiplicadores de peso por fase e por clima (padrão 1.0)
  const SPECIES_ECOLOGY = {
    lambari:               { hab: 'SHALLOWS', phase: { DAWN: 1.5 } },
    riscafio:              { hab: 'SHALLOWS', phase: { DAWN: 3.0, DUSK: 1.2 }, cue: 'emberGlint',    peakLabel: '🌅 Amanhecer' },
    trout:                 { hab: 'SHALLOWS', phase: { DAWN: 1.45 }, weather: { RAIN: 1.3 } },
    tilapia:               { hab: 'SHALLOWS', phase: { DAY: 1.25 } },
    dorado:                { hab: 'SHALLOWS', phase: { DAY: 1.35 } },
    sand_trout:            { hab: 'SHALLOWS', phase: { DAY: 1.25, DUSK: 1.2 } },
    bass:                  { hab: 'ROCKY',    phase: { DUSK: 1.65 }, weather: { RAIN: 1.3 } },
    cascudo_campanario:    { hab: 'ROCKY',    phase: { DAY: 1.15, NIGHT: 1.35 }, weather: { RAIN: 1.25 }, cue: 'bottomBubbles', peakLabel: '🪨 Fundo Rochoso' },
    catfish:               { hab: 'ROCKY',    phase: { DUSK: 1.45, NIGHT: 1.8, DAWN: 1.2 }, cue: 'bottomBubbles' },
    rune_eel:              { hab: 'ROCKY',    phase: { NIGHT: 1.45 } },
    bronze_nautilus:       { hab: 'ROCKY',    phase: { DUSK: 1.35, NIGHT: 1.2 }, cue: 'bottomBubbles' },
    carp:                  { hab: 'OPEN',     phase: { DAWN: 1.25, DUSK: 1.3 } },
    lucio_vidralume:       { hab: 'OPEN',     phase: { DAWN: 1.8, DUSK: 1.9 }, cue: 'prism',         peakLabel: '🌅/🌇 Reflexos' },
    pirarucu:              { hab: 'OPEN',     phase: { NIGHT: 1.35 } },
    ether_manta:           { hab: 'OPEN',     phase: { DUSK: 1.45 }, weather: { ETHER_RAIN: 2.4 }, peakLabel: '✨ Chuva de Éter' },
    raia_veu_cinzento:     { hab: 'ABYSS',    phase: { DAWN: 1.35, DUSK: 1.3, NIGHT: 1.4 }, cue: 'wideSwell', peakLabel: '🕳️ Abismo' },
    coroa_de_ambar:        { hab: 'ABYSS',    phase: { DUSK: 3.4, DAWN: 1.3 }, weather: { ETHER_RAIN: 2.8 }, cue: 'amber', peakLabel: '🌇 Entardecer / ✨ Éter' },
    abyss_lantern:         { hab: 'ABYSS',    phase: { NIGHT: 1.4 } },
    leviathan:             { hab: 'ABYSS',    phase: { DAY: 1.2, DUSK: 1.45 } },
    stone_guardian:        { hab: 'SHALLOWS', phase: { DAWN: 1.25, NIGHT: 1.25 } },
    soberano_sino_afogado: { hab: 'ABYSS',    phase: { DUSK: 1.5, NIGHT: 1.8 }, weather: { RAIN: 1.35, ETHER_RAIN: 2.0 }, cue: 'sovereignWake', peakLabel: '🔔 Sino / 🌇🌙' }
  };
  const HABITAT_SPAWN_BIAS = 0.78;

  const ORDER_POOL = [
    { id: 'any_3', title: 'Abastecer a Forja', desc: 'Capture 3 peixes quaisquer', target: 3, reward: 65, check: () => true },
    { id: 'grade_big', title: 'Espécime de Qualidade', desc: 'Capture 1 peixe Grande ★ ou Troféu 👑', target: 1, reward: 95, check: cd => cd.grade === 'Grande ★' || cd.grade === 'Troféu 👑' },
    { id: 'catfish_1', title: 'Peixe de Fundo', desc: 'Capture 1 Bagre de Canal', target: 1, reward: 110, check: cd => cd.sp.id === 'catfish' },
    { id: 'carp_1', title: 'Escamas Douradas', desc: 'Capture 1 Carpa Dourada', target: 1, reward: 105, check: cd => cd.sp.id === 'carp' },
    { id: 'night_2', title: 'Pesca Noturna', desc: 'Capture 2 peixes durante a Noite', target: 2, reward: 130, check: (cd, isNight) => isNight },
    { id: 'imag_1', title: 'Criatura de Filgaia', desc: 'Capture 1 espécie ÚNICA ou LENDÁRIA', target: 1, reward: 165, xp: 100, check: cd => cd.sp.type === 'ÚNICO' || cd.sp.type === 'LENDÁRIO' },
    { id: 'bass_2', title: 'Predadores do Canal', desc: 'Capture 2 Black Bass ou Dourados', target: 2, reward: 120, xp: 75, check: cd => cd.sp.id === 'bass' || cd.sp.id === 'dorado' }
  ];

  const RANKS = [
    { lv: 1, xp: 0,    name: 'Aprendiz do Cânion',    short: 'Aprendiz',     coins: 0,   perk: 'Explore o cânion e acumule XP a cada captura.' },
    { lv: 2, xp: 250,  name: 'Rastreador do Rio',     short: 'Rastreador',   coins: 50,  perk: 'Sonar liberado no HUD + 10% raio de atração.' },
    { lv: 3, xp: 700,  name: 'Caçador de Fronteira',  short: 'Caçador',      coins: 80,  perk: '+10% valor de venda & -10% desconto no Ark.' },
    { lv: 4, xp: 1500, name: 'Mestre das Técnicas',   short: 'Tático',       coins: 120, perk: '+15% recolhimento & janela verde de ritmo +0.08s.' },
    { lv: 5, xp: 2800, name: 'Guardião de Filgaia',   short: 'Guardião',     coins: 180, perk: '+20% chance de Troféu 👑 & Grande ★.' },
    { lv: 6, xp: 4500, name: 'Lenda ARMS das Águas',  short: 'Mestre ARMS',  coins: 300, perk: 'Patente Máxima: +25% bônus total e prestígio máximo!' }
  ];

  const STORY_CONTRACTS = [
    { id: 'c1_canal',    cap: 1, title: 'Batismo no Cânion',      desc: 'Capture 5 peixes para calibrar o radar do Ark',       target: 5, reward: 110, xp: 80,  check: () => true },
    { id: 'c2_tecnica',  cap: 2, title: 'O Ritmo das Águas',      desc: 'Pesque 4 peixes de Meia-Água/Fundo (Carpa ou Bagre)', target: 4, reward: 180, xp: 120, check: cd => cd.sp.id === 'carp' || cd.sp.id === 'catfish' || cd.sp.id === 'pike' },
    { id: 'c3_noite',    cap: 3, title: 'Turno Noturno',          desc: 'Descanse na Fogueira e capture 4 peixes à Noite',     target: 4, reward: 220, xp: 150, check: (cd, isNight) => isNight },
    { id: 'c4_grande',   cap: 4, title: 'Escamas de Campeão',     desc: 'Capture 2 espécimes Grande ★ ou Troféu 👑',           target: 2, reward: 280, xp: 190, check: cd => cd.grade === 'Grande ★' || cd.grade === 'Troféu 👑' },
    { id: 'c5_golem',    cap: 5, title: 'Segredo da Cachoeira',   desc: 'Acerte com a isca a alavanca antiga na cachoeira',    target: 1, reward: 360, xp: 240, check: () => false },
    { id: 'c6_guardiao', cap: 6, title: 'Desafio das Profundezas',desc: 'Capture 2 espécies ÚNICAS ou LENDÁRIAS',              target: 2, reward: 650, xp: 400, check: cd => cd.sp.type === 'ÚNICO' || cd.sp.type === 'LENDÁRIO' },
    {
      id: 'c7_sonar', cap: 7, arc: 'O Mistério do Sino Afogado', title: 'Ressonância do Cânion',
      desc: 'Capture 1 Riscafio (Corredeira) e 1 Cascudo Campanário (Fundo Rochoso) para calibrar o sonar do Ark',
      target: 2, reward: 420, xp: 280, check: () => false,
      arkIntro: 'Meu sonar captou ecos antigos vindo do oeste! Traga 1 Riscafio da corredeira e 1 Cascudo Campanário do fundo rochoso para calibrar o ressonador.'
    },
    {
      id: 'c8_vidralume', cap: 8, arc: 'O Mistério do Sino Afogado', title: 'Reflexos da Cachoeira',
      desc: 'Siga os reflexos prismáticos perto da cachoeira e capture 1 Lúcio de Vidralume',
      target: 1, reward: 520, xp: 340, check: cd => cd.sp.id === 'lucio_vidralume',
      arkIntro: 'Sonar calibrado! Reflexos prismáticos brilham na névoa perto da cachoeira — lance lá e capture o Lúcio de Vidralume!'
    },
    {
      id: 'c9_ambar', cap: 9, arc: 'O Mistério do Sino Afogado', title: 'Pistas do Cartógrafo',
      desc: 'Encontre a pista do Cartógrafo (fogueira ao Entardecer/Noite) ou na Estela das Ruínas e capture 1 Coroa de Âmbar',
      target: 2, reward: 680, xp: 450, check: () => false,
      arkIntro: 'Um cartógrafo chamado Vesper acampa na fogueira ao Entardecer e à Noite — e há uma estela rúnica no Santuário. Descubra como atrair a Coroa de Âmbar!'
    },
    {
      id: 'c10_soberano', cap: 10, arc: 'O Mistério do Sino Afogado', title: 'O Eco do Sino Afogado',
      desc: 'Navegue ao Santuário, faça ecoar o Sino Afogado e capture o Soberano do Sino Afogado',
      target: 2, reward: 1200, xp: 750, check: () => false,
      arkIntro: 'Todas as pistas levam à Torre do Sino Afogado no Santuário! Acerte o carrilhão de bronze com a isca (ou aproxime o barco e pressione [E]) para invocar o Soberano!'
    }
  ];

  const BESTIARY_MILESTONES = [
    { id: 'sp_3',  kind: 'species', req: 3,  title: 'Catalogador',   coins: 90,   xp: 50 },
    { id: 'sp_6',  kind: 'species', req: 6,  title: 'Ictiologista',  coins: 180,  xp: 95 },
    { id: 'sp_9',  kind: 'species', req: 9,  title: 'Explorador',    coins: 300,  xp: 150 },
    { id: 'sp_12', kind: 'species', req: 12, title: 'Enciclopédia',  coins: 600,  xp: 280 },
    { id: 'sp_15', kind: 'species', req: 15, title: 'Mestre Filgaia',coins: 900,  xp: 400 },
    { id: 'sp_21', kind: 'species', req: 21, title: 'Soberano ARMS', coins: 1500, xp: 650 },
    { id: 'tr_4',  kind: 'trophies', req: 4, title: '4 Troféus 👑',  coins: 260,  xp: 140 }
  ];

  const SHOWCASE_POSE_LIMITS = {
    smallMaxCm: 35,
    mediumMaxCm: 100,
    raySmallMaxCm: 48,
    rayMediumMaxCm: 105
  };

  function getShowcasePoseTier(sp, cm) {
    const size = Math.max(1, Number(cm) || (sp && (sp.avgCm || sp.baseCm)) || 20);
    const isRay = Boolean(sp && (sp.bodyShape === 'ray' || sp.id === 'ether_manta' || sp.id === 'raia_veu_cinzento'));
    const smallLim = isRay ? SHOWCASE_POSE_LIMITS.raySmallMaxCm : SHOWCASE_POSE_LIMITS.smallMaxCm;
    const medLim = isRay ? SHOWCASE_POSE_LIMITS.rayMediumMaxCm : SHOWCASE_POSE_LIMITS.mediumMaxCm;
    if (size <= smallLim) return 'SMALL';
    if (size <= medLim) return 'MEDIUM';
    return 'GIANT';
  }

  function formatFishWeight(kg) {
    const val = Math.max(0.01, Number(kg) || 0.1);
    return val < 1 ? `${Math.round(val * 1000)}g` : `${val.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}kg`;
  }

  const TIER_CFG = {
    EASY:   { calmChance: 0.46, reelRate: 3.90, penReel: 17, penIdle: 7, dragPull: 0.58 },
    MEDIUM: { calmChance: 0.35, reelRate: 2.35, penReel: 25, penIdle: 12, dragPull: 0.82 },
    HARD:   { calmChance: 0.25, reelRate: 1.65, penReel: 35, penIdle: 18, dragPull: 1.05 }
  };

  const BEHAVIOR_PROFILES = {
    NIBBLER: {
      approachSpeedMult: 1.05,
      observeDur: [0.35, 0.70],
      circleRadius: 0.62,
      circleSpeed: 1.15,
      nibbles: [2, 4],
      fakeBites: [0, 1],
      spookOnEarly: 'BACKOFF',
      backoffSec: 0.85
    },
    AGGRESSIVE: {
      approachSpeedMult: 1.48,
      observeDur: [0.18, 0.42],
      circleRadius: 0.56,
      circleSpeed: 1.50,
      nibbles: [0, 1],
      fakeBites: [0, 0],
      spookOnEarly: 'BACKOFF',
      backoffSec: 0.60
    },
    CAUTIOUS: {
      approachSpeedMult: 0.72,
      observeDur: [1.15, 1.95],
      circleRadius: 0.74,
      circleSpeed: 0.82,
      nibbles: [1, 2],
      fakeBites: [1, 1],
      spookOnEarly: 'FLEE',
      backoffSec: 1.15
    },
    APEX: {
      approachSpeedMult: 0.92,
      observeDur: [1.35, 2.35],
      circleRadius: 0.80,
      circleSpeed: 1.32,
      nibbles: [1, 2],
      fakeBites: [1, 2],
      spookOnEarly: 'FLEE',
      backoffSec: 1.25
    }
  };

  function getSpeciesBehavior(sp) {
    const cfg = (sp && sp.behavior) || {};
    const base = BEHAVIOR_PROFILES[cfg.profile] || BEHAVIOR_PROFILES.NIBBLER;
    return { ...base, ...cfg, profile: cfg.profile || 'NIBBLER' };
  }

  const SPECIES = [
    // COMUNS (1 técnica)
    { id:'lambari', name:'Lambari Prateado', type:'COMUM', tier:'EASY', val:25, baseCm:14, minCm:10, avgCm:14, maxCm:20, baseKg:0.12, minKg:0.05, maxKg:0.28, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.85,0.92,1.0], big:false, canFightJump:false, biteMin:0.85, biteMax:1.30, scale:[0.58,0.52], y:-0.30, speed:0.75, power:0.85, spawnWeight:1.20, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'BOTH', behavior:{ profile:'NIBBLER', nibbles:[2,4], fakeBites:[0,0], observeDur:[0.30,0.55] }, lore:'Cardumes velozes cujas escamas prateadas cintilam sob a correnteza do cânion.', zoneHint:'Superfície • 1 técnica' },
    { id:'riscafio', name:'Riscafio', type:'COMUM', tier:'EASY', val:32, baseCm:21, minCm:14, avgCm:21, maxCm:29, baseKg:0.20, minKg:0.08, maxKg:0.35, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.28,0.88,0.92], big:false, canFightJump:false, biteMin:0.80, biteMax:1.25, scale:[0.62,0.56], y:-0.24, speed:0.95, power:0.88, spawnWeight:1.30, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO'], reqTechLv:1, time:'DAY', behavior:{ profile:'NIBBLER', approachSpeedMult:1.35, nibbles:[2,4], fakeBites:[0,1], observeDur:[0.22,0.48] }, lore:'Dizem que os reflexos alaranjados de seu corpo são mais intensos durante o nascer do sol.', zoneHint:'Superfície • Dia • 1 técnica' },
    { id:'trout', name:'Truta Arco-Íris', type:'COMUM', tier:'EASY', val:45, baseCm:36, minCm:25, avgCm:36, maxCm:52, baseKg:0.90, minKg:0.40, maxKg:2.10, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.95,0.68,0.75], big:false, canFightJump:true, biteMin:0.95, biteMax:1.45, scale:[0.75,0.65], y:-0.38, speed:0.80, power:1.0, spawnWeight:1.05, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO'], reqTechLv:1, time:'BOTH', behavior:{ profile:'AGGRESSIVE', nibbles:[0,1], fakeBites:[0,0], observeDur:[0.20,0.45] }, lore:'Ágil nadadora de águas frias que salta contra as corredeiras próximas à cascata.', zoneHint:'Superfície • 1 técnica' },
    { id:'cascudo_campanario', name:'Cascudo Campanário', type:'COMUM', tier:'EASY', val:62, baseCm:34, minCm:24, avgCm:34, maxCm:47, baseKg:0.75, minKg:0.30, maxKg:1.50, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.72,0.58,0.44], big:false, canFightJump:false, biteMin:1.10, biteMax:1.65, scale:[0.90,0.84], y:-0.88, speed:0.55, power:1.08, spawnWeight:1.15, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO'], reqTechLv:1, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.65, nibbles:[2,3], fakeBites:[0,1], observeDur:[0.95,1.55] }, lore:'Seu nome vem do som abafado produzido quando grupos movimentam suas placas em regiões rochosas.', zoneHint:'Fundo • 1 técnica' },
    { id:'tilapia', name:'Tilápia do Cânion', type:'COMUM', tier:'EASY', val:55, baseCm:32, minCm:22, avgCm:32, maxCm:46, baseKg:1.10, minKg:0.45, maxKg:2.30, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.75,0.82,0.62], big:false, canFightJump:false, biteMin:1.05, biteMax:1.60, scale:[0.82,0.75], y:-0.48, speed:0.70, power:1.0, spawnWeight:1.00, reqTech:'ONDA_TRIPLA', techOrder:['ONDA_TRIPLA'], reqTechLv:1, time:'DAY', behavior:{ profile:'NIBBLER', nibbles:[2,3], fakeBites:[0,1], observeDur:[0.55,0.95] }, lore:'De dorso listado como junco de margem, patrulha águas calmas ao meio-dia.', zoneHint:'Meia-Água • Dia • 1 técnica' },
    { id:'bass', name:'Black Bass do Cânion', type:'COMUM', tier:'EASY', val:75, baseCm:44, minCm:30, avgCm:44, maxCm:64, baseKg:1.80, minKg:0.75, maxKg:4.20, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.48,0.88,0.45], big:false, canFightJump:true, biteMin:1.10, biteMax:1.65, scale:[0.95,0.9], y:-0.55, speed:0.85, power:1.1, spawnWeight:1.00, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'DAY', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:1.55, nibbles:[0,0], fakeBites:[0,1], observeDur:[0.15,0.35] }, lore:'Predador territorial de esmeralda escura que ataca iscas em movimento sem hesitar.', zoneHint:'Meia-Água • Dia • 1 técnica' },
    // RAROS (2 ou 3 técnicas)
    { id:'carp', name:'Carpa Dourada', type:'RARO', tier:'MEDIUM', val:110, baseCm:58, minCm:40, avgCm:58, maxCm:84, baseKg:3.40, minKg:1.40, maxKg:7.80, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[1.0,0.82,0.28], big:false, canFightJump:false, biteMin:1.30, biteMax:2.00, scale:[1.05,0.95], y:-0.70, speed:0.75, power:1.25, spawnWeight:0.72, reqTech:'TWITCHING', techOrder:['TWITCHING', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', observeDur:[1.15,1.95], nibbles:[1,2], fakeBites:[1,1], spookOnEarly:'FLEE' }, lore:'Suas escamas cobreadas lembram moedas antigas forjadas nas fundições de Filgaia.', zoneHint:'Meia-Água • 2 técnicas' },
    { id:'lucio_vidralume', name:'Lúcio de Vidralume', type:'RARO', tier:'MEDIUM', val:185, baseCm:65, minCm:45, avgCm:65, maxCm:88, baseKg:3.40, minKg:1.50, maxKg:6.50, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[0.72,0.86,1.0], big:true, canFightJump:true, biteMin:1.45, biteMax:2.20, scale:[1.24,1.08], y:-0.48, speed:1.18, power:1.45, spawnWeight:0.65, reqTech:'TWITCHING', techOrder:['TWITCHING', 'PULO_DUPLO'], reqTechLv:2, time:'BOTH', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:0.88, circleRadius:0.78, circleSpeed:1.55, nibbles:[0,1], fakeBites:[1,2], observeDur:[0.85,1.35], spookOnEarly:'FLEE' }, lore:'Pescadores afirmam que seus reflexos prismáticos podem ser vistos nas águas antes mesmo de o peixe aparecer.', zoneHint:'Meia-Água • 2 técnicas' },
    { id:'catfish', name:'Bagre de Canal', type:'RARO', tier:'MEDIUM', val:125, baseCm:76, minCm:52, avgCm:76, maxCm:112, baseKg:6.80, minKg:2.80, maxKg:14.50, tex:tex.fishCatfish, caughtTex:tex.caughtCatfish, tint:[0.78,0.62,0.46], big:true, canFightJump:false, biteMin:1.65, biteMax:2.55, scale:[1.25,1.1], y:-1.05, speed:0.55, power:1.35, spawnWeight:0.68, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.60, observeDur:[1.30,2.10], nibbles:[1,2], fakeBites:[0,1], spookOnEarly:'FLEE' }, lore:'Com barbilhões dourados e couro pesado, vasculha o leito barrento atrás de presas lentas.', zoneHint:'Fundo • 2 técnicas' },
    { id:'raia_veu_cinzento', name:'Raia do Véu Cinzento', type:'RARO', tier:'HARD', val:220, baseCm:90, minCm:65, avgCm:90, maxCm:125, baseKg:5.60, minKg:2.00, maxKg:11.00, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.78,0.88,0.96], big:true, canFightJump:false, biteMin:1.60, biteMax:2.45, scale:[1.36,1.22], y:-1.02, speed:0.74, power:1.62, spawnWeight:0.55, bodyShape:'ray', sizeLabel:'Envergadura', preferWest:true, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.66, circleRadius:0.92, circleSpeed:1.18, nibbles:[2,3], fakeBites:[1,2], observeDur:[1.40,2.30], spookOnEarly:'FLEE' }, lore:'Há relatos de que grupos dessas criaturas silenciosas se reúnem onde antigas construções desapareceram sob a água.', zoneHint:'Fundo • 2 técnicas' },
    { id:'dorado', name:'Dourado das Corredeiras', type:'RARO', tier:'HARD', val:240, baseCm:82, minCm:58, avgCm:82, maxCm:118, baseKg:8.50, minKg:3.60, maxKg:18.50, tex:tex.fishSleek, caughtTex:tex.caughtSleek, tint:[1.0,0.78,0.18], big:true, canFightJump:true, biteMin:1.60, biteMax:2.40, scale:[1.35,1.15], y:-0.62, speed:1.15, power:1.65, spawnWeight:0.56, reqTech:'TWITCHING', techOrder:['TWITCHING', 'PULO_DUPLO', 'ONDA_TRIPLA'], reqTechLv:3, time:'DAY', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:1.65, observeDur:[0.25,0.55], nibbles:[0,1], fakeBites:[1,1], spookOnEarly:'FLEE' }, lore:'Chamado de rei dourado das torrentes, golpeia com violência fulminante sob a luz do sol.', zoneHint:'Meia-Água • Dia • 3 técnicas' },
    // ÚNICOS (Wild ARMs 2 — 3 técnicas)
    { id:'sand_trout', name:'Truta de Arenito', type:'ÚNICO', tier:'MEDIUM', val:195, baseCm:48, minCm:34, avgCm:48, maxCm:68, baseKg:2.20, minKg:1.00, maxKg:4.80, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[1.0,0.65,0.3], big:false, canFightJump:true, biteMin:1.40, biteMax:2.10, scale:[1.1,1.0], y:-0.52, speed:1.05, power:1.45, spawnWeight:0.42, reqTech:'TWITCHING', techOrder:['TWITCHING', 'QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:3, time:'DAY', behavior:{ profile:'CAUTIOUS', observeDur:[1.10,1.75], nibbles:[1,2], fakeBites:[1,2], spookOnEarly:'FLEE' }, specialMove:'ARMOR_BRACE', glowTint:[1.0, 0.72, 0.32], lore:'Escamas minerais preservadas como relíquias dos desfiladeiros secos do oeste.', zoneHint:'Único • Dia • 3 técnicas' },
    { id:'coroa_de_ambar', name:'Coroa de Âmbar', type:'ÚNICO', tier:'HARD', val:410, baseCm:110, minCm:80, avgCm:110, maxCm:150, baseKg:12.50, minKg:5.00, maxKg:24.00, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[1.0,0.82,0.35], big:true, canFightJump:true, biteMin:1.80, biteMax:2.75, scale:[1.52,1.32], y:-0.78, speed:1.10, power:1.86, spawnWeight:0.24, preferWest:true, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'ONDA_TRIPLA', 'QUEDA_FUNDO'], reqTechLv:3, time:'BOTH', behavior:{ profile:'APEX', approachSpeedMult:0.70, circleRadius:0.88, circleSpeed:1.42, nibbles:[1,2], fakeBites:[2,3], observeDur:[1.65,2.55], spookOnEarly:'FLEE' }, specialMove:'ETHER_GLIDE', glowTint:[1.0, 0.78, 0.28], lore:'Uma antiga lenda diz que sua coroa reflete a luz de lugares que já não existem.', zoneHint:'Único • Ruínas • 3 técnicas' },
    { id:'rune_eel', name:'Enguia-Runa', type:'ÚNICO', tier:'HARD', val:310, baseCm:115, minCm:84, avgCm:115, maxCm:158, baseKg:9.20, minKg:4.20, maxKg:18.00, tex:tex.fishEel, caughtTex:tex.caughtEel, tint:[0.22,0.98,0.92], big:true, canFightJump:true, biteMin:1.85, biteMax:2.85, scale:[1.45,0.85], y:-0.82, speed:1.20, power:1.75, spawnWeight:0.38, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'TWITCHING', 'QUEDA_FUNDO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', circleSpeed:1.75, observeDur:[1.20,2.00], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'RUNIC_SHOCK', glowTint:[0.22, 0.96, 0.92], lore:'Desliza entre as pedras submersas à noite emitindo glifos etéreos pelo corpo sinuoso.', zoneHint:'Único • Noite • 3 técnicas' },
    { id:'pirarucu', name:'Pirarucu Couraçado', type:'ÚNICO', tier:'HARD', val:420, baseCm:145, minCm:105, avgCm:145, maxCm:198, baseKg:26.00, minKg:12.00, maxKg:54.00, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[0.92,0.38,0.32], big:true, canFightJump:true, biteMin:1.90, biteMax:2.90, scale:[1.65,1.35], y:-1.10, speed:0.95, power:1.85, spawnWeight:0.34, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA', 'PULO_DUPLO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', approachSpeedMult:0.72, observeDur:[1.45,2.30], nibbles:[1,1], fakeBites:[1,2] }, specialMove:'ARMOR_BRACE', glowTint:[0.98, 0.45, 0.36], lore:'Colosso escamado de cauda carmesim que defende os canais profundos sob o luar.', zoneHint:'Único • Fundo Noite • 3 técnicas' },
    { id:'ether_manta', name:'Arraia de Éter', type:'ÚNICO', tier:'HARD', val:280, baseCm:105, minCm:74, avgCm:105, maxCm:145, baseKg:14.50, minKg:6.50, maxKg:28.00, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.32,0.84,1.0], big:true, canFightJump:true, biteMin:1.70, biteMax:2.55, scale:[1.42,1.25], y:-0.76, speed:1.05, power:1.68, spawnWeight:0.36, bodyShape:'ray', sizeLabel:'Envergadura', reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'ONDA_TRIPLA', 'TWITCHING'], reqTechLv:3, time:'BOTH', behavior:{ profile:'APEX', circleRadius:0.88, circleSpeed:1.45, observeDur:[1.25,2.05], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'ETHER_GLIDE', glowTint:[0.35, 0.88, 1.0], lore:'Planadora azul-celeste cujo brasão dorsal pulsa em sintonia com o fluxo mágico da água.', zoneHint:'Único • Meia-Água • 3 técnicas' },
    { id:'bronze_nautilus', name:'Náutilo de Bronze', type:'ÚNICO', tier:'HARD', val:340, baseCm:64, minCm:44, avgCm:64, maxCm:90, baseKg:11.20, minKg:5.00, maxKg:21.50, tex:tex.fishChunky, caughtTex:tex.caughtChunky, tint:[0.92,0.68,0.32], big:false, canFightJump:false, biteMin:1.75, biteMax:2.65, scale:[1.18,1.08], y:-0.96, speed:0.72, power:1.72, spawnWeight:0.36, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'TWITCHING', 'ONDA_TRIPLA'], reqTechLv:3, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.58, observeDur:[1.50,2.35], nibbles:[2,3], fakeBites:[1,1], spookOnEarly:'FLEE' }, specialMove:'ARMOR_BRACE', glowTint:[0.95, 0.78, 0.38], lore:'Concha espiralada oxidada por eras antigas que guarda engrenagens orgânicas vivas.', zoneHint:'Único • Fundo • 3 técnicas' },
    { id:'abyss_lantern', name:'Peixe-Lanterna Abissal', type:'ÚNICO', tier:'HARD', val:390, baseCm:92, minCm:65, avgCm:92, maxCm:128, baseKg:15.80, minKg:7.20, maxKg:31.00, tex:tex.fishGiant, caughtTex:tex.caughtGiant, tint:[0.58,0.48,1.0], big:true, canFightJump:true, biteMin:1.80, biteMax:2.75, scale:[1.36,1.18], y:-1.12, speed:0.88, power:1.80, spawnWeight:0.35, reqTech:'ONDA_TRIPLA', techOrder:['ONDA_TRIPLA', 'QUEDA_FUNDO', 'PULO_DUPLO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', observeDur:[1.35,2.20], nibbles:[1,3], fakeBites:[1,2] }, specialMove:'RUNIC_SHOCK', glowTint:[0.52, 0.85, 1.0], lore:'Atrai incautos com um fanal rúnico suspenso diante de suas presas luminescentes.', zoneHint:'Único • Fundo Noite • 3 técnicas' },
    // LENDÁRIOS (4 técnicas)
    { id:'leviathan', name:'Lúcio Guardião de Meria', type:'LENDÁRIO', tier:'HARD', val:560, baseCm:185, minCm:140, avgCm:185, maxCm:248, baseKg:34.00, minKg:18.00, maxKg:68.00, tex:tex.fishLegendary, caughtTex:tex.caughtLegendary, tint:[1.0,0.86,0.28], big:true, canFightJump:true, biteMin:2.05, biteMax:3.10, scale:[1.75,1.5], y:-0.90, speed:1.30, power:2.0, spawnWeight:0.44, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'TWITCHING', 'ONDA_TRIPLA', 'QUEDA_FUNDO'], reqTechLv:4, time:'BOTH', zone:'ruins_abyss', behavior:{ profile:'APEX', approachSpeedMult:1.05, circleRadius:0.86, observeDur:[1.50,2.45], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'DOUBLE_JUMP', glowTint:[1.0, 0.86, 0.34], lore:'Soberano solar das antigas muralhas de Meria, coroado por espinhos dourados.', zoneHint:'Lendário • Ruínas • 4 técnicas' },
    { id:'stone_guardian', name:'Guardião Abissal de Pedra', type:'LENDÁRIO', tier:'HARD', val:720, baseCm:215, minCm:165, avgCm:215, maxCm:285, baseKg:48.00, minKg:26.00, maxKg:96.00, tex:tex.fishLegendary, caughtTex:tex.caughtLegendary, tint:[0.35,0.96,0.88], big:true, canFightJump:true, biteMin:2.00, biteMax:3.05, scale:[1.85,1.55], y:-1.04, speed:1.25, power:2.15, spawnWeight:0.34, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'PULO_DUPLO', 'TWITCHING', 'ONDA_TRIPLA'], reqTechLv:4, time:'BOTH', zone:'golem_pool', golemOnly:true, behavior:{ profile:'APEX', approachSpeedMult:0.78, circleRadius:0.82, observeDur:[1.65,2.60], nibbles:[1,2], fakeBites:[2,2] }, specialMove:'HEAVY_DIVE', glowTint:[0.28, 0.96, 0.92], lore:'Peixe-relíquia moldado em rocha viva e bronze que desperta junto ao golem da cachoeira.', zoneHint:'Lendário • Cachoeira • 4 técnicas' },
    { id:'soberano_sino_afogado', name:'Soberano do Sino Afogado', type:'LENDÁRIO', tier:'HARD', val:850, baseCm:240, minCm:180, avgCm:240, maxCm:320, baseKg:92.00, minKg:40.00, maxKg:160.00, tex:tex.fishLegendary, caughtTex:tex.caughtLegendary, tint:[0.42,0.82,1.0], big:true, canFightJump:true, biteMin:2.15, biteMax:3.25, scale:[2.05,1.72], y:-1.14, speed:1.16, power:2.28, spawnWeight:0.22, heavyWake:true, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA', 'PULO_DUPLO', 'TWITCHING'], reqTechLv:4, time:'BOTH', zone:'ruins_abyss', behavior:{ profile:'APEX', approachSpeedMult:0.62, circleRadius:0.96, circleSpeed:1.25, nibbles:[1,3], fakeBites:[2,3], observeDur:[1.85,2.85] }, specialMove:'HEAVY_DIVE', glowTint:[0.30, 0.88, 1.0], lore:'Existem histórias sobre o som grave de suas placas ósseas confundido com sinos vindos do fundo dos lagos.', zoneHint:'Lendário • Abismo • 4 técnicas' }
  ];

  function getFishAsset(sp) {
    return (sp && tex.fishAssets && tex.fishAssets[sp.id]) || null;
  }

  const SANCTUARY_DOCK_POS = { x: 11.8, y: 0.24, z: 10.6 };
  const BELL_TOWER_POS = { x: -9.5, y: 5.10, z: -8.5 };
  const SANCTUARY_OBSTACLES = [
    { x: -9.5, z: -8.5, hx: 3.45, hz: 3.45, label: 'Torre do Sino Afogado' },
    { x: -13.8, z: 10.2, r: 3.15, label: 'Ilhota Submersa' },
    { x: 1.6, z: -11.5, r: 1.75, label: 'Pilar do Arco Leste' },
    { x: 9.4, z: -11.5, r: 1.75, label: 'Pilar do Arco Leste' },
    { x: -17.5, z: -12.0, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: -5.5, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: 1.0, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: 7.5, r: 1.15, label: 'Colunata Oeste' },
    { x: 13.9, z: 10.6, hx: 3.05, hz: 1.75, label: 'Ancoradouro Sudeste' }
  ];
  const BIOMES = {
    canyon: {
      id: 'canyon',
      areaCode: '1.0',
      name: 'Área 1.0 • Cânion de Filgaia',
      shortName: '1.0 Cânion',
      waterBounds: { minX: -16.6, maxX: 0.35, minZ: -9.8, maxZ: 9.8 },
      clampBounds: { minX: -15.95, maxX: -0.35, minZ: -9.15, maxZ: 9.15 },
      boatBounds: { minX: -14.8, maxX: -0.55, minZ: -7.8, maxZ: 9.1 },
      normalZone: NORMAL_ZONE,
      legendZones: LEGEND_ZONES
    },
    sunken_bell: {
      id: 'sunken_bell',
      areaCode: '1.1',
      name: 'Área 1.1 • Santuário do Sino Afogado',
      shortName: '1.1 Sino Afogado',
      waterBounds: { minX: -24.5, maxX: 17.5, minZ: -21.0, maxZ: 17.0 },
      clampBounds: { minX: -23.6, maxX: 16.4, minZ: -20.0, maxZ: 16.0 },
      boatBounds: { minX: -22.6, maxX: 15.0, minZ: -19.0, maxZ: 15.0 },
      normalZone: { minX: -22.0, maxX: 13.8, minZ: -18.2, maxZ: 14.0 },
      legendZones: {
        ruins_abyss: { minX: -15.2, maxX: -3.8, minZ: -14.5, maxZ: -2.8 },
        deep_west: { minX: -22.2, maxX: -13.2, minZ: -14.5, maxZ: 5.0 }
      }
    }
  };

  function isSanctuary() { return game.biome === 'sunken_bell'; }
  function isSailingBoat() { return isSanctuary() || Boolean(game.canyonBoatMode); }
  function getBiomeCfg() { return BIOMES[game.biome] || BIOMES.canyon; }
  function canFishHere() { return isSailingBoat() || game.player.x <= 4.2; }
  function getLureAnchor(tx = game.aim.x, tz = game.aim.z) {
    if (isSailingBoat()) {
      const bx = game.boat.x, bz = game.boat.z;
      const dx = tx - bx, dz = tz - bz;
      const dl = Math.hypot(dx, dz) || 1;
      return { x: bx + (dx / dl) * 0.95, z: bz + (dz / dl) * 0.95 };
    }
    return { x: Math.min(-0.05, game.player.x - 1.2), z: game.player.z };
  }

  const WORLD_ROADMAP = {
    world1: {
      id: 'filgaia_desert',
      title: 'Mundo 1 • Deserto de Filgaia',
      areas: ['canyon', 'sunken_bell']
    },
    world2: {
      id: 'celestial_grotto',
      title: 'Mundo 2 • Gruta Celestial',
      status: 'UPCOMING',
      requiredArtifact: 'Barco Escalador de Cachoeira (2 Turbinas)',
      concept: 'Caverna cristalina com lago interno, fábrica abandonada de mineração/processamento de cristais e um redemoinho inacessível reservado para a passagem à Fase 3.'
    }
  };

  // 10 Fragmentos do Passado: 8 de Pesca ("Ecos do Passado") + 2 de Exploração no cenário
  const PAST_FRAGMENTS = [
    {
      id: 'frag_keel', stage: 1, icon: '🪵', mode: 'fish',
      name: 'Quilha de Cedro Fóssil',
      partLabel: 'Peça 1 • Quilha & Cavernas de Madeira',
      biome: 'canyon', phases: null, weather: null,
      spot: { x: -2.1, z: -1.8 },
      regionLabel: 'Cânion • Margem Norte do Píer',
      clue: 'Pesque no Eco do Passado nas águas rasas logo ao norte do píer (qualquer horário).',
      lore: 'Madeira petrificada das antigas barcaças de Filgaia — flexível o bastante para aguentar quedas d\'água.'
    },
    {
      id: 'frag_hull', stage: 2, icon: '🛶', mode: 'fish',
      name: 'Tábuas de Casco Reforçado',
      partLabel: 'Peça 2 • Casco de Madeira Curvada',
      biome: 'canyon', phases: null, weather: null,
      spot: { x: -3.1, z: 2.0 },
      regionLabel: 'Cânion • Fundo Rochoso do Píer',
      clue: 'Pesque no Eco do Passado próximo ao fundo rochoso ao sul do píer (qualquer horário).',
      lore: 'Pranchas encaixadas a calor com resina mineral que impede infiltrações em alta velocidade.'
    },
    {
      id: 'frag_prow', stage: 3, icon: '🛡️', mode: 'fish',
      name: 'Bico de Proa em Bronze',
      partLabel: 'Peça 3 • Proa Corta-Correnteza (Marco 3/10)',
      biome: 'canyon', phases: ['DAWN'], weather: null,
      spot: { x: -5.6, z: -5.8 },
      regionLabel: 'Cânion • Corredeiras (Amanhecer)',
      clue: 'Pesque no Eco que desperta nas corredeiras ao Amanhecer (use a Fogueira p/ trocar o horário).',
      lore: 'Cunha de bronze antigo projetada para fender a espuma pesada da cachoeira.'
    },
    {
      id: 'frag_helm', stage: 4, icon: '☸️', mode: 'fish',
      name: 'Bancada & Leme Articulado',
      partLabel: 'Peça 4 • Bancos, Timão & Leme',
      biome: 'canyon', phases: ['DAY', 'DUSK'], weather: null,
      spot: { x: -8.2, z: 0.4 },
      regionLabel: 'Cânion • Canal Central (Dia / Entardecer)',
      clue: 'Pesque no Eco nas águas abertas a oeste do píer durante o Dia ou Entardecer.',
      lore: 'Sistema de direção com engrenagens compensadas para manter o rumo na subida vertical.'
    },
    {
      id: 'frag_turb_l', stage: 5, icon: '⚙️', mode: 'explore',
      name: 'Arcabouço da Turbina Bombordo',
      partLabel: 'Peça 5 • 1ª Turbina Metálica (Esquerda)',
      biome: 'canyon', phases: null, weather: null,
      spot: { x: 2.35, y: 0.54, z: -4.65 },
      regionLabel: 'Cânion • Mirante Norte (Exploração)',
      clue: 'Guarde a vara [Q], caminhe até o Mirante Norte (perto da vista da cachoeira) e colete a relíquia brilhante.',
      lore: 'Carcaça cilíndrica de ferro antigo deixada pelos exploradores que tentaram alcançar a Gruta Celestial.'
    },
    {
      id: 'frag_turb_r', stage: 6, icon: '🔩', mode: 'fish',
      name: 'Arcabouço da Turbina Boreste',
      partLabel: 'Peça 6 • 2ª Turbina Metálica (Marco 6/10)',
      biome: 'canyon', phases: ['NIGHT'], weather: ['RAIN', 'ETHER_RAIN'],
      spot: { x: -10.8, z: -1.8 },
      regionLabel: 'Cânion • Abismo das Ruínas (Noite ou Chuva)',
      clue: 'Pesque no Eco sobre o Abismo das Ruínas à Noite ou durante Chuva / Chuva de Éter.',
      lore: 'Turbina gêmea selada para suportar pressão dupla — junto à primeira, equilibra o empuxo.'
    },
    {
      id: 'frag_rotors', stage: 7, icon: '🌀', mode: 'fish',
      name: 'Rotores de Liga Antiga',
      partLabel: 'Peça 7 • Hélices Giratórias das 2 Turbinas',
      biome: 'sunken_bell', phases: null, weather: null,
      spot: { x: 5.4, z: -6.6 },
      regionLabel: 'Santuário • Arco de Pedra Leste',
      clue: 'Navegue até o Santuário do Sino Afogado e pesque no Eco diante do Arco de Pedra Leste.',
      lore: 'Pás metálicas balanceadas com precisão milimétrica que cortam tanto água quanto vapor.'
    },
    {
      id: 'frag_boiler', stage: 8, icon: '🛢️', mode: 'explore',
      name: 'Caldeira & Dutos de Pressão',
      partLabel: 'Peça 8 • Caldeira Central & Dutos de Cobre',
      biome: 'sunken_bell', phases: null, weather: null,
      spot: { x: 5.5, y: 0.42, z: -10.6 },
      regionLabel: 'Santuário • Sob o Arco Leste (Exploração)',
      clue: 'Navegue de barco até debaixo do Arco de Pedra Leste no Santuário e recolha a relíquia cintilante.',
      lore: 'Reservatório de cobre e ferro que distribui pressão uniforme para ambas as turbinas metálicas.'
    },
    {
      id: 'frag_fins', stage: 9, icon: '💠', mode: 'fish',
      name: 'Estabilizadores & Farol de Proa',
      partLabel: 'Peça 9 • Aletas de Subida & Farol Âmbar',
      biome: 'sunken_bell', phases: ['DUSK', 'NIGHT'], weather: null,
      spot: { x: -5.6, z: -7.2 },
      regionLabel: 'Santuário • Torre do Sino (Entardecer / Noite)',
      clue: 'Pesque no Eco nas águas próximas à Torre do Sino Afogado ao Entardecer ou à Noite.',
      lore: 'Aletas hidrodinâmicas e farol de cristal âmbar indispensáveis para cavernas escuras.'
    },
    {
      id: 'frag_core', stage: 10, icon: '✨', mode: 'fish',
      name: 'Núcleo de Éter da Cachoeira',
      partLabel: 'Peça 10 • Núcleo de Éter (Barco Completo!)',
      biome: 'canyon', phases: ['DUSK', 'NIGHT'], weather: ['ETHER_RAIN'],
      spot: { x: -6.2, z: -6.5 },
      regionLabel: 'Cânion • Poço da Cachoeira (Entardecer / Noite / Éter)',
      clue: 'Pesque no Eco lendário próximo à base da Cachoeira ao Entardecer, à Noite ou sob Chuva de Éter.',
      lore: 'Coração azul-dourado que acorda as duas turbinas metálicas com potência para escalar a cachoeira rumo à Gruta Celestial.'
    }
  ];

  // 4 Lotes de Pistas sequenciais (3 em 3 + a última) que fazem os Fragmentos aparecerem no mapa
  const FRAGMENT_CLUE_PACKS = [
    { pack: 1, title: 'Lote 1 • Pistas #1–#3', stages: [1, 2, 3], price: 120, desc: 'Revela no mapa: Quilha, Casco e Proa (Área 1.0).' },
    { pack: 2, title: 'Lote 2 • Pistas #4–#6', stages: [4, 5, 6], price: 320, desc: 'Revela no mapa: Leme e as 2 Turbinas (Área 1.0).' },
    { pack: 3, title: 'Lote 3 • Pistas #7–#9', stages: [7, 8, 9], price: 650, desc: 'Revela no mapa: Rotores, Caldeira e Aletas (Área 1.1).' },
    { pack: 4, title: 'Lote 4 • Pista Final #10', stages: [10], price: 1200, desc: 'Revela no mapa o Núcleo de Éter da Cachoeira.' }
  ];

  const game = {
    biome: 'canyon',
    canyonBoatMode: false,
    passageCooldown: 0,
    arkIntroDone: false,
    woodPlanks: 0,
    woodBoatRepaired: false,
    unlockedCluePacks: 0,
    floatingPlanks: [],
    boat: {
      x: 8.8, y: 0.08, z: 10.6,
      vx: 0, vz: 0, speed: 0, yaw: Math.PI * 0.5,
      oarPhase: 0, lastOarIdx: 0, wakeTimer: 0,
      moveTarget: null, pendingInteract: null
    },
    biomeTravel: { active: false, target: null, phase: 'IDLE', t: 0 },
    timePhase: 'DAY', lightCur: null, lightSnap: true, waterSigns: [], waterSignT: 0, habitatToastT: 0, lastHabitat: null,
    ps1Filter: true, gfxMode: 'HD_RETRO', planetCurve: 0.00825, showSonar: false, coins: 0, bucket: [],
    rods: RODS, equippedRod: RODS[0],
    lures: LURES, equippedLure: LURES[1],
    rodEquipped: false,
    player: {
      x: ENTRANCE_POS.x, y: ENTRANCE_POS.y, z: ENTRANCE_POS.z, facing: 1,
      dirX: -1, dirZ: 0, viewDir: 'SIDE', activePose: 'IDLE0',
      rodDrawTimer: 0, missReactTimer: 0, scarfEnergy: 0.22,
      battleLean: 0, techPose: null, techPoseTimer: 0, jumpCritPoseTimer: 0, castElapsed: 0,
      walkPhase: 0, lastStepIdx: 0, moving: false,
      vx: 0, vz: 0, speed: 0, lean: 0, stuckTimer: 0, bestTargetD: Infinity,
      moveTarget: null, pendingInteract: null
    },
    upgrades: { bucketLv: 0, reelLv: 0, lineLv: 0, lureLv: 0, valueLv: 0 },
    materials: { coffee_beans: 0, frontier_herbs: 0, ether_salt: 0 },
    pantry: {},
    campBuff: null,
    shopTab: 'upgrades',
    state: 'IDLE',
    titleScreen: true, titleTimer: 0, titleFadePhase: 'IDLE', titleFadeT: 0, titleSavedNight: false,
    perfectCast: false,
    inHotspot: false,
    inEchoId: null,
    pastFragments: { found: [], installed: [], lastDeliveredId: null },
    shipyardFocus: { active: false, timer: 0, total: 0, isFinal: false, revTimer: 0, rotorAngle: 0, popTimer: 0, popStage: 0, sparkTimer: 0 },
    hotspot: { active: false, x: -3.4, z: 0.6, timer: 12, pulseTimer: 0 },
    legendary: { cooldown: 11 + Math.random() * 8, rippleTimer: 0 },
    respawnTimer: 0,
    weather: { type: 'CLEAR', timer: 55 + Math.random() * 35, dropTimer: 0 },
    xp: 0,
    rankLv: 1,
    storyStep: 0,
    claimedMilestones: [],
    order: { id: 'c1_canal', prog: 0, done: false },
    bestiary: {},
    targetFish: null,
    stalkFish: null,
    strikeActive: false,
    strikeAlertTimer: 0,
    attractPulseTimer: 0,
    targetSeqIdx: 0,
    techCombo: { seq: [], timer: 0, activeTech: null, activeTimer: 0, synergyTimer: 0 },
    tech: {
      score: 0, level: 0, lastInputAt: 0, elapsed: 0, graceTimer: 0,
      reelDownAt: 0, style: null, lastDir: null, lastScoredStyle: null, lastDoneStyle: null, sameStyleCount: 0, streak: 0,
      stepBuf: [],
      stepTimer: 0, stepTimerMax: 3.2,
      hadMistake: false, mistakeCount: 0, maxMistakes: 1, perfectSeqBonus: false, lastSynergyCrit: false, synergyCount: 0,
      unfocusedQueue: ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'],
      sincState: 'idle', sincStateTimer: 0, sincKeyLabel: '',
      feedback: 'Técnicas: pressione W / A / S / D em sequência',
      feedbackKind: 'idle', feedbackTimer: 0, sparkTimer: 0
    },
    fakeBite: { fish: null, timer: 0, cooldown: 0 },
    castPower: 0, castDir: 1, lastCastZone: 'YELLOW',
    aim: { x: -3.2, z: -0.4, reqPower: 0.45, outOfRange: false },
    lure: { x: 0.4, y: 1.5, z: 0.05, vx: 0, vy: 0, vz: 0, splash: 0, wakeTimer: 0, bobberDip: 0, bobberWobble: 0, bobberRecoil: 0, linePulse: 0, vibTimer: 0 },
    rodTilt: 0, padY: 0, reeling: false, swipeHist: [],
    fishes: [],
    birds: [
      { angle: 0, r: 6.2, y: 5.0, speed: 0.40 },
      { angle: 2.1, r: 7.4, y: 5.6, speed: 0.34 },
      { angle: 4.2, r: 5.0, y: 5.2, speed: 0.46 }
    ],
    fight: {
      fish: null, dist: 10, tension: 20, fishDir: 0, dirTimer: 0, graceTimer: 0,
      biteTimer: 0, biteMax: 1.5, wakeTimer: 0, dirX: -1, dirZ: 0, sideOffset: 0,
      sideVel: 0, burstTimer: 0, diveDepth: 0,
      round: 1, totalRounds: 1, roundTargetDist: 0.4, swapsInRound: 0, reqSwapsInRound: 1, catchRoll: null,
      isJumping: false, airT: 0, airDur: 0.95, jumpTimer: 2.5, lastOkTilt: false,
      jumpCritUsed: false, calmBonus: 0, hookSlowTimer: 0,
      jumpsLeft: 0, chainJumpTimer: 0, heavyDive: false, diveTimer: 0, diveCooldown: 4.5,
      specialCooldown: 4.5, runicShock: false, shockTimer: 0,
      armorBrace: false, braceTimer: 0, braceDir: 1
    },
    showcase: { active: false, sp: null, catchData: null, rec: null, timer: 0, elapsed: 0, camYaw: 0, wasFpMode: false, poseTier: 'SMALL' },
    hookStar: { x: 0, y: 0, z: 0, timer: 0 },
    hookWave: 0,
    jumpTimer: 3.2,
    extraRings: [],
    bannerTimer: 0,
    strikeTimer: 0,
    shakeTimer: 0,
    shakePower: 0,
    techWave: 0,
    aimZoneState: { lastText: '', timer: 0 },
    techPop: { tex: null, x: 0, y: 0, z: 0, timer: 0, maxTimer: 0.9, tint: [1, 1, 1] },
    techFloatingTexts: [],
    hitstopTimer: 0,
    fpAimKind: 'off',
    particles: [],
    fireflies: Array.from({ length: 14 }, (_, i) => ({
      x: -7.0 + (i % 7) * 1.4, y: 0.45 + (i % 3) * 0.45, z: -5.5 + Math.floor(i / 7) * 5.0, ph: i * 1.3
    })),
    butterflies: Array.from({ length: 6 }, (_, i) => ({
      cx: 4.9 + (i % 3) * 1.65, cz: -3.2 + Math.floor(i / 3) * 5.4,
      r: 0.65 + (i % 3) * 0.25, y: 1.85 + (i % 2) * 0.35, ph: i * 1.1, spd: 1.4 + (i % 3) * 0.45
    })),
    robotAnim: { waveT: 0, cheerT: 0, steamTimer: 0, wasNear: false },
    clouds: [
      { angle: -2.45, elev: 0.24, speed: 0.012, w: 6.8, h: 2.3 },
      { angle: -1.85, elev: 0.34, speed: 0.009, w: 5.4, h: 1.9 },
      { angle: -1.15, elev: 0.21, speed: 0.014, w: 7.4, h: 2.5 },
      { angle: -0.35, elev: 0.31, speed: 0.010, w: 6.0, h: 2.0 },
      { angle: 0.55,  elev: 0.26, speed: 0.013, w: 6.4, h: 2.1 },
      { angle: 1.55,  elev: 0.36, speed: 0.008, w: 5.2, h: 1.8 },
      { angle: 2.55,  elev: 0.22, speed: 0.011, w: 7.0, h: 2.2 }
    ],
    stars: Array.from({ length: 32 }, (_, i) => ({
      az: (i * 2.399) % (Math.PI * 2),
      elev: 0.16 + ((i * 7) % 13) * 0.042,
      ph: i * 1.7, spd: 2.0 + (i % 4) * 0.85,
      sz: 0.34 + (i % 3) * 0.16
    })),
    waterGlints: Array.from({ length: 22 }, (_, i) => ({
      x: -15.5 + ((i * 41) % 23) * 0.68,
      z: -8.5 + ((i * 53) % 25) * 0.70,
      ph: i * 1.1, spd: 2.5 + (i % 5) * 0.7,
      sz: 0.22 + (i % 3) * 0.08
    })),
    windMotes: Array.from({ length: 10 }, (_, i) => ({
      x: -4.0 + i * 1.35, y: 1.2 + (i % 4) * 0.55, z: -6.0 + (i % 5) * 2.6,
      spd: 0.85 + (i % 3) * 0.35, ph: i * 0.9
    })),
    trail: [],
    mistTimer: 0,
    currentTimer: 0,
    trailTimer: 0,
    showcaseSparkTimer: 0,
    impactFlashTimer: 0,
    walkRing: { x: 0, y: 0, z: 0, timer: 0 },
    vignetteFlash: { color: null, timer: 0 },
    crackleTimer: 0,
    emberTimer: 0,
    golemEvent: {
      phase: 'DORMANT', t: 0, leverAngle: -0.58, doorOpen: 0, riseT: 0,
      runeGlow: 0.15, dustTimer: 0
    },
    bellEvent: { phase: 'IDLE', t: 0, swayAmp: 0, cooldown: 0, ringPulseTimer: 0 },
    campaign: {
      c7Riscafio: false, c7Cascudo: false, sonarCalibrated: false,
      c8TrackedGlint: false,
      vesperMet: false, ruinSteleRead: false, amberClueFound: false, c9AmberCaught: false,
      bellRung: false, c10SovereignCaught: false, chronicleDone: false
    },
    birdThief: {
      state: 'IDLE',
      x: -4.8, y: 5.5, z: -3.5,
      startX: -4.8, startY: 5.5, startZ: -3.5,
      vx: 0, vy: 0, vz: 0,
      t: 0, dur: 4.2,
      cooldown: 4.5,
      stolenFish: null
    },
    savedCam: null,
    camRestoreTimer: 0
  };

  Object.defineProperty(game, 'isNight', {
    enumerable: true,
    configurable: true,
    get() { return game.timePhase === 'NIGHT'; },
    set(v) {
      const target = v ? 'NIGHT' : 'DAY';
      if (game.timePhase !== target) {
        game.timePhase = target;
        game.lightSnap = true;
      }
      syncTimeBadge();
    }
  });

  function getTimePhase() {
    return TIME_PHASE_INFO[game.timePhase] ? game.timePhase : 'DAY';
  }

  function getTimePhaseInfo(phase = getTimePhase()) {
    return TIME_PHASE_INFO[phase] || TIME_PHASE_INFO.DAY;
  }

  function getTimePhaseBadge() {
    const info = getTimePhaseInfo();
    return `${info.icon} ${info.label}`;
  }

  function getPhaseFaunaHint(phase = getTimePhase()) {
    return getTimePhaseInfo(phase).faunaHint || '';
  }

  function syncTimeBadge() {
    const tb = document.getElementById('timeBadge');
    if (!tb) return;
    const tpInfo = getTimePhaseInfo();
    tb.innerText = `${tpInfo.icon} ${tpInfo.label}`;
    tb.title = tpInfo.faunaHint;
    tb.className = `badge${tpInfo.badgeCls ? ' ' + tpInfo.badgeCls : ''}`;
  }

  function setTimePhase(phase, instant = false) {
    const next = TIME_PHASE_INFO[phase] ? phase : 'DAY';
    game.timePhase = next;
    game.lightSnap = Boolean(instant);
    syncTimeBadge();
    return next;
  }

  function advanceTimePhase() {
    const idx = TIME_PHASES.indexOf(getTimePhase());
    const next = TIME_PHASES[(idx + 1) % TIME_PHASES.length];
    setTimePhase(next, false);
    return next;
  }

  function getMicroHabitat(x, z) {
    const biomeKey = isSanctuary() ? 'sanctuary' : 'canyon';
    const hb = MICRO_HABITATS[biomeKey];
    const inRect = (r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
    if (isSanctuary()) {
      if (Math.hypot(x - BELL_TOWER_POS.x, z - BELL_TOWER_POS.z) < 6.8) return hb.ABYSS;
      if (inRect(hb.SHALLOWS.rect)) return hb.SHALLOWS;
      if (inRect(hb.ROCKY.rect)) return hb.ROCKY;
      return hb.OPEN;
    }
    if (inRect(hb.ABYSS.rect)) return hb.ABYSS;
    if (inRect(hb.SHALLOWS.rect)) return hb.SHALLOWS;
    if (inRect(hb.ROCKY.rect)) return hb.ROCKY;
    return hb.OPEN;
  }

  function getSpeciesEcology(sp) {
    return SPECIES_ECOLOGY[sp && sp.id] || { hab: 'OPEN' };
  }

  function getSpeciesTimeWeatherMult(sp) {
    const eco = getSpeciesEcology(sp);
    const pm = (eco.phase && eco.phase[getTimePhase()]) || 1.0;
    const wm = (eco.weather && eco.weather[game.weather.type]) || 1.0;
    return pm * wm;
  }

  function getPlayerWaterRef() {
    if (isSanctuary()) {
      return !game.rodEquipped ? { x: game.boat.x, z: game.boat.z } : { x: game.aim.x, z: game.aim.z };
    }
    if (game.rodEquipped && canFishHere()) {
      return { x: game.aim.x, z: game.aim.z };
    }
    return null;
  }

  function updateHabitatBadge() {
    const el = document.getElementById('habitatBadge');
    if (!el) return;
    const ref = getPlayerWaterRef();
    if (!ref) {
      el.classList.add('hidden');
      return;
    }
    const hab = getMicroHabitat(ref.x, ref.z);
    if (!hab) {
      el.classList.add('hidden');
      return;
    }
    el.innerText = `${hab.icon} ${hab.short}`;
    el.title = `${hab.name} — ${hab.hint}`;
    el.classList.remove('hidden');
  }

  function spawnWaterSign(x, z, kind = 'prism', opts = {}) {
    if (game.waterSigns.length >= 42) game.waterSigns.shift();
    const life = opts.life || 0.85;
    game.waterSigns.push({
      x, z, kind, life, maxLife: life,
      sz: opts.sz || 0.34,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2.2,
      tint: opts.tint || [0.72, 0.94, 1.0],
      alpha: opts.alpha || 0.85
    });
    if (!game.titleScreen && Audio.playWaterSignCue) {
      const dx = x - game.player.x, dz = z - game.player.z;
      const d = Math.hypot(dx, dz);
      if (d < 10.5) {
        const yawNow = fpMode ? fpYaw : camYaw;
        const rx = Math.cos(yawNow), rz = -Math.sin(yawNow);
        const pan = Math.max(-0.88, Math.min(0.88, (dx * rx + dz * rz) / Math.max(0.65, d)));
        Audio.playWaterSignCue(kind, d, pan);
      }
    }
  }

  function updateWaterSigns(dt) {
    for (let i = 0; i < game.waterSigns.length; i++) {
      const s = game.waterSigns[i];
      s.life -= dt;
      s.rot += s.spin * dt;
    }
    game.waterSigns = game.waterSigns.filter(s => s.life > 0);
    if (game.titleScreen) return;
    game.waterSignT -= dt;
    if (game.waterSignT <= 0) {
      game.waterSignT = 1.8 + Math.random() * 0.8;
      if (!isSanctuary()) {
        if (game.order && game.order.id === 'c8_vidralume' && !game.order.done) {
          const px = -6.8 + Math.random() * 4.0;
          const pz = -6.2 + Math.random() * 3.8;
          spawnWaterSign(px, pz, 'prism', { tint: [0.68, 0.90, 1.0], sz: 0.40, life: 1.0, alpha: 0.92 });
        }
        if (Math.random() < 0.55) {
          const rk = MICRO_HABITATS.canyon.ROCKY.rect;
          const bx = rk.minX + Math.random() * (rk.maxX - rk.minX);
          const bz = rk.minZ + Math.random() * (rk.maxZ - rk.minZ);
          game.particles.push({
            x: bx, y: -0.78, z: bz,
            vx: 0, vy: 0.58 + Math.random() * 0.25, vz: 0,
            life: 1.8, maxLife: 1.8, bubble: true, drop: true, ph: Math.random() * 6,
            tint: [0.68, 0.88, 0.96], ringTint: [0.76, 0.94, 0.98]
          });
        } else {
          const ab = MICRO_HABITATS.canyon.ABYSS.rect;
          const ax = ab.minX + Math.random() * (ab.maxX - ab.minX);
          const az = ab.minZ + Math.random() * (ab.maxZ - ab.minZ);
          game.extraRings.push({ x: ax, z: az, life: 0.92, decay: 0.65, scale: 1.25, alpha: 0.44, tint: [0.45, 0.78, 0.95] });
        }
      } else {
        if (game.order && game.order.id === 'c8_vidralume' && !game.order.done) {
          const ar = MICRO_HABITATS.sanctuary.SHALLOWS.rect;
          spawnWaterSign(ar.minX + Math.random() * (ar.maxX - ar.minX), ar.minZ + Math.random() * (ar.maxZ - ar.minZ), 'prism', { tint: [0.68, 0.90, 1.0], sz: 0.40, life: 1.0, alpha: 0.92 });
        }
        const hb = MICRO_HABITATS.sanctuary.ABYSS.rect;
        const ax = hb.minX + Math.random() * (hb.maxX - hb.minX);
        const az = hb.minZ + Math.random() * (hb.maxZ - hb.minZ);
        if (!isSanctuarySpotBlocked(ax, az, 0.6)) {
          game.extraRings.push({ x: ax, z: az, life: 0.92, decay: 0.65, scale: 1.25, alpha: 0.44, tint: [0.45, 0.84, 0.96] });
        }
      }
    }
  }

  let camYaw = 0.44, camPitch = 0.38, camDist = 12.6, camTarget = [-2.2, 0.9, -0.8], camPreset = 0, camFov = 50;
  let fpMode = false, lastThirdPreset = 0, fpYaw = 1.38, fpPitch = -0.30;

  function lerpAngle(a, b, k) {
    let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return a + d * k;
  }

  function getCameraPose(t = 0, sx = 0, sy = 0) {
    let ex, ey, ez, tx, ty, tz, fx, fy, fz;
    if (fpMode) {
      const spdNorm = !game.rodEquipped ? Math.min(1, (game.player.speed || 0) / 3.35) : 0;
      const headBob = Math.sin(game.player.walkPhase * 2) * 0.042 * spdNorm + Math.sin(t * 1.8) * 0.012 * (1 - spdNorm);
      ex = game.player.x + sx;
      ey = game.player.y + 1.38 + headBob + sy;
      ez = game.player.z;
      fx = -Math.sin(fpYaw) * Math.cos(fpPitch);
      fy = Math.sin(fpPitch);
      fz = -Math.cos(fpYaw) * Math.cos(fpPitch);
      tx = ex + fx; ty = ey + fy; tz = ez + fz;
    } else {
      ex = camTarget[0] + Math.sin(camYaw) * Math.cos(camPitch) * camDist + sx;
      ey = camTarget[1] + Math.sin(camPitch) * camDist + sy;
      ez = camTarget[2] + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
      tx = camTarget[0] + sx; ty = camTarget[1] + sy; tz = camTarget[2];
      fx = tx - ex; fy = ty - ey; fz = tz - ez;
      const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    }
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    return { ex, ey, ez, tx, ty, tz, fx, fy, fz, rx, ry, rz, ux, uy, uz };
  }

  function applyCamPreset(p) {
    camPreset = p;
    game.camRestoreTimer = 0;
    const btn = document.getElementById('btnCamPreset');
    if (p === 3) {
      fpMode = true;
      if (game.rodEquipped && game.state === 'IDLE') { fpYaw = 1.38; fpPitch = -0.30; }
      btn.innerText = '👁️ 1ª Pessoa';
    } else {
      fpMode = false;
      lastThirdPreset = p;
      if (p === 0) { camYaw = 0.44; camPitch = 0.38; camDist = 12.6; camTarget = [-2.2, 0.9, -0.8]; }
      else if (p === 1) { camYaw = -0.45; camPitch = 0.45; camDist = 14.2; camTarget = [-3.6, 1.3, -2.6]; }
      else { camYaw = 2.45; camPitch = 0.34; camDist = 9.2; camTarget = [6.3, 2.0, -0.5]; }
      btn.innerText = '🎥 Câmera';
    }
  }

  function toggleFirstPerson() {
    applyCamPreset(fpMode ? lastThirdPreset : 3);
    Audio.playUiBlip(fpMode ? 760 : 580);
    showBanner(fpMode ? '👁️ 1ª Pessoa (Arraste p/ olhar, Espaço p/ lançar)' : '🎥 3ª Pessoa', 1.5);
    updateHUD();
  }

  function getRankInfo(xp = game.xp) {
    let cur = RANKS[0];
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].xp) cur = RANKS[i];
    }
    const next = RANKS.find(r => r.lv === cur.lv + 1) || null;
    const prog = next ? Math.min(1, Math.max(0, (xp - cur.xp) / (next.xp - cur.xp))) : 1;
    return { cur, next, prog };
  }

  function grantXp(amount, sourceLabel = '') {
    if (!amount || amount <= 0) return 0;
    const prevLv = game.rankLv || getRankInfo().cur.lv;
    game.xp = Math.max(0, Math.floor((game.xp || 0) + amount));
    const info = getRankInfo(game.xp);
    game.rankLv = info.cur.lv;
    if (info.cur.lv > prevLv) {
      let bonusCoins = 0;
      for (let lv = prevLv + 1; lv <= info.cur.lv; lv++) {
        const rk = RANKS.find(r => r.lv === lv);
        if (rk) bonusCoins += rk.coins;
        if (lv === 2) game.showSonar = true;
      }
      if (bonusCoins > 0) game.coins += bonusCoins;
      Audio.playVictoryFanfare();
      flashVignette('#facc15', 0.48);
      triggerImpactFlash('gold', 0.45);
      spawnSplashBurst(game.player.x, game.player.y + 1.0, game.player.z, 16, [1.0, 0.90, 0.32], 3.0, 'star');
      showBanner(`⭐ NOVA PATENTE: Nv.${info.cur.lv} ${info.cur.name}!${bonusCoins ? ` (+🪙${bonusCoins})` : ''}`, 3.4);
    }
    return amount;
  }

  function getShopPrice(basePrice) {
    const disc = (game.rankLv >= 6 ? 0.85 : (game.rankLv >= 3 ? 0.90 : 1.0));
    return Math.max(10, Math.round(basePrice * disc));
  }

  function getBucketMax() { return [5, 8, 12, 16, 20][game.upgrades.bucketLv] || 5; }
  function getReelMult() {
    const rankBonus = game.rankLv >= 6 ? 1.25 : (game.rankLv >= 4 ? 1.15 : 1.0);
    return game.equippedRod.reelMult * (1 + game.upgrades.reelLv * 0.15) * rankBonus;
  }
  function getTensionMult() {
    const buffMult = game.campBuff === 'frontier_stew' ? 0.80 : 1.0;
    return game.equippedRod.tensionMult * Math.pow(0.88, game.upgrades.lineLv) * buffMult;
  }
  function getGraceDur() { return 0.75 + game.upgrades.lineLv * 0.15; }
  function getRarityIndex(sp) {
    if (!sp) return 0;
    if (sp.type === 'LENDÁRIO') return 3;
    if (sp.type === 'ÚNICO') return 2;
    if (sp.type === 'RARO') return 1;
    return 0;
  }
  function getFishSizeFactor(sp, catchRoll) {
    const gradeScale = catchRoll ? (catchRoll.scaleMult || 1.0) : 1.0;
    const bodyScale = Math.pow(Math.max(0.6, ((sp && sp.baseCm) || 35) / 40), 0.22);
    return gradeScale * bodyScale;
  }
  function computeBattleRounds(sp, wDist, catchRoll) {
    const rIdx = getRarityIndex(sp);
    const rarityBase = [1.0, 1.45, 1.95, 2.45][rIdx] || 1.0;
    const distScale = Math.pow(Math.max(0.45, (wDist || 4.0) / 4.2), 0.72);
    const sizeScale = getFishSizeFactor(sp, catchRoll);
    return Math.max(2, Math.round(rarityBase * (0.65 + 0.55 * distScale) * sizeScale));
  }
  function getReactionWindow(sp, catchRoll) {
    const rIdx = getRarityIndex(sp);
    const base = [0.58, 0.45, 0.35, 0.27][rIdx] || 0.50;
    const spd = (sp && sp.speed) || 1.0;
    const sizeScale = getFishSizeFactor(sp, catchRoll);
    const raw = base / ((0.85 + 0.15 * spd) * Math.pow(sizeScale, 0.35)) + game.upgrades.lineLv * 0.04;
    return Math.max(0.22, Math.min(0.68, raw));
  }
  function getDirChangeInterval(sp, catchRoll, round = 1) {
    const rIdx = getRarityIndex(sp);
    const spd = (sp && sp.speed) || 1.0;
    const sizeScale = getFishSizeFactor(sp, catchRoll);
    const roundHeat = 1 + Math.max(0, round - 1) * 0.10;
    const agi = spd * (1 + rIdx * 0.22) * (0.90 + 0.12 * sizeScale) * roundHeat;
    return Math.max(0.62, (1.35 + Math.random() * 0.90) / agi);
  }
  function getRoundTargetDist() {
    const tot = Math.max(1, game.fight.totalRounds || 1);
    const r = Math.min(tot, game.fight.round || 1);
    if (r >= tot) return 0.4;
    const startD = Math.max(3.6, game.fight.startDist || game.fight.dist || 8.0);
    return Math.max(0.55, +(startD * (1 - r / tot)).toFixed(2));
  }
  function advanceBattleRound(f, clampToTarget = true) {
    const tot = Math.max(1, game.fight.totalRounds || 1);
    if (game.fight.round >= tot) return false;
    const reachedDist = getRoundTargetDist();
    if (clampToTarget) game.fight.dist = reachedDist;
    game.fight.round += 1;
    game.fight.swapsInRound = 0;
    game.fight.roundTargetDist = getRoundTargetDist();
    game.fight.tension = Math.max(8, game.fight.tension - 12);
    game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
    game.fight.dirTimer = getDirChangeInterval(f && f.sp, game.fight.catchRoll, game.fight.round);
    game.fight.graceTimer = getReactionWindow(f && f.sp, game.fight.catchRoll) * 1.15;
    game.fight.burstTimer = 0.65;
    game.fight.lastOkTilt = false;
    Audio.playCounterSuccess();
    spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 10, [0.45, 0.98, 0.85], 2.5);
    return true;
  }
  function getAttractRadius() {
    const rankBonus = game.rankLv >= 2 ? 1.10 : 1.0;
    const weatherBonus = game.weather.type === 'ETHER_RAIN' ? 1.25 : 1.0;
    const pulseBonus = (game.attractPulseTimer || 0) > 0 ? 1.18 : 1.0;
    return (2.6 + game.upgrades.lureLv * 0.85) * rankBonus * weatherBonus * pulseBonus;
  }
  function getLureBehaviorEffect(lure, sp) {
    const none = {
      matched: false, kind: null, attractMult: 1.0, obsMult: 1.0, approachMult: 1.0,
      pauseMult: 1.0, nibbleDelta: 0, fakeDelta: 0, calmSpook: false, priorityBoost: 0
    };
    if (!lure || !sp || !lure.behaviorTrait) return none;
    const tr = lure.behaviorTrait;
    const beh = getSpeciesBehavior(sp);
    const inTargetSp = Array.isArray(tr.targetSpecies) && tr.targetSpecies.includes(sp.id);
    const isSig = Array.isArray(tr.signatureSpecies) && tr.signatureSpecies.includes(sp.id);
    if (tr.kind === 'CALM_CAUTIOUS') {
      const matched = inTargetSp || (Array.isArray(tr.targetProfiles) && tr.targetProfiles.includes(beh.profile));
      if (!matched) return none;
      return {
        matched: true, kind: 'CALM_CAUTIOUS',
        attractMult: isSig ? 1.28 : 1.18,
        obsMult: isSig ? 0.56 : 0.66,
        approachMult: 1.08,
        pauseMult: 0.78,
        nibbleDelta: -1,
        fakeDelta: -1,
        calmSpook: true,
        priorityBoost: isSig ? 1.05 : 0.72
      };
    }
    if (tr.kind === 'TRIGGER_PREDATOR') {
      const matched = inTargetSp || (Array.isArray(tr.targetProfiles) && tr.targetProfiles.includes(beh.profile));
      if (!matched) return none;
      return {
        matched: true, kind: 'TRIGGER_PREDATOR',
        attractMult: isSig ? 1.32 : 1.20,
        obsMult: isSig ? 0.50 : 0.62,
        approachMult: isSig ? 1.48 : 1.35,
        pauseMult: 0.64,
        nibbleDelta: -1,
        fakeDelta: -1,
        calmSpook: false,
        priorityBoost: isSig ? 1.05 : 0.72
      };
    }
    if (tr.kind === 'DEEP_VIBRATION') {
      const matched = inTargetSp || (typeof sp.y === 'number' && sp.y <= -0.80) || sp.type === 'LENDÁRIO';
      if (!matched) return none;
      return {
        matched: true, kind: 'DEEP_VIBRATION',
        attractMult: isSig ? 1.52 : 1.38,
        obsMult: isSig ? 0.68 : 0.76,
        approachMult: 1.25,
        pauseMult: 0.80,
        nibbleDelta: 0,
        fakeDelta: -1,
        calmSpook: false,
        priorityBoost: isSig ? 1.45 : 1.10
      };
    }
    return none;
  }
  function getAttractRadiusForFish(f) {
    const baseR = getAttractRadius();
    if (!f || !f.sp) return baseR;
    const eff = getLureBehaviorEffect(game.equippedLure, f.sp);
    return baseR * (eff.matched ? eff.attractMult : 1.0);
  }
  function getBiteMult() { return 1 + game.upgrades.lureLv * 0.20; }
  function getValueMult() {
    const rankBonus = game.rankLv >= 6 ? 0.20 : (game.rankLv >= 3 ? 0.10 : 0);
    return 1 + game.upgrades.valueLv * 0.20 + rankBonus;
  }

  function flashVignette(color, sec = 0.28) {
    game.vignetteFlash = { color, timer: sec };
  }

  function triggerImpactFlash(kind = 'gold', dur = 0.36) {
    const el = document.getElementById('impactFlash');
    el.className = `impact-flash impact-flash-${kind}`;
    el.style.opacity = '0.92';
    game.impactFlashTimer = dur;
  }

  const TECH_STEP_TIMEOUT_HIGH = 2.4;
  const TECH_STEP_TIMEOUT_NORMAL = 3.2;

  function hasLureTechSynergy(styleKey) {
    return Boolean(styleKey && game.equippedLure && Array.isArray(game.equippedLure.bonusStyles) && game.equippedLure.bonusStyles.includes(styleKey));
  }

  function getTechStepTimeout() {
    const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
    const base = (tf && (tf.sp.type === 'LENDÁRIO' || tf.sp.type === 'ÚNICO')) ? TECH_STEP_TIMEOUT_HIGH : TECH_STEP_TIMEOUT_NORMAL;
    return base + (game.campBuff === 'canyon_roast' ? 0.8 : 0);
  }

  function resetTechState() {
    game.targetFish = null;
    game.targetSeqIdx = 0;
    game.stalkFish = null;
    game.strikeActive = false;
    game.strikeAlertTimer = 0;
    game.attractPulseTimer = 0;
    if (game.lure) {
      game.lure.bobberDip = 0;
      game.lure.bobberWobble = 0;
      game.lure.bobberRecoil = 0;
      game.lure.linePulse = 0;
      game.lure.vibTimer = 0;
    }
    game.techCombo = { seq: [], timer: 0, activeTech: null, activeTimer: 0, synergyTimer: 0 };
    game.tech = {
      score: 0, level: 0, lastInputAt: 0, elapsed: 0, graceTimer: 0,
      reelDownAt: 0, style: null, lastDir: null, lastScoredStyle: null, lastDoneStyle: null, sameStyleCount: 0, streak: 0,
      stepBuf: [],
      stepTimer: 0, stepTimerMax: TECH_STEP_TIMEOUT_NORMAL,
      hadMistake: false, mistakeCount: 0, maxMistakes: 1, perfectSeqBonus: false, lastSynergyCrit: false, synergyCount: 0,
      unfocusedQueue: ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'],
      sincState: 'idle', sincStateTimer: 0, sincKeyLabel: '',
      feedback: 'Técnicas: pressione W / A / S / D em sequência',
      feedbackKind: 'idle', feedbackTimer: 0, sparkTimer: 0
    };
  }

  function getTechWindow(lv = game.tech.level) {
    const table = [
      { min: 0.45, max: 1.35, spam: 0.26, grace: 2.75 },
      { min: 0.56, max: 1.26, spam: 0.34, grace: 2.60 },
      { min: 0.64, max: 1.20, spam: 0.38, grace: 2.45 },
      { min: 0.70, max: 1.16, spam: 0.42, grace: 2.35 },
      { min: 0.74, max: 1.14, spam: 0.46, grace: 2.25 }
    ];
    const base = table[Math.min(4, Math.max(0, lv))];
    const lr = game.equippedLure;
    const rankExtra = game.rankLv >= 4 ? 0.08 : 0;
    const extra = (lr.id === 'rune' ? 0.10 : 0) + rankExtra;
    return {
      min: Math.max(base.spam + 0.05, base.min - extra * 0.5),
      max: Math.min(BOF_BAR_MAX - 0.05, base.max + extra * 0.5),
      spam: base.spam,
      grace: base.grace + (lr.graceBonus || 0)
    };
  }

  function getWaterRegion(x, z) {
    if (isSanctuary()) {
      if (Math.hypot(x - BELL_TOWER_POS.x, z - BELL_TOWER_POS.z) < 6.8) return 'drowned_belfry';
      if (x >= 0.0 && x <= 11.8 && z <= -6.8 && z >= -16.8) return 'sunken_arch';
      if (x <= -14.0) return 'sunken_colonnade';
      return 'sanctuary_basin';
    }
    const gp = LEGEND_ZONES.golem_pool;
    if (x >= gp.minX && x <= gp.maxX && z >= gp.minZ && z <= gp.maxZ) return 'golem_pool';
    const ra = LEGEND_ZONES.ruins_abyss;
    if (x >= ra.minX && x <= ra.maxX && z >= ra.minZ && z <= ra.maxZ) return 'ruins_abyss';
    return 'normal';
  }

  function getEffectiveTechForFish(f) {
    const bonus = (f.sp.reqTech && game.techCombo.activeTimer > 0 && game.techCombo.activeTech === f.sp.reqTech) ? 1 : 0;
    return game.tech.level + bonus;
  }

  function cycleOwnedLure() {
    if (game.state !== 'IDLE') {
      Audio.playErrorBeep();
      showBanner('⚠️ Recolha a linha antes de trocar a isca!', 1.2);
      return;
    }
    const owned = game.lures.filter(l => l.owned);
    const cur = owned.findIndex(l => l.id === game.equippedLure.id);
    const next = owned[(cur + 1) % owned.length];
    game.equippedLure = next;
    Audio.playUiBlip(760);
    updateHUD();
    showBanner(`${next.icon} Isca: ${next.name} (${next.zone})`, 1.25);
  }

  function equipLureByIndex(idx) {
    const lure = game.lures[idx];
    if (!lure) return;
    if (game.state !== 'IDLE') {
      Audio.playErrorBeep();
      showBanner('⚠️ Recolha a linha antes de trocar a isca!', 1.2);
      return;
    }
    if (!lure.owned) {
      Audio.playErrorBeep();
      showBanner(`🔒 Compre ${lure.name} (🪙 ${lure.price}) na Oficina do Ark!`, 1.35);
      return;
    }
    game.equippedLure = lure;
    Audio.playUiBlip(760);
    updateHUD();
    showBanner(`${lure.icon} Isca: ${lure.name} (${lure.zone})`, 1.25);
  }

  function activateWaterfallLever() {
    if (game.golemEvent.phase !== 'DORMANT') return;
    game.golemEvent.phase = 'LEVER_PULL';
    game.golemEvent.t = 0;
    game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
    game.camRestoreTimer = 0;
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    game.shakeTimer = 0.32; game.shakePower = 0.12;
    flashVignette('#22d3ee', 0.35);
    spawnSplashBurst(LEVER_POS.x, LEVER_POS.y + 0.45, LEVER_POS.z, 12, [0.22, 0.98, 0.92], 2.5);
    Audio.playLeverActivate();
    showBanner('⚙️ Mecanismo antigo ativado!', 1.5);
    if (game.order && game.order.id === 'c5_golem' && !game.order.done) {
      game.order.prog = 1;
      game.order.done = true;
      setTimeout(() => showBanner('📜 Contrato "Segredo da Cachoeira" pronto! Resgate com o Ark!', 2.2), 1600);
    }
    saveProgress();
    updateHUD();
  }

  function saveProgress() {
    try {
      if (typeof localStorage === 'undefined') return;
      const data = {
        coins: game.coins,
        xp: game.xp,
        rankLv: game.rankLv,
        storyStep: game.storyStep,
        claimedMilestones: game.claimedMilestones,
        isNight: game.isNight,
        timePhase: game.timePhase,
        showSonar: !!game.showSonar,
        upgrades: game.upgrades,
        materials: game.materials,
        pantry: game.pantry,
        campBuff: game.campBuff,
        ownedRods: game.rods.filter(r => r.owned).map(r => r.id),
        equippedRodId: game.equippedRod.id,
        ownedLures: game.lures.filter(l => l.owned).map(l => l.id),
        equippedLureId: game.equippedLure.id,
        golemAwakened: game.golemEvent.phase === 'AWAKENED',
        campaign: { ...game.campaign },
        pastFragments: {
          found: [...game.pastFragments.found],
          installed: [...game.pastFragments.installed],
          lastDeliveredId: game.pastFragments.lastDeliveredId || null
        },
        arkIntroDone: Boolean(game.arkIntroDone),
        woodPlanks: Math.max(0, Math.min(WOOD_PLANKS_NEEDED, Math.floor(game.woodPlanks || 0))),
        woodBoatRepaired: Boolean(game.woodBoatRepaired),
        unlockedCluePacks: Math.max(0, Math.min(FRAGMENT_CLUE_PACKS.length, Math.floor(game.unlockedCluePacks || 0))),
        canyonBoatMode: Boolean(game.canyonBoatMode),
        biome: game.biome,
        boatX: game.boat.x,
        boatZ: game.boat.z,
        boatYaw: game.boat.yaw,
        order: game.order,
        bestiary: game.bestiary,
        bucket: game.bucket.map(b => ({
          spId: b.sp.id, cm: b.cm, kg: b.kg, grade: b.grade,
          badge: b.badge, val: b.val, scaleMult: b.scaleMult
        }))
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function loadProgress() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        ensureFloatingPlanks();
        return;
      }
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;
      if (typeof data.coins === 'number') game.coins = Math.max(0, Math.floor(data.coins));
      if (typeof data.xp === 'number') game.xp = Math.max(0, Math.floor(data.xp));
      game.rankLv = getRankInfo(game.xp).cur.lv;
      if (typeof data.storyStep === 'number') {
        game.storyStep = Math.max(0, Math.min(STORY_CONTRACTS.length, Math.floor(data.storyStep)));
      }
      if (Array.isArray(data.claimedMilestones)) {
        game.claimedMilestones = data.claimedMilestones.filter(id => BESTIARY_MILESTONES.some(m => m.id === id));
      }
      if (typeof data.timePhase === 'string' && TIME_PHASE_INFO[data.timePhase]) setTimePhase(data.timePhase, true);
      else if (typeof data.isNight === 'boolean') setTimePhase(data.isNight ? 'NIGHT' : 'DAY', true);
      if (typeof data.showSonar === 'boolean') game.showSonar = data.showSonar;
      if (game.rankLv >= 2 && data.showSonar === undefined) game.showSonar = true;
      if (data.upgrades && typeof data.upgrades === 'object') {
        Object.keys(game.upgrades).forEach(k => {
          if (typeof data.upgrades[k] === 'number') game.upgrades[k] = data.upgrades[k];
        });
      }
      if (data.materials && typeof data.materials === 'object') {
        Object.keys(game.materials).forEach(k => {
          if (typeof data.materials[k] === 'number') game.materials[k] = Math.max(0, Math.floor(data.materials[k]));
        });
      }
      if (data.pantry && typeof data.pantry === 'object') {
        game.pantry = data.pantry;
      }
      if (typeof data.campBuff === 'string' && CAMPFIRE_RECIPES.some(r => r.id === data.campBuff)) {
        game.campBuff = data.campBuff;
      }
      if (Array.isArray(data.ownedRods)) {
        game.rods.forEach(r => { if (data.ownedRods.includes(r.id)) r.owned = true; });
      }
      if (data.equippedRodId) {
        const er = game.rods.find(r => r.id === data.equippedRodId && r.owned);
        if (er) game.equippedRod = er;
      }
      if (Array.isArray(data.ownedLures)) {
        game.lures.forEach(l => { if (data.ownedLures.includes(l.id)) l.owned = true; });
      }
      if (data.equippedLureId) {
        const el = game.lures.find(l => l.id === data.equippedLureId && l.owned);
        if (el) game.equippedLure = el;
      }
      if (data.golemAwakened) {
        game.golemEvent = {
          phase: 'AWAKENED', t: 0, leverAngle: 0.58, doorOpen: 1, riseT: 1,
          runeGlow: 0.9, dustTimer: 0
        };
      }
      if (data.campaign && typeof data.campaign === 'object') {
        Object.keys(game.campaign).forEach(k => {
          if (typeof data.campaign[k] === 'boolean') game.campaign[k] = data.campaign[k];
        });
      }
      if (data.pastFragments && typeof data.pastFragments === 'object') {
        const validIds = new Set(PAST_FRAGMENTS.map(f => f.id));
        const inst = Array.isArray(data.pastFragments.installed)
          ? Array.from(new Set(data.pastFragments.installed.filter(id => validIds.has(id))))
          : [];
        const fnd = Array.isArray(data.pastFragments.found)
          ? Array.from(new Set([...inst, ...data.pastFragments.found.filter(id => validIds.has(id))]))
          : [...inst];
        game.pastFragments = {
          found: fnd,
          installed: inst,
          lastDeliveredId: validIds.has(data.pastFragments.lastDeliveredId) ? data.pastFragments.lastDeliveredId : null
        };
      }
      // Backwards-compatible migration for legacy saves
      const legacyProgress = data.biome === 'sunken_bell' || game.storyStep >= 1 || game.pastFragments.found.length > 0;
      game.arkIntroDone = typeof data.arkIntroDone === 'boolean' ? data.arkIntroDone : legacyProgress;
      game.woodBoatRepaired = typeof data.woodBoatRepaired === 'boolean' ? data.woodBoatRepaired : legacyProgress;
      game.woodPlanks = typeof data.woodPlanks === 'number'
        ? Math.max(0, Math.min(WOOD_PLANKS_NEEDED, Math.floor(data.woodPlanks)))
        : (game.woodBoatRepaired ? WOOD_PLANKS_NEEDED : 0);
      if (typeof data.unlockedCluePacks === 'number') {
        game.unlockedCluePacks = Math.max(0, Math.min(FRAGMENT_CLUE_PACKS.length, Math.floor(data.unlockedCluePacks)));
      } else if (game.pastFragments.found.length > 0) {
        const maxStage = game.pastFragments.found.reduce((mx, id) => {
          const fr = PAST_FRAGMENTS.find(f => f.id === id);
          return Math.max(mx, fr ? fr.stage : 0);
        }, 0);
        game.unlockedCluePacks = maxStage >= 10 ? 4 : (maxStage >= 7 ? 3 : (maxStage >= 4 ? 2 : (maxStage >= 1 ? 1 : 0)));
      }
      game.canyonBoatMode = Boolean(data.canyonBoatMode) && game.woodBoatRepaired;
      if (game.storyStep >= 7) game.campaign.sonarCalibrated = true;
      if (game.storyStep >= 10) game.campaign.chronicleDone = true;
      game.biome = (data.biome === 'sunken_bell' && game.woodBoatRepaired) ? 'sunken_bell' : 'canyon';
      if (typeof data.boatX === 'number' && typeof data.boatZ === 'number') {
        const bb = isSanctuary() ? BIOMES.sunken_bell.boatBounds : BIOMES.canyon.boatBounds;
        game.boat.x = Math.max(bb.minX, Math.min(bb.maxX, data.boatX));
        game.boat.z = Math.max(bb.minZ, Math.min(bb.maxZ, data.boatZ));
      } else {
        game.boat.x = isSanctuary() ? 8.8 : BOAT_POS.x;
        game.boat.z = isSanctuary() ? 10.6 : BOAT_POS.z;
      }
      if (typeof data.boatYaw === 'number') game.boat.yaw = data.boatYaw;
      if (isSanctuary()) {
        game.canyonBoatMode = false;
        game.player.x = game.boat.x;
        game.player.y = 0.24;
        game.player.z = game.boat.z;
        game.rodEquipped = true;
        if (game.aim) {
          game.aim.x = Math.max(-23.0, Math.min(16.0, game.boat.x - 4.2));
          game.aim.z = Math.max(-19.5, Math.min(15.5, game.boat.z));
        }
      } else if (game.canyonBoatMode) {
        game.player.x = game.boat.x;
        game.player.y = 0.24;
        game.player.z = game.boat.z;
        game.rodEquipped = false;
      } else if (game.arkIntroDone) {
        game.player.x = 1.65; game.player.y = 0.54; game.player.z = 0.05;
        game.rodEquipped = true;
      }
      if (data.bestiary && typeof data.bestiary === 'object') {
        game.bestiary = data.bestiary;
      }
      const allOrders = [...STORY_CONTRACTS, ...ORDER_POOL];
      if (data.order && typeof data.order === 'object' && allOrders.some(o => o.id === data.order.id)) {
        game.order = {
          id: data.order.id,
          prog: Math.max(0, Math.floor(data.order.prog || 0)),
          done: !!data.order.done
        };
      }
      if (game.storyStep === 6 && !STORY_CONTRACTS.some(o => o.id === game.order.id)) {
        game.order = { id: 'c7_sonar', prog: 0, done: false };
      }
      if (game.order.id === 'c5_golem' && game.golemEvent.phase === 'AWAKENED') {
        game.order.prog = 1;
        game.order.done = true;
      }
      syncCampaignOrderProgress(null, true);
      if (Array.isArray(data.bucket)) {
        game.bucket = data.bucket.map(b => {
          const sp = SPECIES.find(s => s.id === b.spId);
          if (!sp) return null;
          return {
            sp, tex: sp.tex, cm: b.cm || sp.avgCm || sp.baseCm, kg: b.kg || sp.baseKg,
            grade: b.grade || 'Normal', badge: b.badge || sp.type,
            val: b.val || sp.val, scaleMult: b.scaleMult || 1.0
          };
        }).filter(Boolean);
      }
      ensureFloatingPlanks();
    } catch (e) {}
  }

  function resetSaveProgress() {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY); } catch (e) {}
    game.biome = 'canyon';
    game.canyonBoatMode = false;
    game.passageCooldown = 0;
    game.arkIntroDone = false;
    game.woodPlanks = 0;
    game.woodBoatRepaired = false;
    game.unlockedCluePacks = 0;
    game.floatingPlanks = [];
    game.boat.x = BOAT_POS.x; game.boat.z = BOAT_POS.z; game.boat.vx = 0; game.boat.vz = 0;
    game.boat.speed = 0; game.boat.yaw = Math.PI * 0.5;
    game.boat.moveTarget = null; game.boat.pendingInteract = null;
    game.player.x = ENTRANCE_POS.x; game.player.y = ENTRANCE_POS.y; game.player.z = ENTRANCE_POS.z;
    game.player.dirX = -1; game.player.dirZ = 0; game.player.viewDir = 'SIDE';
    game.player.rodDrawTimer = 0; game.player.missReactTimer = 0;
    game.player.techPoseTimer = 0; game.player.techPose = null;
    game.player.jumpCritPoseTimer = 0; game.player.battleLean = 0; game.player.castElapsed = 0;
    game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
    game.player.moveTarget = null; game.player.pendingInteract = null;
    game.rodEquipped = false;
    if (game.aim) { game.aim.x = -5.5; game.aim.z = 0; }
    game.coins = 0;
    game.xp = 0;
    game.rankLv = 1;
    game.storyStep = 0;
    game.claimedMilestones = [];
    setTimePhase('DAY', true);
    game.bucket = [];
    game.upgrades = { bucketLv: 0, reelLv: 0, lineLv: 0, lureLv: 0, valueLv: 0 };
    game.materials = { coffee_beans: 0, frontier_herbs: 0, ether_salt: 0 };
    game.pantry = {};
    game.campBuff = null;
    game.rods.forEach(r => { r.owned = (r.id === 'bamboo'); });
    game.equippedRod = game.rods[0];
    game.lures.forEach(l => { l.owned = (l.id === 'popper' || l.id === 'minnow'); });
    game.equippedLure = game.lures[1];
    game.bestiary = {};
    game.order = { id: STORY_CONTRACTS[0].id, prog: 0, done: false };
    game.golemEvent = { phase: 'DORMANT', t: 0, leverAngle: -0.58, doorOpen: 0, riseT: 0, runeGlow: 0.15, dustTimer: 0 };
    game.bellEvent = { phase: 'IDLE', t: 0, swayAmp: 0, cooldown: 0, ringPulseTimer: 0 };
    game.campaign = {
      c7Riscafio: false, c7Cascudo: false, sonarCalibrated: false,
      c8TrackedGlint: false,
      vesperMet: false, ruinSteleRead: false, amberClueFound: false, c9AmberCaught: false,
      bellRung: false, c10SovereignCaught: false, chronicleDone: false
    };
    game.pastFragments = { found: [], installed: [], lastDeliveredId: null };
    game.inEchoId = null;
    game.shipyardFocus = { active: false, timer: 0, total: 0, isFinal: false, revTimer: 0, rotorAngle: 0, popTimer: 0, popStage: 0, sparkTimer: 0 };
    game.legendary = { cooldown: 11 + Math.random() * 8, rippleTimer: 0 };
    game.waterSigns = [];
    game.waterSignT = 0;
    game.inHotspot = false;
    if (game.state === 'SHOWCASE') { game.state = 'IDLE'; game.showcase.active = false; }
    ensureFloatingPlanks();
    spawnFishes(false);
    updateAimReqPower();
    updateHUD();
    closeModal();
    showBanner('🗑️ Progresso reiniciado! Fale com o Ark (!) no acampamento.', 2.0);
  }

  // --- Progressão Sequencial, Tábuas de Madeira, Pistas (3+3+3+1) & Barco Navegável 1.0 ---
  function isRodUnlocked(idx) {
    if (idx <= 0) return true;
    const prev = game.rods[idx - 1];
    return Boolean(prev && prev.owned);
  }
  function isLureUnlocked(idx) {
    if (idx <= 0) return true;
    const prev = game.lures[idx - 1];
    return Boolean(prev && prev.owned);
  }
  function getFragmentPackIndex(stage) {
    if (stage <= 3) return 1;
    if (stage <= 6) return 2;
    if (stage <= 9) return 3;
    return 4;
  }
  function isFragmentClueUnlocked(frag) {
    if (!frag) return false;
    return (game.unlockedCluePacks || 0) >= getFragmentPackIndex(frag.stage);
  }
  function shouldShowArkBang() {
    if (!game.arkIntroDone) return true;
    if (!game.woodBoatRepaired && game.woodPlanks >= WOOD_PLANKS_NEEDED) return true;
    if (getCarriedFragments().length > 0) return true;
    return false;
  }
  function buyCluePack(packNum) {
    const def = FRAGMENT_CLUE_PACKS.find(p => p.pack === packNum);
    if (!def) return false;
    if (game.unlockedCluePacks >= packNum) return false;
    if (packNum !== game.unlockedCluePacks + 1) {
      Audio.playErrorBeep();
      showBanner(`🔒 Compre antes o Lote ${packNum - 1} de pistas!`, 1.6);
      return false;
    }
    const price = getShopPrice(def.price);
    if (game.coins < price) {
      Audio.playErrorBeep();
      showBanner(`🪙 Precisa de ${price} moedas para o ${def.title}!`, 1.5);
      return false;
    }
    game.coins -= price;
    game.unlockedCluePacks = packNum;
    if (Audio.playSonarCalibrate) Audio.playSonarCalibrate();
    else Audio.playUpgradeBuy();
    Audio.playRobotReaction('cheer');
    game.robotAnim.cheerT = 1.5;
    flashVignette('#c084fc', 0.36);
    spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 14, [0.92, 0.72, 1.0], 2.7, 'star');
    showBanner(`🗺️ ${def.title} desbloqueado! Novos Fragmentos do Passado surgiram no mapa!`, 2.6);
    saveProgress();
    updateHUD();
    return true;
  }
  const PLANK_SPOTS = [
    { x: -1.8, z: -0.9 }, { x: -2.6, z: 0.7 }, { x: -1.7, z: 1.7 },
    { x: -3.2, z: -0.3 }, { x: -2.4, z: -2.4 }, { x: -2.9, z: 2.8 }
  ];
  function ensureFloatingPlanks() {
    if (game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) {
      game.floatingPlanks = [];
      return;
    }
    const need = Math.min(3, WOOD_PLANKS_NEEDED - game.woodPlanks);
    while (game.floatingPlanks.length > need) game.floatingPlanks.pop();
    let tries = 0;
    while (game.floatingPlanks.length < need && tries < 24) {
      tries++;
      const sp = PLANK_SPOTS[(game.floatingPlanks.length + tries) % PLANK_SPOTS.length];
      const px = sp.x + (Math.random() - 0.5) * 0.55;
      const pz = sp.z + (Math.random() - 0.5) * 0.55;
      if (game.floatingPlanks.some(p => Math.hypot(p.x - px, p.z - pz) < 1.15)) continue;
      game.floatingPlanks.push({
        id: `plank_${Date.now()}_${tries}_${Math.floor(Math.random() * 999)}`,
        x: px, z: pz, rot: Math.random() * Math.PI * 2, phase: Math.random() * Math.PI * 2
      });
    }
  }
  function getFloatingPlankAt(x, z) {
    if (isSanctuary() || game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) return null;
    for (let i = 0; i < game.floatingPlanks.length; i++) {
      const pl = game.floatingPlanks[i];
      if (Math.hypot(x - pl.x, z - pl.z) <= 1.48) return pl;
    }
    return null;
  }
  function awardWoodPlank(wx = game.lure.x, wz = game.lure.z, source = 'drift') {
    if (game.woodBoatRepaired || game.woodPlanks >= WOOD_PLANKS_NEEDED) return false;
    game.woodPlanks = Math.min(WOOD_PLANKS_NEEDED, (game.woodPlanks || 0) + 1);
    if (Audio.playClueChime) Audio.playClueChime();
    else Audio.playUiBlip(820);
    spawnSplashBurst(wx, 0.12, wz, 10, [1.0, 0.84, 0.36], 2.2, 'star');
    flashVignette('#f59e0b', 0.25);
    const done = game.woodPlanks >= WOOD_PLANKS_NEEDED;
    showBanner(
      done
        ? `🪵 Tábua de Madeira (${game.woodPlanks}/${WOOD_PLANKS_NEEDED})! Todas coletadas — leve ao Ark (!) para reparar o barco!`
        : `🪵 Pescou Tábua de Madeira! (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} p/ reparar o barco)`,
      2.6
    );
    ensureFloatingPlanks();
    saveProgress();
    updateHUD();
    return true;
  }
  function collectFloatingPlank(plank) {
    if (!plank) return false;
    game.floatingPlanks = game.floatingPlanks.filter(p => p !== plank);
    return awardWoodPlank(plank.x, plank.z, 'drift');
  }
  function deliverWoodPlanks() {
    if (game.woodBoatRepaired) return false;
    if ((game.woodPlanks || 0) < WOOD_PLANKS_NEEDED) {
      Audio.playErrorBeep();
      showBanner(`🪵 Faltam ${WOOD_PLANKS_NEEDED - (game.woodPlanks || 0)} tábua(s) de madeira! Pesque as tábuas perto do píer.`, 1.8);
      return false;
    }
    game.woodBoatRepaired = true;
    game.arkIntroDone = true;
    game.floatingPlanks = [];
    grantXp(90, 'wood_boat_repair');
    initGameAudio();
    if (Audio.playBoatAssemble) Audio.playBoatAssemble(4, false);
    else Audio.playUpgradeBuy();
    Audio.playRobotTalk();
    game.robotAnim.cheerT = 2.0;
    flashVignette('#facc15', 0.45);
    triggerImpactFlash('gold', 0.45);
    spawnSplashBurst(BOAT_POS.x, BOAT_POS.y + 0.55, BOAT_POS.z, 20, [1.0, 0.88, 0.34], 2.8, 'star');
    spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.45, 0.96, 1.0], 2.4, 'star');
    showBanner('⛵ BARCO DE MADEIRA REPARADO! Embarque no píer sul para navegar na Área 1.0 e seguir ao sul rumo à Área 1.1!', 3.8);
    saveProgress();
    updateHUD();
    return true;
  }
  function boardCanyonBoat() {
    if (isSanctuary() || game.canyonBoatMode) return false;
    if (!game.woodBoatRepaired) {
      Audio.playErrorBeep();
      showBanner(`🪵 Barco de Madeira danificado! Pesque e entregue 4 tábuas ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.2);
      return false;
    }
    game.canyonBoatMode = true;
    game.rodEquipped = false;
    game.passageCooldown = 1.2;
    game.boat.x = -0.65; game.boat.y = 0.08; game.boat.z = BOAT_POS.z;
    game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
    game.boat.yaw = Math.PI * 0.5;
    game.boat.moveTarget = null; game.boat.pendingInteract = null;
    game.player.x = game.boat.x; game.player.y = 0.24; game.player.z = game.boat.z;
    game.player.moveTarget = null; game.player.pendingInteract = null;
    Audio.playBoatOarStroke();
    showBanner('⛵ Navegando na Área 1.0! Use WASD/clique na água • Navegue ao SUL para entrar na Área 1.1 ou [Q] para pescar.', 2.6);
    saveProgress();
    updateHUD();
    return true;
  }
  function disembarkCanyonBoat() {
    if (!game.canyonBoatMode) return false;
    game.canyonBoatMode = false;
    game.rodEquipped = false;
    game.boat.x = BOAT_POS.x; game.boat.z = BOAT_POS.z;
    game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
    game.boat.moveTarget = null; game.boat.pendingInteract = null;
    const dest = clampPlayerPos(BOAT_DOCK_SIDE.x, BOAT_DOCK_SIDE.z);
    game.player.x = dest.x; game.player.z = dest.z; game.player.y = getTerrainY(dest.x, dest.z);
    game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
    game.player.moveTarget = null; game.player.pendingInteract = null;
    Audio.playFootstep(true);
    showBanner('🪵 Atracou o barco de madeira e desembarcou no píer sul!', 1.8);
    saveProgress();
    updateHUD();
    return true;
  }
  function openArkIntroModal() {
    initGameAudio();
    Audio.playRobotTalk();
    game.robotAnim.waveT = 1.6;
    game.arkIntroDone = true;
    ensureFloatingPlanks();
    saveProgress();
    updateHUD();
    const html = `
      <div class="shop-counter-bar">
        <span><b>"Bip-bop! Bem-vindo à Área 1.0 — Deserto de Filgaia!"</b></span>
        <span class="rod-meta">Sou o <b>Ark</b>, mecânico do acampamento. Aqui você pesca no píer usando <b>[Q]</b> para sacar a vara, <b>Espaço / clique na água</b> para arremessar e as técnicas <b>W / A / S / D</b> no ritmo da barra <b>SINC</b>!</span>
        <span class="rod-meta">🪵 <b>Primeira Missão — Reparar o Barco de Madeira:</b> nosso barco no píer sul está quebrado. Vá até o píer e <b>pesque 4 Tábuas de Madeira</b> (há tábuas boiando bem perto da margem e peixes também trazem madeira!). Traga as 4 tábuas para eu consertar o barco e liberar a navegação até a <b>Área 1.1</b>!</span>
      </div>`;
    showSimpleModal('🤖 Ark — Boas-vindas a Filgaia', 'ÁREA 1.0 • INTRODUÇÃO', html, [
      { label: '⚙️ Ver Oficina do Ark', fn: () => { closeModal(); openRobotShop('upgrades', true); } },
      { label: '🪵 Ir pescar 4 Tábuas!', primary: true, fn: () => { closeModal(); showBanner('🪵 Vá até o píer, saque a vara [Q] e pesque 4 Tábuas de Madeira!', 2.6); } }
    ]);
    drawRobotPortrait();
    document.getElementById('modalPortrait').classList.remove('hidden');
  }

  // --- Fragmentos do Passado & Estaleiro do Ark (Barco com 2 Turbinas) ---
  function isFragmentFound(id) {
    return game.pastFragments.found.includes(id);
  }
  function isFragmentInstalled(id) {
    return game.pastFragments.installed.includes(id);
  }
  function getInstalledBoatStage() {
    return game.pastFragments.installed.length;
  }
  function getCarriedFragments() {
    return PAST_FRAGMENTS.filter(f => isFragmentFound(f.id) && !isFragmentInstalled(f.id));
  }
  function isTurbineBoatComplete() {
    return getInstalledBoatStage() >= PAST_FRAGMENTS.length;
  }
  function getEchoDetectRadius() {
    return getInstalledBoatStage() >= 3 ? 2.15 : 1.75;
  }
  function isFragmentConditionMet(frag) {
    if (!frag || frag.biome !== game.biome) return false;
    if (isFragmentFound(frag.id)) return false;
    if (!isFragmentClueUnlocked(frag)) return false;
    if (!frag.phases && !frag.weather) return true;
    const ph = getTimePhase();
    const w = game.weather ? game.weather.type : 'CLEAR';
    const phOk = frag.phases ? frag.phases.includes(ph) : false;
    const wOk = frag.weather ? frag.weather.includes(w) : false;
    return phOk || wOk;
  }
  function getActiveWaterEchoes() {
    return PAST_FRAGMENTS.filter(f => f.mode === 'fish' && isFragmentConditionMet(f));
  }
  function getActiveExploreRelics() {
    return PAST_FRAGMENTS.filter(f => f.mode === 'explore' && f.biome === game.biome && !isFragmentFound(f.id) && isFragmentClueUnlocked(f));
  }
  function getEchoAt(x, z) {
    const r = getEchoDetectRadius();
    const list = getActiveWaterEchoes();
    let best = null, bestD = r;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const d = Math.hypot(x - f.spot.x, z - f.spot.z);
      if (d <= bestD) { bestD = d; best = f; }
    }
    return best;
  }
  function collectPastFragment(fragId, source = 'fish') {
    const frag = PAST_FRAGMENTS.find(f => f.id === fragId);
    if (!frag || isFragmentFound(frag.id)) return null;
    game.pastFragments.found.push(frag.id);
    if (Audio.playFragmentFound) Audio.playFragmentFound();
    else Audio.playClueChime();
    flashVignette('#c084fc', 0.42);
    triggerImpactFlash('gold', 0.40);
    const sx = source === 'explore' ? frag.spot.x : game.lure.x;
    const sy = source === 'explore' ? (frag.spot.y || 0.6) + 0.4 : 0.25;
    const sz = source === 'explore' ? frag.spot.z : game.lure.z;
    spawnSplashBurst(sx, sy, sz, 16, [0.95, 0.78, 1.0], 2.9, 'star');
    spawnSplashBurst(sx, sy + 0.15, sz, 10, [1.0, 0.88, 0.30], 2.4, 'star');
    const carryCnt = getCarriedFragments().length;
    showBanner(`🏺 FRAGMENTO DO PASSADO: ${frag.icon} ${frag.name}! Leve ao Ark (${carryCnt} na bolsa)`, 3.2);
    saveProgress();
    updateHUD();
    return frag;
  }
  function startShipyardFocus(durationSec = 2.6, isFinal = false, revSec = 0) {
    if (!game.savedCam && !isSanctuary()) {
      game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
    }
    game.shipyardFocus.active = true;
    game.shipyardFocus.timer = durationSec;
    game.shipyardFocus.total = durationSec;
    game.shipyardFocus.isFinal = isFinal;
    if (revSec > 0) game.shipyardFocus.revTimer = Math.max(game.shipyardFocus.revTimer, revSec);
  }
  function deliverPastFragments(silentCam = false) {
    const carried = getCarriedFragments();
    if (!carried.length) return { delivered: [], stage: getInstalledBoatStage(), isFinal: false };
    const prevStage = getInstalledBoatStage();
    carried.forEach(f => {
      if (!isFragmentInstalled(f.id)) game.pastFragments.installed.push(f.id);
      game.pastFragments.lastDeliveredId = f.id;
    });
    const newStage = getInstalledBoatStage();
    const isFinal = newStage >= PAST_FRAGMENTS.length;
    const hitM3 = prevStage < 3 && newStage >= 3;
    const hitM6 = prevStage < 6 && newStage >= 6;
    const xpReward = carried.length * 45 + (isFinal ? 250 : 0);
    grantXp(xpReward, 'shipyard');

    initGameAudio();
    if (Audio.playBoatAssemble) Audio.playBoatAssemble(newStage, isFinal);
    else Audio.playUpgradeBuy();
    Audio.playRobotTalk();
    game.robotAnim.cheerT = isFinal ? 2.8 : 1.8;
    game.shipyardFocus.popTimer = 1.25;
    game.shipyardFocus.popStage = newStage;
    if (hitM6) game.shipyardFocus.revTimer = Math.max(game.shipyardFocus.revTimer, 1.8);
    if (isFinal) game.shipyardFocus.revTimer = 3.8;

    flashVignette(isFinal ? '#facc15' : '#38bdf8', isFinal ? 0.55 : 0.36);
    triggerImpactFlash(isFinal ? 'gold' : 'cyan', isFinal ? 0.65 : 0.35);
    spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.85, SHIPYARD_POS.z, isFinal ? 26 : 16, [1.0, 0.86, 0.32], 3.2, 'star');
    spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.70, SHIPYARD_POS.z, 12, [0.35, 0.96, 1.0], 2.5, 'star');
    spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 10, [1.0, 0.90, 0.38], 2.3, 'star');

    let msg = `🔧 Ark instalou ${carried.length} peça${carried.length > 1 ? 's' : ''} no Barco Turbina (${newStage}/10)!`;
    if (isFinal) {
      msg = '🚀 BARCO ESCALADOR DE CACHOEIRA 10/10 COMPLETO! As 2 turbinas estão prontas para a Gruta Celestial!';
    } else if (hitM6) {
      msg = `⚡ Marco 6/10! 2ª Turbina instalada + Oficina iluminada & ignição-teste (${newStage}/10)!`;
    } else if (hitM3) {
      msg = `📡 Marco 3/10! Proa reforçada + Radar de Ecos calibrado na água (${newStage}/10)!`;
    }
    showBanner(msg, isFinal ? 4.2 : 2.8);
    saveProgress();
    updateHUD();

    if (!silentCam && !isSanctuary()) {
      closeModal();
      startShipyardFocus(isFinal ? 3.6 : 2.3, isFinal, isFinal ? 3.6 : (hitM6 ? 1.8 : 0));
    }
    return { delivered: carried.map(c => c.id), stage: newStage, isFinal };
  }
  function triggerTurbineTest(withCam = true) {
    const st = getInstalledBoatStage();
    if (st < 6) {
      Audio.playErrorBeep();
      showBanner('⚙️ Instale ao menos 6 peças (as 2 turbinas) para testar a ignição!', 1.8);
      return false;
    }
    initGameAudio();
    const isFull = st >= PAST_FRAGMENTS.length;
    if (Audio.playTurbineRev) Audio.playTurbineRev(isFull ? 1.15 : 0.65);
    Audio.playRobotReaction('cheer');
    game.robotAnim.cheerT = 1.6;
    game.shipyardFocus.revTimer = isFull ? 3.2 : 1.9;
    game.shakeTimer = isFull ? 0.42 : 0.20;
    game.shakePower = isFull ? 0.09 : 0.04;
    spawnSplashBurst(SHIPYARD_POS.x, SHIPYARD_POS.y + 0.72, SHIPYARD_POS.z, 18, [0.42, 0.96, 1.0], 3.1, 'star');
    showBanner(
      isFull
        ? '🔥 TURBINAS DUPLAS EM POTÊNCIA MÁXIMA! Barco pronto para escalar a cachoeira rumo à Gruta Celestial!'
        : `⚡ Ignição-teste do estaleiro (${st}/10)! Faltam ${10 - st} peça(s) para potência total.`,
      2.6
    );
    if (withCam && !isSanctuary()) {
      closeModal();
      startShipyardFocus(isFull ? 3.0 : 2.0, isFull, isFull ? 3.0 : 1.9);
    }
    return true;
  }
  function buildBoatBlueprintSvg(stageCount) {
    const on = idx => stageCount >= idx;
    const stStyle = (idx, fillOn, strokeOn) => on(idx)
      ? `fill="${fillOn}" stroke="${strokeOn}" stroke-width="1.6"`
      : `fill="rgba(15,23,42,0.45)" stroke="rgba(148,163,184,0.42)" stroke-width="1.2" stroke-dasharray="3 2"`;
    return `<svg class="boat-blueprint-svg" viewBox="0 0 180 116" xmlns="http://www.w3.org/2000/svg">
      <!-- Grid lines -->
      <line x1="12" y1="58" x2="168" y2="58" stroke="rgba(56,189,248,0.16)" stroke-dasharray="3 3"/>
      <line x1="90" y1="8" x2="90" y2="108" stroke="rgba(56,189,248,0.16)" stroke-dasharray="3 3"/>
      <!-- Stage 9: Climbing Stabilizer Fins -->
      <polygon points="108,33 130,22 135,34 114,40" ${stStyle(9, '#d97706', '#fde047')}/>
      <polygon points="108,83 130,94 135,82 114,76" ${stStyle(9, '#d97706', '#fde047')}/>
      <!-- Stage 5: Port Metallic Turbine -->
      <rect x="44" y="12" width="46" height="17" rx="4" ${stStyle(5, '#64748b', '#e2e8f0')}/>
      <!-- Stage 6: Starboard Metallic Turbine -->
      <rect x="44" y="87" width="46" height="17" rx="4" ${stStyle(6, '#64748b', '#e2e8f0')}/>
      <!-- Stage 7: Twin Spinning Rotors -->
      <line x1="40" y1="15" x2="40" y2="26" ${stStyle(7, 'none', '#38bdf8')}/>
      <line x1="40" y1="90" x2="40" y2="101" ${stStyle(7, 'none', '#38bdf8')}/>
      <circle cx="88" cy="20.5" r="4" ${stStyle(7, '#38bdf8', '#e0f2fe')}/>
      <circle cx="88" cy="95.5" r="4" ${stStyle(7, '#38bdf8', '#e0f2fe')}/>
      <!-- Stage 2: Wooden Curved Hull -->
      <path d="M 38 35 L 116 35 Q 146 37 160 58 Q 146 79 116 81 L 38 81 Z" ${stStyle(2, '#92400e', '#fbbf24')}/>
      <!-- Stage 1: Fossil Cedar Keel -->
      <rect x="44" y="54" width="102" height="8" rx="3" ${stStyle(1, '#b45309', '#fde68a')}/>
      <!-- Stage 3: Bronze Waterfall Prow -->
      <polygon points="140,42 167,58 140,74 147,58" ${stStyle(3, '#d97706', '#fef08a')}/>
      <!-- Stage 4: Helm & Rudder -->
      <rect x="24" y="53" width="14" height="10" rx="2" ${stStyle(4, '#b45309', '#facc15')}/>
      <circle cx="118" cy="58" r="8" ${stStyle(4, '#78350f', '#fde047')}/>
      <!-- Stage 8: Boiler & Copper Pipes -->
      <line x1="67" y1="29" x2="67" y2="87" ${stStyle(8, 'none', '#f59e0b')}/>
      <circle cx="67" cy="58" r="13" ${stStyle(8, '#475569', '#fbbf24')}/>
      <!-- Stage 9: Amber Headlamp -->
      <circle cx="163" cy="58" r="4" ${stStyle(9, '#fde047', '#ffffff')}/>
      <!-- Stage 10: Aether Core & Twin Thruster Glow -->
      <polygon points="67,49 75,58 67,67 59,58" ${stStyle(10, '#22d3ee', '#fef08a')}/>
      <polygon points="43,15 31,20.5 43,26" ${stStyle(10, '#38bdf8', '#fef08a')}/>
      <polygon points="43,90 31,95.5 43,101" ${stStyle(10, '#38bdf8', '#fef08a')}/>
    </svg>`;
  }
  function openShipyardModal() {
    openRobotShop('boat', false);
  }

  function isCartographerPresent() {
    const ph = getTimePhase();
    return !isSanctuary() && (ph === 'NIGHT' || ph === 'DUSK');
  }

  function syncCampaignOrderProgress(cd = null, silent = false) {
    if (!game.order) return;
    const def = getCurrentOrderDef();
    const wasDone = !!game.order.done;
    if (def.id === 'c7_sonar') {
      if (cd && cd.sp.id === 'riscafio') game.campaign.c7Riscafio = true;
      if (cd && cd.sp.id === 'cascudo_campanario') game.campaign.c7Cascudo = true;
      game.order.prog = (game.campaign.c7Riscafio ? 1 : 0) + (game.campaign.c7Cascudo ? 1 : 0);
      game.order.done = game.order.prog >= 2;
    } else if (def.id === 'c9_ambar') {
      if (cd && cd.sp.id === 'coroa_de_ambar') game.campaign.c9AmberCaught = true;
      game.order.prog = (game.campaign.amberClueFound ? 1 : 0) + (game.campaign.c9AmberCaught ? 1 : 0);
      game.order.done = game.order.prog >= 2;
    } else if (def.id === 'c10_soberano') {
      if (cd && cd.sp.id === 'soberano_sino_afogado') game.campaign.c10SovereignCaught = true;
      game.order.prog = (game.campaign.bellRung ? 1 : 0) + (game.campaign.c10SovereignCaught ? 1 : 0);
      game.order.done = game.order.prog >= 2;
    }
    if (!wasDone && game.order.done && !silent) {
      showBanner(`📜 Contrato Cap.${def.cap} pronto! Resgate com o Ark!`, 2.2);
    }
  }

  function discoverAmberClue(source = 'vesper') {
    const hadBoth = Boolean(game.campaign.vesperMet && game.campaign.ruinSteleRead);
    if (source === 'vesper') game.campaign.vesperMet = true;
    else if (source === 'stele') game.campaign.ruinSteleRead = true;
    game.campaign.amberClueFound = true;
    const nowBoth = Boolean(game.campaign.vesperMet && game.campaign.ruinSteleRead);
    if (!hadBoth && nowBoth) {
      grantXp(50, 'lore');
      showBanner('📜 Ambas as pistas do Sino Afogado foram reunidas! (+50 XP)', 2.4);
    }
    syncCampaignOrderProgress(null, false);
    saveProgress();
    updateHUD();
  }

  function summonSovereignAtBell() {
    const sovSp = SPECIES.find(s => s.id === 'soberano_sino_afogado');
    if (!sovSp) return null;
    game.fishes = game.fishes.filter(f => !f.isLegendary || f.sp.id === 'soberano_sino_afogado');
    let sx = -5.2, sz = -3.2;
    for (let attempt = 0; attempt < 16; attempt++) {
      const cx = -6.0 + Math.random() * 1.9;
      const cz = -4.6 + Math.random() * 2.8;
      if (!isSanctuarySpotBlocked(cx, cz, 0.55)) {
        const cl = clampToRiver(cx, cz);
        sx = cl.x; sz = cl.z;
        break;
      }
    }
    const existing = game.fishes.find(f => f.isLegendary && f.sp.id === 'soberano_sino_afogado');
    if (existing) {
      existing.stayTimer = 95;
      existing.fadeAlpha = Math.max(0.55, existing.fadeAlpha || 0.55);
      existing.x = sx; existing.z = sz;
      existing.interest = Math.max(existing.interest || 0, 0.25);
      return existing;
    }
    if (game.fishes.length >= MAX_ACTIVE_FISH) {
      const rmIdx = game.fishes.findIndex(f => !f.isLegendary && f !== game.targetFish && f !== game.stalkFish);
      if (rmIdx >= 0) game.fishes.splice(rmIdx, 1);
    }
    const sovFish = {
      sp: sovSp, x: sx, y: sovSp.y, z: sz, dir: 1,
      isLegendary: true, fadeAlpha: 0.14, stayTimer: 95,
      bellEchoTimer: 7.5, techOk: false, interest: 0.25,
      wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
      habitat: 'ABYSS', roamZone: { ...MICRO_HABITATS.sanctuary.ABYSS.rect }, signTimer: 0.4
    };
    game.fishes.push(sovFish);
    return sovFish;
  }

  function ringSunkenBell(source = 'cast') {
    if (!isSanctuary() || game.state === 'FIGHTING' || game.state === 'SHOWCASE' || game.bellEvent.phase !== 'IDLE') return false;
    const hasSov = game.fishes.some(f => f.isLegendary && f.sp.id === 'soberano_sino_afogado');
    if (game.bellEvent.cooldown > 0 && hasSov) {
      Audio.playSunkenBellToll(118.0, 2.2, 0.08);
      game.bellEvent.swayAmp = 0.22;
      showBanner('🔔 O Soberano já ronda as águas ao redor da Torre do Sino!', 2.0);
      return false;
    }
    game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
    game.camRestoreTimer = 0;
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    game.bellEvent = { phase: 'TOLLING', t: 0, swayAmp: 0.44, cooldown: 14, ringPulseTimer: 0 };
    if (Audio.playBellRitualSummon) Audio.playBellRitualSummon();
    else Audio.playSunkenBellToll(98.0, 3.6, 0.12);
    game.shakeTimer = 0.55;
    game.shakePower = 0.14;
    flashVignette('#38bdf8', 0.42);
    triggerImpactFlash('cyan', 0.48);
    game.extraRings.push({ x: BELL_CHIME_POS.x, z: BELL_CHIME_POS.z, life: 1.35, decay: 0.45, scale: 1.85, alpha: 0.95, tint: [0.98, 0.84, 0.34] });
    game.extraRings.push({ x: BELL_TOWER_POS.x, z: BELL_TOWER_POS.z, life: 1.45, decay: 0.42, scale: 2.35, alpha: 0.85, tint: [0.28, 0.92, 1.0] });
    game.extraRings.push({ x: BELL_CHIME_POS.x + 0.3, z: BELL_CHIME_POS.z - 0.3, life: 1.15, decay: 0.56, scale: 1.35, alpha: 0.9, tint: [0.32, 0.98, 0.95] });
    spawnSplashBurst(BELL_CHIME_POS.x, 0.25, BELL_CHIME_POS.z, 14, [0.35, 0.96, 1.0], 2.8, 'star');
    summonSovereignAtBell();
    game.campaign.bellRung = true;
    syncCampaignOrderProgress(null, false);
    saveProgress();
    updateHUD();
    showBanner('🔔 O SINO AFOGADO ECOOU! O Soberano emergiu das profundezas!', 2.8);
    return true;
  }

  function updateBellEvent(dt) {
    const be = game.bellEvent;
    if (!be) return;
    if (be.cooldown > 0) be.cooldown = Math.max(0, be.cooldown - dt);
    if (be.phase === 'TOLLING') {
      be.t += dt;
      be.swayAmp = Math.max(0.05, 0.44 * (1 - be.t / 2.8));
      be.ringPulseTimer -= dt;
      if (be.ringPulseTimer <= 0) {
        be.ringPulseTimer = 0.55;
        game.extraRings.push({
          x: BELL_TOWER_POS.x + (Math.random() - 0.5) * 0.8,
          z: BELL_TOWER_POS.z + (Math.random() - 0.5) * 0.8,
          life: 1.25, decay: 0.48, scale: 2.05, alpha: 0.88, tint: [0.30, 0.92, 1.0]
        });
      }
      if (be.t >= 2.6) {
        be.phase = 'IDLE';
        be.swayAmp = 0;
        game.camRestoreTimer = 1.4;
      }
    }
  }

  function drawCartographerPortrait() {
    const c = document.getElementById('modalPortrait');
    if (!c) return;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 48, 48);
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#1e293b';
    for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
    // Cloak & map tube behind shoulder
    g.fillStyle = '#7c2d12'; g.fillRect(34, 24, 7, 22);
    g.fillStyle = '#d6b47c'; g.fillRect(35, 25, 5, 19);
    g.fillStyle = '#6b5324'; g.fillRect(7, 30, 32, 18);
    g.fillStyle = '#8a6c2f'; g.fillRect(9, 32, 26, 14);
    g.fillStyle = '#1d4ed8'; g.fillRect(12, 27, 22, 6);
    g.fillStyle = '#60a5fa'; g.fillRect(14, 28, 18, 2);
    // Bearded face
    g.fillStyle = '#e8be94'; g.fillRect(15, 13, 18, 15);
    g.fillStyle = '#78350f'; g.fillRect(15, 22, 18, 6);
    g.fillStyle = '#0f172a'; g.fillRect(18, 18, 3, 3); g.fillRect(27, 18, 3, 3);
    // Explorer wide hat & brass goggles
    g.fillStyle = '#1e293b'; g.fillRect(6, 11, 36, 4);
    g.fillStyle = '#1e3a5f'; g.fillRect(12, 4, 24, 8);
    g.fillStyle = '#b45309'; g.fillRect(12, 10, 24, 2);
    g.fillStyle = '#fbbf24'; g.fillRect(15, 7, 7, 4); g.fillRect(26, 7, 7, 4);
    g.fillStyle = '#38bdf8'; g.fillRect(17, 8, 3, 2); g.fillRect(28, 8, 3, 2);
  }

  function openCartographerModal() {
    initGameAudio();
    const firstVesperClue = !(game.campaign && game.campaign.vesperMet);
    discoverAmberClue('vesper');
    if (Audio.playVesperTalk) Audio.playVesperTalk();
    if (firstVesperClue && Audio.playClueChime) setTimeout(() => Audio.playClueChime(), 220);
    const btns = [];
    if (getTimePhase() !== 'DUSK') {
      btns.push({
        label: '🌇 Aguardar Entardecer',
        primary: true,
        fn: () => {
          setTimePhase('DUSK', false);
          spawnFishes(true);
          saveProgress();
          updateHUD();
          closeModal();
          showBanner('🌇 O Entardecer Dourado caiu sobre Filgaia! Coroa de Âmbar ativa!', 2.2);
        }
      });
    }
    if (game.storyStep >= 8) {
      btns.push({
        label: '⛵ Mapa de Expedição',
        primary: getTimePhase() === 'DUSK',
        fn: () => { closeModal(); openExpeditionMap(); }
      });
    }
    btns.push({ label: 'Fechar', fn: closeModal });
    const html =
      `<p>"Boas águas, viajante! Sou <b>Vesper</b>, cartógrafo das ruínas de Filgaia. Minhas anotações confirmam os relatos da fogueira..."</p>` +
      `<div class="clue-scroll-box">` +
        `<div class="clue-scroll-title">📜 Carta do Cartógrafo — Coroa de Âmbar &amp; Sino Afogado</div>` +
        `<div class="clue-scroll-line">• <b>Coroa de Âmbar (ÚNICO):</b> emerge ao <b>Entardecer (Golden Hour)</b> ou sob <b>Chuva de Éter</b> nas profundezas do <b>Abismo das Ruínas</b> ou no <b>Arco de Filgaia</b> (Santuário) — prepare-se para <b>3 técnicas</b> de precisão.</div>` +
        `<div class="clue-scroll-line">• <b>Segredo do Soberano (LENDÁRIO):</b> acerte com a isca ou interaja no <b>Carrilhão do Sino Afogado</b> na Torre Oeste do Santuário para fazê-lo emergir!</div>` +
      `</div>`;
    showSimpleModal('🧭 Vesper, o Cartógrafo', 'FOGUEIRA • PISTAS', html, btns, false);
    drawCartographerPortrait();
    document.getElementById('modalPortrait').classList.remove('hidden');
  }

  function inspectRuinStele() {
    discoverAmberClue('stele');
    if (Audio.playClueChime) Audio.playClueChime();
    spawnSplashBurst(RUIN_CLUE_POS.x, 1.35, RUIN_CLUE_POS.z, 12, [0.35, 0.96, 1.0], 2.2, 'star');
    const btns = [];
    if (getTimePhase() !== 'DUSK') {
      btns.push({
        label: '🌇 Sintonizar Entardecer',
        primary: true,
        fn: () => {
          setTimePhase('DUSK', false);
          spawnFishes(true);
          saveProgress();
          updateHUD();
          closeModal();
          showBanner('🌇 Entardecer Dourado sintonizado pela Estela Antiga!', 2.2);
        }
      });
    }
    btns.push({ label: 'Fechar', fn: closeModal });
    const html =
      `<p>Runas de bronze gravadas na pedra submersa vibram suavemente ao toque do barco:</p>` +
      `<div class="clue-scroll-box">` +
        `<div class="clue-scroll-title">🏛️ Inscrição do Santuário de Filgaia</div>` +
        `<div class="clue-scroll-line">"Quando o sol poente tinge o <b>Entardecer</b> de âmbar, ou quando a <b>Chuva de Éter</b> desperta a bacia, a <b>Coroa de Âmbar</b> atravessa o <b>Arco de Pedra</b>."</div>` +
        `<div class="clue-scroll-line">"Na Torre ao noroeste, faça ressoar o <b>Carrilhão de Bronze</b> diante do sino — e o antigo <b>Soberano do Sino Afogado</b> responderá ao chamado."</div>` +
      `</div>`;
    showSimpleModal('🪨 Estela das Ruínas Submersas', 'INSCRIÇÃO ANTIGA', html, btns, false);
  }

  function getCurrentOrderDef() {
    return STORY_CONTRACTS.find(o => o.id === game.order.id)
      || ORDER_POOL.find(o => o.id === game.order.id)
      || STORY_CONTRACTS[0];
  }

  function advanceOrderProgress(cd) {
    const def = getCurrentOrderDef();
    if (def.id === 'c7_sonar' || def.id === 'c9_ambar' || def.id === 'c10_soberano') {
      syncCampaignOrderProgress(cd, false);
      return;
    }
    if (!game.order.done && def.check(cd, game.isNight)) {
      game.order.prog = Math.min(def.target, game.order.prog + 1);
      if (game.order.prog >= def.target) {
        game.order.done = true;
        showBanner(`📜 ${def.cap ? `Contrato Cap.${def.cap}` : 'Encomenda'} pronto! Resgate com o Ark!`, 2.2);
      }
    }
  }

  function claimOrderReward() {
    const def = getCurrentOrderDef();
    if (!game.order.done) return;
    game.coins += def.reward;
    Audio.playUpgradeBuy();
    Audio.playRobotReaction('cheer');
    game.robotAnim.cheerT = 1.5;
    flashVignette('#facc15', 0.35);
    spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [1.0, 0.9, 0.35], 2.5, 'star');
    const xpGain = def.xp || 60;
    grantXp(xpGain, 'contract');

    if (def.id === 'c7_sonar') {
      game.campaign.sonarCalibrated = true;
      game.showSonar = true;
      if (Audio.playSonarCalibrate) Audio.playSonarCalibrate();
    } else if (def.id === 'c10_soberano') {
      game.campaign.chronicleDone = true;
      triggerImpactFlash('gold', 0.65);
    }

    if (def.cap && game.storyStep < STORY_CONTRACTS.length) {
      game.storyStep = Math.max(game.storyStep + 1, def.cap);
      if (game.storyStep < STORY_CONTRACTS.length) {
        const nextC = STORY_CONTRACTS[game.storyStep];
        const preDone = nextC.id === 'c5_golem' && game.golemEvent.phase === 'AWAKENED';
        game.order = { id: nextC.id, prog: preDone ? 1 : 0, done: preDone };
        syncCampaignOrderProgress(null, true);
      } else {
        const nextO = ORDER_POOL[0];
        game.order = { id: nextO.id, prog: 0, done: false };
      }
    } else {
      const others = ORDER_POOL.filter(o => o.id !== def.id);
      const next = others[Math.floor(Math.random() * others.length)] || ORDER_POOL[0];
      game.order = { id: next.id, prog: 0, done: false };
    }
    saveProgress();
    updateHUD();
    if (def.id === 'c7_sonar') {
      showBanner(`📡 Sonar de Ressonância do Ark Calibrado! +🪙${def.reward} • +${xpGain} XP`, 2.4);
    } else if (def.id === 'c10_soberano') {
      showBanner(`👑 CRÔNICA COMPLETA: O Mistério do Sino Afogado! +🪙${def.reward} • +${xpGain} XP`, 2.8);
    } else {
      showBanner(`🎁 ${def.cap ? `Contrato Cap.${def.cap}` : 'Encomenda'} entregue! +🪙${def.reward} • +${xpGain} XP`, 2.0);
    }
  }

  function recordBestiary(cd) {
    const id = cd.sp.id;
    const prev = game.bestiary[id];
    const isNew = !prev || !prev.count;
    const prevMaxCm = prev && prev.maxCm ? Number(prev.maxCm) : 0;
    const isRecord = !isNew && cd.cm > prevMaxCm;
    const newMaxCm = Math.max(prevMaxCm, cd.cm);
    game.bestiary[id] = {
      count: (prev ? prev.count : 0) + 1,
      maxCm: newMaxCm,
      maxKg: Math.max(prev ? (prev.maxKg || 0) : 0, cd.kg),
      trophy: (prev ? prev.trophy : false) || cd.grade === 'Troféu 👑'
    };
    return {
      isNew,
      isRecord,
      prevMaxCm,
      maxCm: newMaxCm,
      recordDeltaCm: isRecord ? Math.max(1, cd.cm - prevMaxCm) : 0
    };
  }

  function getBestiaryCounts() {
    const entries = Object.values(game.bestiary);
    return {
      species: entries.filter(e => e && e.count > 0).length,
      totalCatches: entries.reduce((s, e) => s + (e ? e.count : 0), 0),
      trophies: entries.filter(e => e && e.trophy).length
    };
  }

  function getDisplayTrophies() {
    const list = [];
    SPECIES.forEach(sp => {
      const rec = game.bestiary[sp.id];
      if (!rec || !rec.count) return;
      const isLeg = sp.type === 'LENDÁRIO';
      const isTrophy = !!rec.trophy;
      const score = (isLeg ? 10000 : 0) + (isTrophy ? 5000 : 0) + (sp.type === 'ÚNICO' ? 1000 : 0) + sp.val + (rec.maxCm || 0);
      list.push({ sp, isTrophy, isLegendary: isLeg, score });
    });
    list.sort((a, b) => b.score - a.score);
    return list.slice(0, 4);
  }

  function checkBestiaryMilestones() {
    const counts = getBestiaryCounts();
    let unlockedNow = [];
    BESTIARY_MILESTONES.forEach(m => {
      if (game.claimedMilestones.includes(m.id)) return;
      const curVal = m.kind === 'trophies' ? counts.trophies : counts.species;
      if (curVal >= m.req) {
        game.claimedMilestones.push(m.id);
        game.coins += m.coins;
        grantXp(m.xp, 'milestone');
        unlockedNow.push(m);
      }
    });
    if (unlockedNow.length > 0) {
      const last = unlockedNow[unlockedNow.length - 1];
      Audio.playUpgradeBuy();
      flashVignette('#34d399', 0.42);
      setTimeout(() => showBanner(`📖 Marco do Bestiário: ${last.title}! +🪙${last.coins} • +${last.xp} XP`, 2.6), 900);
    }
    return unlockedNow;
  }

  const DIR_TO_KEY = { LEFT: 'A', RIGHT: 'D', UP: 'W', DOWN: 'S' };
  const TECH_PILLS = [
    { id: 'techRowTwitch', key: 'TWITCHING', icon: '⚡', name: 'Twitch', label: 'A→D', keys: ['A', 'D'], mode: 'ALT', seqDirs: ['LEFT', 'RIGHT'] },
    { id: 'techRowDouble', key: 'PULO_DUPLO', icon: '⬆️', name: 'Pulo Duplo', label: 'W→W', keys: ['W', 'W'], mode: 'EXACT', reqDirs: ['UP', 'UP'], seqDirs: ['UP'] },
    { id: 'techRowDrop', key: 'QUEDA_FUNDO', icon: '⬇️', name: 'Queda Fundo', label: 'S→S', keys: ['S', 'S'], mode: 'EXACT', reqDirs: ['DOWN', 'DOWN'], seqDirs: ['DOWN'] },
    { id: 'techRowOnda', key: 'ONDA_TRIPLA', icon: '🌀', name: 'Onda Tripla', label: 'A→S→D', keys: ['A', 'S', 'D'], mode: 'EXACT', reqDirs: ['LEFT', 'DOWN', 'RIGHT'], seqDirs: ['LEFT', 'DOWN', 'RIGHT'] }
  ];

  function formatBestiarySeqHtml(seq) {
    if (!Array.isArray(seq) || !seq.length) return '';
    return `<div class="bestiary-seq">${seq.map((k, idx) => {
      const cfg = TECH_PILLS.find(p => p.key === k) || TECH_PILLS[0];
      return `<span class="bestiary-seq-step">${idx + 1}.${cfg.icon} ${cfg.label}</span>`;
    }).join('')}</div>`;
  }

  function openBestiaryModal() {
    Audio.playUiBlip();
    document.getElementById('modalCard').classList.add('modal-card-lg');
    const counts = getBestiaryCounts();
    const disc = counts.species;
    const totalCatches = counts.totalCatches;
    const trophies = counts.trophies;

    document.getElementById('modalPortrait').classList.add('hidden');
    document.getElementById('modalTabs').classList.add('hidden');
    document.getElementById('modalTitle').innerText = '📖 Bestiário de Filgaia';
    document.getElementById('modalBadge').innerText = `${disc}/${SPECIES.length}`;
    const msChips = BESTIARY_MILESTONES.map(m => {
      const done = game.claimedMilestones.includes(m.id);
      const cur = m.kind === 'trophies' ? trophies : disc;
      return `<span class="milestone-chip ${done ? 'milestone-done' : ''}">${done ? '✓ ' : ''}${m.title} (${Math.min(cur, m.req)}/${m.req}) +🪙${m.coins}</span>`;
    }).join('');
    document.getElementById('modalBody').innerHTML =
      `<div>Espécies descobertas: <b>${disc}/${SPECIES.length}</b> • Capturas: <b>${totalCatches}</b> • Troféus 👑: <b>${trophies}</b></div>` +
      `<div class="milestone-strip">${msChips}</div>`;

    const list = document.getElementById('modalList');
    list.innerHTML = '';
    list.classList.add('modal-list-grid');
    SPECIES.forEach(sp => {
      const rec = game.bestiary[sp.id];
      const found = rec && rec.count > 0;
      const card = document.createElement('div');
      card.className = `rod-card ${!found ? 'bestiary-locked' : (sp.type === 'LENDÁRIO' ? 'bestiary-legend' : '')}`;
      const fa = getFishAsset(sp);
      if (fa) {
        const ic = document.createElement('img');
        ic.className = 'fish-list-icon pixelated';
        ic.src = found ? fa.iconUrl : fa.silUrl;
        ic.alt = found ? sp.name : '???';
        card.appendChild(ic);
      }
      const info = document.createElement('div');
      info.className = 'rod-info';
      const right = document.createElement('div');
      right.className = 'bestiary-stats';

      const eco = getSpeciesEcology(sp);
      const habInfo = MICRO_HABITATS.canyon[eco.hab] || MICRO_HABITATS.canyon.OPEN;
      const ecoTag = `${habInfo.icon} ${habInfo.short}${eco.peakLabel ? ` • ${eco.peakLabel}` : ''}`;
      if (found) {
        const loreLine = sp.lore ? `<div class="rod-meta" style="font-style:italic;opacity:0.86">${sp.lore}</div>` : '';
        const szTag = sp.sizeLabel || 'Recorde';
        info.innerHTML = `<b>${sp.type === 'LENDÁRIO' ? '👑 ' : ''}${sp.name}</b><span class="rod-meta">${sp.type} • ${sp.zoneHint || ''} • ${ecoTag}</span>${loreLine}${formatBestiarySeqHtml(sp.techOrder)}`;
        right.innerHTML = `<div>${szTag}: <b>${rec.maxCm}cm</b></div><div>${formatFishWeight(rec.maxKg)} • x${rec.count} ${rec.trophy ? '👑' : ''}</div>`;
      } else {
        const sealed = sp.golemOnly && game.golemEvent.phase !== 'AWAKENED';
        const hint = sealed
          ? 'Região selada — desperte o mecanismo antigo próximo à cachoeira...'
          : `${sp.zoneHint || ''}${sp.zoneHint ? ' • ' : ''}${ecoTag}`;
        info.innerHTML = `<b>??? (${sp.type})</b><span class="rod-meta">${hint}</span>${sealed ? '' : formatBestiarySeqHtml(sp.techOrder)}`;
        right.innerText = sp.time === 'NIGHT' ? '🌙 Noite' : (sp.time === 'DAY' ? '☀️ Dia' : '🕒 Dia/Noite');
      }
      card.appendChild(info); card.appendChild(right); list.appendChild(card);
    });

    const act = document.getElementById('modalActions');
    act.innerHTML = '';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn-tool';
    resetBtn.innerText = '🗑️ Resetar Save';
    let armed = false;
    resetBtn.onclick = () => {
      if (!armed) {
        armed = true;
        Audio.playUiBlip(420);
        resetBtn.innerText = '⚠️ Confirmar Reset?';
      } else {
        Audio.playErrorBeep();
        resetSaveProgress();
      }
    };
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn-primary';
    closeBtn.innerText = 'Fechar';
    closeBtn.onclick = () => { Audio.playUiBlip(540); closeModal(); };
    act.appendChild(resetBtn);
    act.appendChild(closeBtn);
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function rollFishCatch(sp, isPerfect, inHotspot = false) {
    const rankLuck = game.rankLv >= 5 ? 0.06 : 0;
    const campLuck = game.campBuff === 'canyon_roast' ? 0.03 : 0;
    const luck = (inHotspot ? 0.08 : 0) + (isPerfect ? 0.14 : 0) + rankLuck + campLuck;
    const bell = (Math.random() + Math.random()) * 0.5;
    const trophyPush = Math.random() < (0.07 + luck * 0.45) ? (0.76 + Math.random() * 0.24) : null;
    const norm = Math.max(0.02, Math.min(1.0, trophyPush !== null ? trophyPush : bell * (0.86 + luck * 0.35) + luck * 0.14));

    const minCm = sp.minCm || Math.max(8, Math.round(sp.baseCm * 0.72));
    const avgCm = sp.avgCm || sp.baseCm;
    const maxCm = sp.maxCm || Math.round(sp.baseCm * 1.42);
    const cmRaw = norm <= 0.5
      ? minCm + (avgCm - minCm) * (norm * 2)
      : avgCm + (maxCm - avgCm) * ((norm - 0.5) * 2);
    const cm = Math.max(8, Math.round(cmRaw));

    const minKg = sp.minKg || Math.max(0.04, +(sp.baseKg * 0.42).toFixed(2));
    const maxKg = sp.maxKg || +(sp.baseKg * 2.15).toFixed(2);
    const kgRaw = minKg + (maxKg - minKg) * Math.pow(norm, 2.15);
    const kg = Math.max(0.04, +(kgRaw < 1 ? kgRaw.toFixed(3) : kgRaw.toFixed(2)));

    let grade = 'Normal', badge = sp.type, valMult = 1.0;
    if (norm < 0.28) { grade = 'Pequeno'; badge = 'PEQUENO'; valMult = 0.85; }
    else if (norm >= 0.86) { grade = 'Troféu 👑'; badge = '👑 TROFÉU'; valMult = 1.90; }
    else if (norm >= 0.66) { grade = 'Grande ★'; badge = '★ GRANDE'; valMult = 1.38; }
    const scaleMult = +(0.78 + norm * 0.60).toFixed(3);

    return {
      sp,
      tex: sp.tex,
      cm,
      kg,
      grade,
      badge,
      val: Math.round(sp.val * valMult),
      scaleMult,
      poseTier: getShowcasePoseTier(sp, cm)
    };
  }

  function drawDepthSonar(radarR, lureReg) {
    const cv = document.getElementById('sonarCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width, h = cv.height;
    const cx = Math.floor(w / 2);
    const mapY = valY => 12 + (Math.max(0, Math.min(1.25, -valY)) / 1.25) * 72;

    ctx.fillStyle = '#041524';
    ctx.fillRect(0, 0, w, h);

    // Layered PS1 depth strata
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 10, w, 26);
    ctx.fillStyle = '#075985';
    ctx.fillRect(0, 36, w, 25);
    ctx.fillStyle = '#082f49';
    ctx.fillRect(0, 61, w, 25);

    // Surface ripple & rocky riverbed
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.fillRect(0, 9, w, 2);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 86, w, 12);
    ctx.fillStyle = '#44403c';
    for (let rx = 0; rx < w; rx += 8) {
      const bump = (rx % 16 === 0) ? 2 : 0;
      ctx.fillRect(rx, 85 - bump, 6, 3 + bump);
    }

    // Zone dividers (Superfície/Meia-Água & Meia-Água/Fundo)
    const yMid = Math.round(mapY(-0.45));
    const yDeep = Math.round(mapY(-0.85));
    ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
    for (let dx = 2; dx < w - 2; dx += 6) {
      ctx.fillRect(dx, yMid, 3, 1);
      ctx.fillRect(dx, yDeep, 3, 1);
    }

    // Center sonar axis
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(cx, 11, 1, 74);

    // Optimal lure depth zone indicator strip along left edge
    const lr = game.equippedLure;
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = lr.sonarColor;
    ctx.fillRect(0, lr.zoneBand[0], 3, lr.zoneBand[1]);
    ctx.globalAlpha = 1;

    // Nearby fishes at true vertical depth & horizontal offset from lure
    const blink = Math.floor(performance.now() / 120) % 2 === 0;
    game.fishes.forEach(f => {
      if (f.fleeTimer > 0) return;
      if (getWaterRegion(f.x, f.z) !== lureReg) return;
      const dx = f.x - game.lure.x;
      const dz = f.z - game.lure.z;
      const d = Math.hypot(dx, dz);
      if (d > radarR) return;
      const rel = Math.abs(dx) >= Math.abs(dz) ? dx : dz;
      const fx = Math.max(7, Math.min(w - 7, Math.round(cx + (Math.max(-radarR, Math.min(radarR, rel)) / radarR) * (cx - 9))));
      const fy = Math.round(mapY(f.y));
      const isBiting = (game.strikeActive && game.targetFish === f) || (game.state === 'BITE' && game.fight.fish === f) || (game.state === 'FAKE_BITE' && game.fakeBite.fish === f);
      const isChasing = (f.interest || 0) > 0.2 || game.stalkFish === f || game.targetFish === f;
      const needsTech = getEffectiveTechForFish(f) < (f.sp.reqTechLv || 0);

      let col = '#bae6fd';
      let rad = 2.5;
      if (isBiting) {
        col = blink ? '#f43f5e' : '#fde047';
        rad = 4.2;
      } else if (isChasing) {
        col = f.sp.tier === 'HARD' ? '#fde047' : '#34d399';
        rad = 3.4;
      } else if (needsTech) {
        col = '#fbbf24';
        rad = 2.7;
      }

      if (isChasing && Math.abs(fx - cx) > 3) {
        ctx.fillStyle = 'rgba(110, 231, 183, 0.75)';
        const dirStep = fx < cx ? 4 : -6;
        ctx.fillRect(fx + dirStep, fy, 2, 1);
      }

      if (game.campaign && game.campaign.sonarCalibrated && (f.sp.id === 'lucio_vidralume' || f.sp.id === 'coroa_de_ambar' || f.sp.id === 'soberano_sino_afogado')) {
        ctx.save();
        ctx.strokeStyle = f.sp.id === 'coroa_de_ambar' ? 'rgba(251, 191, 36, 0.72)' : (f.sp.id === 'lucio_vidralume' ? 'rgba(167, 139, 250, 0.72)' : 'rgba(56, 189, 248, 0.78)');
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy, rad + 3.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (f.sp.type === 'LENDÁRIO') {
        const pulseL = 0.55 + 0.35 * Math.sin(performance.now() * 0.006);
        ctx.save();
        ctx.globalAlpha = pulseL * (f.fadeAlpha ?? 1);
        ctx.fillStyle = '#020617';
        ctx.fillRect(fx - 5, fy - 3, 11, 7);
        ctx.fillStyle = isBiting ? (blink ? '#f43f5e' : '#fde047') : (isChasing ? '#fde047' : '#2dd4bf');
        ctx.fillRect(fx - 4, fy - 2, 9, 5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(fx - 2, fy - 1, 5, 2);
        ctx.restore();
      } else {
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(fx, fy, rad + 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Fishing line & lure
    const ly = Math.round(mapY(game.lure.y));
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.fillRect(cx, 0, 1, ly);

    if (game.campaign && game.campaign.sonarCalibrated) {
      const rPhase = (performance.now() * 0.0009) % 1;
      const rRad = 6 + rPhase * 22;
      ctx.save();
      ctx.strokeStyle = `rgba(34, 211, 238, ${(0.55 * (1 - rPhase)).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, ly, rRad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#22f7e0';
      ctx.fillRect(w - 6, 3, 4, 4);
      ctx.restore();
    }

    if (game.tech.level >= 2 || lr.id === 'rune') {
      ctx.fillStyle = (game.tech.level >= 4 || lr.id === 'rune') ? 'rgba(253, 224, 71, 0.36)' : 'rgba(34, 211, 238, 0.34)';
      ctx.beginPath();
      ctx.arc(cx, ly, 5 + Math.max(1, game.tech.level) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#020617';
    ctx.fillRect(cx - 3, ly - 3, 7, 7);
    ctx.fillStyle = lr.sonarColor;
    ctx.fillRect(cx - 2, ly - 2, 5, 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 1, ly + 1, 3, 2);
  }

  function updateDepthHUD() {
    if (game.showSonar) {
      const radarR = (game.campaign && game.campaign.sonarCalibrated) ? 2.85 : 2.45;
      const lureReg = getWaterRegion(game.lure.x, game.lure.z);
      drawDepthSonar(radarR, lureReg);
    }
    updateTechHUD();
  }

  function getConfidenceMult(f) {
    if (!f) return 1.0;
    let mult = 1.0;
    if (game.perfectCast) mult *= 0.85;
    if (Math.abs((game.lure ? game.lure.y : f.y) - f.y) < 0.26) mult *= 0.84;
    const lv = (game.upgrades && game.upgrades.lureLv) || 0;
    mult *= Math.max(0.75, 1.0 - lv * 0.06);
    return Math.max(0.58, Math.min(1.0, mult));
  }

  function buildStalkPlan(f) {
    const beh = getSpeciesBehavior(f.sp);
    const conf = getConfidenceMult(f);
    const lureEff = getLureBehaviorEffect(game.equippedLure, f.sp);
    const rawObs = Array.isArray(beh.observeDur) ? beh.observeDur : [0.5, 1.0];
    const obsDur = Math.max(0.12, (rawObs[0] + Math.random() * Math.max(0, rawObs[1] - rawObs[0])) * conf * lureEff.obsMult);
    const nLo = Array.isArray(beh.nibbles) ? beh.nibbles[0] : (beh.nibbles || 0);
    const nHi = Array.isArray(beh.nibbles) ? beh.nibbles[1] : nLo;
    let nibbles = Math.max(0, (nLo + Math.floor(Math.random() * (Math.max(nLo, nHi) - nLo + 1))) + (lureEff.nibbleDelta || 0));
    const fLo = Array.isArray(beh.fakeBites) ? beh.fakeBites[0] : (beh.fakeBites || 0);
    const fHi = Array.isArray(beh.fakeBites) ? beh.fakeBites[1] : fLo;
    const minFake = (lureEff.kind === 'DEEP_VIBRATION' && f.sp.type === 'LENDÁRIO') ? 1 : 0;
    let fakeBites = Math.max(minFake, (fLo + Math.floor(Math.random() * (Math.max(fLo, fHi) - fLo + 1))) + (lureEff.fakeDelta || 0));
    if (conf <= 0.74 && nibbles > 1) nibbles = Math.max(1, nibbles - 1);
    const steps = ['INVESTIGATE'];
    const total = Math.max(nibbles, fakeBites);
    for (let i = 0; i < total; i++) {
      if (i < nibbles) steps.push('TOUCH', 'PAUSE');
      if (i < fakeBites) steps.push('FAKE_BITE', 'PAUSE');
    }
    steps.push('STRIKE');
    return {
      profile: beh.profile,
      beh,
      lureEff,
      silkGraceUsed: false,
      stage: 'APPROACH',
      plan: steps,
      stepIdx: 0,
      timer: 0,
      obsDur,
      conf,
      orbitAngle: Math.atan2(f.z - game.lure.z, f.x - game.lure.x),
      orbitDir: Math.random() < 0.5 ? 1 : -1,
      cueFired: false
    };
  }

  function beginFishStalk(f) {
    if (!f || game.state !== 'FISHING' || game.strikeActive) return null;
    if (game.stalkFish && game.stalkFish !== f) {
      game.stalkFish.stalk = null;
    }
    game.stalkFish = f;
    f.stalk = buildStalkPlan(f);
    f.interest = Math.max(f.interest || 0, 0.25);
    f.wasChasing = true;
    return f.stalk;
  }

  function acquireStalkFish(isLanding = false) {
    if (game.state !== 'FISHING' || game.strikeActive) return null;
    const lureReg = getWaterRegion(game.lure.x, game.lure.z);
    if (game.stalkFish && game.fishes.includes(game.stalkFish)) {
      const sf = game.stalkFish;
      const sd = Math.hypot(sf.x - game.lure.x, sf.z - game.lure.z);
      if (!sf.jumping && !(sf.fleeTimer > 0) && !(sf.disinterestTimer > 0) &&
          getWaterRegion(sf.x, sf.z) === lureReg && sd <= Math.max(getAttractRadiusForFish(sf) * 1.45, 2.8)) {
        if (!sf.stalk) sf.stalk = buildStalkPlan(sf);
        return sf;
      }
      sf.stalk = null;
      game.stalkFish = null;
    }

    const eligible = game.fishes.filter(f =>
      !f.jumping && !(f.fleeTimer > 0) && !(f.disinterestTimer > 0) &&
      getWaterRegion(f.x, f.z) === lureReg
    ).map(f => {
      const eff = getLureBehaviorEffect(game.equippedLure, f.sp);
      const maxR = Math.max(getAttractRadiusForFish(f), isLanding ? 1.85 : 0);
      return {
        f,
        d: Math.hypot(f.x - game.lure.x, f.z - game.lure.z),
        eff,
        maxR
      };
    }).filter(item => item.d <= item.maxR);

    if (!eligible.length) return null;

    eligible.sort((a, b) => {
      const aTier = a.f.sp.type === 'LENDÁRIO' ? 0 : (a.eff.matched ? (a.f.sp.type === 'ÚNICO' ? 0.5 : 1.5) : (a.f.sp.type === 'ÚNICO' ? 1 : 2));
      const bTier = b.f.sp.type === 'LENDÁRIO' ? 0 : (b.eff.matched ? (b.f.sp.type === 'ÚNICO' ? 0.5 : 1.5) : (b.f.sp.type === 'ÚNICO' ? 1 : 2));
      if (aTier !== bTier) return aTier - bTier;
      return (a.d - (a.eff.priorityBoost || 0)) - (b.d - (b.eff.priorityBoost || 0));
    });

    const primary = eligible[0].f;
    let chosen = primary;
    const forceRareFocus = (game.campBuff === 'ether_broth' && (primary.sp.type === 'LENDÁRIO' || primary.sp.type === 'ÚNICO')) || Boolean(eligible[0].eff.matched);
    const alts = eligible.filter(item => item.f !== primary && item.d <= 1.85).sort((a, b) => a.d - b.d);
    if (!forceRareFocus && alts.length > 0 && Math.random() >= 0.80) {
      chosen = alts[0].f;
    }

    beginFishStalk(chosen);
    return chosen;
  }

  function acquireFishFocus(isLanding = false) {
    return acquireStalkFish(isLanding);
  }

  function beginEffectiveAttack(f) {
    if (!f || game.state !== 'FISHING') return false;
    if (f.stalk) f.stalk.stage = 'STRIKE';
    game.stalkFish = null;
    game.targetFish = f;
    game.targetSeqIdx = 0;
    game.strikeActive = true;
    game.strikeAlertTimer = 0.90;
    game.reeling = false;
    game.tech.stepBuf = [];
    game.tech.hadMistake = false;
    game.tech.mistakeCount = 0;
    game.tech.maxMistakes = (f.sp.type === 'COMUM' || f.sp.type === 'RARO') ? 1 : 0;
    game.tech.perfectSeqBonus = false;
    f.perfectSeq = false;
    f.techOk = true;
    f.interest = 1.0;
    f.wasChasing = true;
    f.dir = game.lure.x >= f.x ? 1 : -1;
    game.tech.sincState = 'active';
    game.tech.sincStateTimer = 0;
    game.tech.sincKeyLabel = '';
    const stepT = getTechStepTimeout();
    game.tech.stepTimerMax = stepT;
    game.tech.stepTimer = stepT;
    game.lure.bobberDip = -0.18;
    game.lure.bobberRecoil = 0.24;
    game.lure.bobberWobble = 0.45;
    game.lure.linePulse = 1.0;
    game.lure.splash = 0.95;
    game.strikeTimer = 0.28;
    game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 1.0, tint: [1.0, 0.88, 0.35] });
    spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 12, [0.95, 0.98, 1.0], 2.5);
    if (Audio.playStrikeAlert) {
      Audio.playStrikeAlert(f.sp.tier === 'HARD' || f.sp.type === 'ÚNICO' || f.sp.type === 'LENDÁRIO');
    }
    updateTechHUD();
    return true;
  }

  function getActiveTechQueue() {
    const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
    if (tf && Array.isArray(tf.sp.techOrder)) {
      return tf.sp.techOrder.slice(game.targetSeqIdx);
    }
    if (!Array.isArray(game.tech.unfocusedQueue) || !game.tech.unfocusedQueue.length) {
      game.tech.unfocusedQueue = ['TWITCHING', 'PULO_DUPLO', 'QUEDA_FUNDO', 'ONDA_TRIPLA'];
    }
    return game.tech.unfocusedQueue;
  }

  function renderTechKeysHtml(pillCfg, isCurrentTech, buf, holdingDir) {
    const arr = Array.isArray(buf) ? buf : [];
    let matchedLen = 0;
    let nextExpectedIdx = -1;
    if (isCurrentTech) {
      if (pillCfg.mode === 'ALT') {
        const last = arr.length ? arr[arr.length - 1] : null;
        return `<span class="tech-keys">${pillCfg.keys.map((k, ki) => {
          const dirForK = k === 'A' ? 'LEFT' : 'RIGHT';
          const isHit = (last === 'LEFT' && k === 'A') || (last === 'RIGHT' && k === 'D');
          const isExpectedNext = !last ? ki === 0 : ((last === 'LEFT' && k === 'D') || (last === 'RIGHT' && k === 'A'));
          const isHolding = holdingDir && dirForK === holdingDir && (isExpectedNext || !last);
          const cls = isHit ? 'tech-key-hit' : (isHolding ? 'tech-key-holding' : (isExpectedNext ? 'tech-key-next' : ''));
          const sep = ki > 0 ? '<span class="tech-key-arr">→</span>' : '';
          return `${sep}<kbd class="tech-key${cls ? ' ' + cls : ''}">${k}</kbd>`;
        }).join('')}</span>`;
      }
      matchedLen = Math.min(pillCfg.keys.length, arr.length);
      nextExpectedIdx = matchedLen < pillCfg.keys.length ? matchedLen : -1;
    }
    return `<span class="tech-keys">${pillCfg.keys.map((k, ki) => {
      const sep = ki > 0 ? '<span class="tech-key-arr">→</span>' : '';
      let cls = '';
      if (isCurrentTech) {
        const expectedDir = pillCfg.reqDirs && pillCfg.reqDirs[ki];
        if (ki < matchedLen) cls = 'tech-key-hit';
        else if (ki === nextExpectedIdx && holdingDir && holdingDir === expectedDir) cls = 'tech-key-holding';
        else if (ki === nextExpectedIdx) cls = 'tech-key-next';
      }
      return `${sep}<kbd class="tech-key${cls ? ' ' + cls : ''}">${k}</kbd>`;
    }).join('')}</span>`;
  }

  function updateSincBarHUD() {
    const wrap = document.getElementById('sincBarWrap');
    const fill = document.getElementById('sincBarFill');
    const timerFill = document.getElementById('sincTimerFill');
    const titleEl = document.getElementById('sincBarTitle');
    const pipsEl = document.getElementById('sincSeqPips');
    const keyEl = document.getElementById('sincBarKey');
    const stEl = document.getElementById('sincBarState');
    if (!wrap || !fill || !keyEl || !stEl) return;

    const show = game.rodEquipped && game.state === 'FISHING' && game.strikeActive && !isModalOpen() && !game.titleScreen;
    wrap.classList.toggle('hidden', !show);
    if (!show) return;

    const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
    if (pipsEl) {
      if (tf && Array.isArray(tf.sp.techOrder)) {
        pipsEl.innerHTML = tf.sp.techOrder.map((_, idx) => {
          if (idx < game.targetSeqIdx) return '<span class="sinc-pip sinc-pip-done">◆</span>';
          if (idx === game.targetSeqIdx) return '<span class="sinc-pip sinc-pip-curr">◆</span>';
          return '<span class="sinc-pip">◇</span>';
        }).join('');
      } else {
        const lv = Math.min(4, Math.max(0, game.tech.level || 0));
        pipsEl.innerHTML = [0, 1, 2, 3].map(idx => {
          if (idx < lv) return '<span class="sinc-pip sinc-pip-done">◆</span>';
          if (idx === lv) return '<span class="sinc-pip sinc-pip-curr">◆</span>';
          return '<span class="sinc-pip">◇</span>';
        }).join('');
      }
    }

    const queue = getActiveTechQueue();
    const activeStyle = queue[0] || null;

    if (game.tech.sincState === 'done' && game.tech.sincStateTimer > 0) {
      const donePill = TECH_PILLS.find(p => p.key === game.tech.lastDoneStyle) || TECH_PILLS[0];
      wrap.className = game.tech.lastSynergyCrit ? 'sinc-bar-wrap sinc-bar-done sinc-bar-synergy' : 'sinc-bar-wrap sinc-bar-done';
      fill.style.width = '100%';
      if (timerFill) timerFill.style.width = '0%';
      if (titleEl) titleEl.innerText = donePill.name.toUpperCase();
      keyEl.innerHTML = `<span class="tech-keys">${donePill.keys.map((k, ki) => `${ki > 0 ? '<span class="tech-key-arr">→</span>' : ''}<kbd class="tech-key tech-key-hit">${k}</kbd>`).join('')}</span>`;
      stEl.innerText = 'OK!';
      return;
    }

    if (!activeStyle) {
      wrap.className = 'sinc-bar-wrap sinc-bar-done sinc-bar-synergy';
      fill.style.width = '100%';
      if (timerFill) timerFill.style.width = '0%';
      if (titleEl) titleEl.innerText = 'COMBO';
      keyEl.innerText = 'PRONTO!';
      stEl.innerText = game.tech.perfectSeqBonus ? '★OK' : 'OK';
      return;
    }

    const currPill = TECH_PILLS.find(p => p.key === activeStyle) || TECH_PILLS[0];
    const totalSteps = currPill.keys.length;
    const doneSteps = Math.min(totalSteps, (game.tech.stepBuf || []).length);
    const pct = Math.round((doneSteps / totalSteps) * 100);
    const isWarn = game.tech.sincState === 'warn' && game.tech.sincStateTimer > 0;
    const isSynergy = hasLureTechSynergy(activeStyle);
    wrap.className = (isWarn ? 'sinc-bar-wrap sinc-bar-warn' : (doneSteps > 0 ? 'sinc-bar-wrap sinc-bar-active' : 'sinc-bar-wrap'))
      + (isSynergy ? ' sinc-bar-synergy' : '');
    fill.style.width = `${isWarn ? 100 : pct}%`;
    if (timerFill) {
      const tPct = (!isWarn && game.tech.stepTimer > 0 && game.tech.stepTimerMax > 0)
        ? Math.max(0, Math.min(100, Math.round((game.tech.stepTimer / game.tech.stepTimerMax) * 100)))
        : 0;
      timerFill.style.width = `${tPct}%`;
    }
    if (titleEl) titleEl.innerText = currPill.name.toUpperCase();
    keyEl.innerHTML = renderTechKeysHtml(currPill, true, game.tech.stepBuf, null);
    stEl.innerText = isWarn ? '!' : `${doneSteps}/${totalSteps}`;
  }

  function updateTechHUD() {
    // Center Horizontal Combo Box: exact keys needed right now
    updateSincBarHUD();
  }

  function scareFish(f) {
    if (!f) return;
    f.stalk = null;
    if (game.stalkFish === f) game.stalkFish = null;
    if (game.targetFish === f) {
      game.targetFish = null;
      game.targetSeqIdx = 0;
      game.strikeActive = false;
      game.strikeAlertTimer = 0;
      game.tech.stepBuf = [];
      game.tech.stepTimer = 0;
      game.tech.hadMistake = false;
      game.tech.mistakeCount = 0;
      game.tech.perfectSeqBonus = false;
      game.tech.sincState = 'idle';
      game.tech.sincStateTimer = 0;
    }
    const dx = f.x - game.lure.x, dz = f.z - game.lure.z;
    const len = Math.hypot(dx, dz) || 1;
    f.fleeDx = Math.abs(dx / len) > 0.2 ? dx / len : -1;
    f.fleeDz = dz / len;
    f.dir = f.fleeDx >= 0 ? 1 : -1;
    f.fleeTimer = 2.8;
    f.escapeWakeTimer = 0.9;
    f.techOk = false;
    f.interest = 0;
    f.wasChasing = false;
    f.disinterestTimer = 0;
    f.fakesLeft = undefined;
    if (f.isLegendary) {
      f.stayTimer = Math.min(f.stayTimer || 2.0, 1.8);
      game.legendary.cooldown = 18 + Math.random() * 14;
    }
    game.extraRings.push({ x: f.x, z: f.z, life: 0.9, tint: [1.0, 0.55, 0.35] });
    spawnSplashBurst(f.x, 0.05, f.z, 8, [0.95, 0.98, 1.0], 2.4);
    updateTechHUD();
  }

  function triggerFishEscape(f, reason = 'EARLY') {
    if (!f) return;
    if (Audio.playFishEscape) Audio.playFishEscape();
    else Audio.playErrorBeep();
    game.lure.bobberRecoil = 0.28;
    game.lure.bobberWobble = 0.55;
    game.lure.bobberDip = 0.08;
    game.lure.linePulse = 0.7;
    game.strikeTimer = 0.24;
    game.player.missReactTimer = 0.85;
    flashVignette('#f43f5e', 0.22);
    scareFish(f);
  }

  function triggerFishBackoff(f) {
    if (!f) return;
    const dx = f.x - game.lure.x, dz = f.z - game.lure.z;
    const len = Math.hypot(dx, dz) || 1;
    const pushX = Math.abs(dx / len) > 0.15 ? dx / len : -1;
    const pushZ = dz / len;
    const cl = clampToRiver(f.x + pushX * 0.65, f.z + pushZ * 0.65);
    f.x = cl.x;
    f.z = cl.z;
    f.dir = pushX >= 0 ? 1 : -1;
    const beh = getSpeciesBehavior(f.sp);
    if (!f.stalk) f.stalk = buildStalkPlan(f);
    f.stalk.stage = 'APPROACH';
    f.stalk.stepIdx = 0;
    f.stalk.timer = beh.backoffSec || 0.85;
    f.stalk.cueFired = false;
    f.interest = Math.max(0.15, (f.interest || 0.3) * 0.55);
    game.lure.bobberWobble = 0.35;
    game.lure.bobberRecoil = 0.14;
    game.extraRings.push({ x: f.x, z: f.z, life: 0.65, tint: [0.65, 0.92, 1.0] });
    if (Audio.playFakeBiteTug) Audio.playFakeBiteTug(0.45);
  }

  function spawnSplashBurst(x, y, z, count = 10, tint = [0.85, 0.96, 1.0], vyBase = 2.2, kind = 'drop') {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 0.7 + Math.random() * 1.5;
      game.particles.push({
        x, y: y + 0.08, z,
        vx: Math.cos(ang) * spd, vy: vyBase + Math.random() * 1.8, vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.25, maxLife: 0.8, tint,
        drop: kind === 'drop', star: kind === 'star'
      });
    }
  }

  function getBiomeSpeciesWeight(sp) {
    const baseW = sp.spawnWeight || 1;
    const timeWeatherMult = getSpeciesTimeWeatherMult(sp);
    let storyMult = 1.0;
    if (game.order && !game.order.done) {
      if (game.order.id === 'c7_sonar') {
        if (sp.id === 'riscafio' && !game.campaign.c7Riscafio) storyMult = 1.85;
        else if (sp.id === 'cascudo_campanario' && !game.campaign.c7Cascudo) storyMult = 1.85;
      } else if (game.order.id === 'c8_vidralume' && sp.id === 'lucio_vidralume') {
        storyMult = 2.4;
      } else if (game.order.id === 'c9_ambar' && game.campaign.amberClueFound && !game.campaign.c9AmberCaught && sp.id === 'coroa_de_ambar') {
        storyMult = 2.5;
      }
    }
    if (!isSanctuary()) return baseW * timeWeatherMult * storyMult;
    const sanctuaryFocus = {
      soberano_sino_afogado: 2.35, coroa_de_ambar: 2.15, raia_veu_cinzento: 2.0,
      lucio_vidralume: 1.75, cascudo_campanario: 1.6, ether_manta: 1.5,
      bronze_nautilus: 1.45, abyss_lantern: 1.4, riscafio: 1.25
    };
    return baseW * (sanctuaryFocus[sp.id] || 0.72) * timeWeatherMult * storyMult;
  }

  function getBiomeSpeciesPool(isLeg = false) {
    const nightNow = getTimePhase() === 'NIGHT';
    return SPECIES.filter(s => {
      if (isLeg) {
        if (s.type !== 'LENDÁRIO') return false;
        if (isSanctuary()) return s.id === 'soberano_sino_afogado';
        return (!s.golemOnly || game.golemEvent.phase === 'AWAKENED');
      }
      if (s.type === 'LENDÁRIO') return false;
      if (!(s.time === 'BOTH' || (nightNow ? s.time === 'NIGHT' : s.time === 'DAY'))) return false;
      if (isSanctuary() && (s.id === 'lambari' || s.id === 'sand_trout')) return false;
      return true;
    });
  }

  function isSanctuarySpotBlocked(x, z, pad = 0.75) {
    for (let i = 0; i < SANCTUARY_OBSTACLES.length; i++) {
      const o = SANCTUARY_OBSTACLES[i];
      if (o.hx) {
        if (Math.abs(x - o.x) < o.hx + pad && Math.abs(z - o.z) < o.hz + pad) return true;
      } else if (Math.hypot(x - o.x, z - o.z) < (o.r || 1.4) + pad) {
        return true;
      }
    }
    return false;
  }

  function isCanyonGolemBlocked(x, z, pad = 0.15) {
    const gp = LEGEND_ZONES.golem_pool;
    return x >= gp.minX - pad && x <= gp.maxX + pad && z >= gp.minZ - pad && z <= gp.maxZ + pad;
  }

  function pickSpawnPoint(visibleBias = false, sp = null, forceHabId = null) {
    const biomeKey = isSanctuary() ? 'sanctuary' : 'canyon';
    const habMap = MICRO_HABITATS[biomeKey];
    const prefHab = forceHabId || (sp ? getSpeciesEcology(sp).hab : 'OPEN');
    const usePref = forceHabId ? true : (Math.random() < (prefHab === 'ABYSS' ? 0.82 : HABITAT_SPAWN_BIAS));
    const chosenHabId = (usePref && habMap[prefHab]) ? prefHab : 'OPEN';
    const nz = isSanctuary() ? BIOMES.sunken_bell.normalZone : NORMAL_ZONE;
    const chosenRect = (usePref && habMap[chosenHabId] && habMap[chosenHabId].rect)
      ? habMap[chosenHabId].rect
      : nz;

    let minX = chosenRect.minX, maxX = chosenRect.maxX;
    let minZ = chosenRect.minZ, maxZ = chosenRect.maxZ;
    if (visibleBias && chosenHabId === 'OPEN') {
      if (isSanctuary()) {
        minX = Math.max(nz.minX, game.boat.x - 9.5);
        maxX = Math.min(nz.maxX, game.boat.x + 9.5);
        minZ = Math.max(nz.minZ, game.boat.z - 9.5);
        maxZ = Math.min(nz.maxZ, game.boat.z + 9.5);
      } else {
        minX = Math.max(chosenRect.minX, -12.8);
        maxX = Math.min(chosenRect.maxX, -1.1);
        minZ = Math.max(chosenRect.minZ, -6.8);
        maxZ = Math.min(chosenRect.maxZ, 6.8);
      }
    }

    let bestX = (minX + maxX) * 0.5;
    let bestZ = (minZ + maxZ) * 0.5;
    let bestMinD = -1;
    const isLeg = Boolean(sp && sp.type === 'LENDÁRIO');
    for (let attempt = 0; attempt < 18; attempt++) {
      const cx = minX + Math.random() * Math.max(0.5, maxX - minX);
      const cz = minZ + Math.random() * Math.max(0.5, maxZ - minZ);
      if (isSanctuary() && isSanctuarySpotBlocked(cx, cz, 0.7)) continue;
      if (!isSanctuary() && !isLeg && isCanyonGolemBlocked(cx, cz, 0.15)) continue;
      let minD = 99;
      for (let fi = 0; fi < game.fishes.length; fi++) {
        const d = Math.hypot(cx - game.fishes[fi].x, cz - game.fishes[fi].z);
        if (d < minD) minD = d;
      }
      if (minD > bestMinD) { bestMinD = minD; bestX = cx; bestZ = cz; }
      if (minD >= 2.8) break;
    }
    return { x: bestX, z: bestZ, habId: chosenHabId, roamZone: { ...chosenRect } };
  }

  function pickWeightedSpecies(pool) {
    if (!pool || !pool.length) return SPECIES[0];
    let total = 0;
    for (let i = 0; i < pool.length; i++) total += getBiomeSpeciesWeight(pool[i]);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= getBiomeSpeciesWeight(pool[i]);
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function spawnFishes(keepLegendary = false) {
    const kept = keepLegendary ? game.fishes.filter(f => f.isLegendary) : [];
    game.fishes = kept;
    const pool = getBiomeSpeciesPool(false);
    const cap = Math.min(MAX_ACTIVE_FISH, NORMAL_FISH_CAP + (isSanctuary() ? 3 : 0));
    const seedHabs = ['SHALLOWS', 'ROCKY', 'OPEN', 'ABYSS'];
    for (let hi = 0; hi < seedHabs.length; hi++) {
      if (game.fishes.filter(f => !f.isLegendary).length >= cap || game.fishes.length >= MAX_ACTIVE_FISH) break;
      const hId = seedHabs[hi];
      const subPool = pool.filter(s => getSpeciesEcology(s).hab === hId);
      const sp = pickWeightedSpecies(subPool.length ? subPool : pool);
      const pt = pickSpawnPoint(false, sp, hId);
      game.fishes.push({
        sp, x: pt.x, y: sp.y, z: pt.z,
        dir: Math.random() < 0.5 ? 1 : -1,
        isLegendary: false,
        techOk: false,
        interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
        habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
      });
    }
    while (game.fishes.filter(f => !f.isLegendary).length < cap && game.fishes.length < MAX_ACTIVE_FISH) {
      const sp = pickWeightedSpecies(pool);
      const pt = pickSpawnPoint(false, sp);
      game.fishes.push({
        sp, x: pt.x, y: sp.y, z: pt.z,
        dir: Math.random() < 0.5 ? 1 : -1,
        isLegendary: false,
        techOk: false,
        interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
        habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
      });
    }
  }

  function replenishOneFish(visibleBias = true) {
    const normalCount = game.fishes.filter(f => !f.isLegendary).length;
    const cap = Math.min(MAX_ACTIVE_FISH, NORMAL_FISH_CAP + (isSanctuary() ? 3 : 0));
    if (normalCount >= cap || game.fishes.length >= MAX_ACTIVE_FISH) return false;
    const pool = getBiomeSpeciesPool(false);
    const sp = pickWeightedSpecies(pool);
    const pt = pickSpawnPoint(visibleBias, sp);
    game.fishes.push({
      sp, x: pt.x, y: sp.y, z: pt.z,
      dir: Math.random() < 0.5 ? 1 : -1,
      isLegendary: false,
      techOk: false,
      interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6,
      habitat: pt.habId, roamZone: pt.roamZone, signTimer: 0.6 + Math.random() * 1.4
    });
    game.extraRings.push({ x: pt.x, z: pt.z, life: 0.75, decay: 1.1, tint: [0.68, 0.96, 1.0] });
    return true;
  }

  function hideBanner() {
    const b = document.getElementById('centerBanner');
    if (b) b.classList.add('hidden');
    game.bannerTimer = 0;
  }

  function showBanner(txt) {
    if (game.state === 'FIGHTING') return;
    const b = document.getElementById('centerBanner');
    b.innerText = txt;
    b.classList.remove('hidden', 'hud-toast-fading');
    game.bannerTimer = 3.0;
  }

  function getTerrainY(x, z = game.player.z) {
    if (isSailingBoat()) return 0.24;
    if (x <= 0.92 && z >= 4.90 && z <= 5.80) return 0.24;
    if (x <= 2.95) return 0.54;
    if (x >= 4.05) return 1.31;
    return 0.54 + ((x - 2.95) / 1.10) * 0.77;
  }

  function applyGfxMode(mode) {
    const valid = mode === 'PS1_CLASSIC' || mode === 'CLEAN_HD' ? mode : 'HD_RETRO';
    game.gfxMode = valid;
    game.ps1Filter = valid !== 'CLEAN_HD';
    if (valid === 'PS1_CLASSIC') {
      canvas.width = 320; canvas.height = 180;
      document.getElementById('btnPs1').innerText = '📺 Visual: PS1 Clássico';
    } else if (valid === 'CLEAN_HD') {
      canvas.width = 960; canvas.height = 540;
      document.getElementById('btnPs1').innerText = '📺 Visual: HD Limpo';
    } else {
      canvas.width = 800; canvas.height = 450;
      document.getElementById('btnPs1').innerText = '📺 Visual: HD-Retrô';
    }
    const crtEl = document.getElementById('crtOverlay');
    if (crtEl) {
      crtEl.classList.toggle('hidden', valid === 'CLEAN_HD');
      crtEl.classList.toggle('crt-classic', valid === 'PS1_CLASSIC');
    }
  }

  function isModalOpen() {
    return !document.getElementById('modalOverlay').classList.contains('hidden');
  }

  function getActiveInteract() {
    if (game.rodEquipped || game.state !== 'IDLE') return null;
    if (isSanctuary()) {
      const candsS = [];
      const dDock = Math.hypot(game.boat.x - SANCTUARY_DOCK_POS.x, game.boat.z - SANCTUARY_DOCK_POS.z);
      const dRet = Math.hypot(game.boat.x - SANCTUARY_RETURN_PASSAGE.x, game.boat.z - SANCTUARY_RETURN_PASSAGE.z);
      const dBellTower = Math.hypot(game.boat.x - BELL_TOWER_POS.x, game.boat.z - BELL_TOWER_POS.z);
      const dBellChime = Math.hypot(game.boat.x - BELL_CHIME_POS.x, game.boat.z - BELL_CHIME_POS.z);
      const dStele = Math.hypot(game.boat.x - RUIN_CLUE_POS.x, game.boat.z - RUIN_CLUE_POS.z);
      if (dDock <= 4.35) candsS.push({ id: 'expedition_dock', score: dDock });
      if (dRet <= 3.8) candsS.push({ id: 'sanctuary_return_passage', score: dRet - 0.5 });
      if (dBellTower <= 6.4 || dBellChime <= 3.6) candsS.push({ id: 'bell_chime', score: Math.min(dBellChime, dBellTower - 2.0) });
      if (dStele <= 5.4) candsS.push({ id: 'ruin_stele', score: dStele - 0.1 });
      const sancRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
      if (sancRelic && !isFragmentFound(sancRelic.id) && isFragmentClueUnlocked(sancRelic)) {
        const dRelS = Math.hypot(game.boat.x - sancRelic.spot.x, game.boat.z - sancRelic.spot.z);
        if (dRelS <= 4.6) candsS.push({ id: 'relic_sanctuary', score: dRelS - 0.85 });
      }
      if (!candsS.length) return null;
      candsS.sort((a, b) => a.score - b.score);
      return candsS[0].id;
    }
    if (game.canyonBoatMode) {
      const candsB = [];
      const dPierDock = Math.hypot(game.boat.x - BOAT_POS.x, game.boat.z - BOAT_POS.z);
      const dSouthPass = Math.hypot(game.boat.x - CANYON_SOUTH_PASSAGE.x, game.boat.z - CANYON_SOUTH_PASSAGE.z);
      if (dPierDock <= 2.55) candsB.push({ id: 'canyon_dock', score: dPierDock - 0.3 });
      if (dSouthPass <= 3.8) candsB.push({ id: 'canyon_south_passage', score: dSouthPass - 0.4 });
      if (!candsB.length) return null;
      candsB.sort((a, b) => a.score - b.score);
      return candsB[0].id;
    }
    const dRobot = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
    const dShipyard = Math.hypot(game.player.x - SHIPYARD_POS.x, game.player.z - SHIPYARD_POS.z);
    const dCarto = isCartographerPresent() ? Math.hypot(game.player.x - CARTOGRAPHER_POS.x, game.player.z - CARTOGRAPHER_POS.z) : 999;
    const dFire = Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z);
    const dTrophy = Math.hypot(game.player.x - TROPHY_POS.x, game.player.z - TROPHY_POS.z);
    const dBoat = Math.hypot(game.player.x - BOAT_POS.x, game.player.z - BOAT_POS.z);
    const cands = [];
    if (dRobot < 2.9) cands.push({ id: 'robot', score: dRobot - 0.3 });
    if (dShipyard < 2.75) cands.push({ id: 'shipyard', score: dShipyard - 0.25 });
    if (dCarto < 2.5) cands.push({ id: 'cartographer', score: dCarto - 0.25 });
    if (dFire < 2.6) cands.push({ id: 'campfire', score: dFire });
    if (dTrophy < 2.25) cands.push({ id: 'trophy', score: dTrophy - 0.15 });
    if (dBoat < 2.15) cands.push({ id: 'boat', score: dBoat - 0.15 });
    const canyonRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
    if (canyonRelic && !isFragmentFound(canyonRelic.id) && isFragmentClueUnlocked(canyonRelic)) {
      const dRelC = Math.hypot(game.player.x - canyonRelic.spot.x, game.player.z - canyonRelic.spot.z);
      if (dRelC < 2.35) cands.push({ id: 'relic_canyon', score: dRelC - 0.9 });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.score - b.score);
    return cands[0].id;
  }

  const reelBtn = document.getElementById('reelBtn');
  const toggleBtn = document.getElementById('btnToggleRod');
  const hudToggleBtn = document.getElementById('hudToggleRod');
  const interactPrompt = document.getElementById('interactPrompt');
  const expeditionMapBtn = document.getElementById('btnExpeditionMap');

  function getAimZoneInfo(x, z) {
    const px = isSailingBoat() ? game.boat.x : game.player.x;
    const pz = isSailingBoat() ? game.boat.z : game.player.z;
    if (Math.hypot(x - px, z - pz) > game.equippedRod.maxDist + 0.04) {
      return { text: `⛔ Fora do alcance (${game.equippedRod.short}: ${game.equippedRod.maxDist}m) — melhore a vara!`, cls: 'aim-zone-oos' };
    }
    const plankHit = getFloatingPlankAt(x, z);
    if (plankHit) {
      return { text: `🪵 Tábua Flutuante (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}) — Arremesse aqui p/ recolher!`, cls: 'aim-zone-plank' };
    }
    const echoHit = getEchoAt(x, z);
    if (echoHit) {
      return { text: `✨ Eco do Passado — Fragmento: ${echoHit.icon} ${echoHit.name}`, cls: 'aim-zone-echo' };
    }
    if (isSanctuary()) {
      if (game.hotspot.active && Math.hypot(x - game.hotspot.x, z - game.hotspot.z) < 1.55) {
        return { text: '🫧 Cardume de Bolhas (Bônus Troféu)', cls: 'aim-zone-hot' };
      }
      if (Math.hypot(x - BELL_CHIME_POS.x, z - BELL_CHIME_POS.z) < 1.75) {
        return { text: '🔔 Carrilhão do Sino Afogado (Acerte c/ Isca p/ Invocar!)', cls: 'aim-zone-legend' };
      }
      const reg = getWaterRegion(x, z);
      if (reg === 'drowned_belfry') {
        return { text: '🔔 Torre do Sino Afogado (Águas do Soberano)', cls: 'aim-zone-legend' };
      }
      if (reg === 'sunken_arch') {
        return { text: '⛩️ Arco de Filgaia (Coroa de Âmbar & Lúcio)', cls: 'aim-zone-hot' };
      }
      if (reg === 'sunken_colonnade') {
        return { text: '🏛️ Colunata Submersa (Raia & Profundezas)', cls: 'aim-zone-rune' };
      }
      return { text: '🌊 Bacia do Santuário Afogado', cls: '' };
    }
    if (game.golemEvent.phase === 'DORMANT' && Math.hypot(x - LEVER_POS.x, z - LEVER_POS.z) < 1.25) {
      return { text: '⚙️ Alavanca Antiga (Mecanismo)', cls: 'aim-zone-rune' };
    }
    if (game.hotspot.active && Math.hypot(x - game.hotspot.x, z - game.hotspot.z) < 1.55) {
      return { text: '🫧 Cardume de Bolhas (Bônus Troféu)', cls: 'aim-zone-hot' };
    }
    const gp = LEGEND_ZONES.golem_pool;
    if (x >= gp.minX && x <= gp.maxX && z >= gp.minZ && z <= gp.maxZ) {
      return game.golemEvent.phase === 'AWAKENED'
        ? { text: '🌊 Poço da Cachoeira (Santuário do Golem)', cls: 'aim-zone-legend' }
        : { text: '🌊 Poço da Cachoeira (Águas Seladas)', cls: 'aim-zone-muted' };
    }
    const ra = LEGEND_ZONES.ruins_abyss;
    if (x >= ra.minX && x <= ra.maxX && z >= ra.minZ && z <= ra.maxZ) {
      return { text: '🕳️ Abismo das Ruínas (Raia, Coroa de Âmbar & Lendários)', cls: 'aim-zone-legend' };
    }
    const hab = getMicroHabitat(x, z);
    if (game.order && game.order.id === 'c8_vidralume' && !game.order.done && x >= -7.4 && x <= -2.0 && z >= -6.8 && z <= -2.0) {
      return { text: '✨ Reflexos Prismáticos da Cachoeira (Lúcio de Vidralume)', cls: 'aim-zone-rune' };
    }
    if (hab && hab.id === 'SHALLOWS') {
      return { text: '🌊 Corredeira da Cachoeira (Águas Rasas • Riscafio & Trutas)', cls: 'aim-zone-hot' };
    }
    if (hab && hab.id === 'ROCKY') {
      return { text: '🪨 Fundo Rochoso do Píer (Cascudo, Bagre & Fundo)', cls: 'aim-zone-rune' };
    }
    return { text: '🏞️ Canal Central (Águas Abertas • Lúcio & Carpas)', cls: '' };
  }

  function updateAimZoneHUD() {
    const el = document.getElementById('aimZoneLine');
    updateHabitatBadge();
    const show = game.rodEquipped && (game.state === 'IDLE' || game.state === 'CHARGING');
    if (!show) {
      el.classList.add('hidden');
      el.classList.remove('hud-toast-fading');
      game.aimZoneState.lastText = '';
      game.aimZoneState.timer = 0;
      return;
    }
    const z = getAimZoneInfo(game.aim.x, game.aim.z);
    if (z.text !== game.aimZoneState.lastText) {
      game.aimZoneState.lastText = z.text;
      game.aimZoneState.timer = 3.0;
      el.innerText = z.text;
      el.className = `aim-zone-line aim-zone-pill hud-toast ${z.cls}`;
    }
  }

  function enterShowcase(sp, catchData, rec = null, xpGain = 0) {
    if (!sp || !catchData) return;
    const poseTier = catchData.poseTier || getShowcasePoseTier(sp, catchData.cm);
    const wasFpMode = Boolean(fpMode);
    if (!game.savedCam) {
      game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
    }
    if (wasFpMode) {
      fpMode = false;
      camYaw = 0.42;
      camPitch = 0.24;
      camDist = 6.2;
      camTarget = [game.player.x, game.player.y + 0.9, game.player.z];
      const btnCam = document.getElementById('btnCamPreset');
      if (btnCam) btnCam.innerText = '🎥 Câmera';
    }
    const baseYaw = wasFpMode ? 0.42 : (Math.abs(camYaw) > 1.35 ? 0.44 : camYaw);
    const recSafe = rec || {
      isNew: false,
      isRecord: false,
      prevMaxCm: 0,
      maxCm: catchData.cm,
      recordDeltaCm: 0
    };
    hideBanner();
    clearTechFloatTexts();
    game.state = 'SHOWCASE';
    game.reeling = false;
    game.rodTilt = 0;
    game.padY = 0;
    game.camRestoreTimer = 0;
    game.showcase = {
      active: true,
      sp,
      catchData,
      rec: recSafe,
      xpGain: xpGain || 0,
      poseTier,
      timer: 0,
      elapsed: 0,
      camYaw: baseYaw,
      wasFpMode
    };
    Audio.playVictoryFanfare();
    if (recSafe.isRecord && Audio.playRecordChime) {
      setTimeout(() => {
        if (game.state === 'SHOWCASE' && Audio.playRecordChime) Audio.playRecordChime();
      }, 420);
    }
    updateHUD();
  }

  function exitShowcase() {
    if (game.state !== 'SHOWCASE') return false;
    const restoreFp = Boolean(game.showcase && game.showcase.wasFpMode);
    if (game.showcase) game.showcase.active = false;
    game.state = 'IDLE';
    game.reeling = false;
    game.camRestoreTimer = restoreFp ? 0 : 1.2;
    if (restoreFp) {
      fpMode = true;
      camPreset = 3;
      const btnCam = document.getElementById('btnCamPreset');
      if (btnCam) btnCam.innerText = '👁️ 1ª Pessoa';
    }
    Audio.playUiBlip(620);
    updateHUD();
    return true;
  }

  function updateHUD() {
    syncTimeBadge();
    updateHabitatBadge();
    const wMap = { CLEAR: '🌤️ Limpo', WIND: '🍃 Vento', RAIN: '🌧️ Chuva', ETHER_RAIN: '✨ Chuva de Éter' };
    document.getElementById('weatherBadge').innerText = wMap[game.weather.type] || '🌤️ Limpo';
    const rk = getRankInfo(game.xp);
    const rankEl = document.getElementById('rankBadge');
    if (rankEl) {
      rankEl.innerText = `⭐ Nv.${rk.cur.lv} • ${rk.cur.short}${rk.next ? ` (${game.xp}/${rk.next.xp} XP)` : ' ★MÁX'}`;
    }
    const menuAlert = game.order.done || game.bucket.length >= getBucketMax();
    const statusMenuBtn = document.getElementById('btnStatusMenu');
    statusMenuBtn.className = `hud-menu-btn ${menuAlert ? 'hud-menu-btn-alert' : ''}`;
    document.getElementById('statusMenuLbl').innerText = menuAlert ? 'MENU !' : 'MENU';
    const crtEl = document.getElementById('crtOverlay');
    crtEl.classList.toggle('hidden', game.gfxMode === 'CLEAN_HD');
    crtEl.classList.toggle('crt-classic', game.gfxMode === 'PS1_CLASSIC');
    updateAimZoneHUD();

    if (expeditionMapBtn) {
      expeditionMapBtn.innerText = isSanctuary() ? '⛵ 1.1 Sino Afogado' : '⛵ 1.0 Cânion';
      expeditionMapBtn.classList.toggle('badge-map-sanctuary', isSanctuary());
    }

    const isWalk = !game.rodEquipped;
    if (isSailingBoat()) {
      toggleBtn.innerText = isWalk ? '🎣 Ancorar e Pescar (Q)' : '🚣 Navegar Barco (Q)';
      hudToggleBtn.innerText = isWalk ? '🎣 Ancorar' : '🚣 Navegar';
    } else {
      toggleBtn.innerText = isWalk ? '🎣 Equipar Vara (Q)' : '🎒 Guardar Vara (Q)';
      hudToggleBtn.innerText = isWalk ? '🎣 Equipar Vara' : '🎒 Guardar Vara';
    }
    toggleBtn.className = `btn-tool ${isWalk ? 'btn-mode-walk' : 'btn-mode-fish'}`;
    hudToggleBtn.className = `hud-mode-btn ${isWalk ? 'walk-active' : ''}`;

    const padLbl = document.getElementById('padLabel');
    const rodKnob = document.getElementById('rodKnob');
    if (isWalk) {
      padLbl.innerText = isSailingBoat() ? 'NAVEGAR' : 'ANDAR';
      rodKnob.innerText = isSailingBoat() ? '⛵' : '🚶';
    } else {
      padLbl.innerText = 'SWIPE/VARA';
      rodKnob.innerText = '🎣';
    }

    const near = getActiveInteract();
    const carryCnt = getCarriedFragments().length;
    const boatStageNow = getInstalledBoatStage();
    if (near === 'robot') {
      if (!game.arkIntroDone) {
        interactPrompt.innerText = '❗ [E] Falar com Ark (Introdução!)';
      } else if (!game.woodBoatRepaired && game.woodPlanks >= WOOD_PLANKS_NEEDED) {
        interactPrompt.innerText = `🔨 [E] Ark — Entregar ${WOOD_PLANKS_NEEDED} Tábuas (Reparar Barco!)`;
      } else if (carryCnt > 0) {
        interactPrompt.innerText = `🤖 [E] Ark — Entregar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''}! (${boatStageNow}/10)`;
      } else {
        interactPrompt.innerText = '🤖 [E] Ark (Oficina & Barco)';
      }
      interactPrompt.classList.remove('hidden');
    } else if (near === 'shipyard') {
      if (carryCnt > 0) {
        interactPrompt.innerText = `🔧 [E] Estaleiro — Montar ${carryCnt} Fragmento${carryCnt > 1 ? 's' : ''} (${boatStageNow}/10)`;
      } else if (boatStageNow >= PAST_FRAGMENTS.length) {
        interactPrompt.innerText = '🚀 [E] Barco Turbina 10/10 (Testar Turbinas / Gruta Celestial)';
      } else {
        interactPrompt.innerText = `⛵ [E] Estaleiro do Ark (Barco Turbina ${boatStageNow}/10)`;
      }
      interactPrompt.classList.remove('hidden');
    } else if (near === 'relic_canyon' || near === 'relic_sanctuary') {
      const rFrag = PAST_FRAGMENTS.find(f => f.id === (near === 'relic_canyon' ? 'frag_turb_l' : 'frag_boiler'));
      interactPrompt.innerText = `🏺 [E] Coletar Fragmento: ${rFrag ? rFrag.name : 'Relíquia'}`;
      interactPrompt.classList.remove('hidden');
    } else if (near === 'cartographer') {
      interactPrompt.innerText = '🧭 [E] Vesper (Cartógrafo & Pistas)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'campfire') {
      interactPrompt.innerText = '🔥 [E] Fogueira (Vender & Horário)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'trophy') {
      interactPrompt.innerText = '🏆 [E] Mural de Troféus (Bestiário)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'boat') {
      if (!game.woodBoatRepaired) {
        interactPrompt.innerText = `🪵 [E] Barco Danificado (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} Tábuas p/ Ark)`;
      } else {
        interactPrompt.innerText = '⛵ [E] Embarcar e Navegar (Área 1.0 → Sul p/ 1.1)';
      }
      interactPrompt.classList.remove('hidden');
    } else if (near === 'canyon_dock') {
      interactPrompt.innerText = '🪵 [E] Atracamento — Desembarcar ao lado do Barco';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'canyon_south_passage') {
      interactPrompt.innerText = '⛵ [E] Passagem Sul → Área 1.1 (Sino Afogado)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'sanctuary_return_passage') {
      interactPrompt.innerText = '⛵ [E] Passagem de Retorno → Área 1.0 (Cânion)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'expedition_dock') {
      interactPrompt.innerText = '⛵ [E] Ancoradouro (Mapa / Voltar à Área 1.0)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'bell_chime') {
      interactPrompt.innerText = '🔔 [E] Tocar Sino Afogado (Invocar Soberano)';
      interactPrompt.classList.remove('hidden');
    } else if (near === 'ruin_stele') {
      interactPrompt.innerText = '🪨 [E] Inspecionar Estela das Ruínas';
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }

    const fbox = document.getElementById('hudFightBox');
    const cwrap = document.getElementById('castBarWrap');
    const bwrap = document.getElementById('biteBarWrap');
    const ccard = document.getElementById('catchSideCard');
    const rIcon = document.getElementById('reelIcon');
    const rLbl = document.getElementById('reelLabel');
    const isShowcase = game.state === 'SHOWCASE';

    cwrap.classList.toggle('hidden', game.state !== 'CHARGING');
    bwrap.classList.toggle('hidden', game.state !== 'BITE');
    fbox.classList.toggle('hidden', game.state !== 'FIGHTING');
    const fpCh = document.getElementById('fpCrosshair');
    const showFpCh = fpMode && (game.state === 'IDLE' || game.state === 'CHARGING');
    fpCh.classList.toggle('hidden', !showFpCh);
    if (showFpCh) {
      const kCls = (game.fpAimKind && game.fpAimKind !== 'water') ? `fp-crosshair-${game.fpAimKind}` : '';
      fpCh.className = `fp-crosshair ${kCls}`;
    }

    const catchIcon = document.getElementById('catchFishIcon');
    if (isShowcase && game.showcase.sp && game.showcase.catchData) {
      const spS = game.showcase.sp;
      const cdS = game.showcase.catchData;
      const recS = game.showcase.rec || {};
      const rarityCls = {
        COMUM: 'catch-rarity-comum',
        RARO: 'catch-rarity-raro',
        'ÚNICO': 'catch-rarity-unico',
        'LENDÁRIO': 'catch-rarity-lendario'
      }[spS.type] || 'catch-rarity-comum';
      ccard.className = `catch-side-card ${rarityCls}`;

      const recBanner = document.getElementById('catchRecordBanner');
      if (recBanner) {
        if (recS.isRecord) {
          recBanner.innerText = '🏆 NOVO RECORDE DA ESPÉCIE!';
          recBanner.className = 'catch-record-banner is-record';
        } else if (recS.isNew) {
          recBanner.innerText = '✨ NOVA ESPÉCIE CATALOGADA!';
          recBanner.className = 'catch-record-banner is-new';
        } else {
          recBanner.className = 'catch-record-banner hidden';
        }
      }

      const rarBadge = document.getElementById('catchRarityBadge');
      if (rarBadge) rarBadge.innerText = spS.type;

      const gradeBadge = document.getElementById('catchGradeBadge');
      if (gradeBadge) {
        if (cdS.grade && cdS.grade !== 'Normal') {
          gradeBadge.innerText = cdS.badge || cdS.grade;
          gradeBadge.classList.remove('hidden');
        } else {
          gradeBadge.classList.add('hidden');
        }
      }

      const fa = getFishAsset(spS);
      if (catchIcon) {
        if (fa) { catchIcon.src = fa.iconUrl; catchIcon.classList.remove('hidden'); }
        else catchIcon.classList.add('hidden');
      }
      document.getElementById('catchFishName').innerText = spS.name;

      const loreEl = document.getElementById('catchFishLore');
      if (loreEl) {
        if (cdS.foundFragment) {
          loreEl.innerText = `🏺 Fragmento resgatado: ${cdS.foundFragment.icon} ${cdS.foundFragment.name} — leve ao Ark!`;
          loreEl.classList.remove('hidden');
        } else if (spS.lore) {
          loreEl.innerText = spS.lore;
          loreEl.classList.remove('hidden');
        } else {
          loreEl.classList.add('hidden');
        }
      }

      const sizeLbl = document.getElementById('catchSizeLabel');
      if (sizeLbl) sizeLbl.innerText = (spS.sizeLabel || 'Tamanho').toUpperCase();
      document.getElementById('catchFishSize').innerText = `${cdS.cm} cm`;

      const weightEl = document.getElementById('catchFishWeight');
      if (weightEl) weightEl.innerText = formatFishWeight(cdS.kg);

      const recMeta = document.getElementById('catchRecordMeta');
      if (recMeta) {
        if (recS.isRecord) {
          recMeta.innerText = `Anterior: ${recS.prevMaxCm} cm (+${recS.recordDeltaCm} cm)`;
        } else if (recS.isNew) {
          recMeta.innerText = `Primeiro registro • ${cdS.cm} cm`;
        } else {
          const bestCm = recS.maxCm || (game.bestiary[spS.id] && game.bestiary[spS.id].maxCm) || cdS.cm;
          recMeta.innerText = `Recorde: ${bestCm} cm`;
        }
      }

      const xpLine = document.getElementById('catchXpLine');
      if (xpLine) {
        const xpV = game.showcase.xpGain || 0;
        xpLine.innerText = xpV ? `+${xpV} XP • +🪙${cdS.val}` : `+🪙${cdS.val}`;
      }
    } else {
      ccard.classList.add('hidden');
      if (catchIcon) catchIcon.classList.add('hidden');
    }

    const showFishHud = (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE');
    document.getElementById('leftMetersDock').classList.toggle('hidden', game.state !== 'FIGHTING');
    document.getElementById('tensionCol').classList.toggle('vmeter-dim', game.state !== 'FIGHTING');
    if (game.state !== 'FIGHTING') {
      const tf = document.getElementById('tensionFill');
      tf.style.height = '0%';
      tf.className = 'vmeter-fill bg-emerald';
    }
    const rodPadEl = document.getElementById('rodPad');
    if (rodPadEl) rodPadEl.classList.toggle('hidden', isShowcase);
    if (hudToggleBtn) hudToggleBtn.classList.toggle('hidden', isShowcase);
    if (statusMenuBtn) statusMenuBtn.classList.toggle('hidden', isShowcase);
    if (reelBtn) reelBtn.classList.toggle('hidden', isShowcase);
    document.getElementById('sonarDock').classList.toggle('hidden', !(showFishHud && game.showSonar));
    document.getElementById('btnQuickRecast').classList.toggle('hidden', !(game.rodEquipped && (game.state === 'FISHING' || game.state === 'FAKE_BITE')));
    updateSincBarHUD();
    if (showFishHud) updateDepthHUD();

    if (game.state !== 'FIGHTING') reelBtn.className = isShowcase ? 'reel-btn hidden' : 'reel-btn';

    if (isWalk) {
      if (near === 'robot') { rIcon.innerText = '🤖'; rLbl.innerText = 'LOJA'; }
      else if (near === 'campfire') { rIcon.innerText = '🔥'; rLbl.innerText = 'FOGUEIRA'; }
      else if (near === 'trophy') { rIcon.innerText = '🏆'; rLbl.innerText = 'MURAL'; }
      else { rIcon.innerText = '🚶'; rLbl.innerText = 'EXPLORAR'; }
    } else if (game.state === 'IDLE') { rIcon.innerText = '🎯'; rLbl.innerText = 'ARREMESSAR'; }
    else if (game.state === 'CHARGING') { rIcon.innerText = '⚡'; rLbl.innerText = 'SOLTE!'; }
    else if (game.state === 'CASTING') { rIcon.innerText = '⏳'; rLbl.innerText = 'VOANDO'; }
    else if (game.state === 'FISHING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (game.state === 'FAKE_BITE') { rIcon.innerText = '❓'; rLbl.innerText = 'AGUARDE!'; }
    else if (game.state === 'BITE') { rIcon.innerText = '❗'; rLbl.innerText = 'FISGAR!'; }
    else if (game.state === 'FIGHTING') { rIcon.innerText = '⚙️'; rLbl.innerText = 'RECOLHER'; }
    else if (isShowcase) { rIcon.innerText = '🏆'; rLbl.innerText = 'CAPTURADO!'; }
  }

  function castPowerToDist(p, maxD = game.equippedRod.maxDist) {
    return maxD * Math.pow(Math.max(0, Math.min(1, p)), 1.55);
  }
  function distToCastPower(d, maxD = game.equippedRod.maxDist) {
    return Math.max(0.10, Math.min(0.95, Math.pow(Math.max(0, Math.min(1, d / maxD)), 1 / 1.55)));
  }
  function getCastTol() {
    return Math.min(game.equippedRod.tol, Math.max(0.08, game.equippedRod.tol * (0.52 + 0.48 * game.aim.reqPower)));
  }

  function updateAimReqPower() {
    const px = isSailingBoat() ? game.boat.x : game.player.x;
    const pz = isSailingBoat() ? game.boat.z : game.player.z;
    const d = Math.hypot(game.aim.x - px, game.aim.z - pz);
    game.aim.outOfRange = d > game.equippedRod.maxDist + 0.04;
    game.aim.reqPower = distToCastPower(d, game.equippedRod.maxDist);
  }
  updateAimReqPower();

  function getCastZone() {
    const diff = game.castPower - game.aim.reqPower;
    const tol = getCastTol();
    if (diff < -tol) return 'YELLOW';
    if (diff <= tol) return 'GREEN';
    return 'RED';
  }

  function clampToRiver(x, z) {
    if (!isSanctuary()) {
      let cx = Math.max(-16.0, Math.min(0.1, x));
      let cz = Math.max(-9.2, Math.min(9.2, z));
      if (game.canyonBoatMode) {
        const dx = cx - game.boat.x, dz = cz - game.boat.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.35) {
          const inv = d > 0.01 ? (1 / d) : 1;
          const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
          const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
          cx = Math.max(-16.0, Math.min(0.1, game.boat.x + ux * 1.45));
          cz = Math.max(-9.2, Math.min(9.2, game.boat.z + uz * 1.45));
        }
      }
      return { x: cx, z: cz };
    }
    const cb = BIOMES.sunken_bell.clampBounds;
    let cx = Math.max(cb.minX, Math.min(cb.maxX, x));
    let cz = Math.max(cb.minZ, Math.min(cb.maxZ, z));
    const dx = cx - game.boat.x, dz = cz - game.boat.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.35) {
      const inv = d > 0.01 ? (1 / d) : 1;
      const ux = d > 0.01 ? dx * inv : -Math.sin(game.boat.yaw);
      const uz = d > 0.01 ? dz * inv : -Math.cos(game.boat.yaw);
      cx = Math.max(cb.minX, Math.min(cb.maxX, game.boat.x + ux * 1.45));
      cz = Math.max(cb.minZ, Math.min(cb.maxZ, game.boat.z + uz * 1.45));
    }
    return { x: cx, z: cz };
  }

  function clampBoatPos(x, z) {
    if (!isSanctuary()) {
      const bb = BIOMES.canyon.boatBounds;
      let cx = Math.max(bb.minX, Math.min(bb.maxX, x));
      let cz = Math.max(bb.minZ, Math.min(bb.maxZ, z));
      // Allow docking gently into the South Pier boat alcove (z around 5.35)
      if (cz >= 4.45 && cz <= 6.20 && x > bb.maxX) {
        cx = Math.min(0.10, x);
      }
      // Keep boat clear of the Golem pit / waterfall cliff corner
      if (cx < -7.2 && cz < -6.2) {
        if (Math.abs(cx + 7.2) < Math.abs(cz + 6.2)) cx = -7.2;
        else cz = -6.2;
      }
      return { x: cx, z: cz };
    }
    const bb = BIOMES.sunken_bell.boatBounds;
    const boatR = 0.95;
    let cx = Math.max(bb.minX, Math.min(bb.maxX, x));
    let cz = Math.max(bb.minZ, Math.min(bb.maxZ, z));
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < SANCTUARY_OBSTACLES.length; i++) {
        const o = SANCTUARY_OBSTACLES[i];
        if (o.hx) {
          const ex = o.hx + boatR, ez = o.hz + boatR;
          const dx = cx - o.x, dz = cz - o.z;
          if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
            const penX = ex - Math.abs(dx), penZ = ez - Math.abs(dz);
            if (penX < penZ) cx = o.x + (dx >= 0 ? ex : -ex);
            else cz = o.z + (dz >= 0 ? ez : -ez);
          }
        } else {
          const minR = (o.r || 1.4) + boatR;
          const dx = cx - o.x, dz = cz - o.z;
          const d = Math.hypot(dx, dz);
          if (d < minR) {
            const inv = d > 0.001 ? 1 / d : 1;
            const ux = d > 0.001 ? dx * inv : 1;
            const uz = d > 0.001 ? dz * inv : 0;
            cx = o.x + ux * minR;
            cz = o.z + uz * minR;
          }
        }
      }
      cx = Math.max(bb.minX, Math.min(bb.maxX, cx));
      cz = Math.max(bb.minZ, Math.min(bb.maxZ, cz));
    }
    return { x: cx, z: cz };
  }

  // Walkable areas: T-pier head, coastal boardwalks, South boat, lookouts, camp plateau, and Frontier Trail.
  const WALK_RECTS = [
    { id: 'pier', minX: 0.72, maxX: 2.05, minZ: -2.18, maxZ: 2.18 },
    { id: 'gangway', minX: 2.05, maxX: 4.15, minZ: -0.82, maxZ: 0.82 },
    { id: 'mirante_norte', minX: 1.20, maxX: 4.15, minZ: -5.05, maxZ: -3.95 },
    { id: 'mirante_sul', minX: 1.20, maxX: 4.15, minZ: 3.55, maxZ: 4.65 },
    { id: 'boardwalk_norte', minX: 1.22, maxX: 1.98, minZ: -3.98, maxZ: -2.15 },
    { id: 'boardwalk_sul', minX: 1.15, maxX: 2.02, minZ: 2.15, maxZ: 5.75 },
    { id: 'south_boat', minX: -0.25, maxX: 0.92, minZ: 4.92, maxZ: 5.78 },
    { id: 'camp', minX: 4.12, maxX: 11.05, minZ: -7.5, maxZ: 7.8 },
    { id: 'frontier_trail', minX: 11.00, maxX: 13.4, minZ: -0.55, maxZ: 1.05 }
  ];
  const PLAYER_OBSTACLES = [
    [BUCKET_POS.x, BUCKET_POS.z, 0.40],
    [0.65, -2.35, 0.22], [0.65, 2.35, 0.22], [1.90, -2.35, 0.22], [1.90, 2.35, 0.22],
    [1.28, -5.00, 0.20], [1.28, -4.00, 0.20], [1.28, 3.60, 0.20], [1.28, 4.60, 0.20],
    [1.02, 5.72, 0.24],
    [CAMPFIRE_POS.x, CAMPFIRE_POS.z, 0.88],
    [ROBOT_POS.x, ROBOT_POS.z, 0.72],
    [SHIPYARD_POS.x, SHIPYARD_POS.z, 1.25],
    [10.05, -4.75, 1.55],
    [9.45, -2.75, 0.55],
    [9.65, -1.65, 0.46],
    [9.75, -0.95, 0.46],
    [9.45, -2.15, 0.46],
    [9.90, -1.95, 0.42],
    [7.25, -4.35, 0.34],
    [TROPHY_POS.x, TROPHY_POS.z, 0.78],
    [9.90, 2.50, 0.30],
    [7.85, 6.65, 0.90],
    [11.35, -0.95, 0.32], [11.35, 1.45, 0.32],
    [4.8, -5.8, 0.45], [10.2, 5.2, 0.45], [5.0, 6.4, 0.45],
    [5.8, -6.6, 0.65], [10.6, 1.8, 0.65], [9.6, 6.8, 0.65]
  ];

  function walkRegionOf(x, z = game.player.z) {
    if (x < 0.92 && z >= 4.90) return 5;
    if (x < 4.12) {
      if (z < -3.0) return 3;
      if (z > 3.0) return 4;
      return x < 2.05 ? 0 : 1;
    }
    return 2;
  }

  function projectToWalkable(x, z) {
    let best = null, bestD = Infinity;
    for (let i = 0; i < WALK_RECTS.length; i++) {
      const r = WALK_RECTS[i];
      const px = Math.max(r.minX, Math.min(r.maxX, x));
      const pz = Math.max(r.minZ, Math.min(r.maxZ, z));
      const d = (px - x) * (px - x) + (pz - z) * (pz - z);
      if (d < bestD) { bestD = d; best = { x: px, z: pz }; }
    }
    return best;
  }

  function isWalkable(x, z) {
    for (let i = 0; i < WALK_RECTS.length; i++) {
      const r = WALK_RECTS[i];
      if (x >= r.minX - 1e-4 && x <= r.maxX + 1e-4 && z >= r.minZ - 1e-4 && z <= r.maxZ + 1e-4) return true;
    }
    return false;
  }

  function clampPlayerPos(nx, nz) {
    const px = game.player.x, pz = game.player.z;
    let x = nx, z = nz;
    const stepX = nx - px;
    // Beveled funnels: slide sideways into the narrow gangway instead of snagging on its corners.
    const funnel = (edgeX, movingIn) => {
      const az = Math.abs(z);
      if (movingIn && az > 0.82 && az < 1.12 && Math.abs(x - edgeX) < 0.18) {
        const push = Math.max(0.012, Math.abs(stepX) * 1.15);
        z = Math.sign(z) * Math.max(0.80, az - push);
      }
    };
    funnel(2.05, stepX > 0 && px <= 2.06);
    funnel(4.15, stepX < 0 && px >= 4.14);

    let p = projectToWalkable(x, z);
    x = p.x; z = p.z;

    const mvx = nx - px, mvz = nz - pz, mvLen = Math.hypot(mvx, mvz);
    const dynamicObs = isCartographerPresent() ? [...PLAYER_OBSTACLES, [CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.z, 0.48]] : PLAYER_OBSTACLES;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < dynamicObs.length; i++) {
        const [ox, oz, rad] = dynamicObs[i];
        const dx = x - ox, dz = z - oz;
        const dist = Math.hypot(dx, dz);
        if (dist >= rad) continue;
        const nxn = dist > 0.001 ? dx / dist : 0, nzn = dist > 0.001 ? dz / dist : -1;
        const sx0 = ox + nxn * rad, sz0 = oz + nzn * rad;
        const tx = -nzn, tz = nxn;
        const tDot = tx * mvx + tz * mvz;
        let sgn = tDot >= 0 ? 1 : -1;
        // Prefer the tangent side whose clearance past the obstacle stays comfortably inside walkable ground.
        const clear = s => isWalkable(ox + tx * s * (rad + 0.12), oz + tz * s * (rad + 0.12)) && isWalkable(sx0 + tx * s * 0.35, sz0 + tz * s * 0.35);
        if (!clear(sgn) && clear(-sgn)) sgn = -sgn;
        // Only glide on genuine step-sized motions (not teleports); cap glide to step size.
        const glide = (pass === 0 && mvLen <= 0.5) ? Math.min(0.25, Math.max(Math.abs(tDot), mvLen * 0.72)) : 0;
        x = sx0 + tx * sgn * glide; z = sz0 + tz * sgn * glide;
      }
      p = projectToWalkable(x, z);
      x = p.x; z = p.z;
    }
    return { x, z };
  }

  // Click-to-move routing through the gangway, coastal boardwalks, and boat dock without corner snags.
  function getSteerTarget(tx, tz) {
    const pr = walkRegionOf(game.player.x, game.player.z), tr = walkRegionOf(tx, tz);
    if (pr === tr) return { x: tx, z: tz };
    if (pr === 5 && tr !== 5) return { x: 1.45, z: 5.35 };
    if (tr === 5 && pr !== 5) {
      if (pr === 4) return { x: 1.45, z: 5.35 };
      if (pr === 2) return { x: 4.0, z: 4.10 };
      return { x: 1.60, z: 2.35 };
    }
    if (pr === 2 && tr === 3) return { x: 4.0, z: -4.50 };
    if (pr === 2 && tr === 4) return { x: 4.0, z: 4.10 };
    if ((pr === 3 || pr === 4) && tr === 2) return { x: 4.35, z: pr === 3 ? -4.50 : 4.10 };
    if ((pr === 3 || pr === 4) && tr < 2) return { x: 1.60, z: pr === 3 ? -2.0 : 2.0 };
    if (pr === 2 && tr < 2) return { x: 4.0, z: Math.max(-0.55, Math.min(0.55, game.player.z * 0.2)) };
    if (pr === 0 && tr === 3) return { x: 1.60, z: -2.25 };
    if (pr === 0 && tr === 4) return { x: 1.60, z: 2.25 };
    if (pr === 0 && tr > 0) return { x: 2.2, z: Math.max(-0.55, Math.min(0.55, game.player.z * 0.2)) };
    if (pr === 1 && tr === 0) return Math.abs(game.player.z) <= 0.82 ? { x: 1.9, z: Math.max(-0.75, Math.min(0.75, tz)) } : { x: tx, z: tz };
    return { x: tx, z: tz };
  }

  function getCamRay(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    const cp = getCameraPose(0, 0, 0);
    const tanHalf = Math.tan((50 * Math.PI / 180) / 2);
    const asp = canvas.width / canvas.height;
    return {
      ex: cp.ex, ey: cp.ey, ez: cp.ez,
      dx: cp.fx + cp.rx * (ndcX * asp * tanHalf) + cp.ux * (ndcY * tanHalf),
      dy: cp.fy + cp.ry * (ndcX * asp * tanHalf) + cp.uy * (ndcY * tanHalf),
      dz: cp.fz + cp.rz * (ndcX * asp * tanHalf) + cp.uz * (ndcY * tanHalf)
    };
  }

  function raySphere(ray, cx, cy, cz, r) {
    const ocX = ray.ex - cx, ocY = ray.ey - cy, ocZ = ray.ez - cz;
    const a = ray.dx * ray.dx + ray.dy * ray.dy + ray.dz * ray.dz;
    const b = 2 * (ocX * ray.dx + ocY * ray.dy + ocZ * ray.dz);
    const c = ocX * ocX + ocY * ocY + ocZ * ocZ - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    return t > 0 ? t : null;
  }

  function raycastWater(clientX, clientY) {
    const ray = getCamRay(clientX, clientY);
    if (ray.dy >= -0.04) return null;
    const tHit = -ray.ey / ray.dy;
    if (tHit <= 0 || tHit > 75) return null;
    const hx = ray.ex + tHit * ray.dx, hz = ray.ez + tHit * ray.dz;
    const wb = getBiomeCfg().waterBounds;
    if (hx > wb.maxX || hx < wb.minX || hz < wb.minZ || hz > wb.maxZ) return null;
    if (isSailingBoat() && Math.hypot(hx - game.boat.x, hz - game.boat.z) < 1.25) return null;
    return clampToRiver(hx, hz);
  }

  function raycastExploration(clientX, clientY) {
    const ray = getCamRay(clientX, clientY);
    if (isSanctuary()) {
      const tDock = raySphere(ray, SANCTUARY_DOCK_POS.x, 1.0, SANCTUARY_DOCK_POS.z, 2.75);
      const tRet = raySphere(ray, SANCTUARY_RETURN_PASSAGE.x, 0.9, SANCTUARY_RETURN_PASSAGE.z, 2.65);
      const tChime = raySphere(ray, BELL_CHIME_POS.x, 1.0, BELL_CHIME_POS.z, 1.55);
      const tTower = raySphere(ray, BELL_TOWER_POS.x, 2.2, BELL_TOWER_POS.z, 2.8);
      const tBell = (tChime !== null && (tTower === null || tChime <= tTower)) ? tChime : tTower;
      const tStele = raySphere(ray, RUIN_CLUE_POS.x, 1.15, RUIN_CLUE_POS.z, 1.85);
      const sancHits = [];
      if (tDock !== null && tDock < 65) sancHits.push({ t: tDock, res: { hitType: 'expedition_dock', x: 9.2, z: 10.6 } });
      if (tRet !== null && tRet < 65) sancHits.push({ t: tRet, res: { hitType: 'sanctuary_return_passage', x: SANCTUARY_RETURN_PASSAGE.x, z: SANCTUARY_RETURN_PASSAGE.z } });
      if (tBell !== null && tBell < 65) sancHits.push({ t: tBell, res: { hitType: 'bell_chime', x: -7.8, z: -2.8 } });
      if (tStele !== null && tStele < 65) sancHits.push({ t: tStele, res: { hitType: 'ruin_stele', x: -10.6, z: 7.2 } });
      const sancRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
      if (sancRelic && !isFragmentFound(sancRelic.id) && isFragmentClueUnlocked(sancRelic)) {
        const tRelS = raySphere(ray, sancRelic.spot.x, (sancRelic.spot.y || 0.42) + 0.45, sancRelic.spot.z, 1.45);
        if (tRelS !== null && tRelS < 65) sancHits.push({ t: tRelS, res: { hitType: 'relic_sanctuary', x: sancRelic.spot.x, z: sancRelic.spot.z + 2.1 } });
      }
      if (sancHits.length) {
        sancHits.sort((a, b) => a.t - b.t);
        return sancHits[0].res;
      }
      if (ray.dy < -0.03) {
        const tw = (0.08 - ray.ey) / ray.dy;
        if (tw > 0 && tw < 75) {
          const hx = ray.ex + tw * ray.dx, hz = ray.ez + tw * ray.dz;
          const wb = BIOMES.sunken_bell.waterBounds;
          if (hx >= wb.minX && hx <= wb.maxX && hz >= wb.minZ && hz <= wb.maxZ) {
            const cl = clampBoatPos(hx, hz);
            return { hitType: 'walk', x: cl.x, y: 0.08, z: cl.z };
          }
        }
      }
      return null;
    }
    if (game.canyonBoatMode) {
      const tDockC = raySphere(ray, BOAT_DOCK_SIDE.x, 0.75, BOAT_DOCK_SIDE.z, 1.65);
      const tSouthP = raySphere(ray, CANYON_SOUTH_PASSAGE.x, 0.85, CANYON_SOUTH_PASSAGE.z, 2.65);
      const boatHits = [];
      if (tDockC !== null && tDockC < 65) boatHits.push({ t: tDockC, res: { hitType: 'canyon_dock', x: -0.35, z: BOAT_POS.z } });
      if (tSouthP !== null && tSouthP < 65) boatHits.push({ t: tSouthP, res: { hitType: 'canyon_south_passage', x: CANYON_SOUTH_PASSAGE.x, z: CANYON_SOUTH_PASSAGE.z } });
      if (boatHits.length) {
        boatHits.sort((a, b) => a.t - b.t);
        return boatHits[0].res;
      }
      if (ray.dy < -0.03) {
        const tw = (0.08 - ray.ey) / ray.dy;
        if (tw > 0 && tw < 75) {
          const hx = ray.ex + tw * ray.dx, hz = ray.ez + tw * ray.dz;
          const wb = BIOMES.canyon.waterBounds;
          if (hx >= wb.minX && hx <= wb.maxX && hz >= wb.minZ && hz <= wb.maxZ) {
            const cl = clampBoatPos(hx, hz);
            return { hitType: 'walk', x: cl.x, y: 0.08, z: cl.z };
          }
        }
      }
      return null;
    }
    const tRobot = raySphere(ray, ROBOT_POS.x, ROBOT_POS.y + 0.95, ROBOT_POS.z, 0.95);
    const tShipyard = raySphere(ray, SHIPYARD_POS.x, SHIPYARD_POS.y + 0.72, SHIPYARD_POS.z, 1.38);
    const tCarto = isCartographerPresent() ? raySphere(ray, CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y + 0.85, CARTOGRAPHER_POS.z, 0.85) : null;
    const tFire = raySphere(ray, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.35, CAMPFIRE_POS.z, 0.85);
    const tTrophy = raySphere(ray, TROPHY_POS.x, TROPHY_POS.y + 0.85, TROPHY_POS.z, 0.90);
    const tBoat = raySphere(ray, BOAT_POS.x, BOAT_POS.y + 0.32, BOAT_POS.z, 0.95);
    const campHits = [];
    if (tRobot !== null) campHits.push({ t: tRobot, res: { hitType: 'robot', x: ROBOT_POS.x - 1.05, z: ROBOT_POS.z + 0.45 } });
    if (tShipyard !== null) campHits.push({ t: tShipyard, res: { hitType: 'shipyard', x: SHIPYARD_POS.x, z: SHIPYARD_POS.z + 1.55 } });
    if (tCarto !== null) campHits.push({ t: tCarto, res: { hitType: 'cartographer', x: CARTOGRAPHER_POS.x - 0.85, z: CARTOGRAPHER_POS.z + 0.35 } });
    if (tFire !== null) campHits.push({ t: tFire, res: { hitType: 'campfire', x: CAMPFIRE_POS.x - 1.15, z: CAMPFIRE_POS.z } });
    if (tTrophy !== null) campHits.push({ t: tTrophy, res: { hitType: 'trophy', x: TROPHY_POS.x - 1.05, z: TROPHY_POS.z + 0.45 } });
    if (tBoat !== null) campHits.push({ t: tBoat, res: { hitType: 'boat', x: BOAT_DOCK_SIDE.x, z: BOAT_DOCK_SIDE.z } });
    const canyonRelic = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
    if (canyonRelic && !isFragmentFound(canyonRelic.id) && isFragmentClueUnlocked(canyonRelic)) {
      const tRelC = raySphere(ray, canyonRelic.spot.x, (canyonRelic.spot.y || 0.54) + 0.55, canyonRelic.spot.z, 0.85);
      if (tRelC !== null) campHits.push({ t: tRelC, res: { hitType: 'relic_canyon', x: canyonRelic.spot.x + 0.45, z: canyonRelic.spot.z + 0.25 } });
    }
    if (campHits.length) {
      campHits.sort((a, b) => a.t - b.t);
      return campHits[0].res;
    }
    let best = null, bestT = Infinity;
    const consider = (tHit, hit) => { if (tHit > 0 && tHit < 65 && tHit < bestT) { bestT = tHit; best = hit; } };
    if (Math.abs(ray.dy) > 1e-4) {
      const tPlat = (1.31 - ray.ey) / ray.dy;
      if (tPlat > 0 && tPlat < 65 && ray.dy < -0.02) {
        const px = ray.ex + tPlat * ray.dx, pz = ray.ez + tPlat * ray.dz;
        if (px >= 4.05 && px <= 13.5 && pz >= -7.6 && pz <= 7.9) {
          consider(tPlat, { hitType: 'walk', x: px, y: 1.31, z: pz });
        }
      }
      const tPier = (0.54 - ray.ey) / ray.dy;
      if (tPier > 0 && tPier < 65 && ray.dy < -0.02) {
        const px = ray.ex + tPier * ray.dx, pz = ray.ez + tPier * ray.dz;
        const onTHead = px >= 0.45 && px <= 2.10 && pz >= -2.5 && pz <= 2.5;
        const onGangway = px >= 2.0 && px <= 2.98 && pz >= -1.05 && pz <= 1.05;
        const onLookoutOrWalk = px >= 1.10 && px <= 3.00 && pz >= -5.1 && pz <= 5.8;
        if (onTHead || onGangway || onLookoutOrWalk) {
          consider(tPier, { hitType: 'walk', x: px, y: getTerrainY(px, pz), z: pz });
        }
      }
      const tBoatDeck = (0.24 - ray.ey) / ray.dy;
      if (tBoatDeck > 0 && tBoatDeck < 65 && ray.dy < -0.02) {
        const px = ray.ex + tBoatDeck * ray.dx, pz = ray.ez + tBoatDeck * ray.dz;
        if (px >= -0.35 && px <= 1.00 && pz >= 4.85 && pz <= 5.85) {
          consider(tBoatDeck, { hitType: 'walk', x: px, y: 0.24, z: pz });
        }
      }
    }
    // Sloped stair planes y = 0.54 + 0.7 * (x - 2.95) for x in [2.95, 4.05]
    const stairDenom = ray.dy - 0.7 * ray.dx;
    if (Math.abs(stairDenom) > 1e-4) {
      const tStair = (0.54 - ray.ey + 0.7 * (ray.ex - 2.95)) / stairDenom;
      if (tStair > 0 && tStair < 65) {
        const px = ray.ex + tStair * ray.dx, pz = ray.ez + tStair * ray.dz;
        if (px >= 2.95 && px <= 4.05 && (Math.abs(pz) <= 1.05 || Math.abs(pz + 4.50) <= 0.65 || Math.abs(pz - 4.10) <= 0.65)) {
          consider(tStair, { hitType: 'walk', x: px, y: getTerrainY(px, pz), z: pz });
        }
      }
    }
    return best;
  }

  function drawRobotPortrait() {
    const c = document.getElementById('modalPortrait');
    const g = c.getContext('2d');
    g.clearRect(0, 0, 48, 48);
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, 48, 48);
    g.fillStyle = '#1e293b';
    for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
    // Brass twin antennae
    g.fillStyle = '#c88a36'; g.fillRect(10, 4, 4, 14); g.fillRect(34, 4, 4, 14);
    g.fillStyle = '#fbbf24'; g.fillRect(11, 4, 2, 10); g.fillRect(35, 4, 2, 10);
    // Heavy shoulder pauldrons + armor
    g.fillStyle = '#3c4a59'; g.fillRect(6, 30, 36, 18);
    g.fillStyle = '#58697a'; g.fillRect(8, 32, 32, 14);
    // Crimson Wild ARMs frontier scarf
    g.fillStyle = '#991b1b'; g.fillRect(10, 27, 28, 8);
    g.fillStyle = '#dc2626'; g.fillRect(12, 28, 24, 5);
    g.fillStyle = '#eab308'; g.fillRect(12, 33, 24, 2);
    // Domed Golem helm
    g.fillStyle = '#1b242e'; g.fillRect(13, 9, 22, 20);
    g.fillStyle = '#cfd6dc'; g.fillRect(14, 10, 20, 17);
    g.fillStyle = '#58697a'; g.fillRect(21, 7, 6, 6);
    // Glowing cyan cyclops visor
    g.fillStyle = '#0f172a'; g.fillRect(15, 16, 18, 6);
    g.fillStyle = '#0891b2'; g.fillRect(16, 17, 16, 4);
    g.fillStyle = '#22f7e0'; g.fillRect(18, 18, 12, 2);
    g.fillStyle = '#cffafe'; g.fillRect(22, 18, 4, 2);
  }

  function showSimpleModal(t, b, html, btns, showPortrait = false) {
    document.getElementById('modalCard').classList.remove('modal-card-lg');
    document.getElementById('modalTitle').innerText = t;
    document.getElementById('modalBadge').innerText = b;
    document.getElementById('modalBody').innerHTML = html;
    const listEl = document.getElementById('modalList');
    listEl.innerHTML = '';
    listEl.classList.remove('modal-list-grid');
    document.getElementById('modalTabs').classList.add('hidden');
    const port = document.getElementById('modalPortrait');
    if (showPortrait) { drawRobotPortrait(); port.classList.remove('hidden'); }
    else { port.classList.add('hidden'); }
    const act = document.getElementById('modalActions'); act.innerHTML = '';
    btns.forEach(bt => {
      const el = document.createElement('button');
      el.className = bt.primary ? 'btn-primary' : 'btn-tool';
      el.innerText = bt.label;
      el.onclick = () => { Audio.playUiBlip(); bt.fn(); };
      act.appendChild(el);
    });
    document.getElementById('modalOverlay').classList.remove('hidden');
  }
  function closeModal() {
    document.getElementById('modalCard').classList.remove('modal-card-lg');
    document.getElementById('modalList').classList.remove('modal-list-grid');
    document.getElementById('modalOverlay').classList.add('hidden');
  }

  function renderRodCards(list, onRefresh) {
    game.rods.forEach((rod, idx) => {
      const isEq = game.equippedRod.id === rod.id;
      const unlocked = rod.owned || isRodUnlocked(idx);
      const prevRod = idx > 0 ? game.rods[idx - 1] : null;
      const card = document.createElement('div');
      card.className = `rod-card ${isEq ? 'rod-card-active' : ''} ${!unlocked ? 'rod-card-locked' : ''}`;
      if (tex.rods && tex.rods[rod.id]) {
        const ic = document.createElement('img');
        ic.className = 'rod-card-icon pixelated';
        ic.src = tex.rods[rod.id].iconUrl;
        ic.alt = rod.short;
        card.appendChild(ic);
      }
      const info = document.createElement('div');
      info.className = 'rod-info';
      const tensPct = Math.round((1 - rod.tensionMult) * 100);
      const lockHtml = !unlocked && prevRod
        ? `<span class="rod-lock-note">🔒 Compre antes: ${prevRod.name}</span>`
        : '';
      info.innerHTML = `<b>${rod.name}</b><span class="rod-meta">${rod.desc}</span><span class="rod-meta">Alcance: ${rod.maxDist}m • Alívio Tensão: +${tensPct}% • Carretilha: ${Math.round(rod.reelMult * 100)}%</span>${lockHtml}`;

      const btn = document.createElement('button');
      if (isEq) {
        btn.className = 'btn-tool'; btn.innerText = 'Equipada'; btn.disabled = true;
      } else if (rod.owned) {
        btn.className = 'btn-primary'; btn.innerText = 'Equipar';
        btn.onclick = () => { Audio.playUiBlip(820); game.equippedRod = rod; updateAimReqPower(); updateHUD(); saveProgress(); onRefresh(); };
      } else if (!unlocked) {
        btn.className = 'btn-tool'; btn.innerText = '🔒 Bloqueada'; btn.disabled = true;
      } else {
        const pPrice = getShopPrice(rod.price);
        btn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
        btn.innerText = `🪙 ${pPrice}`;
        btn.onclick = () => {
          if (!isRodUnlocked(idx)) {
            Audio.playErrorBeep();
            showBanner(`🔒 Compre antes: ${prevRod ? prevRod.name : 'vara anterior'}!`, 1.4);
            return;
          }
          if (game.coins >= pPrice) {
            game.coins -= pPrice; rod.owned = true; game.equippedRod = rod;
            Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
            game.robotAnim.cheerT = 1.4;
            flashVignette('#facc15', 0.3);
            spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.1, ROBOT_POS.z, 12, [1.0, 0.90, 0.35], 2.5, 'star');
            updateAimReqPower(); updateHUD(); saveProgress(); onRefresh();
          } else {
            Audio.playErrorBeep();
            showBanner(`🪙 Precisa de ${pPrice} moedas!`, 1.3);
          }
        };
      }
      card.appendChild(info); card.appendChild(btn); list.appendChild(card);
    });
  }

  function renderLureCards(list, onRefresh) {
    game.lures.forEach((lure, idx) => {
      const isEq = game.equippedLure.id === lure.id;
      const unlocked = lure.owned || isLureUnlocked(idx);
      const prevLure = idx > 0 ? game.lures[idx - 1] : null;
      const card = document.createElement('div');
      card.className = `rod-card ${isEq ? 'rod-card-active' : ''} ${!unlocked ? 'rod-card-locked' : ''}`;
      if (tex.lures && tex.lures[lure.id]) {
        const ic = document.createElement('img');
        ic.className = 'rod-card-icon pixelated';
        ic.src = tex.lures[lure.id].iconUrl;
        ic.alt = lure.short;
        card.appendChild(ic);
      }
      const info = document.createElement('div');
      info.className = 'rod-info';
      const attPct = Math.round((lure.attractMult - 1) * 100);
      const traitHtml = lure.behaviorTrait ? `<span class="lure-trait-badge ${lure.behaviorTrait.css || ''}">${lure.behaviorTrait.badge}</span>` : '';
      const lockHtml = !unlocked && prevLure
        ? `<span class="rod-lock-note">🔒 Compre antes: ${prevLure.name}</span>`
        : '';
      info.innerHTML = `<b>${lure.name}${traitHtml}</b><span class="rod-meta">${lure.desc}</span><span class="rod-meta">Zona: ${lure.zone} • Atração: +${attPct}% • Ritmo: ${lure.id === 'rune' ? 'Ampliado ★' : 'Padrão'}</span>${lockHtml}`;

      const btn = document.createElement('button');
      if (isEq) {
        btn.className = 'btn-tool'; btn.innerText = 'Equipada'; btn.disabled = true;
      } else if (lure.owned) {
        btn.className = 'btn-primary'; btn.innerText = 'Equipar';
        btn.onclick = () => { Audio.playUiBlip(820); game.equippedLure = lure; updateHUD(); saveProgress(); onRefresh(); };
      } else if (!unlocked) {
        btn.className = 'btn-tool'; btn.innerText = '🔒 Bloqueada'; btn.disabled = true;
      } else {
        const pPrice = getShopPrice(lure.price);
        btn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
        btn.innerText = `🪙 ${pPrice}`;
        btn.onclick = () => {
          if (!isLureUnlocked(idx)) {
            Audio.playErrorBeep();
            showBanner(`🔒 Compre antes: ${prevLure ? prevLure.name : 'isca anterior'}!`, 1.4);
            return;
          }
          if (game.coins >= pPrice) {
            game.coins -= pPrice; lure.owned = true; game.equippedLure = lure;
            Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
            game.robotAnim.cheerT = 1.4;
            flashVignette('#facc15', 0.3);
            spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.1, ROBOT_POS.z, 12, [1.0, 0.90, 0.35], 2.5, 'star');
            updateHUD(); saveProgress(); onRefresh();
          } else {
            Audio.playErrorBeep();
            showBanner(`🪙 Precisa de ${pPrice} moedas!`, 1.3);
          }
        };
      }
      card.appendChild(info); card.appendChild(btn); list.appendChild(card);
    });
  }

  function getOrderSubgoalsHtml(oDef) {
    if (!oDef) return '';
    const c = game.campaign || {};
    const chip = (done, lbl) => `<span class="campaign-chip ${done ? 'is-done' : ''}">${done ? '✓' : '○'} ${lbl}</span>`;
    if (oDef.id === 'c7_sonar') {
      return `<div class="campaign-subgoals">${chip(c.c7Riscafio, 'Riscafio (Corredeira)')}${chip(c.c7Cascudo, 'Cascudo Campanário (Fundo)')}</div>`;
    }
    if (oDef.id === 'c8_vidralume') {
      return `<div class="campaign-subgoals">${chip(c.c8TrackedGlint, 'Reflexos da Cachoeira')}${chip(game.order.done, 'Lúcio de Vidralume')}</div>`;
    }
    if (oDef.id === 'c9_ambar') {
      return `<div class="campaign-subgoals">${chip(c.amberClueFound, 'Pista (Vesper ou Estela)')}${chip(c.c9AmberCaught, 'Coroa de Âmbar')}</div>`;
    }
    if (oDef.id === 'c10_soberano') {
      return `<div class="campaign-subgoals">${chip(c.bellRung, 'Tocar Sino Afogado')}${chip(c.c10SovereignCaught, 'Soberano do Sino Afogado')}</div>`;
    }
    return '';
  }

  function openRobotShop(tab = game.shopTab || 'upgrades', silent = false) {
    if (!game.arkIntroDone && !silent) {
      openArkIntroModal();
      return;
    }
    game.shopTab = tab;
    if (!silent) {
      initGameAudio();
      Audio.playRobotTalk();
      game.robotAnim.waveT = 1.2;
    }
    document.getElementById('modalCard').classList.add('modal-card-lg');
    drawRobotPortrait();
    document.getElementById('modalPortrait').classList.remove('hidden');
    document.getElementById('modalTitle').innerText = '⚙️ Oficina do Ark';
    document.getElementById('modalBadge').innerText = `🪙 ${game.coins}`;
    const oDef = getCurrentOrderDef();
    const orderSp = oDef.id === 'catfish_1' ? SPECIES.find(s => s.id === 'catfish') : (oDef.id === 'carp_1' ? SPECIES.find(s => s.id === 'carp') : null);
    const orderFa = getFishAsset(orderSp);
    const orderIconHtml = orderFa ? `<img src="${orderFa.iconUrl}" class="pixelated" style="width:18px;height:18px;vertical-align:middle;margin-right:4px" alt="" />` : '';
    const capTag = oDef.cap ? `Contrato Cap.${oDef.cap}/${STORY_CONTRACTS.length}` : 'Encomenda';
    const discNote = game.rankLv >= 3 ? ` (Desconto Nv.${game.rankLv} ativo!)` : '';
    const greetLine = oDef.arkIntro
      ? `"${oDef.arkIntro}"`
      : `"Caldeiras aquecidas! Aqui é o Ark — escolha seu equipamento de fronteira:${discNote}"`;
    const woodReady = !game.woodBoatRepaired && (game.woodPlanks || 0) >= WOOD_PLANKS_NEEDED;
    const woodRepairHtml = !game.woodBoatRepaired
      ? `<div class="wood-repair-bar">` +
          `<span>🪵 <b>Barco de Madeira (Área 1.0 → 1.1):</b> ${game.woodPlanks}/${WOOD_PLANKS_NEEDED} tábuas coletadas ${woodReady ? '— pronto para reparar!' : '— pesque tábuas flutuantes perto do píer!'}</span>` +
          `<button id="btnRepairWoodBoat" type="button" class="${woodReady ? 'btn-primary' : 'btn-tool'}" ${woodReady ? '' : 'disabled'}>${woodReady ? '🔨 Reparar Barco de Madeira' : `🪵 ${game.woodPlanks}/${WOOD_PLANKS_NEEDED}`}</button>` +
        `</div>`
      : '';
    document.getElementById('modalBody').innerHTML =
      `<div class="shop-counter-bar">` +
        `<span>${greetLine}</span>` +
        `<span class="rod-meta">${orderIconHtml}📜 <b>${capTag} — ${oDef.title}:</b> ${oDef.desc} — <b>${game.order.prog}/${oDef.target}</b> (+🪙${oDef.reward} • +${oDef.xp || 60} XP)${getOrderSubgoalsHtml(oDef)}</span>` +
      `</div>` +
      woodRepairHtml;

    const btnWoodRep = document.getElementById('btnRepairWoodBoat');
    if (btnWoodRep) {
      btnWoodRep.addEventListener('click', () => {
        if (deliverWoodPlanks()) openRobotShop(tab, true);
      });
    }

    const tabsEl = document.getElementById('modalTabs');
    tabsEl.classList.remove('hidden');
    tabsEl.innerHTML = '';
    const boatStage = getInstalledBoatStage();
    const carriedFrags = getCarriedFragments();
    const boatTabLbl = carriedFrags.length > 0
      ? `⛵ Barco (${boatStage}/10 • +${carriedFrags.length}!)`
      : `⛵ Barco (${boatStage}/10)`;
    [
      { id: 'upgrades', label: '⚙️ Upgrades' },
      { id: 'lures', label: '🪝 Iscas' },
      { id: 'rods', label: '🎣 Varas' },
      { id: 'materials', label: '🧂 Suprimentos' },
      { id: 'boat', label: boatTabLbl }
    ].forEach(tb => {
      const b = document.createElement('button');
      b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
      b.innerText = tb.label;
      b.onclick = () => { Audio.playUiBlip(); openRobotShop(tb.id, true); };
      tabsEl.appendChild(b);
    });

    const list = document.getElementById('modalList');
    list.innerHTML = '';
    list.classList.add('modal-list-grid');

    if (tab === 'upgrades') {
      UPGRADES.forEach(upg => {
        const lv = game.upgrades[upg.key] || 0;
        const isMax = lv >= upg.max;
        const price = isMax ? 0 : getShopPrice(upg.prices[lv]);
        const card = document.createElement('div');
        card.className = `rod-card ${isMax ? 'rod-card-active' : ''}`;
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML = `<b>${upg.name} (Nv.${lv}/${upg.max})</b><span class="rod-meta">${isMax ? 'Capacidade máxima instalada!' : upg.descFn(lv)}</span>`;
        const btn = document.createElement('button');
        if (isMax) {
          btn.className = 'btn-tool'; btn.innerText = 'MÁX'; btn.disabled = true;
        } else {
          btn.className = game.coins >= price ? 'btn-primary' : 'btn-tool';
          btn.innerText = `🪙 ${price}`;
          btn.onclick = () => {
            if (game.coins >= price) {
              game.coins -= price;
              game.upgrades[upg.key] = lv + 1;
              Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
              game.robotAnim.cheerT = 1.4;
              flashVignette('#22d3ee', 0.35);
              spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [0.22, 0.98, 0.92], 2.7, 'star');
              spawnSplashBurst(game.player.x, game.player.y + 0.8, game.player.z, 8, [1.0, 0.9, 0.35], 2.3, 'star');
              showBanner(`⚙️ ${upg.name} Nv.${lv + 1}!`, 1.3);
              updateHUD(); saveProgress(); openRobotShop('upgrades', true);
            } else {
              Audio.playErrorBeep();
              showBanner(`🪙 Precisa de ${price} moedas!`, 1.3);
            }
          };
        }
        card.appendChild(info); card.appendChild(btn); list.appendChild(card);
      });
    } else if (tab === 'lures') {
      renderLureCards(list, () => openRobotShop('lures', true));
    } else if (tab === 'materials') {
      ARK_MATERIALS.forEach(mat => {
        const ownQty = game.materials[mat.id] || 0;
        const price = getShopPrice(mat.price);
        const card = document.createElement('div');
        card.className = `rod-card ${ownQty > 0 ? 'rod-card-active' : ''}`;
        const info = document.createElement('div');
        info.className = 'rod-info';
        info.innerHTML = `<b>${mat.icon} ${mat.name} (x${ownQty})</b><span class="rod-meta">${mat.desc}</span>`;
        const btn = document.createElement('button');
        btn.className = game.coins >= price ? 'btn-primary' : 'btn-tool';
        btn.innerText = `🪙 ${price}`;
        btn.onclick = () => {
          if (game.coins >= price) {
            game.coins -= price;
            game.materials[mat.id] = ownQty + 1;
            Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
            game.robotAnim.cheerT = 1.2;
            flashVignette('#22d3ee', 0.25);
            showBanner(`${mat.icon} Comprou ${mat.name}!`, 1.3);
            updateHUD(); saveProgress(); openRobotShop('materials', true);
          } else {
            Audio.playErrorBeep();
            showBanner(`🪙 Precisa de ${price} moedas!`, 1.3);
          }
        };
        card.appendChild(info); card.appendChild(btn); list.appendChild(card);
      });
    } else if (tab === 'boat') {
      const wrap = document.createElement('div');
      wrap.className = 'boat-blueprint-wrap';
      const pct = Math.round((boatStage / PAST_FRAGMENTS.length) * 100);
      const isDone = boatStage >= PAST_FRAGMENTS.length;
      const top = document.createElement('div');
      top.className = 'boat-blueprint-top';
      top.innerHTML =
        `<div class="boat-blueprint-svg-box">` +
          buildBoatBlueprintSvg(boatStage) +
          `<div class="boat-bp-caption">${isDone ? '🚀 Turbinas Prontas!' : `Planta 3D • ${boatStage}/10`}</div>` +
        `</div>` +
        `<div class="boat-blueprint-meta">` +
          `<div class="boat-blueprint-head">` +
            `<span>⛵ Barco Escalador de Cachoeira (2 Turbinas)</span>` +
            `<span id="boatStagePct">${boatStage}/10 (${pct}%)</span>` +
          `</div>` +
          `<div class="boat-progress-track"><div class="boat-progress-fill" style="width:${pct}%"></div></div>` +
          `<div class="rod-meta">${isDone
            ? '<b>Montagem concluída!</b> O barco de madeira com 2 turbinas metálicas está pronto no estaleiro para escalar a cachoeira rumo ao <b>Mundo 2: Gruta Celestial</b>.'
            : 'Compre os <b>Lotes de Pistas (3 em 3 + Final)</b> abaixo para fazer os Fragmentos do Passado surgirem no mapa e entregue ao Ark para montar o barco no estaleiro.'}</div>` +
          `<div class="boat-milestones">` +
            `<span class="boat-ms-chip ${boatStage >= 3 ? 'is-done' : ''}">${boatStage >= 3 ? '✓' : '○'} 3/10 Radar de Ecos</span>` +
            `<span class="boat-ms-chip ${boatStage >= 6 ? 'is-done' : ''}">${boatStage >= 6 ? '✓' : '○'} 6/10 2ª Turbina & Ignição</span>` +
            `<span class="boat-ms-chip ${isDone ? 'is-final' : ''}">${isDone ? '★' : '○'} 10/10 Gruta Celestial</span>` +
          `</div>` +
          `<div class="boat-deliver-bar">` +
            (carriedFrags.length > 0
              ? `<button id="btnDeliverFragments" type="button" class="btn-primary">🔧 Entregar ${carriedFrags.length} Fragmento${carriedFrags.length > 1 ? 's' : ''} ao Ark</button>`
              : `<span class="rod-meta">🎒 Na bolsa: <b>0</b> fragmentos pendentes</span>`) +
            (boatStage >= 6
              ? `<button id="btnTestTurbines" type="button" class="${isDone ? 'btn-primary' : 'btn-tool'}">${isDone ? '🔥 Testar Turbinas (Potência Máx.)' : '⚡ Testar Ignição'}</button>`
              : '') +
          `</div>` +
        `</div>`;
      wrap.appendChild(top);

      // 4 Lotes de Pistas sequenciais (3 + 3 + 3 + 1)
      const packSec = document.createElement('div');
      packSec.className = 'clue-pack-section';
      packSec.innerHTML = `<div class="clue-pack-title"><span>🗺️ Pistas dos Artefatos (3 em 3 + Final)</span><span>Desbloqueados: ${game.unlockedCluePacks}/4</span></div>`;
      const packGrid = document.createElement('div');
      packGrid.className = 'clue-pack-grid';
      FRAGMENT_CLUE_PACKS.forEach(pk => {
        const owned = game.unlockedCluePacks >= pk.pack;
        const isNext = pk.pack === game.unlockedCluePacks + 1;
        const pPrice = getShopPrice(pk.price);
        const pc = document.createElement('div');
        pc.className = `clue-pack-card ${owned ? 'is-owned' : (isNext ? 'is-next' : 'is-locked')}`;
        pc.innerHTML = `<div><b>${pk.title}</b><div class="rod-meta">${pk.desc}</div></div>`;
        const pBtn = document.createElement('button');
        pBtn.id = `btnBuyCluePack${pk.pack}`;
        pBtn.type = 'button';
        if (owned) {
          pBtn.className = 'btn-tool'; pBtn.innerText = '✓ Ativo no Mapa'; pBtn.disabled = true;
        } else if (isNext) {
          pBtn.className = game.coins >= pPrice ? 'btn-primary' : 'btn-tool';
          pBtn.innerText = `🗺️ 🪙 ${pPrice}`;
          pBtn.onclick = () => { if (buyCluePack(pk.pack)) openRobotShop('boat', true); };
        } else {
          pBtn.className = 'btn-tool'; pBtn.innerText = `🔒 Lote ${pk.pack - 1}`; pBtn.disabled = true;
        }
        pc.appendChild(pBtn);
        packGrid.appendChild(pc);
      });
      packSec.appendChild(packGrid);
      wrap.appendChild(packSec);

      const fragGrid = document.createElement('div');
      fragGrid.className = 'boat-frag-grid';
      PAST_FRAGMENTS.forEach(fr => {
        const inst = isFragmentInstalled(fr.id);
        const fnd = isFragmentFound(fr.id);
        const carried = fnd && !inst;
        const clueOpen = fnd || isFragmentClueUnlocked(fr);
        const pIdx = getFragmentPackIndex(fr.stage);
        const card = document.createElement('div');
        card.className = `boat-frag-card ${inst ? 'is-installed' : (carried ? 'is-carried' : (!clueOpen ? 'rod-card-locked' : ''))}`;
        const stBadge = inst
          ? `<span class="boat-frag-status st-installed">✓ Montado</span>`
          : (carried
            ? `<span class="boat-frag-status st-carried">🎒 Na Bolsa</span>`
            : (!clueOpen
              ? `<span class="boat-frag-status st-missing">🔒 Lote ${pIdx}</span>`
              : `<span class="boat-frag-status st-missing">${fr.mode === 'explore' ? '🧭 Exploração' : '🎣 Pesca'}</span>`));
        card.innerHTML =
          `<div class="boat-frag-head"><span>${fr.icon} #${fr.stage} ${clueOpen ? fr.name : 'Fragmento Desconhecido'}</span>${stBadge}</div>` +
          `<div class="boat-frag-part">${fr.partLabel}</div>` +
          `<div class="boat-frag-clue">${inst
            ? fr.lore
            : (carried
              ? 'Entregue ao Ark para instalar esta peça no estaleiro!'
              : (!clueOpen
                ? `🔒 Compre o <b>Lote ${pIdx} de Pistas</b> acima para revelar este fragmento no mapa.`
                : `📍 <b>${fr.regionLabel}:</b> ${fr.clue}`))}</div>`;
        fragGrid.appendChild(card);
      });
      wrap.appendChild(fragGrid);
      list.appendChild(wrap);

      const delBtn = document.getElementById('btnDeliverFragments');
      if (delBtn) delBtn.addEventListener('click', () => deliverPastFragments(false));
      const revBtn = document.getElementById('btnTestTurbines');
      if (revBtn) revBtn.addEventListener('click', () => triggerTurbineTest(true));
    } else {
      renderRodCards(list, () => openRobotShop('rods', true));
    }

    const act = document.getElementById('modalActions');
    act.innerHTML = '';
    if (woodReady) {
      const quickWood = document.createElement('button');
      quickWood.className = 'btn-primary';
      quickWood.innerText = '🔨 Reparar Barco de Madeira (4/4)';
      quickWood.onclick = () => { if (deliverWoodPlanks()) openRobotShop(tab, true); };
      act.appendChild(quickWood);
    }
    if (carriedFrags.length > 0 && tab !== 'boat') {
      const quickDel = document.createElement('button');
      quickDel.className = 'btn-primary';
      quickDel.innerText = `🔧 Entregar ${carriedFrags.length} Fragmento${carriedFrags.length > 1 ? 's' : ''} (Barco)`;
      quickDel.onclick = () => deliverPastFragments(false);
      act.appendChild(quickDel);
    }
    if (game.order.done) {
      const claimBtn = document.createElement('button');
      claimBtn.className = 'btn-primary';
      claimBtn.innerText = `🎁 Resgatar +🪙${oDef.reward} (+${oDef.xp || 60} XP)`;
      claimBtn.onclick = () => { claimOrderReward(); openRobotShop(tab, true); };
      act.appendChild(claimBtn);
    }
    if (game.bucket.length > 0) {
      const sellVal = Math.round(game.bucket.reduce((s, f) => s + f.val, 0) * getValueMult());
      const sellBtn = document.createElement('button');
      sellBtn.className = 'btn-primary';
      sellBtn.innerText = `🪙 Vender Balde (+${sellVal})`;
      sellBtn.onclick = () => {
        const cnt = game.bucket.length;
        game.bucket.forEach(f => { game.pantry[f.sp.id] = (game.pantry[f.sp.id] || 0) + 1; });
        game.coins += sellVal; game.bucket = [];
        Audio.playUpgradeBuy(); Audio.playRobotReaction('cheer');
        game.robotAnim.cheerT = 1.4;
        spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.0, ROBOT_POS.z, 12, [1.0, 0.9, 0.35], 2.5, 'star');
        flashVignette('#facc15', 0.3);
        showBanner(`🪙 Vendeu ${cnt} peixe(s) por ${sellVal}!`, 1.3);
        updateHUD(); saveProgress(); openRobotShop(tab, true);
      };
      act.appendChild(sellBtn);
    }
    const ok = document.createElement('button');
    ok.className = 'btn-tool'; ok.innerText = 'Fechar';
    ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
    act.appendChild(ok);
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function openRodModal() {
    openRobotShop('rods', true);
  }

  function openLureModal() {
    openRobotShop('lures', true);
  }

  function openStatusModal(tab = 'status') {
    Audio.playUiBlip(680);
    document.getElementById('modalCard').classList.add('modal-card-lg');
    document.getElementById('modalPortrait').classList.add('hidden');
    document.getElementById('modalTitle').innerText = '🎒 Menu do Pescador';
    document.getElementById('modalBadge').innerText = `🪙 ${game.coins}`;

    const tabsEl = document.getElementById('modalTabs');
    tabsEl.classList.remove('hidden');
    tabsEl.innerHTML = '';
    [
      { id: 'status', label: '🎒 Status & Balde' },
      { id: 'chronicle', label: '📜 Crônica' },
      { id: 'guide', label: '📖 Técnicas & Controles' },
      { id: 'audio', label: '🔊 Áudio' }
    ].forEach(tb => {
      const b = document.createElement('button');
      b.className = `modal-tab ${tab === tb.id ? 'modal-tab-active' : ''}`;
      b.innerText = tb.label;
      b.onclick = () => { Audio.playUiBlip(); openStatusModal(tb.id); };
      tabsEl.appendChild(b);
    });

    const list = document.getElementById('modalList');
    list.innerHTML = '';
    const useGrid = (tab === 'guide') || (tab === 'chronicle') || (tab === 'status' && game.bucket.length > 0);
    list.classList.toggle('modal-list-grid', useGrid);

    if (tab === 'audio') {
      const vols = Audio.getVolumes ? Audio.getVolumes() : { enabled: true, master: 0.9, music: 0.78, ambience: 0.85, sfx: 0.92 };
      const st = Audio.getAudioState ? Audio.getAudioState() : { samplesLoaded: 0, samplesTotal: 27, arkVoiceCount: 6 };
      document.getElementById('modalBody').innerHTML =
        `<b>Mixagem &amp; Áudio Espacial de Filgaia:</b> ajuste os canais separadamente (salvo automaticamente) ou teste os efeitos de cenário.`;

      const wrap = document.createElement('div');
      wrap.className = 'audio-mixer-wrap';

      const topBar = document.createElement('div');
      topBar.className = 'audio-status-bar';
      topBar.innerHTML =
        `<span id="audioSampleSummary">🎧 Amostras CC0: <b>${st.samplesLoaded}/${st.samplesTotal}</b> • Vozes do Ark: <b>${st.arkVoiceCount || 6}</b></span>` +
        `<button id="btnAudioModalToggle" type="button" class="${vols.enabled ? 'btn-primary' : 'btn-tool'}">${vols.enabled ? '🔊 Som: ON' : '🔇 Som: OFF'}</button>`;
      wrap.appendChild(topBar);

      const sliderGrid = document.createElement('div');
      sliderGrid.className = 'audio-slider-grid';
      [
        { key: 'master', id: 'volSliderMaster', label: '🎚️ Volume Geral (Master)', val: vols.master },
        { key: 'music', id: 'volSliderMusic', label: '🎵 Música & Violão', val: vols.music },
        { key: 'ambience', id: 'volSliderAmbience', label: '🌊 Ambiente (Fogo, Água, Clima)', val: vols.ambience },
        { key: 'sfx', id: 'volSliderSfx', label: '🔔 Efeitos & Vozes', val: vols.sfx }
      ].forEach(cfg => {
        const card = document.createElement('div');
        card.className = 'audio-slider-card';
        const pct = Math.round((cfg.val || 0) * 100);
        card.innerHTML =
          `<div class="audio-slider-head"><span>${cfg.label}</span><span id="${cfg.id}Pct" class="audio-slider-pct">${pct}%</span></div>` +
          `<input id="${cfg.id}" class="audio-range" type="range" min="0" max="100" step="1" value="${pct}" />`;
        const inp = card.querySelector('input');
        const pctEl = card.querySelector('.audio-slider-pct');
        inp.addEventListener('input', () => {
          initGameAudio();
          const nVal = Math.max(0, Math.min(100, parseInt(inp.value || '0', 10) || 0));
          pctEl.innerText = `${nVal}%`;
          if (Audio.setVolume) Audio.setVolume(cfg.key, nVal / 100);
        });
        sliderGrid.appendChild(card);
      });
      wrap.appendChild(sliderGrid);

      const testGrid = document.createElement('div');
      testGrid.className = 'audio-test-grid';
      testGrid.innerHTML =
        `<button id="btnTestArkVoice" type="button" class="btn-tool">🤖 Testar Voz Ark</button>` +
        `<button id="btnTestCampfire" type="button" class="btn-tool">🔥 Testar Fogueira</button>` +
        `<button id="btnTestBucket" type="button" class="btn-tool">🪣 Testar Balde</button>`;
      wrap.appendChild(testGrid);

      const fb = document.createElement('div');
      fb.id = 'audioTestFeedback';
      fb.className = 'audio-status-bar';
      fb.innerHTML = `<span>Clique em qualquer botão acima para ouvir um som no canal correspondente.</span>`;
      wrap.appendChild(fb);
      list.appendChild(wrap);

      const btnMuteModal = document.getElementById('btnAudioModalToggle');
      btnMuteModal.addEventListener('click', () => {
        initGameAudio();
        const on = Audio.toggleAudio();
        btnMuteModal.className = on ? 'btn-primary' : 'btn-tool';
        btnMuteModal.innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
        const topBtn = document.getElementById('btnAudio');
        if (topBtn) topBtn.innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
        if (on) Audio.playUiBlip();
      });

      document.getElementById('btnTestArkVoice').addEventListener('click', () => {
        initGameAudio();
        const v = Audio.testArkVoice ? Audio.testArkVoice() : Audio.playRobotTalk();
        const cur = Audio.getAudioState ? Audio.getAudioState() : st;
        fb.innerHTML = `<span>🤖 Ark emitiu voz #${(v ? v.index : 0) + 1}/6: <b>${v ? v.label : 'OK'}</b></span><span>Amostras: ${cur.samplesLoaded}/${cur.samplesTotal}</span>`;
      });
      document.getElementById('btnTestCampfire').addEventListener('click', () => {
        initGameAudio();
        if (Audio.testCampfireCue) Audio.testCampfireCue();
        else Audio.playCampfireCrackle(1.2);
        fb.innerHTML = `<span>🔥 Reproduzindo estalo de brasa &amp; fogueira no canal Ambiente.</span>`;
      });
      document.getElementById('btnTestBucket').addEventListener('click', () => {
        initGameAudio();
        if (Audio.testFishBucketCue) Audio.testFishBucketCue();
        fb.innerHTML = `<span>🪣 Reproduzindo peixes se debatendo dentro do balde.</span>`;
      });
    } else if (tab === 'guide') {
      document.getElementById('modalBody').innerHTML =
        `<b>Ritmo estilo Breath of Fire IV:</b> acompanhe o pulso verde na isca ou na barra <b>SINC</b> e <b>varie</b> os estilos abaixo após atingir TECH 1 para subir até <b>TECH 4 ★</b>.`;
      [
        { title: '⚡ Twitching — A ↔ D', meta: 'Alterne esquerda/direita no ritmo verde (Superfície/Meia-água).' },
        { title: '⬆️ Pulo Duplo — W → W', meta: 'Dois puxões curtos p/ cima no ritmo (bom p/ Enguia & Lúcio).' },
        { title: '⬇️ Queda Funda — S → S', meta: 'Dois toques p/ baixo no ritmo (ideal p/ Bagre, Pirarucu & Guardião).' },
        { title: '🌊 Stop & Go — Espaço → Espaço', meta: 'Toques curtos no Espaço/Recolher intercalados com pausa.' },
        { title: '🎮 Atalhos Rápidos', meta: 'V = 1ª/3ª Pessoa • Q = Guardar Vara • E = Interagir • R = Relançar • L / 1-7 = Iscas • B = Bestiário' }
      ].forEach(item => {
        const card = document.createElement('div');
        card.className = 'rod-card';
        card.innerHTML = `<div class="rod-info"><b>${item.title}</b><span class="rod-meta">${item.meta}</span></div>`;
        list.appendChild(card);
      });
    } else if (tab === 'chronicle') {
      const camp = game.campaign || {};
      const oDef = getCurrentOrderDef();
      const doneCaps = Math.min(STORY_CONTRACTS.length, game.storyStep || 0);
      const sonarTxt = camp.sonarCalibrated ? '📡 Sonar de Ressonância Calibrado ★ (2.85m)' : '📡 Sonar Padrão (Calibre no Cap. 7)';
      const cluesTxt = `${camp.vesperMet ? '✅ Vesper' : '⬜ Vesper'} • ${camp.ruinSteleRead ? '✅ Estela das Ruínas' : '⬜ Estela das Ruínas'} • ${camp.bellRung ? '✅ Sino Tocado' : '⬜ Sino Afogado'}`;
      document.getElementById('modalBody').innerHTML =
        `<div class="status-order-box">` +
          `<b>📜 Crônica de Filgaia (${doneCaps}/${STORY_CONTRACTS.length} Capítulos)</b><br>` +
          `<span class="rod-meta">${sonarTxt}</span><br>` +
          `<span class="rod-meta">🔍 Pistas &amp; Rituais: ${cluesTxt}</span>` +
        `</div>`;

      const renderArc = (hdrText, contracts) => {
        const hdr = document.createElement('div');
        hdr.className = 'chronicle-arc-hdr';
        hdr.innerText = hdrText;
        list.appendChild(hdr);
        contracts.forEach(c => {
          const isDone = game.storyStep >= c.cap;
          const isAct = !isDone && oDef.id === c.id;
          const card = document.createElement('div');
          card.className = `chronicle-item ${isDone ? 'is-done' : (isAct ? 'is-active' : 'is-locked')}`;
          const stText = isDone ? '✓ Concluído' : (isAct ? (game.order.done ? '🎁 Resgatar!' : `${game.order.prog}/${c.target}`) : '🔒 Futuro');
          const subHtml = isAct ? getOrderSubgoalsHtml(c) : '';
          card.innerHTML =
            `<div class="rod-info">` +
              `<b>Cap.${c.cap} — ${c.title}</b>` +
              `<span class="rod-meta">${c.desc}</span>` +
              subHtml +
              `<span class="rod-meta" style="color:#fde68a">Recompensa: +🪙${c.reward} • +${c.xp} XP</span>` +
            `</div>` +
            `<span class="chronicle-status">${stText}</span>`;
          list.appendChild(card);
        });
      };
      renderArc('⚔️ Ato I — Crônica do Cânion (Capítulos 1 a 6)', STORY_CONTRACTS.filter(c => c.cap <= 6));
      renderArc('🔔 Ato II — O Mistério do Sino Afogado (Capítulos 7 a 10)', STORY_CONTRACTS.filter(c => c.cap >= 7));
    } else {
      const bMax = getBucketMax();
      const sellVal = Math.round(game.bucket.reduce((s, f) => s + f.val, 0) * getValueMult());
      const oDef = getCurrentOrderDef();
      const rk = getRankInfo(game.xp);
      const capTag = oDef.cap ? `Contrato Cap.${oDef.cap}/${STORY_CONTRACTS.length}` : 'Encomenda';
      const wMap = { CLEAR: '🌤️ Limpo', WIND: '🍃 Vento', RAIN: '🌧️ Chuva', ETHER_RAIN: '✨ Éter' };
      const wLbl = wMap[game.weather.type] || '🌤️ Limpo';

      document.getElementById('modalBody').innerHTML =
        `<div class="rank-card">` +
          `<div class="rank-card-head">` +
            `<b>⭐ Patente Nv.${rk.cur.lv} — ${rk.cur.name}</b>` +
            `<span class="rod-meta">${rk.next ? `${game.xp}/${rk.next.xp} XP` : `${game.xp} XP (MÁX ★)`}</span>` +
          `</div>` +
          `<div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${Math.round(rk.prog * 100)}%"></div></div>` +
          `<span class="rod-meta">🎁 <b>Benefício:</b> ${rk.cur.perk}</span>` +
        `</div>` +
        `<div class="status-grid">` +
          `<div class="status-tile"><span class="status-tile-lbl">🪙 Moedas</span><span class="status-tile-val text-amber">${game.coins}</span></div>` +
          `<div class="status-tile"><span class="status-tile-lbl">🪣 Balde</span><span class="status-tile-val text-emerald">${game.bucket.length}/${bMax} ${sellVal > 0 ? `(+🪙${sellVal})` : ''}</span></div>` +
          `<div class="status-tile"><span class="status-tile-lbl">🎣 Equipamento</span><span class="status-tile-val">${game.equippedRod.short} • ${game.equippedLure.icon} ${game.equippedLure.short}</span></div>` +
          `<div class="status-tile"><span class="status-tile-lbl">⛵ Barco Turbina</span><span class="status-tile-val">${getInstalledBoatStage()}/10${getCarriedFragments().length > 0 ? ` (+${getCarriedFragments().length} bolsa)` : ''} • ${getTimePhaseBadge()}</span></div>` +
        `</div>` +
        `<div class="status-order-box ${game.order.done ? 'status-order-ready' : ''}">` +
          (game.order.done
            ? `🎁 <b>${capTag} Pronto (${oDef.title})!</b> Resgate <b>+🪙${oDef.reward} • +${oDef.xp || 60} XP</b> com o <b>Ark</b>.`
            : `📜 <b>${capTag} (${oDef.title}):</b> ${oDef.desc} — <b>${game.order.prog}/${oDef.target}</b> (+🪙${oDef.reward} • +${oDef.xp || 60} XP)`) +
          getOrderSubgoalsHtml(oDef) +
        `</div>`;

      if (game.bucket.length === 0) {
        const emptyCard = document.createElement('div');
        emptyCard.className = 'rod-card';
        emptyCard.innerHTML = `<div class="rod-info"><b>🪣 Balde vazio</b><span class="rod-meta">Segure na água para mirar e arremessar a isca.</span></div>`;
        list.appendChild(emptyCard);
      } else {
        game.bucket.forEach(c => {
          const card = document.createElement('div');
          card.className = `rod-card ${c.sp.type === 'LENDÁRIO' ? 'bestiary-legend' : ''}`;
          const val = Math.round(c.val * getValueMult());
          const fa = getFishAsset(c.sp);
          const icHtml = fa ? `<img class="fish-list-icon pixelated" src="${fa.iconUrl}" alt="" />` : '';
          card.innerHTML =
            icHtml +
            `<div class="rod-info"><b>${c.sp.name}</b><span class="rod-meta">${c.cm} cm • ${c.kg} kg • ${c.grade}</span></div>` +
            `<div class="bestiary-stats">🪙 ${val}</div>`;
          list.appendChild(card);
        });
      }
    }

    const act = document.getElementById('modalActions');
    act.innerHTML = '';
    [
      { label: '📖 Bestiário', fn: () => { Audio.playUiBlip(); openBestiaryModal(); } },
      { label: '🪝 Iscas', fn: () => { Audio.playUiBlip(); openLureModal(); } },
      { label: '🎣 Varas', fn: () => { Audio.playUiBlip(); openRodModal(); } },
      { label: '🏕️ Base', fn: () => { goToBase(false); } },
      { label: game.showSonar ? '📡 Sonar: ON' : '📡 Sonar: OFF', fn: () => { Audio.playUiBlip(); game.showSonar = !game.showSonar; saveProgress(); updateHUD(); openStatusModal(tab); } }
    ].forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn-tool';
      el.innerText = b.label;
      el.onclick = b.fn;
      act.appendChild(el);
    });
    const ok = document.createElement('button');
    ok.className = 'btn-primary';
    ok.innerText = 'Fechar';
    ok.onclick = () => { Audio.playUiBlip(540); closeModal(); };
    act.appendChild(ok);
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function getAvailableFishQty(fishId) {
    const pQty = game.pantry[fishId] || 0;
    const bQty = game.bucket.filter(b => b.sp.id === fishId).length;
    return pQty + bQty;
  }

  function cookCampfireRecipe(recipeId) {
    const rec = CAMPFIRE_RECIPES.find(r => r.id === recipeId);
    if (!rec) return false;
    const fishQty = getAvailableFishQty(rec.fishId);
    const matQty = game.materials[rec.matId] || 0;
    if (fishQty <= 0 || matQty <= 0) {
      Audio.playErrorBeep();
      showBanner(`⚠️ Requer 1x ${rec.fishName} e 1x ${rec.matName}!`, 1.5);
      return false;
    }
    if ((game.pantry[rec.fishId] || 0) > 0) {
      game.pantry[rec.fishId]--;
    } else {
      const idx = game.bucket.findIndex(b => b.sp.id === rec.fishId);
      if (idx >= 0) game.bucket.splice(idx, 1);
    }
    game.materials[rec.matId] = Math.max(0, matQty - 1);
    game.campBuff = rec.id;
    if (rec.id === 'ether_broth') {
      setWeather('ETHER_RAIN', 90);
    }
    Audio.playUpgradeBuy();
    flashVignette(rec.id === 'ether_broth' ? '#22d3ee' : '#fbbf24', 0.35);
    spawnSplashBurst(CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.75, CAMPFIRE_POS.z, 12, [1.0, 0.85, 0.35], 2.4, 'star');
    showBanner(`${rec.icon} ${rec.name} pronto! ${rec.desc}`, 2.1);
    updateHUD();
    saveProgress();
    return true;
  }

  function renderCampfireRecipes(listEl, statusSummaryHtml) {
    const baseSummary = typeof statusSummaryHtml === 'function' ? statusSummaryHtml() : statusSummaryHtml;
    const curPhase = getTimePhase();
    const modalBody = document.getElementById('modalBody');
    const vesperBar = isCartographerPresent()
      ? `<div class="campfire-vesper-bar"><span>🧭 <b>Vesper (Cartógrafo):</b> ${game.campaign.vesperMet ? 'Estudando cartas da Costa Submersa junto à fogueira.' : 'Um cartógrafo chegou à fogueira com relatos das ruínas!'}</span><button type="button" class="btn-primary" data-talk-vesper="1">🧭 Falar c/ Vesper</button></div>`
      : '';
    modalBody.innerHTML =
      baseSummary +
      `<div class="phase-picker-row"><span style="font-size:11px;opacity:.88">⏳ Aguardar horário:</span>` +
      ['DAWN', 'DAY', 'DUSK', 'NIGHT'].map(ph => {
        const inf = TIME_PHASE_INFO[ph];
        const act = ph === curPhase;
        return `<button type="button" class="phase-pick-btn${act ? ' is-active' : ''}" data-phase-pick="${ph}"${act ? ' disabled' : ''}>${inf.icon} ${inf.label}</button>`;
      }).join('') +
      `</div>` +
      vesperBar +
      `<div style="margin-top:8px;font-weight:700;color:#fde68a">🍲 Culinária de Acampamento (1 Bônus por Turno):</div>`;
    modalBody.querySelectorAll('[data-phase-pick]').forEach(btn => {
      btn.onclick = () => {
        const ph = btn.getAttribute('data-phase-pick');
        setTimePhase(ph, false);
        spawnFishes(true);
        updateHUD();
        saveProgress();
        Audio.playUiBlip(640);
        const badgeEl = document.getElementById('modalBadge');
        if (badgeEl) badgeEl.innerText = getTimePhaseBadge().toUpperCase();
        renderCampfireRecipes(listEl, statusSummaryHtml);
      };
    });
    modalBody.querySelectorAll('[data-talk-vesper]').forEach(btn => {
      btn.onclick = () => { openCartographerModal(); };
    });
    listEl.innerHTML = '';
    listEl.classList.add('modal-list-grid');
    CAMPFIRE_RECIPES.forEach(rec => {
      const fQty = getAvailableFishQty(rec.fishId);
      const mQty = game.materials[rec.matId] || 0;
      const isActive = game.campBuff === rec.id;
      const canCook = fQty > 0 && mQty > 0;
      const card = document.createElement('div');
      card.className = `rod-card ${isActive ? 'rod-card-active' : ''}`;
      const info = document.createElement('div');
      info.className = 'rod-info';
      info.innerHTML =
        `<b>${rec.icon} ${rec.name}${isActive ? ' ✓ ATIVO' : ''}</b>` +
        `<span class="rod-meta">${rec.desc}</span>` +
        `<span class="rod-meta">🐟 ${rec.fishName}: <b>${fQty}/1</b> • 🧂 ${rec.matName}: <b>${mQty}/1</b></span>`;
      const btn = document.createElement('button');
      if (isActive) {
        btn.className = 'btn-tool';
        btn.innerText = 'ATIVO';
        btn.disabled = true;
      } else {
        btn.className = canCook ? 'btn-primary' : 'btn-tool';
        btn.innerText = canCook ? 'Cozinhar' : 'Falta item';
        btn.onclick = () => {
          if (cookCampfireRecipe(rec.id)) {
            renderCampfireRecipes(listEl, statusSummaryHtml);
          }
        };
      }
      card.appendChild(info); card.appendChild(btn); listEl.appendChild(card);
    });
  }

  function goToBase(fromCampfire = false) {
    let rawSum = 0;
    game.bucket.forEach(f => {
      rawSum += f.val;
      game.pantry[f.sp.id] = (game.pantry[f.sp.id] || 0) + 1;
    });
    const sum = Math.round(rawSum * getValueMult());
    const cnt = game.bucket.length; game.coins += sum; game.bucket = [];
    game.campBuff = null;
    advanceTimePhase(); game.state = 'IDLE'; game.reeling = false;
    game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    Audio.setBattleMusic(false);
    Audio.updateLineTensionAudio(false, 0, false, false);
    Audio.updateCastChargeAudio(false, 0, 'YELLOW');
    if (cnt > 0) {
      Audio.playUpgradeBuy();
      game.robotAnim.cheerT = 1.65;
      Audio.playRobotReaction('cheer');
      spawnSplashBurst(ROBOT_POS.x, ROBOT_POS.y + 1.45, ROBOT_POS.z, 8, [1.0, 0.88, 0.35], 1.7, 'star');
    } else Audio.playUiBlip();
    spawnFishes(true); updateHUD(); saveProgress();
    const soldPrefix = cnt > 0 ? `Vendeu <b>${cnt} peixe(s)</b> por <b>🪙 ${sum}</b> (armazenados na despensa da fogueira)!<br>` : '';
    const buildSummaryHtml = () =>
      soldPrefix +
      `Descansou na fogueira! O tempo virou para <b>${getTimePhaseBadge()}</b>.<br><span style="opacity:.85">${getPhaseFaunaHint()}</span>`;
    showSimpleModal(
      fromCampfire ? '🔥 Fogueira do Acampamento' : '🏕️ Rancho do Cânion',
      getTimePhaseBadge().toUpperCase(),
      buildSummaryHtml(),
      [{ label: 'Continuar', primary: true, fn: closeModal }]
    );
    document.getElementById('modalCard').classList.add('modal-card-lg');
    renderCampfireRecipes(document.getElementById('modalList'), buildSummaryHtml);
  }

  const titleOverlayEl = document.getElementById('titleOverlay');
  const titleFadeEl = document.getElementById('titleFadeCurtain');
  const titlePillEl = document.getElementById('titleScenePill');
  const btnTitleAudioEl = document.getElementById('btnTitleAudio');
  const btnTitleSwitchEl = document.getElementById('btnTitleSwitch');
  const appShellEl = document.getElementById('appShell');

  function syncTitleUI() {
    if (!titleOverlayEl) return;
    titleOverlayEl.classList.toggle('title-theme-night', !!game.isNight);
    titleOverlayEl.classList.toggle('title-theme-day', !game.isNight);
    if (titlePillEl) {
      titlePillEl.innerText = game.isNight ? '🌙 NOITE NAS RUÍNAS' : '🌅 CÂNION AO AMANHECER';
    }
    if (btnTitleAudioEl) {
      const unlocked = Audio.isAudioUnlocked && Audio.isAudioUnlocked();
      btnTitleAudioEl.innerText = unlocked ? '🔊 Tema Assobiado' : '🎵 Ouvir Tema';
      btnTitleAudioEl.classList.toggle('title-audio-pulse', !unlocked);
    }
  }

  function applyTitleCamSnap(night) {
    if (night) {
      camYaw = -0.58; camPitch = 0.36; camDist = 13.2; camTarget = [-3.0, 1.15, -2.1];
    } else {
      camYaw = 0.50; camPitch = 0.34; camDist = 13.8; camTarget = [-1.4, 1.05, -0.4];
    }
  }

  function switchTitleScene(forceNight = null) {
    if (!game.titleScreen) return;
    if (game.titleFadePhase !== 'IDLE' && forceNight === null) return;
    game.titleTargetNight = (typeof forceNight === 'boolean') ? forceNight : !game.isNight;
    game.titleFadePhase = 'OUT';
    game.titleFadeT = 0;
    if (titleFadeEl) titleFadeEl.classList.add('active');
  }

  function initTitleScreen() {
    game.titleSavedNight = !!game.isNight;
    game.titleSavedPhase = game.timePhase;
    game.titleScreen = true;
    game.titleTimer = 0;
    game.titleFadePhase = 'IDLE';
    game.titleFadeT = 0;
    setTimePhase('DAWN', true);
    applyTitleCamSnap(false);
    if (appShellEl) appShellEl.classList.add('is-title');
    if (titleOverlayEl) {
      titleOverlayEl.classList.remove('hidden', 'title-closing');
    }
    if (titleFadeEl) titleFadeEl.classList.remove('active');
    Audio.tryStartTitleMusic();
    syncTitleUI();
  }

  function startGameFromTitle(silent = false) {
    if (!game.titleScreen) return;
    game.titleScreen = false;
    game.titleFadePhase = 'IDLE';
    setTimePhase(game.titleSavedPhase || (game.titleSavedNight ? 'NIGHT' : 'DAY'), true);
    Audio.setTitleMusic(false);
    initGameAudio();
    if (!silent) Audio.playTitleStartChime();
    if (appShellEl) appShellEl.classList.remove('is-title');
    if (titleFadeEl) titleFadeEl.classList.remove('active');
    if (titleOverlayEl) {
      titleOverlayEl.classList.add('title-closing');
      setTimeout(() => { if (!game.titleScreen) titleOverlayEl.classList.add('hidden'); }, 450);
    }
    ensureFloatingPlanks();
    if (isSailingBoat()) {
      game.savedCam = { yaw: 0.72, pitch: 0.42, dist: 11.4, target: [game.boat.x, 1.0, game.boat.z] };
    } else if (!game.arkIntroDone) {
      camYaw = -0.82; camPitch = 0.46; camDist = 9.4; camTarget = [10.4, 1.85, -0.4];
      game.savedCam = { yaw: -0.82, pitch: 0.46, dist: 9.4, target: [10.4, 1.85, -0.4] };
    } else {
      game.savedCam = { yaw: 0.44, pitch: 0.38, dist: 12.6, target: [-2.2, 0.9, -0.8] };
    }
    game.camRestoreTimer = 1.1;
    updateHUD();
    if (!silent) {
      const welcomeMsg = isSanctuary()
        ? '🔔 Área 1.1 • Santuário do Sino Afogado!'
        : (!game.arkIntroDone
          ? '✨ Área 1.0 • Cânion de Filgaia! Fale com o Ark (!) no acampamento.'
          : '🎣 Área 1.0 • Bem-vindo ao Cânion de Filgaia!');
      showBanner(welcomeMsg, 2.2);
    }
  }

  if (btnTitleSwitchEl) {
    btnTitleSwitchEl.addEventListener('pointerdown', e => { e.stopPropagation(); });
    btnTitleSwitchEl.addEventListener('click', e => {
      e.stopPropagation();
      Audio.tryStartTitleMusic();
      switchTitleScene();
      syncTitleUI();
    });
  }
  if (btnTitleAudioEl) {
    btnTitleAudioEl.addEventListener('pointerdown', e => { e.stopPropagation(); });
    btnTitleAudioEl.addEventListener('click', e => {
      e.stopPropagation();
      if (!Audio.isAudioUnlocked()) {
        Audio.tryStartTitleMusic();
      } else {
        const on = Audio.toggleAudio();
        document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
        if (on) Audio.tryStartTitleMusic();
      }
      syncTitleUI();
    });
  }
  if (titleOverlayEl) {
    titleOverlayEl.addEventListener('pointerdown', e => {
      if (e.target === btnTitleAudioEl || e.target === btnTitleSwitchEl) return;
      e.preventDefault();
      e.stopPropagation();
      startGameFromTitle();
    });
  }

  function toggleRodMode() {
    if (game.titleScreen) startGameFromTitle(true);
    initGameAudio();
    if (game.rodEquipped) {
      if (['BITE', 'FIGHTING', 'SHOWCASE', 'CASTING', 'CHARGING'].includes(game.state)) {
        Audio.playErrorBeep();
        showBanner('⚠️ Termine a ação atual antes de guardar a vara!', 1.2);
        return;
      }
      if (game.state === 'FISHING' || game.state === 'FAKE_BITE') {
        game.state = 'IDLE'; game.reeling = false;
        game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
        resetTechState();
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        Audio.updateCastChargeAudio(false, 0, 'YELLOW');
      }
      game.rodEquipped = false;
      game.player.rodDrawTimer = 0.24;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      game.boat.moveTarget = null;
      game.boat.pendingInteract = null;
      Audio.playRodToggle(false);
      flashVignette('#22d3ee', 0.25);
      showBanner(isSailingBoat() ? '🚣 Âncora recolhida! Navegue com WASD ou clicando na água.' : '🎒 Vara guardada! Explore o acampamento.', 1.4);
    } else {
      game.rodEquipped = true;
      game.player.rodDrawTimer = 0.24;
      game.player.moveTarget = null;
      game.player.pendingInteract = null;
      game.player.moving = false;
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0;
      game.player.facing = 1;
      Audio.playRodToggle(true);
      flashVignette('#fbbf24', 0.25);
      if (isSailingBoat()) {
        game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
        game.boat.moveTarget = null; game.boat.pendingInteract = null;
        const bx = game.boat.x, bz = game.boat.z;
        const fwdX = -Math.sin(game.boat.yaw), fwdZ = -Math.cos(game.boat.yaw);
        const defAim = clampToRiver(bx + fwdX * 4.8, bz + fwdZ * 4.8);
        game.aim.x = defAim.x; game.aim.z = defAim.z;
        if (fpMode) {
          fpYaw = game.boat.yaw; fpPitch = -0.28;
        } else {
          game.savedCam = { yaw: camYaw, pitch: 0.40, dist: 10.6, target: [bx, 0.8, bz] };
          game.camRestoreTimer = 0.85;
        }
        showBanner('⚓ Barco ancorado! Clique em qualquer direção 360° na água para arremessar.', 1.5);
        updateAimReqPower();
      } else {
        if (fpMode) {
          fpYaw = 1.38; fpPitch = -0.30;
        } else {
          game.savedCam = (lastThirdPreset === 1)
            ? { yaw: -0.45, pitch: 0.45, dist: 14.2, target: [-3.6, 1.3, -2.6] }
            : { yaw: 0.44, pitch: 0.38, dist: 12.6, target: [-2.2, 0.9, -0.8] };
          game.camRestoreTimer = 1.15;
        }
        if (game.player.x > 4.2) {
          showBanner('🎣 Vara equipada! Aproxime-se do píer para pescar.', 1.5);
        } else {
          showBanner('🎣 Vara equipada! Clique na água para pescar.', 1.3);
          updateAimReqPower();
        }
      }
    }
    updateHUD();
  }

  function applyBiomeSwitch(targetBiome) {
    const dest = targetBiome === 'sunken_bell' ? 'sunken_bell' : 'canyon';
    game.biome = dest;
    game.canyonBoatMode = false;
    game.passageCooldown = 1.8;
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.inHotspot = false;
    game.inEchoId = null;
    game.shipyardFocus.active = false;
    game.hotspot.active = false;
    game.hotspot.timer = 9;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    game.extraRings = [];
    game.particles = [];
    game.trail = [];
    game.waterSigns = [];
    game.waterSignT = 0;
    game.bellEvent.phase = 'IDLE';
    game.bellEvent.swayAmp = 0;
    game.lightSnap = true;
    Audio.setBattleMusic(false);
    Audio.updateCastChargeAudio(false, 0, 'YELLOW');
    Audio.updateLineTensionAudio(false, 0, false, false);

    if (dest === 'sunken_bell') {
      game.boat.x = 8.8; game.boat.y = 0.08; game.boat.z = 10.6;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0;
      game.boat.yaw = Math.PI * 0.5;
      game.boat.oarPhase = 0; game.boat.lastOarIdx = 0; game.boat.wakeTimer = 0;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = game.boat.x; game.player.y = 0.24; game.player.z = game.boat.z;
      game.player.dirX = -Math.sin(game.boat.yaw); game.player.dirZ = -Math.cos(game.boat.yaw);
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0; game.player.moving = false;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      game.aim.x = 4.2; game.aim.z = 10.6;
      camTarget = [8.8, 1.0, 10.6]; camYaw = 0.72; camPitch = 0.42; camDist = 11.4;
      game.camRestoreTimer = 0;
      if (fpMode) { fpYaw = game.boat.yaw; fpPitch = -0.22; }
      Audio.playSunkenBellToll(146.83, 2.2, 0.075);
    } else {
      game.boat.x = BOAT_POS.x; game.boat.y = BOAT_POS.y; game.boat.z = BOAT_POS.z;
      game.boat.vx = 0; game.boat.vz = 0; game.boat.speed = 0; game.boat.yaw = 0.06;
      game.boat.moveTarget = null; game.boat.pendingInteract = null;
      game.player.x = BOAT_DOCK_SIDE.x; game.player.y = BOAT_DOCK_SIDE.y; game.player.z = BOAT_DOCK_SIDE.z;
      game.player.dirX = -1; game.player.dirZ = 0;
      game.player.vx = 0; game.player.vz = 0; game.player.speed = 0; game.player.moving = false;
      game.player.moveTarget = null; game.player.pendingInteract = null;
      game.rodEquipped = false;
      game.aim.x = -5.5; game.aim.z = 4.8;
      camTarget = [0.85, 0.95, 5.25]; camYaw = -0.58; camPitch = 0.44; camDist = 8.6;
      game.camRestoreTimer = 0;
      if (fpMode) { fpYaw = 1.38; fpPitch = -0.30; }
      ensureFloatingPlanks();
      Audio.playBoatOarStroke();
    }
    spawnFishes(false);
    game.legendary.cooldown = dest === 'sunken_bell' ? 9 : 14;
    updateAimReqPower();
    updateHUD();
    saveProgress();
    showBanner(
      dest === 'sunken_bell'
        ? '🔔 Área 1.1 • Santuário do Sino Afogado! Navegue com WASD/clique e [Q] ancora para pescar.'
        : '🏞️ Área 1.0 • Retornou ao Cânion de Filgaia (ao lado do barco)!',
      2.4
    );
  }

  function travelToBiome(targetBiome, instant = false) {
    const dest = targetBiome === 'sunken_bell' ? 'sunken_bell' : 'canyon';
    if (dest === game.biome) return false;
    if (game.titleScreen) startGameFromTitle(true);
    if (dest === 'sunken_bell' && !game.woodBoatRepaired) {
      Audio.playErrorBeep();
      showBanner(`🪵 O Barco de Madeira está quebrado! Pesque ${WOOD_PLANKS_NEEDED} tábuas e entregue ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.4);
      return false;
    }
    if (game.state !== 'IDLE' || (game.biomeTravel.active && !instant)) {
      Audio.playErrorBeep();
      showBanner('⚠️ Termine a ação atual antes de viajar!', 1.2);
      return false;
    }
    if (instant) {
      game.biomeTravel = { active: false, target: null, phase: 'IDLE', t: 0 };
      if (titleFadeEl) titleFadeEl.classList.remove('active');
      applyBiomeSwitch(dest);
      return true;
    }
    game.biomeTravel = { active: true, target: dest, phase: 'OUT', t: 0 };
    if (titleFadeEl) titleFadeEl.classList.add('active');
    Audio.playBoatOarStroke();
    return true;
  }

  function openExpeditionMap() {
    if (game.titleScreen) startGameFromTitle(true);
    if (game.state !== 'IDLE' || game.biomeTravel.active) {
      Audio.playErrorBeep();
      showBanner('⚠️ Termine a ação atual antes de viajar!', 1.2);
      return;
    }
    const loc = game.biome;
    const isSancQuest = game.order && (game.order.id === 'c9_ambar' || game.order.id === 'c10_soberano') && !game.order.done;
    const boatSt = getInstalledBoatStage();
    const boatReady = boatSt >= PAST_FRAGMENTS.length;
    const carryCnt = getCarriedFragments().length;
    const woodReady = Boolean(game.woodBoatRepaired);
    const html = `
      <div class="expedition-grid">
        <div class="expedition-card ${loc === 'canyon' ? 'is-current' : ''}">
          <div>
            <div class="expedition-head">
              <span class="expedition-title">🏞️ Área 1.0 • Cânion de Filgaia</span>
              <span class="expedition-state">${loc === 'canyon' ? 'Local Atual' : 'Acessível'}</span>
            </div>
            <p class="expedition-desc">Acampamento base do Mundo 1 (Deserto de Filgaia) com oficina &amp; estaleiro do Ark, barco de madeira navegável, fogueira, mural e cachoeira. Navegue ao sul para a Área 1.1!</p>
            <div class="expedition-tags">
              <span class="expedition-tag">Oficina &amp; Estaleiro Ark</span>
              <span class="expedition-tag">Barco Navegável 1.0</span>
              <span class="expedition-tag">Passagem Sul → 1.1</span>
            </div>
          </div>
          <button class="expedition-go-btn" data-biome-go="canyon" ${loc === 'canyon' ? 'disabled' : ''}>
            ${loc === 'canyon' ? '✓ Você está aqui' : '⛵ Retornar à Área 1.0 (Píer do Barco)'}
          </button>
        </div>
        <div class="expedition-card ${loc === 'sunken_bell' ? 'is-current' : ''}">
          <div>
            <div class="expedition-head">
              <span class="expedition-title">🔔 Área 1.1 • Santuário do Sino Afogado</span>
              <span class="expedition-state">${loc === 'sunken_bell' ? 'Local Atual' : (woodReady ? 'Desbloqueada' : `🔒 Barco ${game.woodPlanks}/${WOOD_PLANKS_NEEDED}`)}</span>
            </div>
            ${isSancQuest ? `<span class="expedition-quest-pill">📜 Missão Ativa • Cap.${getCurrentOrderDef().cap}</span>` : ''}
            <p class="expedition-desc">${woodReady
              ? 'Bacia alagada com torre submersa, arco de pedra e colunata antiga. Navegue livremente de barco, pesque em 360° ou cruze a Passagem de Retorno ao sudeste para voltar à Área 1.0.'
              : `O Barco de Madeira no píer sul está avariado. Pesque ${WOOD_PLANKS_NEEDED} Tábuas de Madeira (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}) e entregue ao Ark para reparar o barco e navegar até a Área 1.1.`}</p>
            <div class="expedition-tags">
              <span class="expedition-tag">Navegação Livre de Barco</span>
              <span class="expedition-tag">Pesca 360°</span>
              <span class="expedition-tag">Retorno Sudeste → 1.0</span>
            </div>
          </div>
          <button class="expedition-go-btn" data-biome-go="sunken_bell" ${(loc === 'sunken_bell' || !woodReady) ? 'disabled' : ''}>
            ${loc === 'sunken_bell' ? '✓ Você está aqui' : (woodReady ? '⛵ Zarpar para a Área 1.1' : `🔒 Requer Barco Reparado (${game.woodPlanks}/${WOOD_PLANKS_NEEDED} tábuas)`)}
          </button>
        </div>
        <div class="expedition-card expedition-card-next ${boatReady ? 'is-ready' : ''}">
          <div>
            <div class="expedition-head">
              <span class="expedition-title">💎 Mundo 2: Gruta Celestial</span>
              <span class="expedition-state">${boatReady ? '🚀 Barco Pronto • Em Breve' : `🔒 Barco Turbina ${boatSt}/10`}</span>
            </div>
            <p class="expedition-desc">${boatReady
              ? 'O Barco Escalador de Cachoeira (2 turbinas metálicas) está 100% montado! Próxima expedição: caverna cristalina com fábrica abandonada de mineração de cristais junto ao lago interno e um redemoinho misterioso para a Fase 3.'
              : `Acima da grande cachoeira do Deserto de Filgaia repousa uma caverna cristalina com uma antiga fábrica abandonada. Compre pistas com o Ark e reúna os 10 Fragmentos do Passado (${boatSt}/10 montados${carryCnt > 0 ? `, ${carryCnt} na bolsa` : ''}).`}</p>
            <div class="expedition-tags">
              <span class="expedition-tag">Caverna Cristalina</span>
              <span class="expedition-tag">Fábrica Abandonada</span>
              <span class="expedition-tag">Redemoinho • Fase 3</span>
            </div>
          </div>
          <button id="btnWorld2Action" class="expedition-go-btn" type="button">
            ${boatReady ? '🔥 Testar Turbinas no Estaleiro' : `⚙️ Abrir Estaleiro do Ark (${boatSt}/10)`}
          </button>
        </div>
      </div>`;
    showSimpleModal('⛵ Mapa de Expedição', 'MUNDO 1: DESERTO DE FILGAIA (1.0 & 1.1)', html, [{ label: 'Fechar', fn: closeModal }]);
    document.getElementById('modalCard').classList.add('modal-card-lg');
    document.querySelectorAll('[data-biome-go]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dest = btn.getAttribute('data-biome-go');
        if (!dest || dest === game.biome || btn.disabled) return;
        closeModal();
        travelToBiome(dest, false);
      });
    });
    const w2Btn = document.getElementById('btnWorld2Action');
    if (w2Btn) {
      w2Btn.addEventListener('click', () => {
        closeModal();
        if (boatReady) {
          if (isSanctuary()) {
            showBanner('🚀 Retorne à Área 1.0 para testar as turbinas do Barco no Estaleiro do Ark!', 2.4);
          } else {
            triggerTurbineTest(true);
          }
        } else {
          openRobotShop('boat', false);
        }
      });
    }
  }

  function triggerInteraction(target) {
    if (target === 'expedition_dock') openExpeditionMap();
    else if (target === 'canyon_dock') disembarkCanyonBoat();
    else if (target === 'canyon_south_passage') travelToBiome('sunken_bell', false);
    else if (target === 'sanctuary_return_passage') travelToBiome('canyon', false);
    else if (target === 'robot') {
      if (!game.arkIntroDone) openArkIntroModal();
      else if (!game.woodBoatRepaired && game.woodPlanks >= WOOD_PLANKS_NEEDED) openRobotShop('upgrades');
      else openRobotShop(getCarriedFragments().length > 0 ? 'boat' : game.shopTab);
    } else if (target === 'shipyard') {
      if (getCarriedFragments().length > 0) {
        deliverPastFragments(false);
      } else {
        openRobotShop('boat', false);
      }
    } else if (target === 'relic_canyon') {
      collectPastFragment('frag_turb_l', 'explore');
    } else if (target === 'relic_sanctuary') {
      collectPastFragment('frag_boiler', 'explore');
    } else if (target === 'cartographer') openCartographerModal();
    else if (target === 'ruin_stele') inspectRuinStele();
    else if (target === 'bell_chime') ringSunkenBell('interact');
    else if (target === 'campfire') goToBase(true);
    else if (target === 'trophy') openBestiaryModal();
    else if (target === 'boat') {
      if (!game.woodBoatRepaired) {
        Audio.playErrorBeep();
        showBanner(`🪵 Barco de Madeira avariado! Pesque ${WOOD_PLANKS_NEEDED} tábuas e entregue ao Ark (${game.woodPlanks}/${WOOD_PLANKS_NEEDED}).`, 2.2);
        return;
      }
      boardCanyonBoat();
    }
  }

  function pressAction() {
    initGameAudio();
    if (!game.rodEquipped) {
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      else {
        Audio.playUiBlip(540);
        showBanner(isSailingBoat() ? '🚣 Use WASD ou clique na água para navegar! [Q] ancora para pescar.' : '🚶 Use WASD ou clique no chão p/ explorar!', 1.2);
      }
      return;
    }
    if (game.state === 'IDLE') {
      if (!canFishHere()) {
        Audio.playErrorBeep();
        showBanner('🚶 Guarde a vara (Q) e volte ao píer para pescar!', 1.4);
        return;
      }
      if (game.bucket.length >= getBucketMax()) {
        Audio.playErrorBeep();
        const bucketBtns = isSanctuary()
          ? [
            { label: 'Fechar', fn: closeModal },
            { label: '⛵ Voltar ao Cânion (Vender)', primary: true, fn: () => { closeModal(); travelToBiome('canyon', false); } }
          ]
          : [
            { label: 'Fechar', fn: closeModal },
            { label: '🏕️ Vender & Dia/Noite', primary: true, fn: () => { closeModal(); goToBase(); } }
          ];
        showSimpleModal('🪣 Balde Cheio!', 'AVISO', `Seu balde atingiu ${getBucketMax()}/${getBucketMax()} peixes. Venda na <b>Fogueira</b> ou com o <b>Ark</b>!`, bucketBtns);
        return;
      }
      updateAimReqPower();
      if (game.aim.outOfRange) {
        Audio.playErrorBeep();
        flashVignette('#f43f5e', 0.22);
        updateAimZoneHUD();
        showBanner(`⛔ Fora do alcance da ${game.equippedRod.short} (máx ${game.equippedRod.maxDist}m)! Mire mais perto ou compre uma vara melhor.`, 1.8);
        return;
      }
      game.lastCastZone = 'YELLOW';
      game.state = 'CHARGING'; game.castPower = 0.05; game.castDir = 1;
      updateHUD();
    } else if (game.state === 'FAKE_BITE') {
      scareFish(game.fakeBite.fish);
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      game.state = 'FISHING';
      game.strikeTimer = 0.25;
      Audio.playErrorBeep();
      flashVignette('#f43f5e', 0.25);
      showBanner('😅 Era finta! O peixe fugiu assustado!', 1.35);
      updateHUD();
    } else if (game.state === 'BITE') {
      hookAndStartFight(game.fight.fish);
    } else if (game.state === 'FISHING') {
      if (game.strikeActive) return;
      if (!game.reeling) {
        game.tech.reelDownAt = performance.now() * 0.001;
      }
      game.attractPulseTimer = Math.max(game.attractPulseTimer || 0, 1.2);
      checkPrematureStalkSpook(1.38);
      game.reeling = true;
    } else if (game.state === 'FIGHTING') {
      tryJumpCrit();
      game.reeling = true;
    } else if (game.state === 'SHOWCASE' && (game.showcase.elapsed || 0) > 0.55) {
      exitShowcase();
    }
  }

  function checkPrematureStalkSpook(radius = 1.4) {
    if (game.strikeActive || game.state !== 'FISHING') return false;
    const sf = game.stalkFish;
    if (!sf || !game.fishes.includes(sf)) return false;
    const st = sf.stalk;
    const d = Math.hypot(sf.x - game.lure.x, sf.z - game.lure.z);
    if ((st && st.stage && st.stage !== 'APPROACH') || d < radius) {
      const beh = (st && st.beh) || getSpeciesBehavior(sf.sp);
      if (beh.spookOnEarly === 'FLEE') {
        if (st && st.lureEff && st.lureEff.calmSpook && !st.silkGraceUsed) {
          st.silkGraceUsed = true;
          triggerFishBackoff(sf);
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.92, 0.88, 1.0] });
        } else {
          triggerFishEscape(sf, 'EARLY');
        }
      } else {
        triggerFishBackoff(sf);
      }
      return true;
    }
    return false;
  }

  function hookAndStartFight(f) {
    if (!f) return false;
    game.fight.fish = f;
    const hadPerfectSeq = Boolean(f && f.perfectSeq);
    game.savedCam = { yaw: camYaw, pitch: camPitch, dist: camDist, target: [...camTarget] };
    game.camRestoreTimer = 0;
    hideBanner();
    clearTechFloatTexts();
    game.state = 'FIGHTING';
    const anc = getLureAnchor(game.lure.x, game.lure.z);
    const lureOriginX = anc.x, lureOriginZ = anc.z;
    const dx = game.lure.x - lureOriginX, dz = game.lure.z - lureOriginZ;
    const wDist = Math.hypot(dx, dz) || 1;
    const catchRoll = rollFishCatch(f.sp, game.perfectCast, game.inHotspot);
    game.fight.catchRoll = catchRoll;
    game.fight.dirX = dx / wDist; game.fight.dirZ = dz / wDist; game.fight.sideOffset = 0;
    game.fight.sideVel = 0; game.fight.burstTimer = 0.50; game.fight.diveDepth = 0;
    game.fight.dist = Math.max(3.6, wDist * 1.25 * (hadPerfectSeq ? 0.85 : 1.0));
    game.fight.startDist = game.fight.dist;
    game.fight.startWDist = wDist;
    game.fight.totalRounds = computeBattleRounds(f.sp, wDist, catchRoll);
    game.fight.round = 1;
    game.fight.swapsInRound = 0;
    game.fight.reqSwapsInRound = 1 + Math.min(3, Math.floor(getRarityIndex(f.sp) * 0.8 + getFishSizeFactor(f.sp, catchRoll) * 0.6));
    game.fight.roundTargetDist = getRoundTargetDist();
    game.fight.tension = hadPerfectSeq ? 12 : 20;
    game.fight.fishDir = Math.random() < 0.5 ? -1 : 1;
    game.fight.dirTimer = getDirChangeInterval(f.sp, catchRoll, 1);
    game.fight.hookSlowTimer = 1.15;
    game.fight.graceTimer = Math.max(0.45, getReactionWindow(f.sp, catchRoll) + 0.20);
    game.fight.wakeTimer = 0;
    game.fight.isJumping = false;
    game.fight.airT = 0;
    game.fight.jumpTimer = 2.2 + Math.random() * 2.2;
    game.fight.lastOkTilt = false;
    game.fight.jumpCritUsed = false;
    game.fight.calmBonus = 0;
    game.fight.jumpsLeft = 0;
    game.fight.chainJumpTimer = 0;
    game.fight.heavyDive = false;
    game.fight.diveTimer = 0;
    game.fight.diveCooldown = 4.2 + Math.random() * 1.8;
    game.fight.specialCooldown = 3.6 + Math.random() * 1.8;
    game.fight.runicShock = false;
    game.fight.shockTimer = 0;
    game.fight.armorBrace = false;
    game.fight.braceTimer = 0;
    game.fight.braceDir = 1;
    game.strikeTimer = 0.45; game.shakeTimer = 0.28; game.shakePower = 0.16;
    game.player.jumpCritPoseTimer = 0; game.player.techPoseTimer = 0; game.player.techPose = null; game.player.missReactTimer = 0;
    game.hitstopTimer = 0.06;
    game.hookStar = { x: game.lure.x, y: 0.45, z: game.lure.z, timer: 0.55 };
    game.hookWave = 1.0;
    flashVignette('#facc15', 0.32);
    if (f.sp.tier === 'HARD') triggerImpactFlash('cyan', 0.34);
    spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 18, [1.0, 0.9, 0.42], 3.3);
    Audio.playHookSound();
    Audio.setBattleMusic(true, f.sp.tier === 'HARD', f.sp.type === 'LENDÁRIO');
    resetTechState();
    updateHUD();
    return true;
  }

  function tryJumpCrit() {
    if (game.state !== 'FIGHTING' || !game.fight.isJumping || game.fight.jumpCritUsed) return false;
    if (game.fight.airT < 0.08 || game.fight.airT > 0.85) return false;
    game.fight.jumpCritUsed = true;
    game.fight.diveDepth = 0;
    game.fight.dist = Math.max(0.5, game.fight.dist - 2.8);
    game.fight.tension = Math.max(5, game.fight.tension - 14);
    game.fight.fishDir = 0;
    game.fight.dirTimer = 2.4;
    game.strikeTimer = 0.35; game.shakeTimer = 0.22; game.shakePower = 0.14;
    game.player.jumpCritPoseTimer = 0.42;
    game.hitstopTimer = 0.065;
    game.hookStar = { x: game.lure.x, y: Math.max(0.45, game.lure.y), z: game.lure.z, timer: 0.5 };
    flashVignette('#facc15', 0.35);
    triggerImpactFlash('gold', 0.38);
    spawnSplashBurst(game.lure.x, Math.max(0.15, game.lure.y), game.lure.z, 14, [1.0, 0.92, 0.35], 3.0);
    Audio.playCritStrike();
    if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
      advanceBattleRound(game.fight.fish, false);
    }
    return true;
  }

  function releaseAction() {
    game.reeling = false;
    if (game.state === 'CHARGING') {
      const zone = getCastZone();
      const px = isSailingBoat() ? game.boat.x : game.player.x;
      const pz = isSailingBoat() ? game.boat.z : game.player.z;
      const dx = game.aim.x - px, dz = game.aim.z - pz;
      const dAim = Math.hypot(dx, dz) || 1;
      const ux = dx / dAim, uz = dz / dAim;
      const maxD = game.equippedRod.maxDist;
      let landX = game.aim.x, landZ = game.aim.z;
      if (dAim > maxD) { landX = px + ux * maxD; landZ = pz + uz * maxD; }
      if (zone === 'YELLOW') {
        const sd = Math.max(isSailingBoat() ? 1.55 : 1.1, Math.min(maxD, castPowerToDist(game.castPower, maxD)));
        landX = px + ux * sd; landZ = pz + uz * sd;
        showBanner('🟡 Faltou força! Caiu curto.', 1.2);
      } else if (zone === 'RED') {
        const od = Math.min(maxD, Math.max(dAim + 0.55, castPowerToDist(game.castPower, maxD)));
        landX = px + ux * od; landZ = pz + uz * od;
        showBanner('🔴 Passou da força! Foi além.', 1.2);
      } else {
        flashVignette('#10b981', 0.25);
        spawnSplashBurst(px + (isSailingBoat() ? ux * 0.85 : -0.8), game.player.y + 1.4, pz + (isSailingBoat() ? uz * 0.85 : 0), 6, [0.4, 1.0, 0.6], 1.8);
        showBanner('🟢 Lançamento Perfeito!', 1.0);
      }
      if (isSailingBoat() && Math.hypot(landX - px, landZ - pz) < 1.45) {
        landX = px + ux * 1.55;
        landZ = pz + uz * 1.55;
      }
      const cl = clampToRiver(landX, landZ);
      game.perfectCast = (zone === 'GREEN');
      game.inHotspot = false;
      game.inEchoId = null;
      game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
      resetTechState();
      const anc = getLureAnchor(cl.x, cl.z);
      const x0 = anc.x, y0 = game.player.y + 1.35, z0 = anc.z;
      game.lure.x = x0; game.lure.y = y0; game.lure.z = z0;
      game.lure.wakeTimer = 0;
      const castDist = Math.hypot(cl.x - x0, cl.z - z0);
      const CAST_G = 9.5;
      const vy = 2.45 + Math.min(1.0, castDist / 18.0) * 2.55;
      const tAir = (vy + Math.sqrt(vy * vy + 2 * CAST_G * y0)) / CAST_G;
      game.lure.vx = (cl.x - x0) / tAir;
      game.lure.vz = (cl.z - z0) / tAir;
      game.lure.vy = vy;
      game.state = 'CASTING'; game.strikeTimer = 0.24; game.player.castElapsed = 0;
      Audio.updateCastChargeAudio(false, 0, 'YELLOW');
      Audio.playCastWhoosh(zone);
      updateHUD();
    }
  }

  reelBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pressAction(); });
  reelBtn.addEventListener('pointerup', e => { e.stopPropagation(); releaseAction(); });
  reelBtn.addEventListener('pointerleave', releaseAction);
  reelBtn.addEventListener('pointercancel', releaseAction);

  const rodPad = document.getElementById('rodPad');
  const rodKnob = document.getElementById('rodKnob');
  let padActive = false, padStart = { x:0, y:0, cx:0, cy:0 }, lastSwipe = null;

  function advanceStepBuffer(buf, dir, reqStyle) {
    const arr = Array.isArray(buf) ? [...buf] : [];
    if (reqStyle === 'TWITCHING') {
      if (arr.length === 0) {
        if (dir === 'LEFT' || dir === 'RIGHT') return { ok: true, done: false, nextBuf: [dir] };
        return { ok: false, done: false, nextBuf: [], expectedKey: 'A ou D' };
      }
      if (arr[0] === 'LEFT' && dir === 'RIGHT') return { ok: true, done: true, nextBuf: [] };
      if (arr[0] === 'RIGHT' && dir === 'LEFT') return { ok: true, done: true, nextBuf: [] };
      return { ok: false, done: false, nextBuf: [], expectedKey: arr[0] === 'LEFT' ? 'D' : 'A' };
    }
    const cfg = TECH_PILLS.find(p => p.key === reqStyle);
    const reqDirs = (cfg && cfg.reqDirs) || ['UP', 'UP'];
    const expectedDir = reqDirs[arr.length];
    if (dir === expectedDir) {
      arr.push(dir);
      if (arr.length >= reqDirs.length) return { ok: true, done: true, nextBuf: [] };
      return { ok: true, done: false, nextBuf: arr };
    }
    return { ok: false, done: false, nextBuf: [], expectedKey: DIR_TO_KEY[expectedDir] || '?' };
  }

  function matchGenericSeq(seq) {
    if (!Array.isArray(seq) || seq.length < 2) return null;
    if (seq.length >= 3) {
      const a = seq[seq.length - 3], b = seq[seq.length - 2], c = seq[seq.length - 1];
      if (a === 'LEFT' && b === 'DOWN' && c === 'RIGHT') return 'ONDA_TRIPLA';
    }
    const p = seq[seq.length - 2], d = seq[seq.length - 1];
    if ((p === 'LEFT' && d === 'RIGHT') || (p === 'RIGHT' && d === 'LEFT')) return 'TWITCHING';
    if (p === 'UP' && d === 'UP') return 'PULO_DUPLO';
    if (p === 'DOWN' && d === 'DOWN') return 'QUEDA_FUNDO';
    return null;
  }

  const TECH_INPUT_COOLDOWN = 0.14;
  const TECH_SPECIAL_META = {
    TWITCHING:   { title: 'TWITCH',      color: '#67e8f9', flash: 'electric', vig: '#22d3ee' },
    PULO_DUPLO:  { title: 'PULO DUPLO',  color: '#fef08a', flash: 'sky',      vig: '#e0f2fe' },
    QUEDA_FUNDO: { title: 'QUEDA FUNDO', color: '#93c5fd', flash: 'abyss',    vig: '#1d4ed8' },
    ONDA_TRIPLA: { title: 'ONDA TRIPLA', color: '#5eead4', flash: 'rune',     vig: '#a855f7' }
  };

  function spawnTechFloatText(styleKey, wx, wy, wz, isCrit = false) {
    const layer = document.getElementById('techFloatLayer');
    if (!layer) return;
    game.techFloatingTexts.forEach(prev => {
      prev.offsetY = (prev.offsetY || 0) - 26;
      prev.timer = Math.min(prev.timer, 0.55);
    });
    while (game.techFloatingTexts.length >= 2) {
      const oldest = game.techFloatingTexts.shift();
      if (oldest && oldest.el && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
    }
    const meta = TECH_SPECIAL_META[styleKey] || { title: 'TÉCNICA', color: '#67e8f9' };
    const el = document.createElement('div');
    if (isCrit) {
      el.className = 'tech-float-label tech-float-crit';
      el.innerText = `⚡ ${meta.title} • CRÍTICO!`;
      el.style.color = '#fde047';
    } else {
      el.className = 'tech-float-label';
      el.innerText = meta.title;
      el.style.color = meta.color;
    }
    layer.appendChild(el);
    game.techFloatingTexts.push({
      el,
      wx, wy, wz,
      offsetY: 0,
      timer: 1.15,
      maxTimer: 1.15
    });
  }

  function clearTechFloatTexts() {
    while (game.techFloatingTexts.length > 0) {
      const oldest = game.techFloatingTexts.shift();
      if (oldest && oldest.el && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
    }
    const layer = document.getElementById('techFloatLayer');
    if (layer) layer.innerHTML = '';
  }

  function spawnBattleFloatText() {
    // Suppressed: battle remains visual-only in 3D without floating text messages
  }

  function updateTechFloatTexts(dt, vpMat) {
    if (game.state === 'FIGHTING') {
      if (game.techFloatingTexts.length > 0) clearTechFloatTexts();
      return;
    }
    const layer = document.getElementById('techFloatLayer');
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    const w = rect.width || 960;
    const h = rect.height || 540;
    const alive = [];
    for (let i = 0; i < game.techFloatingTexts.length; i++) {
      const it = game.techFloatingTexts[i];
      it.timer -= dt;
      if (it.timer <= 0 || isModalOpen() || game.titleScreen) {
        if (it.el && it.el.parentNode) it.el.parentNode.removeChild(it.el);
        continue;
      }
      const prog = Math.max(0, Math.min(1, 1 - (it.timer / it.maxTimer)));
      let px = w * 0.5, py = h * 0.45;
      if (vpMat) {
        const cx = vpMat[0] * it.wx + vpMat[4] * it.wy + vpMat[8] * it.wz + vpMat[12];
        const cy = vpMat[1] * it.wx + vpMat[5] * it.wy + vpMat[9] * it.wz + vpMat[13];
        const cw = vpMat[3] * it.wx + vpMat[7] * it.wy + vpMat[11] * it.wz + vpMat[15];
        if (cw > 0.1) {
          const nx = cx / cw, ny = cy / cw;
          px = (nx * 0.5 + 0.5) * w;
          py = (0.5 - ny * 0.5) * h;
        }
      }
      px = Math.max(78, Math.min(w - 78, px));
      py = Math.max(44, Math.min(h - 46, py));
      // Phase 1 (0%..45%): smooth growth from 0.70x -> 1.45x at full opacity; Phase 2 (45%..100%): gradual fade-out
      const scale = prog < 0.45 ? (0.70 + (prog / 0.45) * 0.75) : (1.45 + ((prog - 0.45) / 0.55) * 0.12);
      const liftY = prog * 34 - (it.offsetY || 0);
      const alpha = prog < 0.45 ? 1.0 : Math.max(0, 1 - (prog - 0.45) / 0.55);
      it.el.style.transform = `translate(-50%, -50%) translate3d(${px.toFixed(1)}px, ${(py - liftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      it.el.style.opacity = alpha.toFixed(3);
      alive.push(it);
    }
    game.techFloatingTexts = alive;
  }

  function triggerTechSpecialFx(styleKey, progRatio = 1, isCrit = false) {
    const meta = TECH_SPECIAL_META[styleKey] || TECH_SPECIAL_META.TWITCHING;
    const lx = game.lure.x, ly = Math.max(0.18, game.lure.y + 0.34), lz = game.lure.z;
    spawnTechFloatText(styleKey, lx, ly, lz, isCrit);
    Audio.playTechSpecial(styleKey);
    triggerImpactFlash(meta.flash, styleKey === 'ONDA_TRIPLA' ? 0.44 : 0.36);
    flashVignette(isCrit ? '#fde047' : meta.vig, 0.26);
    if (isCrit) {
      spawnSplashBurst(lx, Math.max(0.12, game.lure.y + 0.16), lz, 10, [1.0, 0.92, 0.32], 2.9, 'star');
    }

    if (styleKey === 'TWITCHING') {
      game.shakeTimer = Math.max(game.shakeTimer, 0.13);
      game.shakePower = Math.max(game.shakePower, 0.085);
      game.lure.splash = 0.95;
      game.extraRings.push({ x: lx, z: lz, life: 0.75, decay: 1.5, tint: [0.32, 0.98, 1.0] });
      game.extraRings.push({ x: lx, z: lz, life: 0.55, decay: 1.1, tint: [1.0, 0.92, 0.36] });
      spawnSplashBurst(lx, 0.08, lz, 14, [0.35, 0.98, 1.0], 2.7, 'star');
    } else if (styleKey === 'PULO_DUPLO') {
      game.lure.vy = Math.max(game.lure.vy, 1.65);
      game.lure.splash = 1.0;
      game.extraRings.push({ x: lx, z: lz, life: 0.90, decay: 1.15, tint: [0.86, 0.98, 1.0] });
      game.extraRings.push({ x: lx, z: lz, life: 0.70, decay: 1.45, tint: [1.0, 0.92, 0.48] });
      spawnSplashBurst(lx, 0.12, lz, 16, [0.88, 0.98, 1.0], 3.1, 'drop');
    } else if (styleKey === 'QUEDA_FUNDO') {
      game.lure.vy = -1.95;
      game.shakeTimer = Math.max(game.shakeTimer, 0.22);
      game.shakePower = Math.max(game.shakePower, 0.12);
      game.extraRings.push({ x: lx, z: lz, life: 1.0, decay: 0.95, tint: [0.28, 0.62, 1.0] });
      spawnSplashBurst(lx, Math.max(-0.6, game.lure.y), lz, 16, [0.95, 0.76, 0.34], 2.4, 'drop');
    } else if (styleKey === 'ONDA_TRIPLA') {
      game.hitstopTimer = Math.max(game.hitstopTimer, 0.04);
      game.shakeTimer = Math.max(game.shakeTimer, 0.16);
      game.shakePower = Math.max(game.shakePower, 0.10);
      game.extraRings.push({ x: lx, z: lz, life: 1.05, decay: 0.95, tint: [0.28, 0.98, 0.92] });
      game.extraRings.push({ x: lx, z: lz, life: 0.85, decay: 1.15, tint: [0.76, 0.48, 1.0] });
      game.extraRings.push({ x: lx, z: lz, life: 0.65, decay: 1.35, tint: [1.0, 0.90, 0.36] });
      spawnSplashBurst(lx, Math.max(0.08, game.lure.y + 0.12), lz, 18, [0.42, 0.98, 0.94], 2.9, 'star');
    }

    const techIconMap = {
      TWITCHING: tex.techTwitch,
      PULO_DUPLO: tex.techDouble,
      QUEDA_FUNDO: tex.techDrop,
      ONDA_TRIPLA: tex.techStopGo
    };
    game.techWave = 0.95;
    game.techPop = {
      tex: techIconMap[styleKey] || tex.techTwitch,
      x: lx, y: Math.max(0.28, game.lure.y + 0.32), z: lz,
      timer: 0.90, maxTimer: 0.90,
      tint: progRatio >= 1 ? [1.0, 0.92, 0.34] : [0.35, 1.0, 0.96]
    };
  }

  function applyTechLureImpulse(dir, mult = 1.0) {
    const shoreX = game.player.x - 1.2, shoreZ = game.player.z;
    const dxS = shoreX - game.lure.x, dzS = shoreZ - game.lure.z;
    const dS = Math.hypot(dxS, dzS) || 1;
    const ux = dxS / dS, uz = dzS / dS;
    const rX = Math.cos(fpMode ? fpYaw : camYaw), rZ = -Math.sin(fpMode ? fpYaw : camYaw);
    const lr = game.equippedLure;
    const hasFocus = !!(game.targetFish && game.fishes.includes(game.targetFish));
    const pullBack = (hasFocus ? 0.14 : 0.34) * mult;
    const sidePull = (hasFocus ? 0.38 : 0.78) * mult;

    if (dir === 'LEFT') {
      game.lure.vx += ux * pullBack - rX * sidePull;
      game.lure.vz += uz * pullBack - rZ * sidePull;
      game.lure.vy = Math.max(game.lure.vy, 0.22 * mult);
    } else if (dir === 'RIGHT') {
      game.lure.vx += ux * pullBack + rX * sidePull;
      game.lure.vz += uz * pullBack + rZ * sidePull;
      game.lure.vy = Math.max(game.lure.vy, 0.22 * mult);
    } else if (dir === 'UP') {
      game.lure.vx += ux * (hasFocus ? 0.16 : 0.42) * mult;
      game.lure.vz += uz * (hasFocus ? 0.16 : 0.42) * mult;
      game.lure.vy = (((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.92) ? 0.85 : (lr.id === 'silk_veil' ? 0.72 : 1.05)) * mult;
    } else if (dir === 'DOWN') {
      game.lure.vx += ux * (hasFocus ? 0.10 : 0.26) * mult;
      game.lure.vz += uz * (hasFocus ? 0.10 : 0.26) * mult;
      if (lr.id === 'popper') game.lure.vy = -0.65 * mult;
      else if ((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.92) game.lure.vy = 0.48 * mult;
      else game.lure.vy = -1.65 * mult;
    }

    const techTint = dir === 'UP' ? [1.0, 0.88, 0.36]
      : (dir === 'DOWN' ? [0.46, 0.82, 1.0]
      : [0.42, 0.98, 0.88]);
    const lureBurstTint = lr.id === 'rune' ? [0.72, 0.56, 1.0]
      : (lr.id === 'silk_veil' ? [0.92, 0.88, 1.0]
      : (lr.id === 'bright_rapids' ? [0.48, 0.96, 1.0]
      : (lr.id === 'bronze_bell' ? [0.95, 0.76, 0.34] : techTint)));
    Audio.playLureAction(lr.id);
    const isSubtle = mult < 0.99;
    game.lure.splash = isSubtle ? (0.45 * mult + 0.25) : 0.85;
    game.strikeTimer = isSubtle ? (0.14 * mult) : 0.20;
    game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: isSubtle ? 0.45 : 0.65, tint: lureBurstTint });
    const trailCnt = isSubtle ? 2 : 4;
    for (let ti = 0; ti < trailCnt; ti++) {
      game.trail.push({
        x: game.lure.x - game.lure.vx * 0.05 * ti,
        y: Math.max(0.05, game.lure.y + 0.08 + (dir === 'UP' ? ti * 0.06 : 0)),
        z: game.lure.z - game.lure.vz * 0.05 * ti,
        life: 0.38 - ti * 0.06, maxLife: 0.38, tint: lureBurstTint
      });
    }
    const pMult = isSubtle ? 0.5 : 1.0;
    if ((lr.id === 'jigger' || lr.id === 'bronze_bell') && game.lure.y <= -0.82 && (dir === 'UP' || dir === 'DOWN')) {
      if (lr.id === 'bronze_bell') {
        game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.92, decay: 0.65, scale: 1.15, alpha: 0.88, tint: [0.95, 0.76, 0.34] });
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.95, 0.78, 0.38], 1.8, 'drop');
      } else {
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.92, 0.76, 0.44], 1.6, 'drop');
      }
    } else if (lr.id === 'popper' && dir !== 'DOWN') {
      spawnSplashBurst(game.lure.x, 0.05, game.lure.z, Math.max(3, Math.round(9 * pMult)), [0.80, 0.98, 1.0], 2.2, 'drop');
    } else if (lr.id === 'bright_rapids') {
      spawnWaterSign(game.lure.x, game.lure.z, 'prism', { tint: [0.55, 0.96, 1.0], sz: 0.34, life: 0.65, alpha: 0.9 });
      spawnSplashBurst(game.lure.x, 0.05, game.lure.z, Math.max(2, Math.round(6 * pMult)), [0.48, 0.96, 1.0], 2.0, 'star');
    } else if (lr.id === 'silk_veil') {
      spawnSplashBurst(game.lure.x, Math.max(0.05, game.lure.y + 0.10), game.lure.z, Math.max(2, Math.round(4 * pMult)), [0.92, 0.88, 1.0], 1.2, 'star');
    } else if (lr.id === 'rune' || game.tech.level >= 2) {
      spawnSplashBurst(game.lure.x, Math.max(0.05, game.lure.y + 0.12), game.lure.z, Math.max(2, Math.round(6 * pMult)), lureBurstTint, 1.6, 'star');
    } else {
      spawnSplashBurst(game.lure.x, 0.04, game.lure.z, Math.max(2, Math.round(5 * pMult)), techTint, 1.8, 'drop');
    }
  }

  function registerTechInput(dir) {
    if (!['LEFT', 'RIGHT', 'UP', 'DOWN'].includes(dir)) return;
    const nowS = performance.now() * 0.001;
    const hasPrev = game.tech.lastInputAt > 0;
    const elapsed = hasPrev ? (nowS - game.tech.lastInputAt) : 99;
    if (hasPrev && elapsed < TECH_INPUT_COOLDOWN) return;

    const prevLv = game.tech.level;
    const lr = game.equippedLure;
    const tf = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;

    if (tf && Array.isArray(tf.sp.techOrder)) {
      const seq = tf.sp.techOrder;
      if (game.targetSeqIdx >= seq.length) return;
      const reqStyle = seq[game.targetSeqIdx] || seq[0];
      const reqPill = TECH_PILLS.find(p => p.key === reqStyle) || TECH_PILLS[0];
      const stepRes = advanceStepBuffer(game.tech.stepBuf, dir, reqStyle);

      game.tech.lastInputAt = nowS;
      game.tech.elapsed = 0;
      game.tech.lastDir = dir;
      game.tech.graceTimer = 4.8;

      if (!stepRes.ok) {
        game.tech.stepBuf = [];
        game.tech.hadMistake = true;
        game.tech.mistakeCount = (game.tech.mistakeCount || 0) + 1;
        tf.perfectSeq = false;
        if (game.tech.mistakeCount > (game.tech.maxMistakes ?? 0)) {
          triggerFishEscape(tf, 'MISTAKE');
          return;
        }
        game.tech.stepTimerMax = getTechStepTimeout();
        game.tech.stepTimer = game.tech.stepTimerMax;
        game.tech.sincState = 'warn';
        game.tech.sincStateTimer = 0.45;
        game.tech.sincKeyLabel = 'ERRO';
        game.tech.feedback = `⚠️ Esperava [${stepRes.expectedKey}] em ${reqPill.name}!`;
        game.tech.feedbackKind = 'warn';
        game.tech.feedbackTimer = 1.15;
        Audio.playTechBeat(prevLv, 'REPEAT');
      } else if (!stepRes.done) {
        game.tech.stepBuf = stepRes.nextBuf;
        game.tech.stepTimerMax = getTechStepTimeout();
        game.tech.stepTimer = game.tech.stepTimerMax;
        game.tech.sincState = 'active';
        game.tech.sincStateTimer = 0;
        game.tech.sincKeyLabel = '';
        tf.interest = Math.min(0.95, Math.max(tf.interest || 0, 0.16) + 0.07);
        tf.wasChasing = true;
        tf.techOk = true;
        game.tech.feedback = `✨ [${DIR_TO_KEY[dir]}] ok!`;
        game.tech.feedbackKind = 'good';
        game.tech.feedbackTimer = 1.0;
        Audio.playTechBeat(Math.max(1, game.tech.level), 'GOOD');
      } else {
        game.tech.stepBuf = [];
        game.tech.stepTimer = 0;
        const isSynergy = hasLureTechSynergy(reqStyle);
        game.tech.lastSynergyCrit = isSynergy;
        if (isSynergy) {
          game.tech.synergyCount = (game.tech.synergyCount || 0) + 1;
          game.techCombo.synergyTimer = 3.2;
        }
        game.tech.lastDoneStyle = reqStyle;
        game.tech.sincState = 'done';
        game.tech.sincStateTimer = 0.42;
        game.tech.sincKeyLabel = reqPill.name.toUpperCase();
        game.targetSeqIdx = Math.min(seq.length, game.targetSeqIdx + 1);
        const prog = game.targetSeqIdx / seq.length;
        tf.interest = Math.min(1.0, Math.max(tf.interest || 0, 0.16 + prog * 0.84) + (isSynergy ? 0.18 : 0));
        tf.wasChasing = true;
        tf.techOk = true;
        const dxT = game.lure.x - tf.x, dzT = game.lure.z - tf.z, dT = Math.hypot(dxT, dzT) || 1;
        if (dT > 0.36) {
          const pullFrac = isSynergy ? 0.50 : 0.35;
          const pullCap = isSynergy ? 0.36 : 0.24;
          tf.x += (dxT / dT) * Math.min(pullCap, dT * pullFrac);
          tf.z += (dzT / dT) * Math.min(pullCap, dT * pullFrac);
        }
        game.tech.lastScoredStyle = reqStyle;
        game.tech.sameStyleCount = 1;
        game.tech.streak = (game.tech.streak || 0) + 1;
        const reqLv = tf.sp.reqTechLv || seq.length;
        const newLv = Math.min(4, Math.max(game.tech.level, Math.max(1, Math.round(prog * reqLv))));
        game.tech.level = newLv;
        game.tech.score = Math.max(game.tech.score, newLv + 0.05);
        game.tech.style = reqStyle;
        game.techCombo.activeTech = reqStyle;
        game.techCombo.activeTimer = 2.8;
        game.techCombo.seq = [];

        triggerTechSpecialFx(reqStyle, prog, isSynergy);

        if (game.targetSeqIdx >= seq.length) {
          tf.interest = 1.0;
          tf.perfectSeq = !game.tech.hadMistake;
          game.tech.perfectSeqBonus = tf.perfectSeq;
          game.tech.feedback = tf.perfectSeq ? '🌟 SEQUÊNCIA PERFEITA!' : '🔥 ORDEM COMPLETA!';
          game.tech.feedbackKind = 'perfect';
          game.tech.feedbackTimer = 1.25;
          if (game.tech.level > prevLv) {
            Audio.playTechLevelUp(game.tech.level);
            game.techWave = 1.0;
          }
          hookAndStartFight(tf);
          return;
        }
        const nextStepT = getTechStepTimeout();
        game.tech.stepTimerMax = nextStepT;
        game.tech.stepTimer = nextStepT;
        game.tech.feedback = isSynergy ? `⚡ ${reqPill.name} CRÍTICO!` : `✨ ${reqPill.name} executada!`;
        game.tech.feedbackKind = 'perfect';
        game.tech.feedbackTimer = 1.25;
      }
    } else {
      // Unfocused dynamic queue mode: follow top technique in unfocusedQueue
      const queue = getActiveTechQueue();
      const reqStyle = queue[0] || 'TWITCHING';
      const reqPill = TECH_PILLS.find(p => p.key === reqStyle) || TECH_PILLS[0];
      const stepRes = advanceStepBuffer(game.tech.stepBuf, dir, reqStyle);

      game.tech.lastInputAt = nowS;
      game.tech.elapsed = 0;
      game.tech.lastDir = dir;
      game.tech.graceTimer = 4.8;

      if (!stepRes.ok) {
        game.tech.stepBuf = [];
        game.tech.stepTimer = 0;
        game.tech.hadMistake = true;
        game.tech.sincState = 'warn';
        game.tech.sincStateTimer = 0.55;
        game.tech.sincKeyLabel = 'ERRO';
        game.tech.feedback = `⚠️ Esperava [${stepRes.expectedKey}] em ${reqPill.name}!`;
        game.tech.feedbackKind = 'warn';
        game.tech.feedbackTimer = 1.1;
        Audio.playTechBeat(prevLv, 'REPEAT');
        showBanner(`⚠️ ${reqPill.name} (${reqPill.label}): pressione [${stepRes.expectedKey}]!`, 1.0);
      } else if (!stepRes.done) {
        game.tech.stepBuf = stepRes.nextBuf;
        game.tech.stepTimerMax = getTechStepTimeout();
        game.tech.stepTimer = game.tech.stepTimerMax;
        game.tech.sincState = 'active';
        game.tech.sincStateTimer = 0;
        game.tech.sincKeyLabel = '';
        game.tech.feedback = `🎯 [${DIR_TO_KEY[dir]}] ok — continue!`;
        game.tech.feedbackKind = 'good';
        game.tech.feedbackTimer = 1.05;
        Audio.playTechBeat(game.tech.level, 'GOOD');
      } else {
        game.tech.stepBuf = [];
        game.tech.stepTimer = 0;
        const isSynergy = hasLureTechSynergy(reqStyle);
        game.tech.lastSynergyCrit = isSynergy;
        if (isSynergy) {
          game.tech.synergyCount = (game.tech.synergyCount || 0) + 1;
          game.techCombo.synergyTimer = 3.2;
        }
        game.tech.lastDoneStyle = reqStyle;
        game.tech.sincState = 'done';
        game.tech.sincStateTimer = 0.42;
        game.tech.sincKeyLabel = reqPill.name.toUpperCase();
        if (Array.isArray(game.tech.unfocusedQueue) && game.tech.unfocusedQueue.length > 1) {
          game.tech.unfocusedQueue.push(game.tech.unfocusedQueue.shift());
        }
        game.tech.lastScoredStyle = reqStyle;
        game.tech.sameStyleCount = 1;
        game.tech.streak = (game.tech.streak || 0) + 1;
        const lureBonus = lr.bonusStyles.includes(reqStyle) ? lr.techBonus : (lr.id === 'rune' ? 0.10 : 0);
        const synBonus = isSynergy ? 0.25 : 0;
        const gain = prevLv === 0 ? 1.04 : Math.max(1.02, 0.78 + lureBonus + Math.min(0.26, game.tech.streak * 0.08));
        game.tech.score = Math.min(4.65, Math.floor(game.tech.score) + gain + synBonus);
        game.tech.level = Math.min(4, Math.floor(game.tech.score));
        game.tech.style = reqStyle;
        game.techCombo.activeTech = reqStyle;
        game.techCombo.activeTimer = 2.8;
        game.techCombo.seq = [];
        triggerTechSpecialFx(reqStyle, game.tech.level / 4, isSynergy);
        game.tech.feedback = isSynergy ? `⚡ ${reqPill.name} CRÍTICO!` : `✨ ${reqPill.name} executada!`;
        game.tech.feedbackKind = 'perfect';
        game.tech.feedbackTimer = 1.25;
      }
    }

    if (game.tech.level > prevLv) {
      Audio.playTechLevelUp(game.tech.level);
      game.techWave = 1.0;
      const ringTint = game.tech.level >= 4 ? [1.0, 0.88, 0.30] : [0.28, 0.98, 0.94];
      game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: ringTint });
      spawnSplashBurst(game.lure.x, 0.06, game.lure.z, game.tech.level >= 4 ? 12 : 7, ringTint, 2.1);
      if (game.tech.level === 3) {
        flashVignette('#22d3ee', 0.22);
        showBanner('⚡ TECH 3! Peixes raros atraídos!', 1.15);
      } else if (game.tech.level === 4) {
        flashVignette('#facc15', 0.28);
        showBanner('✨ TECH 4 MAX! Atração Máxima!', 1.35);
      }
    }
    updateTechHUD();
  }

  function triggerTech(dir) {
    if (!game.rodEquipped || game.state !== 'FISHING') return;
    if (!['LEFT', 'RIGHT', 'UP', 'DOWN'].includes(dir)) return;
    const nowS = performance.now() * 0.001;
    if (!game.strikeActive) {
      const prevPre = game.tech.lastPreTwitchAt || 0;
      if (prevPre > 0 && (nowS - prevPre) < TECH_INPUT_COOLDOWN) return;
      game.tech.lastPreTwitchAt = nowS;
      game.player.techPose = dir;
      game.player.techPoseTimer = 0.28;
      applyTechLureImpulse(dir, 0.45);
      game.attractPulseTimer = Math.max(game.attractPulseTimer || 0, 1.4);
      checkPrematureStalkSpook(1.42);
      return;
    }
    const hasPrev = game.tech.lastInputAt > 0;
    if (hasPrev && (nowS - game.tech.lastInputAt) < TECH_INPUT_COOLDOWN) return;
    game.player.techPose = dir;
    game.player.techPoseTimer = 0.28;
    applyTechLureImpulse(dir, 1.0);
    registerTechInput(dir);
  }

  function setKnob(dx, dy) {
    const m = 24, l = Math.hypot(dx, dy), s = l > m ? m / l : 1;
    rodKnob.style.transform = `translate(${dx * s}px, ${dy * s}px)`;
    game.rodTilt = Math.max(-1, Math.min(1, dx / m));
    game.padY = Math.max(-1, Math.min(1, dy / m));
  }

  rodPad.addEventListener('pointerdown', e => {
    initGameAudio(); e.stopPropagation(); padActive = true; rodPad.setPointerCapture(e.pointerId);
    const r = rodPad.getBoundingClientRect();
    padStart = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    lastSwipe = null;
    if (game.state === 'FIGHTING' || !game.rodEquipped) setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
  });
  rodPad.addEventListener('pointermove', e => {
    if (!padActive) return;
    const dx = e.clientX - padStart.x, dy = e.clientY - padStart.y;
    if (game.state === 'FIGHTING' || !game.rodEquipped) setKnob(e.clientX - padStart.cx, e.clientY - padStart.cy);
    else setKnob(dx, dy);
    if (game.rodEquipped && game.state === 'FISHING' && !lastSwipe && Math.hypot(dx, dy) > 18) {
      lastSwipe = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'UP' : 'DOWN') : (dx < 0 ? 'LEFT' : 'RIGHT');
      triggerTech(lastSwipe);
    } else if (game.rodEquipped && game.state === 'FIGHTING' && !lastSwipe && dy < -18 && Math.abs(dy) > Math.abs(dx)) {
      lastSwipe = 'UP';
      tryJumpCrit();
    }
  });
  const endPad = () => { if (!padActive) return; padActive = false; setKnob(0, 0); };
  rodPad.addEventListener('pointerup', endPad);
  rodPad.addEventListener('pointercancel', endPad);

  const keys = {};
  window.addEventListener('keydown', e => {
    if (game.titleScreen) {
      if (['ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight','MetaLeft','MetaRight','F5','F11','F12'].includes(e.code)) return;
      e.preventDefault();
      keys[e.code] = true;
      startGameFromTitle();
      return;
    }
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    if (keys[e.code]) return; keys[e.code] = true;
    const modalOpen = isModalOpen();
    if (modalOpen) {
      if (e.code === 'Escape') { Audio.playUiBlip(540); closeModal(); }
      return;
    }
    if (game.biomeTravel.active) return;
    if (game.state === 'SHOWCASE') {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        if ((game.showcase.elapsed || 0) > 0.55) exitShowcase();
      }
      return;
    }
    if (e.code === 'KeyQ') { toggleRodMode(); return; }
    if (e.code === 'KeyG') { initGameAudio(); openExpeditionMap(); return; }
    if (e.code === 'KeyV') { initGameAudio(); toggleFirstPerson(); return; }
    if (e.code === 'KeyR') { initGameAudio(); quickRecast(); return; }
    if (e.code === 'KeyB') {
      initGameAudio();
      if (game.state === 'IDLE') openBestiaryModal();
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Bestiário!', 1.2); }
      return;
    }
    if (e.code === 'KeyM') {
      initGameAudio();
      if (game.state === 'IDLE') openStatusModal();
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Menu!', 1.2); }
      return;
    }
    if (e.code === 'KeyL') { initGameAudio(); cycleOwnedLure(); return; }
    if (/^Digit[1-7]$/.test(e.code)) {
      initGameAudio();
      equipLureByIndex(parseInt(e.code.slice(5), 10) - 1);
      return;
    }
    if (e.code === 'KeyE') {
      initGameAudio();
      const near = getActiveInteract();
      if (near) triggerInteraction(near);
      return;
    }
    if (e.code === 'Space') pressAction();
    if (game.rodEquipped && game.state === 'FIGHTING' && (e.code === 'KeyW' || e.code === 'ArrowUp')) {
      tryJumpCrit();
    }
    if (game.rodEquipped && game.state === 'FISHING') {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') triggerTech('UP');
      if (e.code === 'KeyS' || e.code === 'ArrowDown') triggerTech('DOWN');
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') triggerTech('LEFT');
      if (e.code === 'KeyD' || e.code === 'ArrowRight') triggerTech('RIGHT');
    }
  });
  window.addEventListener('keyup', e => {
    keys[e.code] = false;
    if (e.code === 'Space') releaseAction();
  });
  window.addEventListener('blur', () => {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    game.reeling = false;
  });

  let dragging = false, waterHold = false, lx = 0, ly = 0, downPos = { x: 0, y: 0, moved: false };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    initGameAudio(); canvas.setPointerCapture(e.pointerId);
    game.camRestoreTimer = 0;
    downPos = { x: e.clientX, y: e.clientY, moved: false };
    if (!isModalOpen() && !game.biomeTravel.active && !fpMode && e.button === 0 && game.rodEquipped && game.state === 'IDLE' && canFishHere()) {
      const hit = raycastWater(e.clientX, e.clientY);
      if (hit) { game.aim.x = hit.x; game.aim.z = hit.z; waterHold = true; lx = e.clientX; ly = e.clientY; pressAction(); return; }
    }
    dragging = true; lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointermove', e => {
    if (waterHold) {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
        if (game.state === 'CHARGING') {
          game.state = 'IDLE';
          Audio.updateCastChargeAudio(false, 0, 'YELLOW');
          updateHUD();
        }
        waterHold = false;
        dragging = true;
        downPos.moved = true;
        lx = e.clientX; ly = e.clientY;
      }
      return;
    }
    if (!dragging) {
      if (!fpMode && game.rodEquipped && game.state === 'IDLE') {
        const hover = raycastWater(e.clientX, e.clientY);
        if (hover) { game.aim.x = hover.x; game.aim.z = hover.z; updateAimReqPower(); updateAimZoneHUD(); }
      }
      return;
    }
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) downPos.moved = true;
    if (game.state === 'SHOWCASE') { lx = e.clientX; ly = e.clientY; return; }
    if (fpMode) {
      fpYaw -= (e.clientX - lx) * 0.0065;
      fpPitch = Math.max(-1.02, Math.min(0.68, fpPitch - (e.clientY - ly) * 0.0055));
    } else {
      camYaw -= (e.clientX - lx) * 0.008;
      camPitch = Math.max(0.14, Math.min(1.0, camPitch + (e.clientY - ly) * 0.006));
    }
    lx = e.clientX; ly = e.clientY;
  });
  const endCanvasPointer = e => {
    const wasClick = dragging && !downPos.moved && e.button === 0;
    dragging = false;
    if (waterHold) { waterHold = false; releaseAction(); return; }
    if (!wasClick || isModalOpen() || game.biomeTravel.active) return;
    if (game.state === 'BITE') { pressAction(); return; }
    if (game.state === 'FIGHTING') { tryJumpCrit(); return; }
    if (game.state === 'SHOWCASE') { if ((game.showcase.elapsed || 0) > 0.55) exitShowcase(); return; }
    if (game.state === 'IDLE') {
      const hit = raycastExploration(e.clientX, e.clientY);
      if (hit) {
        if (game.rodEquipped) toggleRodMode();
        if (isSanctuary()) {
          const dDock = Math.hypot(game.boat.x - SANCTUARY_DOCK_POS.x, game.boat.z - SANCTUARY_DOCK_POS.z);
          const dRet = Math.hypot(game.boat.x - SANCTUARY_RETURN_PASSAGE.x, game.boat.z - SANCTUARY_RETURN_PASSAGE.z);
          const dBellTower = Math.hypot(game.boat.x - BELL_TOWER_POS.x, game.boat.z - BELL_TOWER_POS.z);
          const dBellChime = Math.hypot(game.boat.x - BELL_CHIME_POS.x, game.boat.z - BELL_CHIME_POS.z);
          const dStele = Math.hypot(game.boat.x - RUIN_CLUE_POS.x, game.boat.z - RUIN_CLUE_POS.z);
          const sancRel = PAST_FRAGMENTS.find(f => f.id === 'frag_boiler');
          const dRelS = (sancRel && !isFragmentFound(sancRel.id) && isFragmentClueUnlocked(sancRel)) ? Math.hypot(game.boat.x - sancRel.spot.x, game.boat.z - sancRel.spot.z) : 999;
          if (hit.hitType === 'expedition_dock' && dDock <= 4.35) {
            triggerInteraction('expedition_dock');
          } else if (hit.hitType === 'sanctuary_return_passage' && dRet <= 3.8) {
            triggerInteraction('sanctuary_return_passage');
          } else if (hit.hitType === 'bell_chime' && (dBellTower <= 6.4 || dBellChime <= 3.6)) {
            triggerInteraction('bell_chime');
          } else if (hit.hitType === 'ruin_stele' && dStele <= 5.4) {
            triggerInteraction('ruin_stele');
          } else if (hit.hitType === 'relic_sanctuary' && dRelS <= 4.6) {
            triggerInteraction('relic_sanctuary');
          } else {
            const clB = clampBoatPos(hit.x, hit.z);
            game.boat.moveTarget = { x: clB.x, z: clB.z };
            game.boat.pendingInteract = (hit.hitType === 'expedition_dock' || hit.hitType === 'sanctuary_return_passage' || hit.hitType === 'bell_chime' || hit.hitType === 'ruin_stele' || hit.hitType === 'relic_sanctuary') ? hit.hitType : null;
            game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
          return;
        }
        if (game.canyonBoatMode) {
          const dPierDock = Math.hypot(game.boat.x - BOAT_POS.x, game.boat.z - BOAT_POS.z);
          const dSouthPass = Math.hypot(game.boat.x - CANYON_SOUTH_PASSAGE.x, game.boat.z - CANYON_SOUTH_PASSAGE.z);
          if (hit.hitType === 'canyon_dock' && dPierDock <= 2.55) {
            triggerInteraction('canyon_dock');
          } else if (hit.hitType === 'canyon_south_passage' && dSouthPass <= 3.8) {
            triggerInteraction('canyon_south_passage');
          } else {
            const clB = clampBoatPos(hit.x, hit.z);
            game.boat.moveTarget = { x: clB.x, z: clB.z };
            game.boat.pendingInteract = (hit.hitType === 'canyon_dock' || hit.hitType === 'canyon_south_passage') ? hit.hitType : null;
            game.walkRing = { x: clB.x, y: 0.10, z: clB.z, timer: 0.65 };
            Audio.playUiBlip(540);
          }
          return;
        }
        const canyonRel = PAST_FRAGMENTS.find(f => f.id === 'frag_turb_l');
        const dRelC = (canyonRel && !isFragmentFound(canyonRel.id) && isFragmentClueUnlocked(canyonRel)) ? Math.hypot(game.player.x - canyonRel.spot.x, game.player.z - canyonRel.spot.z) : 999;
        if (hit.hitType === 'robot' && Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z) < 2.9) {
          triggerInteraction('robot');
        } else if (hit.hitType === 'shipyard' && Math.hypot(game.player.x - SHIPYARD_POS.x, game.player.z - SHIPYARD_POS.z) < 2.75) {
          triggerInteraction('shipyard');
        } else if (hit.hitType === 'relic_canyon' && dRelC < 2.35) {
          triggerInteraction('relic_canyon');
        } else if (hit.hitType === 'cartographer' && isCartographerPresent() && Math.hypot(game.player.x - CARTOGRAPHER_POS.x, game.player.z - CARTOGRAPHER_POS.z) < 2.55) {
          triggerInteraction('cartographer');
        } else if (hit.hitType === 'campfire' && Math.hypot(game.player.x - CAMPFIRE_POS.x, game.player.z - CAMPFIRE_POS.z) < 2.6) {
          triggerInteraction('campfire');
        } else if (hit.hitType === 'trophy' && Math.hypot(game.player.x - TROPHY_POS.x, game.player.z - TROPHY_POS.z) < 2.3) {
          triggerInteraction('trophy');
        } else if (hit.hitType === 'boat' && Math.hypot(game.player.x - BOAT_POS.x, game.player.z - BOAT_POS.z) < 2.15) {
          triggerInteraction('boat');
        } else {
          const cl = clampPlayerPos(hit.x, hit.z);
          game.player.moveTarget = { x: cl.x, z: cl.z };
          game.player.pendingInteract = hit.hitType === 'walk' ? null : hit.hitType;
          game.walkRing = { x: cl.x, y: getTerrainY(cl.x, cl.z) + 0.04, z: cl.z, timer: 0.65 };
          Audio.playUiBlip(540);
        }
        return;
      }
      if (!game.rodEquipped && !isSailingBoat() && game.player.x <= 4.15) {
        const wHit = raycastWater(e.clientX, e.clientY);
        if (wHit) {
          game.aim.x = wHit.x; game.aim.z = wHit.z;
          toggleRodMode();
          updateAimReqPower(); updateAimZoneHUD();
        }
      }
    }
  };
  canvas.addEventListener('pointerup', endCanvasPointer);
  canvas.addEventListener('pointercancel', endCanvasPointer);

  function quickRecast() {
    if (!game.rodEquipped || (game.state !== 'FISHING' && game.state !== 'FAKE_BITE')) return;
    spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 5);
    game.state = 'IDLE';
    game.reeling = false;
    game.perfectCast = false;
    game.inHotspot = false;
    game.inEchoId = null;
    game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
    resetTechState();
    game.fishes.forEach(f => { f.interest = 0; f.wasChasing = false; f.disinterestTimer = 0; });
    Audio.playUiBlip(580);
    showBanner('↩️ Linha recolhida! Pronto para relançar.', 1.0);
    updateHUD();
  }

  toggleBtn.addEventListener('click', toggleRodMode);
  hudToggleBtn.addEventListener('click', e => { e.stopPropagation(); toggleRodMode(); });
  if (expeditionMapBtn) {
    expeditionMapBtn.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      openExpeditionMap();
    });
  }
  document.getElementById('btnQuickRecast').addEventListener('click', e => {
    e.stopPropagation(); initGameAudio(); quickRecast();
  });
  const btnShowcaseContinueEl = document.getElementById('btnShowcaseContinue');
  if (btnShowcaseContinueEl) {
    btnShowcaseContinueEl.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      if (game.state === 'SHOWCASE') exitShowcase();
    });
  }
  document.getElementById('btnStatusMenu').addEventListener('click', e => {
    e.stopPropagation(); initGameAudio();
    if (game.state === 'IDLE') openStatusModal();
    else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para abrir o Menu!', 1.2); }
  });
  const rankBadgeEl = document.getElementById('rankBadge');
  if (rankBadgeEl) {
    rankBadgeEl.addEventListener('click', e => {
      e.stopPropagation(); initGameAudio();
      if (game.state === 'IDLE') openStatusModal('status');
      else { Audio.playErrorBeep(); showBanner('⚠️ Termine a ação atual para ver a Patente!', 1.2); }
    });
  }
  interactPrompt.addEventListener('click', e => {
    e.stopPropagation(); initGameAudio();
    const near = getActiveInteract();
    if (near) triggerInteraction(near);
  });

  document.getElementById('btnAudio').addEventListener('click', () => {
    initGameAudio();
    const on = Audio.toggleAudio();
    if (on) Audio.playUiBlip();
    document.getElementById('btnAudio').innerText = on ? '🔊 Som: ON' : '🔇 Som: OFF';
  });
  document.getElementById('btnPs1').addEventListener('click', () => {
    initGameAudio(); Audio.playUiBlip();
    const order = ['HD_RETRO', 'PS1_CLASSIC', 'CLEAN_HD'];
    const idx = order.indexOf(game.gfxMode);
    applyGfxMode(order[(idx + 1) % order.length]);
  });
  document.getElementById('btnCamPreset').addEventListener('click', () => {
    initGameAudio(); Audio.playUiBlip();
    applyCamPreset((camPreset + 1) % 4);
    updateHUD();
  });

  function drawMesh(m, tImg, mat, alpha = 1, alphaTest = 0, wave = 0, uvOff = [0, 0], tint = [1, 1, 1], waterMode = 0) {
    gl.uniformMatrix4fv(loc.uModel, false, mat);
    gl.uniform1f(loc.uAlpha, alpha); gl.uniform1f(loc.uAlphaTest, alphaTest);
    gl.uniform1f(loc.uWaveAmp, wave); gl.uniform2f(loc.uUvOffset, uvOff[0], uvOff[1]);
    gl.uniform3f(loc.uTintColor, tint[0], tint[1], tint[2]);
    gl.uniform1f(loc.uWaterMode, waterMode);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tImg); gl.uniform1i(loc.uTex, 0);
    const bind = (b, l, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };
    bind(m.vboPos, loc.aPos, 3); bind(m.vboNorm, loc.aNormal, 3); bind(m.vboUv, loc.aUv, 2); bind(m.vboEm, loc.aEmissive, 1);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  function drawRodLine(hx, hy, hz, tx, ty, tz, bend = 0.25, taut = false, rodTint = [1, 1, 1], lineVib = 0, lineTint = [1, 1, 1], camEye = [0, 2, 5], tNow = 0) {
    const rodAsset = (tex.rods && tex.rods[game.equippedRod.id]) || null;
    const isRune = game.equippedRod.id === 'rune';
    const segs = 8;
    const verts = [];
    const uvs = [];
    const ems = [];

    const cx = (hx + tx) * 0.5, cy = Math.max(hy, ty) + bend, cz = (hz + tz) * 0.5;
    const evalRod = (u) => {
      const iu = 1 - u;
      return [iu*iu*hx + 2*iu*u*cx + u*u*tx, iu*iu*hy + 2*iu*u*cy + u*u*ty, iu*iu*hz + 2*iu*u*cz + u*u*tz];
    };
    const evalTan = (u) => {
      const dx = 2 * (1 - u) * (cx - hx) + 2 * u * (tx - cx);
      const dy = 2 * (1 - u) * (cy - hy) + 2 * u * (ty - cy);
      const dz = 2 * (1 - u) * (cz - hz) + 2 * u * (tz - cz);
      const l = Math.hypot(dx, dy, dz) || 1;
      return [dx / l, dy / l, dz / l];
    };
    const sideOf = (p, tan) => {
      const vx = camEye[0] - p[0], vy = camEye[1] - p[1], vz = camEye[2] - p[2];
      let sx = vy * tan[2] - vz * tan[1];
      let sy = vz * tan[0] - vx * tan[2];
      let sz = vx * tan[1] - vy * tan[0];
      const sl = Math.hypot(sx, sy, sz) || 1;
      return [sx / sl, sy / sl, sz / sl];
    };

    const baseW = fpMode ? 0.062 : 0.092;
    const tipW = fpMode ? 0.018 : 0.028;
    const emVal = isRune ? 1.0 : 0.0;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const p0 = evalRod(u0), p1 = evalRod(u1);
      const s0 = sideOf(p0, evalTan(u0)), s1 = sideOf(p1, evalTan(u1));
      const w0 = baseW * (1 - u0) + tipW * u0;
      const w1 = baseW * (1 - u1) + tipW * u1;

      const a = [p0[0] - s0[0] * w0, p0[1] - s0[1] * w0, p0[2] - s0[2] * w0];
      const b = [p0[0] + s0[0] * w0, p0[1] + s0[1] * w0, p0[2] + s0[2] * w0];
      const c = [p1[0] + s1[0] * w1, p1[1] + s1[1] * w1, p1[2] + s1[2] * w1];
      const d = [p1[0] - s1[0] * w1, p1[1] - s1[1] * w1, p1[2] - s1[2] * w1];

      verts.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], a[0],a[1],a[2], c[0],c[1],c[2], d[0],d[1],d[2]);
      uvs.push(u0, 1, u0, 0, u1, 0, u0, 1, u1, 0, u1, 1);
      for (let k = 0; k < 6; k++) ems.push(emVal);
    }

    const lx = game.lure.x, ly = game.lure.y, lz = game.lure.z, sag = taut ? 0.0 : -0.22;
    const lineSegs = 6;
    for (let i = 0; i < lineSegs; i++) {
      const u0 = i / lineSegs, u1 = (i + 1) / lineSegs;
      const s0 = Math.sin(u0 * Math.PI) * sag + (lineVib > 0 ? Math.sin(u0 * Math.PI) * (Math.random() - 0.5) * lineVib : 0);
      const s1 = Math.sin(u1 * Math.PI) * sag + (lineVib > 0 ? Math.sin(u1 * Math.PI) * (Math.random() - 0.5) * lineVib : 0);
      const v0 = lineVib > 0 ? (Math.random() - 0.5) * lineVib : 0;
      const v1 = lineVib > 0 ? (Math.random() - 0.5) * lineVib : 0;
      verts.push(tx+(lx-tx)*u0, ty+(ly-ty)*u0+s0, tz+(lz-tz)*u0+v0, tx+(lx-tx)*u1, ty+(ly-ty)*u1+s1, tz+(lz-tz)*u1+v1);
      uvs.push(0.5, 0.5, 0.5, 0.5);
      ems.push(0, 0);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboUv);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshes.dynLine.vboEm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ems), gl.DYNAMIC_DRAW);

    gl.uniformMatrix4fv(loc.uModel, false, M.id());
    gl.uniform1f(loc.uAlpha, 1);
    gl.uniform1f(loc.uAlphaTest, rodAsset ? 1 : 0);
    gl.uniform1f(loc.uWaveAmp, 0);
    gl.uniform2f(loc.uUvOffset, 0, 0);
    gl.uniform1f(loc.uWaterMode, 0);
    if (rodAsset) gl.uniform3f(loc.uTintColor, 1, 1, 1);
    else gl.uniform3f(loc.uTintColor, rodTint[0], rodTint[1], rodTint[2]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rodAsset ? rodAsset.shaft : tex.lantern);
    const bind = (b, l, s) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0); };
    bind(meshes.dynLine.vboPos, loc.aPos, 3); bind(meshes.dynLine.vboNorm, loc.aNormal, 3);
    bind(meshes.dynLine.vboUv, loc.aUv, 2); bind(meshes.dynLine.vboEm, loc.aEmissive, 1);
    gl.drawArrays(gl.TRIANGLES, 0, segs * 6);

    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE') {
      gl.uniform1f(loc.uAlphaTest, 0);
      gl.bindTexture(gl.TEXTURE_2D, tex.lantern);
      gl.uniform3f(loc.uTintColor, lineTint[0], lineTint[1], lineTint[2]);
      gl.drawArrays(gl.LINES, segs * 6, lineSegs * 2);
    }

    // 2D-in-3D hilt & spinning reel billboard quad
    if (rodAsset && meshes.rodReelQuad) {
      const reelSpinning = game.reeling || game.state === 'CASTING' || (game.state === 'FIGHTING' && game.fight.fishDir !== 0);
      const reelTex = (reelSpinning && Math.floor(tNow * 14) % 2 === 1) ? rodAsset.reel1 : rodAsset.reel0;
      const hiltP = evalRod(0.14);
      const rYaw = Math.atan2(camEye[0] - hiltP[0], camEye[2] - hiltP[2]);
      const rSc = fpMode ? 0.56 : 0.72;
      const rMat = M.mul(M.tr(hiltP[0], hiltP[1], hiltP[2]), M.mul(M.ry(rYaw), M.sc(rSc, rSc, 1)));
      drawMesh(meshes.rodReelQuad, reelTex, rMat, 1, 1, 0, [0, 0], [1, 1, 1]);
    }
  }

  function resolveHeroViewDir(dirX, dirZ, billA) {
    const dl = Math.hypot(dirX || 0, dirZ || 0);
    const ux = dl > 1e-4 ? (dirX / dl) : -1;
    const uz = dl > 1e-4 ? (dirZ / dl) : 0;
    const toCamX = Math.sin(billA), toCamZ = Math.cos(billA);
    const scrRightX = Math.cos(billA), scrRightZ = -Math.sin(billA);
    const dotCam = ux * toCamX + uz * toCamZ;
    const dotRight = ux * scrRightX + uz * scrRightZ;
    if (Math.abs(dotCam) >= Math.abs(dotRight)) {
      return { viewDir: dotCam >= 0 ? 'FRONT' : 'BACK', scaleX: 1 };
    }
    return { viewDir: 'SIDE', scaleX: dotRight > 0 ? -1 : 1 };
  }

  function updatePlayerMovement(dt) {
    const pl = game.player;
    const modalOpen = isModalOpen();
    game.passageCooldown = Math.max(0, (game.passageCooldown || 0) - dt);
    pl.rodDrawTimer = Math.max(0, (pl.rodDrawTimer || 0) - dt);
    pl.missReactTimer = Math.max(0, (pl.missReactTimer || 0) - dt);
    pl.techPoseTimer = Math.max(0, (pl.techPoseTimer || 0) - dt);
    if (pl.techPoseTimer <= 0) pl.techPose = null;
    pl.jumpCritPoseTimer = Math.max(0, (pl.jumpCritPoseTimer || 0) - dt);
    pl.castElapsed = game.state === 'CASTING' ? ((pl.castElapsed || 0) + dt) : 0;
    const targetBLean = game.state === 'FIGHTING' ? (game.rodTilt || 0) : 0;
    pl.battleLean = (pl.battleLean || 0) + (targetBLean - (pl.battleLean || 0)) * Math.min(1, dt * 13.0);
    let inX = 0, inZ = 0;
    if (!modalOpen && !game.biomeTravel.active) {
      if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
      if (padActive) { inX += game.rodTilt; inZ += game.padY; }
    }

    if (isSailingBoat()) {
      const boat = game.boat;
      if (game.rodEquipped || game.state !== 'IDLE' || modalOpen || game.biomeTravel.active) {
        const kd = Math.exp(-6.5 * dt);
        boat.vx *= kd; boat.vz *= kd;
        if (Math.hypot(boat.vx, boat.vz) < 0.04) { boat.vx = 0; boat.vz = 0; }
        boat.speed = Math.hypot(boat.vx, boat.vz);
        pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;
        pl.x = boat.x; pl.y = 0.24; pl.z = boat.z;
        return;
      }

      const yawRef = fpMode ? fpYaw : camYaw;
      const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
      const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
      const MAX_BOAT_SPD = 4.6;
      let wantX = 0, wantZ = 0, wantMag = 0;

      const inMag = Math.hypot(inX, inZ);
      if (inMag > 0.12) {
        boat.moveTarget = null;
        boat.pendingInteract = null;
        const dx = rX * inX - fX * inZ, dz = rZ * inX - fZ * inZ;
        const dl = Math.hypot(dx, dz) || 1;
        wantX = dx / dl; wantZ = dz / dl;
        wantMag = Math.min(1, inMag);
      } else if (boat.moveTarget) {
        const tgt = boat.moveTarget;
        const dx = tgt.x - boat.x, dz = tgt.z - boat.z;
        const dFinal = Math.hypot(dx, dz);
        if (dFinal < 0.45) {
          boat.moveTarget = null;
          const pend = boat.pendingInteract;
          boat.pendingInteract = null;
          if (pend) triggerInteraction(pend);
        } else {
          wantX = dx / dFinal; wantZ = dz / dFinal;
          wantMag = Math.min(1, 0.35 + dFinal / 1.4);
        }
      }

      const prevNear = getActiveInteract();
      const tvx = wantX * wantMag * MAX_BOAT_SPD, tvz = wantZ * wantMag * MAX_BOAT_SPD;
      const accel = wantMag > 0 ? 4.8 : 3.4;
      const kv = 1 - Math.exp(-accel * dt);
      boat.vx += (tvx - boat.vx) * kv;
      boat.vz += (tvz - boat.vz) * kv;
      let spd = Math.hypot(boat.vx, boat.vz);
      if (wantMag === 0 && spd < 0.05) { boat.vx = 0; boat.vz = 0; spd = 0; }

      if (spd > 0.01) {
        const nx = boat.x + boat.vx * dt, nz = boat.z + boat.vz * dt;
        const cl = clampBoatPos(nx, nz);
        if (Math.abs(cl.x - nx) > 1e-4) boat.vx = 0;
        if (Math.abs(cl.z - nz) > 1e-4) boat.vz = 0;
        boat.x = cl.x; boat.z = cl.z;
        spd = Math.hypot(boat.vx, boat.vz);
        if (spd > 0.14) {
          const targetYaw = Math.atan2(-boat.vx, -boat.vz);
          boat.yaw = lerpAngle(boat.yaw, targetYaw, 1 - Math.exp(-5.5 * dt));
        }
        boat.oarPhase += spd * dt * 2.1;
        const oarIdx = Math.floor(boat.oarPhase / Math.PI);
        if (oarIdx !== boat.lastOarIdx) {
          boat.lastOarIdx = oarIdx;
          if (spd > 0.45) Audio.playBoatOarStroke();
        }
        boat.wakeTimer -= dt;
        if (spd > 0.4 && boat.wakeTimer <= 0) {
          boat.wakeTimer = 0.26;
          const sx = boat.x + Math.sin(boat.yaw) * 0.92;
          const sz = boat.z + Math.cos(boat.yaw) * 0.92;
          game.extraRings.push({ x: sx, z: sz, life: 0.72, decay: 1.05, tint: [0.76, 0.96, 1.0] });
        }
      }
      boat.speed = spd;
      pl.x = boat.x; pl.y = 0.24; pl.z = boat.z;
      pl.dirX = -Math.sin(boat.yaw); pl.dirZ = -Math.cos(boat.yaw);
      pl.vx = 0; pl.vz = 0; pl.speed = 0; pl.moving = false;

      if (game.passageCooldown <= 0 && !game.biomeTravel.active && !modalOpen) {
        if (!isSanctuary() && game.canyonBoatMode && game.woodBoatRepaired) {
          if (boat.z >= 8.15 && boat.x >= -7.4 && boat.x <= -0.9) {
            game.passageCooldown = 2.0;
            travelToBiome('sunken_bell', false);
            return;
          }
        } else if (isSanctuary()) {
          if (Math.hypot(boat.x - SANCTUARY_RETURN_PASSAGE.x, boat.z - SANCTUARY_RETURN_PASSAGE.z) <= 2.35) {
            game.passageCooldown = 2.0;
            travelToBiome('canyon', false);
            return;
          }
        }
      }

      const nowNear = getActiveInteract();
      if (nowNear !== prevNear) updateHUD();
      return;
    }

    // Rod equipped away from the water: trying to walk holsters the rod automatically (no soft-lock).
    if (game.rodEquipped && game.state === 'IDLE' && !modalOpen && !canFishHere() && Math.hypot(inX, inZ) > 0.12) {
      toggleRodMode();
    }
    if (game.rodEquipped || game.state !== 'IDLE' || modalOpen) {
      pl.vx = 0; pl.vz = 0; pl.speed = 0;
      pl.moving = false;
      return;
    }

    const yawRef = fpMode ? fpYaw : camYaw;
    const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
    const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
    const MAX_SPD = 3.35;
    let wantX = 0, wantZ = 0, wantMag = 0;

    const inMag = Math.hypot(inX, inZ);
    if (inMag > 0.12) {
      pl.moveTarget = null;
      pl.pendingInteract = null;
      let dx = rX * inX - fX * inZ, dz = rZ * inX - fZ * inZ;
      const dl = Math.hypot(dx, dz) || 1;
      wantX = dx / dl; wantZ = dz / dl;
      wantMag = Math.min(1, inMag); // keeps analog pad magnitude (slow walk on light drag)
    } else if (pl.moveTarget) {
      const tgt = pl.moveTarget;
      const dFinal = Math.hypot(tgt.x - pl.x, tgt.z - pl.z);
      if (dFinal < 0.16) {
        pl.moveTarget = null;
        const pend = pl.pendingInteract;
        pl.pendingInteract = null;
        if (pend) triggerInteraction(pend);
      } else {
        const st = getSteerTarget(tgt.x, tgt.z);
        const dx = st.x - pl.x, dz = st.z - pl.z;
        const d = Math.hypot(dx, dz) || 1;
        wantX = dx / d; wantZ = dz / d;
        wantMag = Math.min(1, 0.35 + dFinal / 0.9); // ease into the destination
        // Stuck detection: if no progress for a short while, give up gracefully.
        if (dFinal < (pl.bestTargetD ?? Infinity) - 0.03) { pl.bestTargetD = dFinal; pl.stuckTimer = 0; }
        else {
          pl.stuckTimer = (pl.stuckTimer || 0) + dt;
          if (pl.stuckTimer > 0.6) { pl.moveTarget = null; pl.pendingInteract = null; pl.stuckTimer = 0; }
        }
      }
    }
    if (!pl.moveTarget) { pl.bestTargetD = Infinity; }

    // Acceleration / deceleration for weighty but responsive movement.
    const tvx = wantX * wantMag * MAX_SPD, tvz = wantZ * wantMag * MAX_SPD;
    const accel = wantMag > 0 ? 18.0 : 14.0;
    const kv = 1 - Math.exp(-accel * dt);
    pl.vx = (pl.vx || 0) + (tvx - (pl.vx || 0)) * kv;
    pl.vz = (pl.vz || 0) + (tvz - (pl.vz || 0)) * kv;
    let spd = Math.hypot(pl.vx, pl.vz);
    if (wantMag === 0 && spd < 0.06) { pl.vx = 0; pl.vz = 0; spd = 0; }

    const prevNear = getActiveInteract();
    if (spd > 0.01) {
      const ox = pl.x, oz = pl.z;
      const cl = clampPlayerPos(pl.x + pl.vx * dt, pl.z + pl.vz * dt);
      pl.x = cl.x; pl.z = cl.z;
      pl.y = getTerrainY(cl.x, cl.z);
      // Effective speed after collisions (so sliding into walls doesn't animate a full sprint).
      const realSpd = Math.hypot(pl.x - ox, pl.z - oz) / Math.max(dt, 1e-4);
      pl.speed = realSpd;
      pl.moving = realSpd > 0.25;
      if (spd > 0.12) {
        pl.dirX = pl.vx / spd;
        pl.dirZ = pl.vz / spd;
      }

      // Facing flip with hysteresis based on screen-right component of velocity.
      const dotR = (pl.vx * rX + pl.vz * rZ) / Math.max(spd, 0.001);
      if (dotR > 0.22) pl.facing = -1;
      else if (dotR < -0.22) pl.facing = 1;
      pl.lean += ((pl.moving ? -dotR * Math.min(1, realSpd / MAX_SPD) * 0.10 : 0) - (pl.lean || 0)) * Math.min(1, dt * 10);

      if (pl.moving) {
        pl.walkPhase += dt * (5.5 + 5.5 * Math.min(1, realSpd / MAX_SPD));
        const stepIdx = Math.floor(pl.walkPhase / Math.PI);
        if (stepIdx !== pl.lastStepIdx) {
          pl.lastStepIdx = stepIdx;
          const onWood = pl.x < 4.08;
          Audio.playFootstep(onWood);
          if (!onWood) {
            spawnSplashBurst(pl.x, pl.y, pl.z, 4, [0.88, 0.62, 0.40], 0.95);
          }
        }
      }
    } else {
      pl.speed = 0;
      pl.moving = false;
      pl.lean = (pl.lean || 0) * Math.max(0, 1 - dt * 10);
    }

    const nowNear = getActiveInteract();
    if (nowNear !== prevNear) updateHUD();
  }

  function updateLegendarySystem(dt) {
    if (game.state === 'FIGHTING' || game.state === 'SHOWCASE' || isModalOpen()) return;
    const lf = game.fishes.find(f => f.isLegendary);
    if (lf) {
      lf.fadeAlpha = Math.min(1, (lf.fadeAlpha ?? 0.2) + dt * 0.8);
      if (game.state !== 'BITE' && game.state !== 'FAKE_BITE') {
        lf.stayTimer -= dt;
        game.legendary.rippleTimer -= dt;
        if (game.legendary.rippleTimer <= 0) {
          if (lf.sp.heavyWake) {
            game.legendary.rippleTimer = 2.3;
            game.extraRings.push({ x: lf.x, z: lf.z, life: 1.12, decay: 0.52, scale: 1.78, alpha: 0.88, tint: [0.22, 0.78, 0.88] });
            game.extraRings.push({ x: lf.x + 0.34, z: lf.z - 0.24, life: 1.18, decay: 0.50, scale: 1.92, alpha: 0.72, tint: [0.35, 0.92, 1.0] });
            for (let bi = 0; bi < 2; bi++) {
              game.particles.push({
                x: lf.x + (Math.random() - 0.5) * 0.65, y: lf.y + 0.15, z: lf.z + (Math.random() - 0.5) * 0.65,
                vx: 0, vy: 0.72 + Math.random() * 0.25, vz: 0,
                life: 1.9, maxLife: 1.9, bubble: true, drop: true, ph: Math.random() * 6,
                tint: [0.42, 0.92, 0.98], ringTint: [0.48, 0.94, 1.0]
              });
            }
          } else {
            game.legendary.rippleTimer = 4.2;
            game.extraRings.push({ x: lf.x, z: lf.z, life: 1.0, decay: 0.7, scale: 1.15, tint: [0.22, 0.78, 0.88] });
          }
        }
        if (lf.sp.id === 'soberano_sino_afogado') {
          lf.bellEchoTimer = (lf.bellEchoTimer ?? 6.5) - dt;
          if (lf.bellEchoTimer <= 0) {
            lf.bellEchoTimer = 10.5 + Math.random() * 3.0;
            Audio.playMuffledBellEcho(98.0, 2.9, 0.048);
            game.extraRings.push({ x: lf.x, z: lf.z, life: 1.25, decay: 0.48, scale: 1.95, alpha: 0.9, tint: [0.28, 0.86, 0.98] });
            game.extraRings.push({ x: lf.x - 0.25, z: lf.z + 0.2, life: 1.08, decay: 0.56, scale: 1.45, alpha: 0.8, tint: [0.92, 0.74, 0.34] });
          }
        }
        if (lf.stayTimer <= 0) {
          game.fishes = game.fishes.filter(f => f !== lf);
          const phNow = getTimePhase();
          game.legendary.cooldown = ((phNow === 'NIGHT' || phNow === 'DUSK') ? 15 : 21) + Math.random() * 14;
          game.extraRings.push({ x: lf.x, z: lf.z, life: 1.0, decay: 0.75, scale: lf.sp.heavyWake ? 1.55 : 1.0, tint: [0.22, 0.78, 0.88] });
          showBanner('🌫️ A sombra ancestral mergulhou nas profundezas...', 1.8);
        }
      }
      return;
    }

    const wSpd = game.weather.type === 'ETHER_RAIN' ? 2.0 : (game.weather.type === 'RAIN' ? 1.35 : 1.0);
    const bellBoost = (game.state === 'FISHING' && game.equippedLure && game.equippedLure.id === 'bronze_bell' && game.lure.y <= -0.75) ? 1.22 : 1.0;
    game.legendary.cooldown -= dt * wSpd * bellBoost;
    if (game.legendary.cooldown <= 0) {
      const cands = getBiomeSpeciesPool(true);
      if (!cands.length) return;
      const sp = pickWeightedSpecies(cands);
      if (game.fishes.length >= MAX_ACTIVE_FISH) {
        const idx = game.fishes.findIndex(f => !f.isLegendary && f !== game.fight.fish);
        if (idx >= 0) game.fishes.splice(idx, 1);
      }
      let sx, sz;
      if (isSanctuary()) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 4.9 + Math.random() * 2.1;
        const clL = clampToRiver(BELL_TOWER_POS.x + Math.cos(ang) * rad, BELL_TOWER_POS.z + Math.sin(ang) * rad);
        sx = clL.x; sz = clL.z;
      } else {
        const zn = LEGEND_ZONES[sp.zone] || LEGEND_ZONES.ruins_abyss;
        sx = zn.minX + Math.random() * (zn.maxX - zn.minX);
        sz = zn.minZ + Math.random() * (zn.maxZ - zn.minZ);
      }
      game.fishes.push({
        sp, x: sx, y: sp.y, z: sz, dir: Math.random() < 0.5 ? 1 : -1,
        isLegendary: true, fadeAlpha: 0.05, stayTimer: 44 + Math.random() * 16,
        bellEchoTimer: sp.id === 'soberano_sino_afogado' ? 6.5 : 99,
        techOk: false, interest: 0, wasChasing: false, disinterestTimer: 0, phase: Math.random() * 6
      });
      game.legendary.rippleTimer = sp.heavyWake ? 2.3 : 3.5;
      if (sp.id === 'soberano_sino_afogado') {
        game.extraRings.push({ x: sx, z: sz, life: 1.25, decay: 0.48, scale: 1.65, alpha: 0.9, tint: [0.24, 0.86, 0.98] });
        game.extraRings.push({ x: sx + 0.32, z: sz - 0.25, life: 1.32, decay: 0.48, scale: 1.95, alpha: 0.85, tint: [0.95, 0.78, 0.34] });
        game.extraRings.push({ x: sx - 0.28, z: sz + 0.22, life: 1.15, decay: 0.62, scale: 1.30, alpha: 0.8, tint: [0.35, 0.94, 0.98] });
        if (isSanctuary()) Audio.playSunkenBellToll(110.0, 3.0, 0.095);
        else Audio.playMuffledBellEcho(98.0, 3.0, 0.055);
      } else {
        game.extraRings.push({ x: sx, z: sz, life: 1.2, decay: 0.65, tint: [0.22, 0.92, 0.88] });
        game.extraRings.push({ x: sx + 0.3, z: sz - 0.25, life: 1.0, decay: 0.75, tint: [0.95, 0.88, 0.35] });
        if (isSanctuary()) Audio.playSunkenBellToll(130.81, 2.8, 0.095);
        else Audio.playLegendaryStir();
      }
      const legBanner = sp.id === 'soberano_sino_afogado'
        ? (isSanctuary() ? '🔔 O Sino Afogado ressoa sob as águas! O Soberano despertou!' : '🔔 Um som grave de sino ecoa do Abismo das Ruínas...')
        : (sp.zone === 'golem_pool'
          ? '🌊 As águas sob o Golem agitam-se profundamente...'
          : '🌊 Uma sombra ancestral surgiu no Abismo das Ruínas...');
      showBanner(legBanner, 2.2);
    }
  }

  function updateHotspotSystem(dt) {
    const hs = game.hotspot;
    const step = !hs.active && game.weather.type === 'WIND' ? dt * 1.25 : dt;
    hs.timer -= step;
    if (!hs.active) {
      if (hs.timer <= 0) {
        hs.active = true;
        if (isSanctuary()) {
          const ptH = pickSpawnPoint(false);
          hs.x = ptH.x; hs.z = ptH.z;
        } else {
          hs.x = -11.0 + Math.random() * 9.4;
          hs.z = -3.4 + Math.random() * 10.6;
        }
        hs.timer = 26 + Math.random() * 10;
        hs.pulseTimer = 0;
        game.extraRings.push({ x: hs.x, z: hs.z, life: 0.9, tint: [0.65, 0.98, 1.0] });
      }
      return;
    }
    hs.pulseTimer -= dt;
    if (hs.pulseTimer <= 0) {
      hs.pulseTimer = 0.48;
      game.extraRings.push({ x: hs.x + (Math.random() - 0.5) * 0.45, z: hs.z + (Math.random() - 0.5) * 0.45, life: 0.65, decay: 1.1, tint: [0.72, 0.98, 1.0] });
      game.particles.push({
        x: hs.x + (Math.random() - 0.5) * 0.5, y: 0.06, z: hs.z + (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 0.3, vy: 1.1 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.3,
        life: 0.42, maxLife: 0.42, tint: [0.78, 0.98, 1.0]
      });
    }
    if (hs.timer <= 0) {
      hs.active = false;
      hs.timer = 28 + Math.random() * 18;
    }
  }

  function setWeather(type, duration = 75) {
    const valid = ['CLEAR', 'WIND', 'RAIN', 'ETHER_RAIN'].includes(type) ? type : 'CLEAR';
    const w = game.weather;
    w.type = valid;
    w.timer = duration;
    w.dropTimer = 0;
    Audio.setWeatherAudio(valid);
    const wMap = { CLEAR: '🌤️ Limpo', WIND: '🍃 Vento', RAIN: '🌧️ Chuva', ETHER_RAIN: '✨ Chuva de Éter' };
    const wb = document.getElementById('weatherBadge');
    if (wb) wb.innerText = wMap[valid] || '🌤️ Limpo';
    if (valid === 'ETHER_RAIN') {
      flashVignette('#22d3ee', 0.35);
      showBanner('✨ CHUVA DE ÉTER! +25% atração & Lendários 2x mais rápidos!', 2.4);
    } else if (valid === 'RAIN') {
      showBanner('🌧️ Chuva leve no cânion — peixes raros mais ativos!', 2.0);
    } else if (valid === 'WIND') {
      showBanner('🍃 Vento forte no cânion!', 1.8);
    }
  }

  function updateWeatherSystem(dt) {
    const w = game.weather;
    w.timer -= dt;
    if (w.timer <= 0) {
      const r = Math.random();
      const nextT = r < 0.48 ? 'CLEAR' : (r < 0.72 ? 'WIND' : (r < 0.88 ? 'RAIN' : 'ETHER_RAIN'));
      setWeather(nextT, nextT === 'ETHER_RAIN' ? 75 : (55 + Math.random() * 40));
    }
    if (w.type === 'RAIN' || w.type === 'ETHER_RAIN') {
      const isEther = w.type === 'ETHER_RAIN';
      w.dropTimer -= dt;
      if (w.dropTimer <= 0) {
        w.dropTimer = isEther ? 0.05 : 0.06;
        for (let i = 0; i < 2; i++) {
          const ethGold = isEther && Math.random() < 0.40;
          game.particles.push({
            x: -15.5 + Math.random() * 20.0,
            y: 4.5 + Math.random() * 2.0,
            z: -8.5 + Math.random() * 16.5,
            vx: isEther ? -0.6 : -1.2, vy: isEther ? -6.2 : -9.5, vz: 0.3,
            life: isEther ? 0.75 : 0.55, maxLife: isEther ? 0.75 : 0.55,
            rain: true, star: isEther,
            tint: isEther ? (ethGold ? [1.0, 0.88, 0.34] : [0.28, 0.98, 0.95]) : [0.72, 0.88, 1.0]
          });
        }
        if (Math.random() < (isEther ? 0.40 : 0.25)) {
          game.extraRings.push({
            x: -14.8 + Math.random() * 14.0,
            z: -8.0 + Math.random() * 16.0,
            life: 0.48, decay: 1.8, tint: isEther ? [0.35, 0.98, 0.95] : [0.68, 0.88, 1.0]
          });
        }
      }
    }
  }

  function updateBirdThief(dt) {
    if (isModalOpen() || isSanctuary()) return;
    const bt = game.birdThief;
    const distPB = Math.hypot(game.player.x - BUCKET_POS.x, game.player.z - BUCKET_POS.z);
    if (bt.state === 'IDLE') {
      if (game.bucket.length > 3 && distPB > 2.8 && game.state === 'IDLE') {
        bt.cooldown -= dt;
        if (bt.cooldown <= 0) {
          bt.state = 'SWOOPING';
          bt.t = 0; bt.dur = 4.2; bt.stolenFish = null;
          bt.startX = -5.2; bt.startY = 5.4; bt.startZ = -3.8;
          bt.x = bt.startX; bt.y = bt.startY; bt.z = bt.startZ;
          Audio.playBirdWarn();
          showBanner('🦅 ALERTA! Pássaro voando p/ roubar o balde! Aproxime-se!', 2.6);
        }
      } else if (game.bucket.length <= 3 || distPB <= 2.4) {
        bt.cooldown = Math.max(bt.cooldown, 4.0);
      }
    } else if (bt.state === 'SWOOPING') {
      if (game.bucket.length === 0) {
        bt.state = 'FLEEING'; bt.t = 2.4;
        bt.vx = -2.2; bt.vy = 2.6; bt.vz = -1.8;
        return;
      }
      if (distPB < 2.25) {
        bt.state = 'FLEEING'; bt.t = 2.5;
        bt.vx = -2.6; bt.vy = 2.8; bt.vz = -1.8;
        bt.cooldown = 18 + Math.random() * 10;
        Audio.playBirdScared();
        flashVignette('#34d399', 0.25);
        spawnSplashBurst(bt.x, bt.y, bt.z, 8, [0.95, 0.85, 0.65], 1.6);
        showBanner('🛡️ Você espantou o pássaro e protegeu o balde!', 1.8);
        return;
      }
      bt.t += dt / bt.dur;
      const p = Math.min(1, bt.t);
      bt.x = bt.startX + (BUCKET_POS.x - bt.startX) * p;
      bt.z = bt.startZ + (BUCKET_POS.z - bt.startZ) * p;
      bt.y = bt.startY + (BUCKET_POS.y + 0.32 - bt.startY) * p + Math.sin(p * Math.PI) * 0.45;
      if (p >= 1) {
        const stolen = game.bucket.pop();
        bt.stolenFish = stolen;
        bt.state = 'ESCAPING'; bt.t = 3.6;
        bt.vx = -2.4; bt.vy = 2.1; bt.vz = -1.6;
        bt.cooldown = 20 + Math.random() * 10;
        Audio.playBirdSteal();
        flashVignette('#f43f5e', 0.38);
        spawnSplashBurst(BUCKET_POS.x, BUCKET_POS.y + 0.3, BUCKET_POS.z, 10, [1.0, 0.85, 0.55], 2.0);
        saveProgress();
        updateHUD();
        showBanner(`🦅 Um pássaro roubou ${stolen ? stolen.sp.name : 'um peixe'} do balde!`, 2.4);
      }
    } else if (bt.state === 'FLEEING' || bt.state === 'ESCAPING') {
      bt.x += bt.vx * dt; bt.y += bt.vy * dt; bt.z += bt.vz * dt;
      bt.t -= dt;
      if (bt.t <= 0 || bt.y > 9.0) {
        bt.state = 'IDLE';
        bt.stolenFish = null;
      }
    }
  }

  let prev = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    let dt = rawDt;
    if (game.hitstopTimer > 0) {
      game.hitstopTimer = Math.max(0, game.hitstopTimer - rawDt);
      dt = rawDt * 0.08;
    }
    const t = (now % 628318) * 0.001;

    if (keys['KeyA'] || keys['ArrowLeft']) game.rodTilt = -1;
    else if (keys['KeyD'] || keys['ArrowRight']) game.rodTilt = 1;
    else if (!padActive) game.rodTilt *= 0.85;

    if (game.state === 'FIGHTING' && game.bannerTimer > 0) {
      hideBanner();
    } else if (game.bannerTimer > 0) {
      game.bannerTimer -= rawDt;
      const bEl = document.getElementById('centerBanner');
      if (game.bannerTimer <= 0) {
        bEl.classList.add('hidden');
        bEl.classList.remove('hud-toast-fading');
      } else if (game.bannerTimer <= 0.55) {
        bEl.classList.add('hud-toast-fading');
      }
    }
    if (game.aimZoneState.timer > 0) {
      game.aimZoneState.timer -= rawDt;
      const azEl = document.getElementById('aimZoneLine');
      if (game.aimZoneState.timer <= 0) {
        azEl.classList.add('hidden');
        azEl.classList.remove('hud-toast-fading');
      } else if (game.aimZoneState.timer <= 0.55) {
        azEl.classList.add('hud-toast-fading');
      }
    }
    if (game.techPop.timer > 0) game.techPop.timer = Math.max(0, game.techPop.timer - rawDt);
    if (game.strikeAlertTimer > 0) game.strikeAlertTimer = Math.max(0, game.strikeAlertTimer - rawDt);
    if (game.attractPulseTimer > 0) game.attractPulseTimer = Math.max(0, game.attractPulseTimer - dt);
    if (game.strikeTimer > 0) game.strikeTimer = Math.max(0, game.strikeTimer - dt);
    if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.hookStar.timer > 0) game.hookStar.timer = Math.max(0, game.hookStar.timer - dt);
    if (game.hookWave > 0) game.hookWave = Math.max(0, game.hookWave - dt * 1.25);
    if (game.techWave > 0) game.techWave = Math.max(0, game.techWave - dt * 1.5);
    if (game.lure.splash > 0) game.lure.splash = Math.max(0, game.lure.splash - dt * 1.4);
    game.lure.bobberRecoil = Math.max(0, (game.lure.bobberRecoil || 0) - dt * 1.4);
    game.lure.bobberWobble = Math.max(0, (game.lure.bobberWobble || 0) - dt * 1.1);
    game.lure.linePulse = Math.max(0, (game.lure.linePulse || 0) - dt * 2.2);
    const targetDip = (game.state === 'FISHING' && game.strikeActive) ? -0.18 : 0;
    game.lure.bobberDip = (game.lure.bobberDip || 0) + (targetDip - (game.lure.bobberDip || 0)) * Math.min(1, dt * 10);
    if (game.walkRing.timer > 0) game.walkRing.timer = Math.max(0, game.walkRing.timer - dt);
    if (game.vignetteFlash.timer > 0) game.vignetteFlash.timer = Math.max(0, game.vignetteFlash.timer - dt);
    if (game.impactFlashTimer > 0) {
      game.impactFlashTimer = Math.max(0, game.impactFlashTimer - dt);
      if (game.impactFlashTimer <= 0) document.getElementById('impactFlash').style.opacity = '0';
    }
    game.extraRings.forEach(r => {
      r.life -= dt * (r.decay || 1.3);
      if (r.vz) r.z += r.vz * dt;
    });
    game.extraRings = game.extraRings.filter(r => r.life > 0);

    const windMult = game.weather.type === 'WIND' ? 2.2 : 1.0;
    game.clouds.forEach(c => { c.angle += c.speed * windMult * dt; });
    if (!game.isNight) {
      game.windMotes.forEach(m => {
        m.x -= m.spd * windMult * dt; m.z += m.spd * 0.45 * windMult * dt;
        if (m.x < -16.0) { m.x = 8.5; m.z = -7.5 + Math.random() * 14.0; }
      });
    }

    // Waterfall mist & gentle river current ripples
    game.mistTimer -= dt;
    if (game.mistTimer <= 0) {
      game.mistTimer = 0.18;
      game.particles.push({
        x: -2.2 + (Math.random() - 0.5) * 2.1, y: 0.18 + Math.random() * 0.25, z: -9.05 + (Math.random() - 0.5) * 0.65,
        vx: (Math.random() - 0.5) * 0.45, vy: 0.65 + Math.random() * 0.45, vz: 0.45 + Math.random() * 0.35,
        life: 0.9 + Math.random() * 0.4, maxLife: 1.3, mist: true, tint: [0.78, 0.97, 1.0]
      });
    }
    game.currentTimer -= dt;
    if (game.currentTimer <= 0) {
      game.currentTimer = 1.25;
      game.extraRings.push({ x: -2.2 + (Math.random() - 0.5) * 1.4, z: -8.6, life: 1.1, decay: 0.65, vz: 1.4, tint: [0.72, 0.95, 1.0] });
    }

    // Casting lure trail particles
    if (game.state === 'CASTING') {
      game.trailTimer -= dt;
      if (game.trailTimer <= 0) {
        game.trailTimer = 0.025;
        const lrTint = game.equippedLure.tint || [1.0, 0.88, 0.55];
        game.trail.push({
          x: game.lure.x, y: game.lure.y, z: game.lure.z,
          life: 0.36, maxLife: 0.36,
          tint: game.perfectCast ? [0.35, 1.0, 0.65] : lrTint
        });
      }
    }
    game.trail.forEach(tr => tr.life -= dt);
    game.trail = game.trail.filter(tr => tr.life > 0);

    updatePlayerMovement(dt);

    // Ark reactive animations (greet, cheer, shoulder steam valve puffs + hiss SFX — Canyon only)
    const ra = game.robotAnim;
    if (!isSanctuary()) {
      const distRobot = Math.hypot(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z);
      if (!isModalOpen()) {
        if (distRobot < 3.4 && !ra.wasNear) {
          ra.wasNear = true;
          ra.waveT = 1.35;
          Audio.playRobotReaction('greet');
        } else if (distRobot > 4.4) {
          ra.wasNear = false;
        }
      }
      if (ra.waveT > 0) ra.waveT = Math.max(0, ra.waveT - dt);
      if (ra.cheerT > 0) ra.cheerT = Math.max(0, ra.cheerT - dt);
      ra.steamTimer -= dt;
      if (ra.steamTimer <= 0) {
        ra.steamTimer = ra.cheerT > 0 ? 0.65 : (3.0 + Math.random() * 1.6);
        Audio.playArkSteam(distRobot);
        const puffCount = ra.cheerT > 0 ? 4 : 3;
        for (let pi = 0; pi < puffCount; pi++) {
          game.particles.push({
            x: ROBOT_POS.x - 0.18 + (Math.random() - 0.5) * 0.16,
            y: ROBOT_POS.y + 1.54 + pi * 0.05,
            z: ROBOT_POS.z - 0.14 + (Math.random() - 0.5) * 0.16,
            vx: (Math.random() - 0.5) * 0.42, vy: 0.85 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.42,
            life: 0.95 + Math.random() * 0.25, maxLife: 1.2, mist: true,
            tint: ra.cheerT > 0 ? [1.0, 0.94, 0.68] : [0.90, 0.96, 1.0]
          });
        }
      }
    }

    // Fast active fish replenishment when below NORMAL_FISH_CAP
    if (!isModalOpen() && game.state !== 'FIGHTING' && game.state !== 'SHOWCASE') {
      const normalCnt = game.fishes.filter(f => !f.isLegendary).length;
      if (normalCnt < NORMAL_FISH_CAP) {
        game.respawnTimer -= dt;
        if (game.respawnTimer <= 0) {
          game.respawnTimer = 1.25;
          replenishOneFish(true);
        }
      } else {
        game.respawnTimer = 0.8;
      }
    }

    // Campfire embers (Canyon only; fire sound handled continuously by spatial ambience)
    if (!isSanctuary()) {
      game.emberTimer -= dt;
      if (game.emberTimer <= 0) {
        game.emberTimer = 0.22 + Math.random() * 0.18;
        game.particles.push({
          x: CAMPFIRE_POS.x + (Math.random() - 0.5) * 0.35,
          y: CAMPFIRE_POS.y + 0.35,
          z: CAMPFIRE_POS.z + (Math.random() - 0.5) * 0.35,
          vx: (Math.random() - 0.5) * 0.45, vy: 1.4 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 0.45,
          life: 0.75 + Math.random() * 0.35, maxLife: 1.1, ember: true,
          tint: Math.random() < 0.5 ? [1.0, 0.55, 0.15] : [1.0, 0.9, 0.35]
        });
      }
    }

    game.particles.forEach(p => {
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
      if (p.rain) { /* constant downward fall */ }
      else if (p.bubble) {
        p.x += Math.sin(t * 8.5 + (p.ph || 0)) * 0.14 * dt;
        p.z += Math.cos(t * 7.2 + (p.ph || 0)) * 0.10 * dt;
        if (p.y >= 0.01 && !p.popped) {
          p.popped = true;
          p.life = 0;
          game.extraRings.push({ x: p.x, z: p.z, life: 0.45, decay: 1.55, scale: 0.34, alpha: 0.62, tint: p.ringTint || [0.76, 0.94, 0.98] });
        }
      }
      else if (p.mist) { p.vy *= 0.96; }
      else if (p.ember) { p.vy *= 0.98; }
      else { p.vy -= 7.8 * dt; }
      p.life -= dt;
    });
    game.particles = game.particles.filter(p => p.life > 0 && (p.bubble ? p.y <= 0.08 : p.y > -0.1));
    game.birds.forEach(b => b.angle += b.speed * dt);

    if (!isModalOpen()) {
      updateWaterSigns(dt);
      if (!game.titleScreen) {
        updateWeatherSystem(dt);
        updateLegendarySystem(dt);
        updateHotspotSystem(dt);
        updateBirdThief(dt);
      }
      game.jumpTimer -= dt;
      if (game.jumpTimer <= 0) {
        game.jumpTimer = 4.5 + Math.random() * 3.0;
        const cands = game.fishes.filter(f => !f.jumping && f !== game.fight.fish && f.x > -14.8 && f.x < -0.5);
        if (cands.length > 0) {
          const jf = cands[Math.floor(Math.random() * cands.length)];
          jf.jumping = true; jf.jumpT = 0; jf.jumpDur = 1.15; jf.wasAbove = false;
        }
      }
    }

    if (game.state === 'FISHING' && game.fakeBite.cooldown <= 0) {
      if (game.strikeActive) {
        if (game.targetFish) {
          const curTf = game.fishes.includes(game.targetFish) ? game.targetFish : null;
          if (!curTf || curTf.fleeTimer > 0) {
            game.strikeActive = false;
            game.targetFish = null;
            updateTechHUD();
          } else {
            const dLeash = Math.hypot(game.lure.x - curTf.x, game.lure.z - curTf.z);
            const maxLeash = (curTf.sp.type === 'LENDÁRIO' || curTf.sp.type === 'ÚNICO') ? 1.15 : 1.45;
            if (dLeash > maxLeash) {
              triggerFishEscape(curTf, 'LEASH');
            }
          }
        }
      } else {
        acquireStalkFish(false);
      }
    }

    const hasHigherTechChase = game.state === 'FISHING' && game.tech.level >= 2 && game.fishes.some(of => (of.sp.reqTechLv || 1) >= 2 && of.wasChasing);
    game.fishes.forEach(f => {
      f.phase += dt * (f.techOk && game.state === 'FISHING' ? 7 : 4);
      if (game.state === 'FIGHTING' && game.fight.fish === f) return;
      if (game.state === 'FAKE_BITE' && game.fakeBite.fish === f) {
        f.techOk = true;
        const dx = game.lure.x - f.x, dz = game.lure.z - f.z;
        f.dir = dx >= 0 ? 1 : -1;
        f.x += dx * Math.min(1, 5.0 * dt);
        f.z += dz * Math.min(1, 5.0 * dt);
        f.y += (Math.max(-1.15, Math.min(-0.18, game.lure.y)) - f.y) * Math.min(1, 4.0 * dt);
        return;
      }
      if (f.jumping) {
        f.jumpT += dt / f.jumpDur;
        f.x += f.dir * 1.35 * dt;
        if (f.x > 0.05) { f.x = 0.05; f.dir = -1; }
        if (f.x < -8.9) { f.x = -8.9; f.dir = 1; }
        f.y = -0.35 + Math.sin(f.jumpT * Math.PI) * 1.65;
        if (f.y > 0.0 && !f.wasAbove) {
          f.wasAbove = true;
          game.extraRings.push({ x: f.x, z: f.z, life: 0.85, tint: [0.8, 0.98, 1.0] });
          spawnSplashBurst(f.x, 0.05, f.z, 8, [0.8, 0.98, 1.0], 2.5);
          Audio.playJumpExitSound();
        } else if (f.y <= 0.0 && f.wasAbove) {
          f.wasAbove = false;
          game.extraRings.push({ x: f.x, z: f.z, life: 1.0, tint: [0.9, 1.0, 1.0] });
          spawnSplashBurst(f.x, 0.05, f.z, 12, [0.85, 0.98, 1.0], 2.9);
          Audio.playSplash(false);
        }
        if (f.jumpT >= 1.0) { f.jumping = false; f.y = f.sp.y; }
        return;
      }
      let attracted = false;
      if (f.fleeTimer > 0) {
        f.fleeTimer = Math.max(0, f.fleeTimer - dt);
        if (f.escapeWakeTimer > 0) {
          f.escapeWakeTimer = Math.max(0, f.escapeWakeTimer - dt);
          if (Math.random() < dt * 7.5) {
            game.extraRings.push({ x: f.x, z: f.z, life: 0.55, tint: [0.82, 0.95, 1.0] });
          }
        }
        f.x += f.fleeDx * f.sp.speed * 3.6 * dt;
        f.z += f.fleeDz * f.sp.speed * 3.6 * dt;
        const clF = clampToRiver(f.x, f.z);
        f.x = clF.x; f.z = clF.z;
        return;
      }
      if (game.state === 'FISHING' && game.fakeBite.cooldown <= 0) {
        if (f.disinterestTimer > 0) {
          f.disinterestTimer = Math.max(0, f.disinterestTimer - dt);
        } else if (game.strikeActive && game.targetFish === f) {
          attracted = true;
          f.techOk = true;
          f.wasChasing = true;
          f.interest = 1.0;
          const dx = game.lure.x - f.x, dz = game.lure.z - f.z, dist = Math.hypot(dx, dz) || 0.001;
          f.dir = dx >= 0 ? 1 : -1;
          if (dist > 0.28) {
            const holdSpd = Math.max(1.2, f.sp.speed * 1.45);
            f.x += (dx / dist) * Math.min(dist - 0.18, holdSpd * dt);
            f.z += (dz / dist) * Math.min(dist - 0.18, holdSpd * dt);
          }
          const targetFishY = Math.max(Math.max(-1.20, f.sp.y - 0.28), Math.min(Math.min(-0.14, f.sp.y + 0.28), game.lure.y));
          f.y += (targetFishY - f.y) * 3.0 * dt;
          if (Math.random() < dt * 2.5) {
            game.extraRings.push({ x: f.x, z: f.z, life: 0.45, tint: [1.0, 0.92, 0.55] });
          }
        } else if (!game.strikeActive && game.stalkFish === f) {
          attracted = true;
          f.wasChasing = true;
          const st = f.stalk || (f.stalk = buildStalkPlan(f));
          const beh = st.beh || getSpeciesBehavior(f.sp);
          const dx = game.lure.x - f.x, dz = game.lure.z - f.z, dist = Math.hypot(dx, dz) || 0.001;
          const targetFishY = Math.max(Math.max(-1.20, f.sp.y - 0.32), Math.min(Math.min(-0.14, f.sp.y + 0.32), game.lure.y));
          f.y += (targetFishY - f.y) * 2.4 * dt;

          const advanceStalkStep = () => {
            const next = st.plan[st.stepIdx] || 'STRIKE';
            st.stepIdx++;
            st.stage = next;
            st.cueFired = false;
            if (next === 'INVESTIGATE') st.timer = st.obsDur;
            else if (next === 'TOUCH') st.timer = 0.32 + Math.random() * 0.14;
            else if (next === 'FAKE_BITE') st.timer = 0.42 + Math.random() * 0.16;
            else if (next === 'PAUSE') st.timer = (0.30 + Math.random() * 0.35) * (st.conf || 1.0) * (st.lureEff ? st.lureEff.pauseMult : 1.0);
            else if (next === 'STRIKE') {
              beginEffectiveAttack(f);
            }
          };

          if (st.stage === 'APPROACH') {
            if (st.timer > 0) {
              st.timer = Math.max(0, st.timer - dt);
              f.dir = dx >= 0 ? 1 : -1;
            } else {
              const cRad = beh.circleRadius || 0.65;
              const appSpd = f.sp.speed * (beh.approachSpeedMult || 1.0) * (st.lureEff ? st.lureEff.approachMult : 1.0) * (game.perfectCast ? 1.15 : 1.0) * (1 + game.tech.level * 0.08);
              f.dir = dx >= 0 ? 1 : -1;
              if (dist > cRad + 0.04) {
                f.x += (dx / dist) * appSpd * dt;
                f.z += (dz / dist) * appSpd * dt;
              }
              if (dist < (f.sp.heavyWake ? 2.2 : 1.2) && Math.random() < dt * (f.sp.heavyWake ? 4.2 : 2.2)) {
                game.extraRings.push({ x: f.x, z: f.z, life: f.sp.heavyWake ? 0.72 : 0.48, tint: [0.76, 0.94, 1.0] });
                if (f.sp.heavyWake) {
                  game.extraRings.push({ x: f.x + 0.25, z: f.z - 0.18, life: 0.85, decay: 0.65, tint: [0.35, 0.92, 1.0] });
                }
              }
              f.interest = Math.min(0.65, (f.interest || 0.25) + dt * 0.28);
              if (dist <= cRad + 0.08) {
                st.orbitAngle = Math.atan2(f.z - game.lure.z, f.x - game.lure.x);
                advanceStalkStep();
              }
            }
          } else if (st.stage === 'INVESTIGATE') {
            const r = beh.circleRadius || 0.65;
            st.orbitAngle += st.orbitDir * (beh.circleSpeed || 1.1) * dt;
            const tx = game.lure.x + Math.cos(st.orbitAngle) * r;
            const tz = game.lure.z + Math.sin(st.orbitAngle) * r;
            const vx = (tx - f.x) * Math.min(1, dt * 4.5);
            const vz = (tz - f.z) * Math.min(1, dt * 4.5);
            if (Math.abs(vx) > 0.002) f.dir = vx >= 0 ? 1 : -1;
            f.x += vx;
            f.z += vz;
            f.interest = Math.min(0.85, (f.interest || 0.45) + dt * 0.22);
            st.ringTimer = (st.ringTimer ?? 0.55) - dt;
            if (st.ringTimer <= 0) {
              st.ringTimer = 0.55;
              game.extraRings.push({ x: f.x, z: f.z, life: 0.52, tint: [0.78, 0.95, 1.0] });
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'TOUCH') {
            f.dir = dx >= 0 ? 1 : -1;
            const stepSpd = Math.max(1.35, f.sp.speed * 1.65);
            if (dist > 0.18) {
              f.x += (dx / dist) * stepSpd * dt;
              f.z += (dz / dist) * stepSpd * dt;
            }
            if (!st.cueFired && dist < 0.34) {
              st.cueFired = true;
              game.lure.bobberDip = -0.055;
              game.lure.bobberWobble = 0.24;
              game.lure.linePulse = 0.25;
              game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.55, tint: [0.78, 0.96, 1.0] });
              Audio.playNibblePlop();
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'FAKE_BITE') {
            if (st.timer >= 0.20) {
              const stepSpd = Math.max(1.65, f.sp.speed * 2.0);
              f.dir = dx >= 0 ? 1 : -1;
              if (dist > 0.14) {
                f.x += (dx / dist) * stepSpd * dt;
                f.z += (dz / dist) * stepSpd * dt;
              }
              if (!st.cueFired && dist < 0.32) {
                st.cueFired = true;
                game.lure.bobberDip = -0.105;
                game.lure.bobberRecoil = 0.18;
                game.lure.bobberWobble = 0.42;
                game.lure.linePulse = 0.52;
                game.lure.splash = 0.52;
                spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 4, [0.82, 0.96, 1.0], 1.7);
                game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.92, 0.96, 1.0] });
                if (Audio.playFakeBiteTug) Audio.playFakeBiteTug(0.85);
              }
            } else {
              const backDist = (beh.circleRadius || 0.65) * 0.75;
              if (dist < backDist) {
                f.x -= (dx / dist) * Math.max(1.1, f.sp.speed * 1.2) * dt;
                f.z -= (dz / dist) * Math.max(1.1, f.sp.speed * 1.2) * dt;
                f.dir = dx <= 0 ? 1 : -1;
              }
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'PAUSE') {
            const pauseDist = (beh.circleRadius || 0.65) * 0.85;
            f.dir = dx >= 0 ? 1 : -1;
            if (dist < pauseDist) {
              f.x -= (dx / dist) * 0.75 * dt;
              f.z -= (dz / dist) * 0.75 * dt;
            }
            st.timer -= dt;
            if (st.timer <= 0) advanceStalkStep();
          } else if (st.stage === 'STRIKE') {
            beginEffectiveAttack(f);
          }
        } else {
          f.y += (f.sp.y - f.y) * 1.4 * dt;
          if ((f.interest || 0) > 0) {
            f.interest = Math.max(0, f.interest - dt * 0.55);
            if (f.interest <= 0.01) f.wasChasing = false;
          }
        }
      }
      if (!attracted) {
        if (game.state !== 'FISHING') f.y += (f.sp.y - f.y) * 1.6 * dt;
        const cfg = getBiomeCfg();
        const zone = f.isLegendary
          ? (cfg.legendZones[f.sp.zone] || Object.values(cfg.legendZones)[0])
          : (f.roamZone || cfg.normalZone);
        f.x += f.dir * f.sp.speed * 0.30 * dt;
        f.z += Math.sin(t * 0.48 + f.phase) * 0.14 * dt;
        let sepX = 0, sepZ = 0;
        for (let oi = 0; oi < game.fishes.length; oi++) {
          const of = game.fishes[oi];
          if (of === f) continue;
          const sx = f.x - of.x, sz = f.z - of.z;
          const sd = Math.hypot(sx, sz);
          if (sd > 0.001 && sd < 2.35) {
            const push = (2.35 - sd) / 2.35;
            sepX += (sx / sd) * push;
            sepZ += (sz / sd) * push;
          }
        }
        f.x += sepX * 0.65 * dt;
        f.z += sepZ * 0.85 * dt;
        if (f.x > zone.maxX) { f.x = zone.maxX; f.dir = -1; }
        if (f.x < zone.minX) { f.x = zone.minX; f.dir = 1; }
        if (f.z > zone.maxZ) f.z = zone.maxZ;
        if (f.z < zone.minZ) f.z = zone.minZ;
        if (!isSanctuary() && !f.isLegendary && isCanyonGolemBlocked(f.x, f.z, 0.1)) {
          f.z = Math.max(f.z, LEGEND_ZONES.golem_pool.maxZ + 0.2);
          f.dir = -f.dir;
        }
        if (isSanctuary() && isSanctuarySpotBlocked(f.x, f.z, 0.35)) {
          f.x += (-3.5 - f.x) * 0.9 * dt;
          f.z += (-2.0 - f.z) * 0.9 * dt;
          f.dir = -f.dir;
        }
      }
      // Subtle species-specific water cues & depth indicators
      if (!isModalOpen() && f.y <= 0 && !f.jumping) {
        const eco = getSpeciesEcology(f.sp);
        const cue = eco.cue;
        f.signTimer = (f.signTimer ?? (0.9 + Math.random() * 1.4)) - dt;
        if (f.signTimer <= 0) {
          if (cue === 'prism') {
            f.signTimer = 1.15 + Math.random() * 0.80;
            const pal = [[0.92, 0.96, 1.0], [0.55, 0.90, 1.0], [0.80, 0.62, 1.0]];
            const cntP = 2 + (Math.random() < 0.45 ? 1 : 0);
            for (let i = 0; i < cntP; i++) {
              spawnWaterSign(f.x + (Math.random() - 0.5) * 0.62, f.z + (Math.random() - 0.5) * 0.62, 'prism', {
                tint: pal[(i + Math.floor(Math.random() * 3)) % pal.length],
                sz: 0.28 + Math.random() * 0.16,
                life: 0.72 + Math.random() * 0.26,
                alpha: 0.88
              });
            }
          } else if (cue === 'bottomBubbles') {
            f.signTimer = f.sp.id === 'cascudo_campanario' ? (1.15 + Math.random() * 0.65) : (1.40 + Math.random() * 0.70);
            const cntB = 3 + (Math.random() < 0.35 ? 1 : 0);
            for (let i = 0; i < cntB; i++) {
              game.particles.push({
                x: f.x + (Math.random() - 0.5) * 0.45,
                y: f.y + 0.12,
                z: f.z + (Math.random() - 0.5) * 0.45,
                vx: 0, vy: 0.58 + Math.random() * 0.28, vz: 0,
                life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
                tint: [0.68, 0.90, 0.98], ringTint: [0.76, 0.94, 0.98]
              });
            }
          } else if (cue === 'amber') {
            const isPeakAmb = getTimePhase() === 'DUSK' || game.weather.type === 'ETHER_RAIN';
            f.signTimer = 1.35 + Math.random() * 0.70;
            for (let i = 0; i < 2; i++) {
              spawnWaterSign(f.x + (Math.random() - 0.5) * 0.56, f.z + (Math.random() - 0.5) * 0.56, 'amber', {
                tint: i === 0 ? [1.0, 0.80, 0.32] : [1.0, 0.93, 0.58],
                sz: (isPeakAmb ? 0.44 : 0.34) + Math.random() * 0.08,
                life: 0.85 + Math.random() * 0.30,
                alpha: isPeakAmb ? 0.92 : 0.76
              });
            }
            game.extraRings.push({ x: f.x, z: f.z, life: 0.78, decay: 1.0, scale: 0.78, alpha: 0.62, tint: [1.0, 0.84, 0.36] });
          } else if (cue === 'emberGlint') {
            const isDawn = getTimePhase() === 'DAWN';
            f.signTimer = isDawn ? (0.95 + Math.random() * 0.60) : (1.60 + Math.random() * 0.70);
            spawnWaterSign(f.x + (Math.random() - 0.5) * 0.32, f.z + (Math.random() - 0.5) * 0.32, 'emberGlint', {
              tint: [1.0, 0.58, 0.22],
              sz: isDawn ? 0.36 : 0.26,
              life: 0.68,
              alpha: isDawn ? 0.88 : 0.68
            });
            game.extraRings.push({ x: f.x, z: f.z, life: 0.48, decay: 1.4, scale: 0.46, alpha: 0.64, tint: [1.0, 0.78, 0.46] });
          } else if (cue === 'wideSwell') {
            f.signTimer = 2.3 + Math.random() * 0.9;
            game.extraRings.push({ x: f.x, z: f.z, life: 1.0, decay: 0.68, scale: 1.38, alpha: 0.46, tint: [0.64, 0.82, 0.96] });
          } else if (cue === 'sovereignWake') {
            f.signTimer = 1.9 + Math.random() * 0.9;
            game.extraRings.push({ x: f.x, z: f.z, life: 1.15, decay: 0.52, scale: 1.72, alpha: 0.84, tint: [0.30, 0.88, 1.0] });
            game.particles.push({
              x: f.x + (Math.random() - 0.5) * 0.35, y: f.y + 0.15, z: f.z + (Math.random() - 0.5) * 0.35,
              vx: 0, vy: 0.72 + Math.random() * 0.28, vz: 0,
              life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
              tint: [0.35, 0.96, 0.92]
            });
          } else if (f.y >= -0.44) {
            f.signTimer = 2.6 + Math.random() * 2.4;
            game.extraRings.push({ x: f.x, z: f.z, life: 0.48, decay: 1.35, scale: 0.52, tint: [0.82, 0.96, 1.0] });
          } else if (f.y <= -0.88) {
            f.signTimer = 2.8 + Math.random() * 2.6;
            game.particles.push({
              x: f.x + (Math.random() - 0.5) * 0.25, y: f.y + 0.15, z: f.z + (Math.random() - 0.5) * 0.25,
              vx: 0, vy: 0.65 + Math.random() * 0.25, vz: 0,
              life: 2.0, maxLife: 2.0, bubble: true, drop: true, ph: Math.random() * 6,
              tint: f.isLegendary ? [0.35, 0.96, 0.92] : [0.58, 0.86, 0.96]
            });
          } else {
            f.signTimer = 2.8 + Math.random() * 2.0;
          }
        }
      }
    });

    if (game.rodEquipped && game.state === 'IDLE' && canFishHere() && !isModalOpen()) {
      let ax = 0, az = 0;
      if (keys['KeyW'] || keys['ArrowUp']) az -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) az += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ax -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ax += 1;
      if (padActive) { ax += game.rodTilt; az += game.padY; }
      if (Math.hypot(ax, az) > 0.08) {
        const yawRef = fpMode ? fpYaw : camYaw;
        const fX = -Math.sin(yawRef), fZ = -Math.cos(yawRef);
        const rX = Math.cos(yawRef), rZ = -Math.sin(yawRef);
        const wx = rX * ax - fX * az;
        const wz = rZ * ax - fZ * az;
        const wl = Math.hypot(wx, wz) || 1;
        const mag = Math.min(1, Math.hypot(ax, az));
        const c = clampToRiver(game.aim.x + (wx / wl) * mag * 3.4 * dt, game.aim.z + (wz / wl) * mag * 3.4 * dt);
        game.aim.x = c.x; game.aim.z = c.z; updateAimReqPower(); updateAimZoneHUD();
      }
    }

    if (game.state !== 'CHARGING') Audio.updateCastChargeAudio(false, 0, 'YELLOW');
    if (game.state === 'CHARGING') {
      game.castPower += game.castDir * 0.72 * dt;
      if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
      if (game.castPower <= 0.04) { game.castPower = 0.04; game.castDir = 1; }
      const pct = Math.round(game.castPower * 100), zone = getCastZone();
      if (zone !== game.lastCastZone) {
        game.lastCastZone = zone;
        if (zone === 'GREEN' || zone === 'RED') Audio.playCastZoneCue(zone);
      }
      Audio.updateCastChargeAudio(true, game.castPower, zone);
      const tolNow = getCastTol();
      const swLeft = Math.max(0, (game.aim.reqPower - tolNow) * 100);
      const swRight = Math.min(100, (game.aim.reqPower + tolNow) * 100);
      const swEl = document.getElementById('castSweetSpot');
      swEl.style.left = `${swLeft}%`; swEl.style.width = `${Math.max(4, swRight - swLeft)}%`;
      document.getElementById('castPct').innerText = `${pct}%`;
      const fill = document.getElementById('castFill'), stTxt = document.getElementById('castStateTxt');
      fill.style.width = `${pct}%`;
      if (zone === 'YELLOW') { fill.className = 'cast-fill bg-amber'; stTxt.innerText = '🟡 MAIS FORÇA'; stTxt.className = 'text-amber'; }
      else if (zone === 'GREEN') { fill.className = 'cast-fill bg-emerald'; stTxt.innerText = '🟢 PERFEITO! SOLTE!'; stTxt.className = 'text-emerald'; }
      else { fill.className = 'cast-fill bg-rose'; stTxt.innerText = '🔴 PASSOU DA FORÇA!'; stTxt.className = 'text-rose'; }
    } else if (game.state === 'CASTING') {
      const prevX = game.lure.x, prevY = game.lure.y, prevZ = game.lure.z;
      game.lure.x += game.lure.vx * dt;
      game.lure.z += game.lure.vz * dt;
      game.lure.y += (game.lure.vy - 0.5 * 9.5 * dt) * dt;
      game.lure.vy -= 9.5 * dt;
      if (!isSanctuary() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.15 && game.lure.y <= 1.85 && game.lure.y >= -0.2) {
        activateWaterfallLever();
      } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.75 && game.lure.y <= 2.2 && game.lure.y >= -0.2) {
        ringSunkenBell('cast');
      } else if (game.lure.y <= 0.0) {
        const frac = prevY > 0 ? Math.max(0, Math.min(1, prevY / (prevY - game.lure.y))) : 1;
        const hitCl = clampToRiver(prevX + (game.lure.x - prevX) * frac, prevZ + (game.lure.z - prevZ) * frac);
        game.lure.x = isSailingBoat() ? hitCl.x : Math.min(-0.05, hitCl.x); game.lure.z = hitCl.z;
        game.lure.y = -0.05; game.lure.vx = 0; game.lure.vy = 0; game.lure.vz = 0; game.lure.splash = 1.0;
        spawnSplashBurst(game.lure.x, 0.04, game.lure.z, 10, [0.75, 0.96, 1.0], 2.1, 'drop');
        Audio.playLureSplash(game.equippedLure.id);
        const hitPlank = (!isSanctuary() && !game.woodBoatRepaired) ? getFloatingPlankAt(game.lure.x, game.lure.z) : null;
        if (!isSanctuary() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.2) {
          activateWaterfallLever();
        } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.75) {
          ringSunkenBell('cast');
        } else if (hitPlank) {
          collectFloatingPlank(hitPlank);
          game.state = 'IDLE';
          game.reeling = false;
          game.perfectCast = false;
          updateHUD();
        } else {
          game.inHotspot = game.hotspot.active && Math.hypot(game.lure.x - game.hotspot.x, game.lure.z - game.hotspot.z) < 1.55;
          const echoHit = getEchoAt(game.lure.x, game.lure.z);
          game.inEchoId = echoHit ? echoHit.id : null;
          if (echoHit) {
            spawnWaterSign(game.lure.x, game.lure.z, 'amber', { tint: [0.95, 0.72, 1.0], sz: 0.46, life: 1.05, alpha: 0.95 });
            Audio.playClueChime();
            showBanner(`✨ Eco do Passado: ${echoHit.icon} ${echoHit.name}! Fisgue um peixe aqui!`, 2.0);
          } else if (game.inHotspot) {
            showBanner('🫧 Cardume ativo! Chance de Troféu ampliada!', 1.4);
          }
          if (game.order && game.order.id === 'c8_vidralume' && !game.order.done) {
            const atGlintSpot = isSanctuary()
              ? (getWaterRegion(game.lure.x, game.lure.z) === 'sunken_arch')
              : (game.lure.z <= -1.2 && game.lure.x <= -1.0);
            if (atGlintSpot) {
              if (!game.campaign.c8TrackedGlint) {
                game.campaign.c8TrackedGlint = true;
                spawnWaterSign(game.lure.x, game.lure.z, 'prism', { tint: [0.68, 0.92, 1.0], sz: 0.45, life: 1.1, alpha: 0.96 });
                Audio.playClueChime();
                showBanner('✨ Reflexos prismáticos rastreados! Um Lúcio de Vidralume ronda a cachoeira!', 2.2);
                saveProgress();
              }
              if (!game.fishes.some(f => f.sp.id === 'lucio_vidralume')) {
                const luSp = SPECIES.find(s => s.id === 'lucio_vidralume');
                if (luSp) {
                  if (game.fishes.length >= MAX_ACTIVE_FISH) {
                    const rmIdx = game.fishes.findIndex(f => !f.isLegendary && f !== game.targetFish && f !== game.stalkFish);
                    if (rmIdx >= 0) game.fishes.splice(rmIdx, 1);
                  }
                  const lpt = clampToRiver(game.lure.x + (isSanctuary() ? 0.6 : -0.9), game.lure.z + 0.35);
                  const habMap = MICRO_HABITATS[isSanctuary() ? 'sanctuary' : 'canyon'];
                  game.fishes.push({
                    sp: luSp, x: lpt.x, y: luSp.y, z: lpt.z, dir: 1,
                    isLegendary: false, techOk: false, interest: 0.35, wasChasing: false,
                    disinterestTimer: 0, phase: Math.random() * 6,
                    habitat: isSanctuary() ? 'SHALLOWS' : 'OPEN',
                    roamZone: { ...(isSanctuary() ? habMap.SHALLOWS.rect : habMap.OPEN.rect) },
                    signTimer: 0.25
                  });
                }
              }
            }
          }
          game.lure.vibTimer = 0.45;
          game.state = 'FISHING';
          acquireStalkFish(true);
          updateHUD();
        }
      }
      } else if (game.state === 'FISHING') {
      if (!isSanctuary() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.lure.x - LEVER_POS.x, game.lure.z - LEVER_POS.z) < 1.0) {
        activateWaterfallLever();
      } else if (isSanctuary() && Math.hypot(game.lure.x - BELL_CHIME_POS.x, game.lure.z - BELL_CHIME_POS.z) < 1.55) {
        ringSunkenBell('cast');
      }
      if (game.fakeBite.cooldown > 0) game.fakeBite.cooldown = Math.max(0, game.fakeBite.cooldown - dt);
      if (game.techCombo.timer > 0) {
        game.techCombo.timer = Math.max(0, game.techCombo.timer - dt);
        if (game.techCombo.timer <= 0) game.techCombo.seq = [];
      }
      if (game.techCombo.activeTimer > 0) {
        game.techCombo.activeTimer = Math.max(0, game.techCombo.activeTimer - dt);
        if (game.techCombo.activeTimer <= 0) game.techCombo.activeTech = null;
      }
      if (game.techCombo.synergyTimer > 0) {
        game.techCombo.synergyTimer = Math.max(0, game.techCombo.synergyTimer - dt);
      }

      if (game.strikeActive && game.targetFish) {
        if (game.tech.stepTimer > 0) {
          game.tech.stepTimer = Math.max(0, game.tech.stepTimer - rawDt);
        }
        updateSincBarHUD();
        if (game.tech.stepTimer <= 0) {
          triggerFishEscape(game.targetFish, 'TIMEOUT');
        }
      } else if (game.tech.stepBuf.length > 0 && game.tech.stepTimer > 0) {
        game.tech.stepTimer = Math.max(0, game.tech.stepTimer - rawDt);
        if (game.tech.stepTimer <= 0) {
          game.tech.stepBuf = [];
          game.tech.hadMistake = true;
          game.tech.sincState = 'warn';
          game.tech.sincStateTimer = 0.55;
          game.tech.sincKeyLabel = 'TEMPO!';
          Audio.playTechBeat(game.tech.level, 'REPEAT');
        }
        updateSincBarHUD();
      }
      if (game.tech.sincStateTimer > 0) {
        game.tech.sincStateTimer = Math.max(0, game.tech.sincStateTimer - rawDt);
        if (game.tech.sincStateTimer <= 0) {
          game.tech.sincState = game.tech.stepBuf.length ? 'active' : 'idle';
          game.tech.sincKeyLabel = '';
        }
        updateSincBarHUD();
      }
      const nowTechS = performance.now() * 0.001;
      game.tech.elapsed = game.tech.lastInputAt > 0 ? Math.max(0, nowTechS - game.tech.lastInputAt) : 0;
      if (game.tech.lastInputAt > 0 && game.tech.elapsed > BOF_BAR_MAX) {
        game.tech.lastInputAt = 0;
        game.tech.elapsed = 0;
        game.tech.lastDir = null;
        if (!game.targetFish) game.techCombo.seq = [];
      }
      if (game.tech.feedbackTimer > 0) {
        game.tech.feedbackTimer = Math.max(0, game.tech.feedbackTimer - dt);
        if (game.tech.feedbackTimer <= 0) {
          game.tech.feedback = 'Técnicas: pressione W / A / S / D em sequência';
          game.tech.feedbackKind = 'idle';
        }
      }
      if (game.tech.graceTimer > 0) {
        game.tech.graceTimer = Math.max(0, game.tech.graceTimer - dt);
      } else if (game.tech.score > 0) {
        const decayFloor = game.tech.level >= 1 ? game.tech.level + 0.02 : 0;
        const decayMult = game.reeling ? 1.15 : 1.0;
        game.tech.score = Math.max(decayFloor, game.tech.score - BOF_DECAY_RATE * decayMult * dt);
        game.tech.level = Math.min(4, Math.floor(game.tech.score));
        if (game.tech.score <= 0.01) { game.tech.lastScoredStyle = null; game.tech.sameStyleCount = 0; }
      }
      if (game.tech.level >= 3) {
        game.tech.sparkTimer -= dt;
        if (game.tech.sparkTimer <= 0) {
          game.tech.sparkTimer = 0.22;
          game.particles.push({
            x: game.lure.x + (Math.random() - 0.5) * 0.26,
            y: Math.max(0.06, game.lure.y + 0.18),
            z: game.lure.z + (Math.random() - 0.5) * 0.26,
            vx: (Math.random() - 0.5) * 0.25, vy: 0.75 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.25,
            life: 0.52, maxLife: 0.52, ember: true, star: true,
            tint: game.tech.level >= 4 ? [1.0, 0.90, 0.30] : [0.35, 0.98, 0.95]
          });
        }
      }

      game.lure.x += game.lure.vx * dt;
      game.lure.z += game.lure.vz * dt;
      const wDrag = Math.exp(-5.5 * dt);
      game.lure.vx *= wDrag;
      game.lure.vz *= wDrag;
      const clL = clampToRiver(game.lure.x, game.lure.z);
      if (isSailingBoat()) {
        game.lure.x = clL.x;
        game.lure.z = clL.z;
      } else {
        game.lure.x = Math.min(-0.05, Math.min(game.player.x - 1.15, clL.x));
        game.lure.z = clL.z;
      }

      const hSpd = Math.hypot(game.lure.vx, game.lure.vz);
      if (hSpd > 0.45) {
        game.lure.wakeTimer -= dt;
        if (game.lure.wakeTimer <= 0) {
          game.lure.wakeTimer = 0.11;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.45, tint: [0.78, 0.98, 1.0] });
          game.particles.push({
            x: game.lure.x, y: 0.05, z: game.lure.z,
            vx: -game.lure.vx * 0.25, vy: 0.9 + Math.random() * 0.5, vz: -game.lure.vz * 0.25,
            life: 0.35, maxLife: 0.35, tint: [0.85, 0.98, 1.0]
          });
        }
      }

      const ancS = isSailingBoat() ? { x: game.boat.x, z: game.boat.z } : getLureAnchor(game.lure.x, game.lure.z);
      const targetShoreX = ancS.x, targetShoreZ = ancS.z;
      const dx = targetShoreX - game.lure.x, dz = targetShoreZ - game.lure.z, distShore = Math.hypot(dx, dz) || 1;
      const lr = game.equippedLure;
      if (game.reeling) {
        const pullSpd = 1.85 * getReelMult();
        game.lure.x += (dx / distShore) * pullSpd * dt; game.lure.z += (dz / distShore) * pullSpd * dt;
        if (lr.id === 'popper') game.lure.y += 0.22 * dt;
        else if (lr.id === 'minnow') game.lure.y -= 0.52 * dt;
        else if (lr.id === 'jigger') game.lure.y += 0.24 * dt;
        else if (lr.id === 'silk_veil') game.lure.y += 0.14 * dt;
        else if (lr.id === 'bright_rapids') game.lure.y -= 0.30 * dt;
        else if (lr.id === 'bronze_bell') game.lure.y += 0.20 * dt;
        else game.lure.y += 0.34 * dt;
        if (lr.id === 'bright_rapids' && Math.random() < dt * 2.2) {
          spawnWaterSign(game.lure.x + (Math.random() - 0.5) * 0.28, game.lure.z + (Math.random() - 0.5) * 0.28, 'prism', { tint: [0.55, 0.96, 1.0], sz: 0.30, life: 0.55, alpha: 0.85 });
        }
        Audio.playReelTick(Math.max(0, 1 - distShore / 10));
      } else {
        if (lr.id === 'popper') {
          game.lure.y += 0.55 * dt;
        } else if (lr.id === 'minnow') {
          const diff = -0.52 - game.lure.y;
          game.lure.y += Math.sign(diff) * Math.min(Math.abs(diff), 0.22 * dt);
        } else if (lr.id === 'jigger') {
          game.lure.y -= 0.92 * dt;
        } else if (lr.id === 'silk_veil') {
          const diff = -0.70 - game.lure.y;
          game.lure.y += Math.sign(diff) * Math.min(Math.abs(diff), 0.18 * dt);
        } else if (lr.id === 'bright_rapids') {
          const diff = -0.36 - game.lure.y;
          game.lure.y += Math.sign(diff) * Math.min(Math.abs(diff), 0.26 * dt);
        } else if (lr.id === 'bronze_bell') {
          game.lure.y -= 0.88 * dt;
        } else {
          game.lure.y -= 0.32 * dt;
        }
      }
      game.lure.y += game.lure.vy * dt; game.lure.vy *= 0.9;
      game.lure.y = Math.max(lr.minY, Math.min(lr.maxY, game.lure.y));
      if (lr.id === 'bronze_bell' && game.lure.y <= -0.72) {
        game.lure.vibTimer = (game.lure.vibTimer ?? 0.6) - dt;
        if (game.lure.vibTimer <= 0) {
          game.lure.vibTimer = 2.3;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 1.05, decay: 0.62, scale: 1.15, alpha: 0.85, tint: [0.95, 0.76, 0.34] });
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.92, decay: 0.78, scale: 0.72, alpha: 0.80, tint: [0.28, 0.92, 0.98] });
          for (let bi = 0; bi < 2; bi++) {
            game.particles.push({
              x: game.lure.x + (Math.random() - 0.5) * 0.25,
              y: game.lure.y + 0.08,
              z: game.lure.z + (Math.random() - 0.5) * 0.25,
              vx: 0, vy: 0.68 + Math.random() * 0.22, vz: 0,
              life: 1.6, maxLife: 1.6, bubble: true, drop: true, ph: Math.random() * 6,
              tint: [0.95, 0.78, 0.36], ringTint: [0.35, 0.94, 1.0]
            });
          }
          Audio.playLureAction('bronze_bell', true);
        }
      } else {
        game.lure.vibTimer = 0.6;
      }
      updateDepthHUD();
      if (distShore < (isSailingBoat() ? 1.28 : 0.28)) {
        game.state = 'IDLE'; game.reeling = false;
        game.perfectCast = false; game.fakeBite = { fish: null, timer: 0, cooldown: 0 };
        resetTechState();
        game.fishes.forEach(f => { f.interest = 0; f.wasChasing = false; f.disinterestTimer = 0; });
        Audio.playUiBlip(480); updateHUD();
      }
    } else if (game.state === 'FAKE_BITE') {
      updateDepthHUD();
      if (game.tech.lastInputAt > 0) game.tech.lastInputAt += dt;
      game.fakeBite.timer -= dt;
      if (game.fakeBite.timer <= 0) {
        game.fakeBite.cooldown = 0.25;
        game.state = 'FISHING';
        updateHUD();
      }
    } else if (game.state === 'BITE') {
      updateDepthHUD();
      if (game.tech.lastInputAt > 0) game.tech.lastInputAt += dt;
      game.fight.biteTimer -= dt;
      const bPct = Math.max(0, Math.min(100, (game.fight.biteTimer / (game.fight.biteMax || 1.5)) * 100));
      document.getElementById('biteFill').style.width = `${bPct.toFixed(0)}%`;
      document.getElementById('biteTimeTxt').innerText = `${Math.max(0, game.fight.biteTimer).toFixed(1)}s`;
      if (game.fight.biteTimer <= 0) {
        scareFish(game.fight.fish);
        Audio.playErrorBeep();
        flashVignette('#f43f5e', 0.22);
        showBanner('💨 Demorou! O peixe fugiu!', 1.25);
        game.fight.fish = null;
        game.state = 'FISHING'; updateHUD();
      }
    } else if (game.state === 'FIGHTING') {
      const f = game.fight.fish;
      const tier = TIER_CFG[f.sp.tier] || TIER_CFG.MEDIUM;
      const reelMult = getReelMult(), tensMult = getTensionMult();

      if (game.fight.hookSlowTimer > 0) game.fight.hookSlowTimer = Math.max(0, game.fight.hookSlowTimer - dt);
      const isHookSlow = game.fight.hookSlowTimer > 0;
      const fdt = isHookSlow ? dt * 0.36 : dt;

      if (!padActive) {
        const kL = keys['KeyA'] || keys['ArrowLeft'];
        const kR = keys['KeyD'] || keys['ArrowRight'];
        if (kL && !kR) setKnob(-24, 0);
        else if (kR && !kL) setKnob(24, 0);
        else if (Math.abs(game.rodTilt) > 0.01) setKnob(0, 0);
      }

      if (game.fight.graceTimer > 0) game.fight.graceTimer = Math.max(0, game.fight.graceTimer - fdt);

      if (!game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        game.fight.dirTimer -= fdt;
        if (game.fight.dirTimer <= 0) {
          const prevDir = game.fight.fishDir;
          if (prevDir !== 0) game.fight.swapsInRound = (game.fight.swapsInRound || 0) + 1;
          const forceSwap = prevDir !== 0 && (game.fight.swapsInRound || 0) < (game.fight.reqSwapsInRound || 1);
          const effCalm = tier.calmChance * Math.max(0.58, 1 - getRarityIndex(f.sp) * 0.10);
          if (forceSwap && Math.random() < 0.75) {
            game.fight.fishDir = -prevDir;
          } else {
            const r = Math.random();
            game.fight.fishDir = r < effCalm ? 0 : (r < effCalm + (1 - effCalm) * 0.5 ? -1 : 1);
          }
          if (game.fight.fishDir === 0) {
            game.fight.swapsInRound = 0;
            game.fight.dirTimer = 1.9 + Math.random() * 1.1 + game.fight.calmBonus;
            game.fight.calmBonus = 0;
          } else {
            game.fight.dirTimer = getDirChangeInterval(f.sp, game.fight.catchRoll, game.fight.round);
            game.fight.burstTimer = 0.55;
            game.fight.graceTimer = getReactionWindow(f.sp, game.fight.catchRoll);
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 8, [0.85, 0.98, 1.0], 2.4);
            Audio.playSplash(false);
          }
        }
      }

      if (f.sp.canFightJump && !game.fight.isJumping && !game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        if (game.fight.chainJumpTimer > 0) {
          game.fight.chainJumpTimer -= fdt;
          if (game.fight.chainJumpTimer <= 0) {
            game.fight.isJumping = true;
            game.fight.jumpCritUsed = false;
            game.fight.airT = 0;
            game.fight.airDur = f.sp.specialMove === 'ETHER_GLIDE' ? 1.25 : 0.92;
            game.shakeTimer = 0.15; game.shakePower = 0.10;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: [1.0, 0.90, 0.35] });
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 10, [1.0, 0.92, 0.45], 2.9);
            Audio.playJumpExitSound();
          }
        } else {
          game.fight.jumpTimer -= fdt;
          if (game.fight.jumpTimer <= 0) {
            game.fight.isJumping = true;
            game.fight.jumpCritUsed = false;
            game.fight.airT = 0;
            game.fight.airDur = f.sp.specialMove === 'ETHER_GLIDE' ? 1.35 : 0.95;
            game.fight.jumpsLeft = (f.sp.specialMove === 'DOUBLE_JUMP' || f.sp.specialMove === 'ETHER_GLIDE') ? 1 : 0;
            game.fight.jumpTimer = 2.6 + Math.random() * 2.4;
            game.shakeTimer = 0.14; game.shakePower = 0.09;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.85, tint: [0.85, 0.98, 1.0] });
            spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 10, [0.85, 0.98, 1.0], 2.8);
            Audio.playJumpExitSound();
          }
        }
      }

      if (f.sp.specialMove === 'HEAVY_DIVE' && !game.fight.isJumping && !game.fight.heavyDive) {
        game.fight.diveCooldown -= fdt;
        if (game.fight.diveCooldown <= 0) {
          game.fight.heavyDive = true;
          game.fight.diveTimer = 2.3;
          game.fight.diveCooldown = 6.0 + Math.random() * 2.5;
          game.fight.fishDir = 0;
          Audio.playStoneRumble(0.6);
        }
      } else if ((f.sp.specialMove === 'RUNIC_SHOCK' || f.sp.specialMove === 'ARMOR_BRACE') && !game.fight.isJumping && !game.fight.heavyDive && !game.fight.runicShock && !game.fight.armorBrace) {
        game.fight.specialCooldown -= fdt;
        if (game.fight.specialCooldown <= 0) {
          if (f.sp.specialMove === 'RUNIC_SHOCK') {
            game.fight.runicShock = true;
            game.fight.shockTimer = 1.6;
            game.fight.shockClean = true;
            game.fight.specialCooldown = 5.2 + Math.random() * 2.0;
            game.fight.fishDir = 0;
            flashVignette('#22d3ee', 0.28);
          } else {
            game.fight.armorBrace = true;
            game.fight.braceTimer = 2.2;
            game.fight.braceDir = Math.random() < 0.5 ? -1 : 1;
            game.fight.burstTimer = 0.55;
            game.fight.specialCooldown = 5.4 + Math.random() * 2.0;
            game.fight.fishDir = 0;
            Audio.playStoneRumble(0.45);
            flashVignette('#fbbf24', 0.25);
          }
        }
      }

      const rIconEl = document.getElementById('reelIcon'), rLblEl = document.getElementById('reelLabel');
      const okTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.38;
      const wrongTilt = game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === -game.fight.fishDir && Math.abs(game.rodTilt) > 0.35;
      if (wrongTilt && game.fight.graceTimer > 0) game.fight.graceTimer = 0;
      const isRelieving = okTilt && !game.reeling;
      const jumpWindow = game.fight.isJumping && !game.fight.jumpCritUsed && game.fight.airT >= 0.08 && game.fight.airT <= 0.85;
      let isStraining = false;

      if (game.fight.heavyDive) {
        game.fight.diveTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '⚓'; rLblEl.innerText = 'SOLTE!';
        if (game.reeling) {
          isStraining = true;
          game.fight.tension += 40 * tensMult * fdt;
          game.fight.dist += 0.65 * fdt;
          Audio.playTensionWarn();
        } else {
          game.fight.tension -= 24 * fdt;
          game.fight.calmBonus = Math.min(1.8, game.fight.calmBonus + 0.65 * fdt);
        }
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          game.fight.wakeTimer = 0.09;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.72, tint: [0.35, 0.95, 1.0] });
          spawnSplashBurst(game.lure.x, 0.06, game.lure.z, 6, [0.75, 0.96, 1.0], 2.1);
        }
        if (game.fight.diveTimer <= 0) {
          game.fight.heavyDive = false;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.4 + game.fight.calmBonus;
          game.fight.calmBonus = 0;
        }
      } else if (game.fight.runicShock) {
        game.fight.shockTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '⚡'; rLblEl.innerText = 'SOLTE!';
        if (game.reeling) {
          isStraining = true;
          game.fight.shockClean = false;
          game.fight.tension += 42 * tensMult * fdt;
          Audio.playTensionWarn();
        } else {
          game.fight.tension -= 26 * fdt;
        }
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          game.fight.wakeTimer = 0.09;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.65, tint: [0.28, 0.98, 0.95] });
          spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 5, [0.35, 0.98, 0.95], 2.2, 'star');
        }
        if (game.fight.shockTimer <= 0) {
          game.fight.runicShock = false;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.0;
          if (game.fight.shockClean !== false) {
            game.fight.dist = Math.max(0.5, game.fight.dist - 1.8);
            Audio.playCounterSuccess();
            triggerImpactFlash('cyan', 0.30);
            flashVignette('#22d3ee', 0.28);
            if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
              advanceBattleRound(f, false);
            }
          }
        }
      } else if (game.fight.armorBrace) {
        game.fight.braceTimer -= fdt;
        reelBtn.className = 'reel-btn reel-btn-wait';
        rIconEl.innerText = '🛡️'; rLblEl.innerText = 'INCLINE!';
        if (Math.sign(game.rodTilt) === game.fight.braceDir && Math.abs(game.rodTilt) > 0.3) {
          game.fight.armorBrace = false;
          game.fight.braceTimer = 0;
          game.fight.fishDir = 0;
          game.fight.dirTimer = 2.2;
          game.fight.dist = Math.max(0.5, game.fight.dist - 2.2);
          game.fight.tension = Math.max(5, game.fight.tension - 12);
          Audio.playCritStrike();
          triggerImpactFlash('gold', 0.34);
          flashVignette('#fde047', 0.30);
          spawnSplashBurst(game.lure.x, 0.12, game.lure.z, 12, [1.0, 0.90, 0.35], 2.8, 'star');
          if (game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= getRoundTargetDist()) {
            advanceBattleRound(f, false);
          }
        } else {
          if (game.reeling) {
            isStraining = true;
            game.fight.tension += 34 * tensMult * fdt;
            game.fight.dist += 0.55 * fdt;
            Audio.playTensionWarn();
          } else {
            game.fight.tension -= 14 * fdt;
          }
          if (game.fight.braceTimer <= 0) {
            game.fight.armorBrace = false;
            game.fight.fishDir = 0;
            game.fight.dirTimer = 1.9;
          }
        }
      } else if (game.fight.fishDir === 0) {
        game.fight.lastOkTilt = false;
        reelBtn.className = jumpWindow ? 'reel-btn reel-btn-crit' : 'reel-btn reel-btn-pull';
        rIconEl.innerText = jumpWindow ? '⚡' : '🟢'; rLblEl.innerText = jumpWindow ? 'CRÍTICO!' : 'PUXAR!';
        if (game.reeling) {
          const prevDist = game.fight.dist;
          const powerResist = Math.max(0.75, 1.0 - Math.max(0, (f.sp.power || 1.0) - 0.85) * 0.14);
          game.fight.dist -= tier.reelRate * reelMult * powerResist * fdt;
          game.fight.tension += 8.2 * tensMult * fdt;
          Audio.playReelTick(Math.max(0, 1 - game.fight.dist / 25));
          game.fight.wakeTimer -= fdt;
          if (game.fight.wakeTimer <= 0) {
            game.fight.wakeTimer = 0.11;
            game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.48, tint: [0.85, 0.98, 1.0] });
            spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 2, [0.9, 0.98, 1.0], 1.5, 'drop');
          }
          const rTarget = getRoundTargetDist();
          if (prevDist > 0.45 && game.fight.round < (game.fight.totalRounds || 1) && game.fight.dist <= rTarget) {
            advanceBattleRound(f, true);
          }
        } else { game.fight.tension -= 24 * fdt; }
      } else {
        reelBtn.className = jumpWindow ? 'reel-btn reel-btn-crit' : 'reel-btn reel-btn-wait';
        rIconEl.innerText = jumpWindow ? '⚡' : '✋'; rLblEl.innerText = jumpWindow ? 'CRÍTICO!' : 'SOLTE!';
        if (isRelieving) {
          if (!game.fight.lastOkTilt) {
            Audio.playCounterSuccess();
            flashVignette('#22d3ee', 0.2);
          }
          game.fight.lastOkTilt = true;
          game.fight.tension -= 28 * fdt;
          game.fight.dirTimer -= 1.2 * fdt;
          game.fight.calmBonus = Math.min(1.2, game.fight.calmBonus + 0.5 * fdt);
        } else {
          game.fight.lastOkTilt = false;
          if (isHookSlow || game.fight.graceTimer > 0) {
            Audio.playDragClick(game.fight.tension);
          } else {
            isStraining = true;
            const rIdx = getRarityIndex(f.sp);
            const sizeScale = getFishSizeFactor(f.sp, game.fight.catchRoll);
            const basePen = game.reeling ? (tier.penReel * 1.45) : (tier.penIdle * 1.85);
            const raritySizeMult = (1 + rIdx * 0.24) * Math.pow(sizeScale, 0.65) * (wrongTilt ? 1.38 : 1.0);
            const dragPull = (tier.dragPull || 0.65) * (game.reeling ? 1.25 : 0.90) * Math.pow(sizeScale, 0.4);
            game.fight.tension += basePen * raritySizeMult * tensMult * fdt;
            game.fight.dist += dragPull * fdt;
            Audio.playDragClick(game.fight.tension);
            if (game.reeling) Audio.playTensionWarn();
          }
        }
      }

      const pullDir = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
      game.fight.burstTimer = Math.max(0, (game.fight.burstTimer || 0) - fdt);
      if (pullDir !== 0 && !game.fight.heavyDive && !game.fight.runicShock) {
        const burstMult = game.fight.burstTimer > 0 ? 1.55 : 1.0;
        const targetVel = pullDir * (1.55 + (f.sp.speed || 1.0) * 0.35) * burstMult * (isRelieving ? 0.68 : 1.0);
        game.fight.sideVel = (game.fight.sideVel || 0) + (targetVel - (game.fight.sideVel || 0)) * Math.min(1, fdt * 9.5);
        const swimWeave = Math.sin(t * 8.5) * 0.28;
        game.fight.sideOffset = Math.max(-2.4, Math.min(2.4, game.fight.sideOffset + (game.fight.sideVel + swimWeave) * fdt));
        game.fight.wakeTimer -= fdt;
        if (game.fight.wakeTimer <= 0) {
          const isHeavyBurst = f.sp.big || f.sp.type === 'LENDÁRIO' || game.fight.burstTimer > 0;
          game.fight.wakeTimer = isHeavyBurst ? 0.07 : 0.11;
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: isHeavyBurst ? 0.72 : 0.58, tint: game.fight.armorBrace ? [1.0, 0.88, 0.32] : (isHeavyBurst ? [0.75, 0.98, 1.0] : [0.95, 1.0, 1.0]) });
          const sprayCnt = isHeavyBurst ? 3 : 2;
          for (let si = 0; si < sprayCnt; si++) {
            const latSpread = (si === 0 ? -1 : 1) * (0.4 + Math.random() * 0.6);
            game.particles.push({
              x: game.lure.x + (Math.random() - 0.5) * 0.2, y: 0.08, z: game.lure.z + (Math.random() - 0.5) * 0.2,
              vx: -pullDir * (1.5 + Math.random() * 1.1), vy: 1.5 + Math.random() * 1.0, vz: latSpread,
              life: 0.42, maxLife: 0.45, drop: true, tint: game.fight.armorBrace ? [1.0, 0.90, 0.45] : [0.9, 0.98, 1.0]
            });
          }
        }
      } else {
        game.fight.sideVel = (game.fight.sideVel || 0) * Math.max(0, 1 - fdt * 6.0);
        if (game.reeling && !game.fight.heavyDive && !game.fight.runicShock) {
          game.fight.sideOffset *= Math.max(0, 1 - 1.65 * fdt);
        } else {
          game.fight.sideOffset = Math.max(-2.4, Math.min(2.4, game.fight.sideOffset + Math.sin(t * 3.4) * 0.32 * fdt));
        }
      }

      if (game.fight.heavyDive) {
        game.fight.diveDepth = Math.min(0.92, (game.fight.diveDepth || 0) + 2.4 * fdt);
      } else {
        game.fight.diveDepth = Math.max(0, (game.fight.diveDepth || 0) - 2.6 * fdt);
      }

      if (game.fight.tension > 75) Audio.playTensionWarn();
      if (game.fight.tension >= 80) Audio.playTensionHeartbeat(game.fight.tension);
      Audio.setBattleTension(game.fight.tension / 100);
      Audio.updateLineTensionAudio(true, game.fight.tension, isStraining || game.fight.tension > 75, isRelieving);

      game.fight.tension = Math.max(0, Math.min(100, game.fight.tension));
      game.fight.dist = Math.max(0, Math.min(Math.max(35, (game.fight.startDist || 12) + 8), game.fight.dist));
      const wd = game.fight.startDist > 0.01 ? game.fight.startWDist * (game.fight.dist / game.fight.startDist) : game.fight.dist;
      const ancF = isSailingBoat()
        ? { x: game.boat.x + game.fight.dirX * 0.95, z: game.boat.z + game.fight.dirZ * 0.95 }
        : getLureAnchor(game.lure.x, game.lure.z);
      const rawLureX = ancF.x + game.fight.dirX * wd + (-game.fight.dirZ) * game.fight.sideOffset;
      const rawLureZ = ancF.z + game.fight.dirZ * wd + (game.fight.dirX) * game.fight.sideOffset;
      const clLure = clampToRiver(rawLureX, rawLureZ);
      game.lure.x = clLure.x;
      game.lure.z = clLure.z;

      if (game.fight.isJumping) {
        game.fight.airT += fdt / game.fight.airDur;
        if (game.fight.airT >= 1.0) {
          game.fight.isJumping = false;
          game.lure.y = -0.15;
          f.y = f.sp.y - (game.fight.diveDepth || 0) * 0.65;
          if (game.fight.jumpsLeft > 0) {
            game.fight.jumpsLeft = 0;
            game.fight.chainJumpTimer = 0.32;
          }
          game.extraRings.push({ x: game.lure.x, z: game.lure.z, life: 0.95, tint: [0.9, 1.0, 1.0] });
          spawnSplashBurst(game.lure.x, 0.05, game.lure.z, 12, [0.85, 0.98, 1.0], 2.7);
          Audio.playSplash(true);
        } else {
          const jumpY = Math.sin(game.fight.airT * Math.PI) * 1.45;
          game.lure.y = jumpY;
          f.y = jumpY;
          f.jumpT = game.fight.airT;
        }
      } else {
        game.lure.y = -0.15 + Math.sin(t * 18) * 0.05;
        f.y = f.sp.y - (game.fight.diveDepth || 0) * 0.65;
      }

      f.x = game.lure.x; f.z = game.lure.z; f.dir = pullDir || f.dir || -1;

      document.getElementById('hudDistance').innerText = `${game.fight.dist.toFixed(1)}m (${game.fight.round || 1}/${game.fight.totalRounds || 1})`;
      const tf = document.getElementById('tensionFill');
      tf.style.height = `${game.fight.tension}%`;
      tf.className = game.fight.tension > 75 ? 'vmeter-fill bg-rose' : (game.fight.tension > 45 ? 'vmeter-fill bg-amber' : 'vmeter-fill bg-emerald');

      if (game.fight.dist <= 0.4) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        const catchData = game.fight.catchRoll || rollFishCatch(f.sp, game.perfectCast, game.inHotspot);
        game.fight.catchRoll = null;
        const wasPerfectSeq = Boolean(f.perfectSeq);
        if (wasPerfectSeq) {
          catchData.val = Math.round(catchData.val * 1.20);
          catchData.perfectSeq = true;
        }
        const wasPerfect = game.perfectCast;
        game.perfectCast = false;
        game.inHotspot = false;
        const echoIdNow = game.inEchoId || (getEchoAt(game.lure.x, game.lure.z)?.id || null);
        game.inEchoId = null;
        if (echoIdNow && !isFragmentFound(echoIdNow)) {
          const foundFrag = collectPastFragment(echoIdNow, 'fish');
          if (foundFrag) catchData.foundFragment = foundFrag;
        }
        if (!isSanctuary() && !game.woodBoatRepaired && game.woodPlanks < WOOD_PLANKS_NEEDED && Math.random() < 0.80) {
          if (awardWoodPlank(game.lure.x, game.lure.z, 'fish')) {
            catchData.foundWoodPlank = true;
          }
        }
        const rec = recordBestiary(catchData);
        const baseXp = f.sp.tier === 'HARD' ? 75 : (f.sp.tier === 'MEDIUM' ? 45 : 25);
        const gradeXp = catchData.grade === 'Troféu 👑' ? 35 : (catchData.grade === 'Grande ★' ? 15 : 0);
        const typeXp = f.sp.type === 'LENDÁRIO' ? 65 : (f.sp.type === 'ÚNICO' ? 28 : (f.sp.type === 'RARO' ? 12 : 0));
        let xpGain = baseXp + gradeXp + typeXp + (wasPerfect ? 10 : 0) + (rec.isNew ? 40 : 0) + (rec.isRecord ? 15 : 0);
        if (wasPerfectSeq) xpGain = Math.round(xpGain * 1.20);
        grantXp(xpGain, 'catch');
        flashVignette('#fbbf24', 0.4);
        if (catchData.grade === 'Troféu 👑' || f.sp.type === 'LENDÁRIO' || f.sp.type === 'ÚNICO' || rec.isRecord) {
          triggerImpactFlash('gold', 0.50);
        }
        spawnSplashBurst(game.lure.x, 0.08, game.lure.z, 12, [0.85, 0.96, 1.0], 2.5, 'drop');
        if (catchData.grade !== 'Normal' || f.sp.type !== 'COMUM' || rec.isRecord) {
          spawnSplashBurst(game.lure.x, 0.14, game.lure.z, 10, f.sp.type === 'LENDÁRIO' ? [0.45, 0.98, 0.95] : [1.0, 0.90, 0.35], 2.9, 'star');
        }
        game.bucket.push(catchData);
        game.fishes = game.fishes.filter(x => x !== f);
        if (f.isLegendary) game.legendary.cooldown = 22 + Math.random() * 14;
        advanceOrderProgress(catchData);
        checkBestiaryMilestones();
        saveProgress();
        setTimeout(() => { replenishOneFish(true); replenishOneFish(true); }, 550);
        enterShowcase(f.sp, catchData, rec, xpGain);
      } else if (game.fight.tension >= 100) {
        Audio.setBattleMusic(false);
        Audio.updateLineTensionAudio(false, 0, false, false);
        game.fight.catchRoll = null;
        game.perfectCast = false;
        game.inEchoId = null;
        game.shakeTimer = 0.25; game.shakePower = 0.16;
        flashVignette('#f43f5e', 0.45);
        game.state = 'IDLE'; game.reeling = false; game.camRestoreTimer = 1.2;
        game.player.missReactTimer = 0.95;
        if (Audio.playFishEscape) Audio.playFishEscape();
        Audio.playPluck(110, 0.35, 0.09);
        showBanner('💔 LINHA ARREBENTOU!', 1.5);
        updateHUD();
      }
    } else if (game.state === 'SHOWCASE') {
      Audio.updateLineTensionAudio(false, 0, false, false);
      game.showcase.elapsed = (game.showcase.elapsed || 0) + dt;
      const cdNow = game.showcase.catchData;
      const spNow = (cdNow && cdNow.sp) || game.showcase.sp;
      const recNow = game.showcase.rec;
      if (cdNow && spNow) {
        const isHigh = cdNow.grade === 'Troféu 👑' || spNow.type === 'LENDÁRIO' || (recNow && recNow.isRecord);
        const isMid = cdNow.grade === 'Grande ★' || spNow.type === 'ÚNICO' || spNow.type === 'RARO';
        if (isHigh || isMid) {
          game.showcaseSparkTimer -= dt;
          if (game.showcaseSparkTimer <= 0) {
            game.showcaseSparkTimer = isHigh ? 0.10 : (spNow.type === 'ÚNICO' ? 0.18 : 0.30);
            const sTint = spNow.type === 'LENDÁRIO'
              ? [0.42, 0.98, 0.96]
              : (spNow.type === 'RARO' && !isHigh ? [0.42, 0.88, 1.0] : [1.0, 0.88, 0.32]);
            game.particles.push({
              x: game.player.x + (Math.random() - 0.5) * 1.15,
              y: game.player.y + 0.55 + Math.random() * 0.75,
              z: game.player.z + (Math.random() - 0.5) * 1.15,
              vx: (Math.random() - 0.5) * 0.45, vy: 1.15 + Math.random() * 0.55, vz: (Math.random() - 0.5) * 0.45,
              life: 0.62, maxLife: 0.62, ember: true, star: true, tint: sTint
            });
          }
        }
      }
    } else {
      Audio.updateLineTensionAudio(false, 0, false, false);
    }

    // Update feedback vignette overlay
    const vig = document.getElementById('feedbackVignette');
    if (game.state === 'FIGHTING' && game.fight.tension > 72) {
      const pulse = 0.25 + ((game.fight.tension - 72) / 28) * 0.45 * (0.65 + 0.35 * Math.sin(t * 14));
      vig.style.boxShadow = `inset 0 0 54px rgba(244, 63, 94, ${pulse.toFixed(2)})`;
    } else if (game.vignetteFlash.timer > 0 && game.vignetteFlash.color) {
      const op = Math.min(0.65, game.vignetteFlash.timer * 1.6);
      vig.style.boxShadow = `inset 0 0 46px ${game.vignetteFlash.color}${Math.round(op * 255).toString(16).padStart(2, '0')}`;
    } else {
      vig.style.boxShadow = 'none';
    }

    // Waterfall Golem Awakening Event Sequence
    const ge = game.golemEvent;
    if (ge.phase === 'LEVER_PULL') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 0.9);
      ge.leverAngle = -0.58 + (p * p * (3 - 2 * p)) * 1.16;
      if (ge.t >= 0.9) {
        ge.phase = 'OPENING'; ge.t = 0; ge.dustTimer = 0;
        showBanner('⛰️ O chão próximo à cachoeira está se abrindo...', 2.2);
      }
    } else if (ge.phase === 'OPENING') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 2.5);
      ge.doorOpen = p * p * (3 - 2 * p);
      ge.runeGlow = 0.15 + p * 0.35;
      game.shakeTimer = 0.1; game.shakePower = 0.07;
      Audio.playStoneRumble(0.75);
      ge.dustTimer -= dt;
      if (ge.dustTimer <= 0) {
        ge.dustTimer = 0.12;
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 2.4, 0.12, GOLEM_POS.z + (Math.random() - 0.5) * 1.6, 5, [0.72, 0.58, 0.45], 1.8);
      }
      if (ge.t >= 2.5) {
        ge.phase = 'RISING'; ge.t = 0; ge.dustTimer = 0;
        showBanner('✨ Algo colossal desperta das profundezas...', 2.4);
      }
    } else if (ge.phase === 'RISING') {
      ge.t += dt;
      const p = Math.min(1, ge.t / 4.2);
      ge.riseT = p * p * (3 - 2 * p);
      ge.runeGlow = 0.50 + ge.riseT * 0.50;
      game.shakeTimer = 0.1; game.shakePower = 0.095;
      Audio.playStoneRumble(0.95);
      ge.dustTimer -= dt;
      if (ge.dustTimer <= 0) {
        ge.dustTimer = 0.11;
        spawnSplashBurst(GOLEM_POS.x + (Math.random() - 0.5) * 2.6, 0.15, GOLEM_POS.z + (Math.random() - 0.5) * 1.8, 6, [0.68, 0.88, 0.92], 2.2);
      }
      if (ge.t >= 4.2) {
        ge.phase = 'AWAKENED'; ge.riseT = 1.0; ge.t = 0;
        game.legendary.cooldown = Math.min(game.legendary.cooldown, 3.5);
        Audio.playGolemAwaken();
        triggerImpactFlash('cyan', 0.55);
        flashVignette('#22d3ee', 0.45);
        spawnSplashBurst(GOLEM_POS.x, 0.2, GOLEM_POS.z, 20, [0.32, 0.98, 0.95], 3.4);
        showBanner('⛰️ O GOLEM DESPERTOU! O Poço da Cachoeira vibra...', 2.8);
        saveProgress();
        game.camRestoreTimer = 1.8;
      }
    } else if (ge.phase === 'AWAKENED') {
      ge.runeGlow = 0.82 + 0.18 * Math.sin(t * 2.4);
    }
    updateBellEvent(dt);

    if (game.biomeTravel.active) {
      game.biomeTravel.t += rawDt;
      if (game.biomeTravel.phase === 'OUT' && game.biomeTravel.t >= 0.34) {
        const tgt = game.biomeTravel.target;
        applyBiomeSwitch(tgt);
        game.biomeTravel.phase = 'IN';
        game.biomeTravel.t = 0;
        if (titleFadeEl) titleFadeEl.classList.remove('active');
      } else if (game.biomeTravel.phase === 'IN' && game.biomeTravel.t >= 0.34) {
        game.biomeTravel = { active: false, target: null, phase: 'IDLE', t: 0 };
      }
    }

    // Dynamic Camera Zoom / Exploration Tracking (Title Screen, 3rd Person & 1st Person Auto-Track)
    if (game.titleScreen) {
      game.titleTimer += rawDt;
      if (game.titleFadePhase === 'IDLE' && game.titleTimer >= 7.5) {
        game.titleTimer = 0;
        switchTitleScene();
      } else if (game.titleFadePhase === 'OUT') {
        game.titleFadeT += rawDt;
        if (game.titleFadeT >= 0.52) {
          setTimePhase(game.titleTargetNight ? 'NIGHT' : 'DAWN', true);
          game.titleTimer = 0;
          game.titleFadePhase = 'IN';
          game.titleFadeT = 0;
          applyTitleCamSnap(game.isNight);
          syncTitleUI();
          if (titleFadeEl) titleFadeEl.classList.remove('active');
        }
      } else if (game.titleFadePhase === 'IN') {
        game.titleFadeT += rawDt;
        if (game.titleFadeT >= 0.52) game.titleFadePhase = 'IDLE';
      }
      if (isSanctuary()) {
        camYaw = 0.45 + Math.sin(t * 0.14) * 0.22;
        camPitch = 0.38 + Math.cos(t * 0.11) * 0.03;
        camDist = 16.5 + Math.sin(t * 0.12) * 0.6;
        camTarget = [-3.5, 1.35, -3.5];
      } else if (game.isNight) {
        camYaw = -0.58 + Math.sin(t * 0.16) * 0.18;
        camPitch = 0.36 + Math.cos(t * 0.11) * 0.035;
        camDist = 13.2 + Math.sin(t * 0.12) * 0.5;
        camTarget = [-3.0, 1.15, -2.1];
      } else {
        camYaw = 0.50 + Math.sin(t * 0.16) * 0.16;
        camPitch = 0.34 + Math.sin(t * 0.11) * 0.035;
        camDist = 13.8 + Math.cos(t * 0.12) * 0.5;
        camTarget = [-1.4, 1.05, -0.4];
      }
    } else {
      // Advance Estaleiro do Ark / Barco Turbina animation, sparks & exhaust jets
      const sf = game.shipyardFocus;
      const boatStNow = getInstalledBoatStage();
      if (sf.popTimer > 0) sf.popTimer = Math.max(0, sf.popTimer - dt);
      if (sf.revTimer > 0) sf.revTimer = Math.max(0, sf.revTimer - dt);
      if (sf.active) {
        sf.timer -= dt;
        if (sf.timer <= 0) {
          sf.active = false;
          sf.timer = 0;
          game.camRestoreTimer = 1.1;
        }
      }
      if (!isSanctuary() && boatStNow >= 7) {
        const rpm = sf.revTimer > 0 ? 22.0 : (boatStNow >= 10 ? 11.5 : 3.2);
        sf.rotorAngle = (sf.rotorAngle + dt * rpm) % (Math.PI * 2);
      }
      if (!isSanctuary() && (sf.revTimer > 0 || sf.popTimer > 0 || boatStNow >= 10)) {
        sf.sparkTimer = (sf.sparkTimer || 0) - dt;
        const interval = sf.revTimer > 0 ? 0.055 : (sf.popTimer > 0 ? 0.08 : 0.16);
        if (sf.sparkTimer <= 0) {
          sf.sparkTimer = interval;
          const syC = Math.cos(SHIPYARD_YAW), syS = Math.sin(SHIPYARD_YAW);
          if (sf.revTimer > 0 || boatStNow >= 10) {
            [-0.88, 0.88].forEach(lx => {
              const lz = 1.02;
              const wx = SHIPYARD_POS.x + lx * syC + lz * syS;
              const wz = SHIPYARD_POS.z - lx * syS + lz * syC;
              const jetSpd = sf.revTimer > 0 ? 2.4 : 1.15;
              game.particles.push({
                x: wx + (Math.random() - 0.5) * 0.08,
                y: SHIPYARD_POS.y + 0.64 + (Math.random() - 0.5) * 0.08,
                z: wz + (Math.random() - 0.5) * 0.08,
                vx: syS * jetSpd + (Math.random() - 0.5) * 0.25,
                vy: 0.25 + Math.random() * 0.35,
                vz: syC * jetSpd + (Math.random() - 0.5) * 0.25,
                life: 0.48, maxLife: 0.48, ember: true, star: sf.revTimer > 0,
                tint: sf.revTimer > 0 ? [0.42, 0.96, 1.0] : [0.78, 0.95, 1.0]
              });
            });
          }
          if (sf.popTimer > 0) {
            game.particles.push({
              x: SHIPYARD_POS.x + (Math.random() - 0.5) * 1.1,
              y: SHIPYARD_POS.y + 0.72 + Math.random() * 0.45,
              z: SHIPYARD_POS.z + (Math.random() - 0.5) * 1.1,
              vx: (Math.random() - 0.5) * 1.1, vy: 1.4 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 1.1,
              life: 0.52, maxLife: 0.52, ember: true, star: true, tint: [1.0, 0.86, 0.32]
            });
          }
        }
      }
      if (!dragging) {
      const k = 1 - Math.exp(-3.4 * dt);
      if (fpMode) {
        const eyeX = game.player.x, eyeY = game.player.y + 1.38, eyeZ = game.player.z;
        if (sf.active && !isSanctuary()) {
          const dx = SHIPYARD_POS.x - eyeX, dy = (SHIPYARD_POS.y + 0.72) - eyeY, dz = SHIPYARD_POS.z - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (game.bellEvent.phase === 'TOLLING') {
          const dx = BELL_TOWER_POS.x - eyeX, dy = 2.6 - eyeY, dz = BELL_TOWER_POS.z - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (ge.phase === 'LEVER_PULL' || ge.phase === 'OPENING' || ge.phase === 'RISING') {
          const dx = GOLEM_POS.x - eyeX, dy = (1.35 + ge.riseT * 1.25) - eyeY, dz = GOLEM_POS.z - eyeZ;
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k);
          fpPitch += (Math.atan2(dy, Math.hypot(dx, dz) || 1) - fpPitch) * k;
        } else if (game.state === 'FIGHTING') {
          const dx = game.lure.x - eyeX, dy = Math.max(0.0, game.lure.y) - eyeY, dz = game.lure.z - eyeZ;
          const targetPitch = Math.max(-0.75, Math.min(0.45, Math.atan2(dy, Math.hypot(dx, dz) || 1)));
          fpYaw = lerpAngle(fpYaw, Math.atan2(-dx, -dz), k * 0.85);
          fpPitch += (targetPitch - fpPitch) * (k * 0.85);
        }
      } else if (sf.active && !isSanctuary()) {
        camTarget[0] += ((SHIPYARD_POS.x + 0.25) - camTarget[0]) * k;
        camTarget[1] += ((SHIPYARD_POS.y + 0.72) - camTarget[1]) * k;
        camTarget[2] += ((SHIPYARD_POS.z + 0.05) - camTarget[2]) * k;
        camDist += ((sf.isFinal ? 5.6 : 5.1) - camDist) * k;
        camPitch += (0.34 - camPitch) * k;
        camYaw = lerpAngle(camYaw, 0.42, k);
      } else if (game.bellEvent.phase === 'TOLLING') {
        camTarget[0] += ((BELL_TOWER_POS.x + 1.2) - camTarget[0]) * k;
        camTarget[1] += (2.35 - camTarget[1]) * k;
        camTarget[2] += ((BELL_TOWER_POS.z + 1.6) - camTarget[2]) * k;
        camDist += (12.2 - camDist) * k;
        camPitch += (0.26 - camPitch) * k;
        camYaw = lerpAngle(camYaw, 0.42, k);
      } else if (ge.phase === 'LEVER_PULL' || ge.phase === 'OPENING' || ge.phase === 'RISING') {
        camTarget[0] += ((GOLEM_POS.x + 0.9) - camTarget[0]) * k;
        camTarget[1] += ((1.25 + ge.riseT * 1.15) - camTarget[1]) * k;
        camTarget[2] += ((GOLEM_POS.z + 0.6) - camTarget[2]) * k;
        camDist += (11.5 - camDist) * k;
        camPitch += (0.30 - camPitch) * k;
        camYaw += (0.28 - camYaw) * k;
      } else if (game.state === 'FIGHTING') {
        const isLegFight = !!(game.fight.fish && game.fight.fish.sp.type === 'LENDÁRIO');
        const sep = Math.hypot(game.player.x - game.lure.x, game.player.z - game.lure.z);
        const dtX = game.player.x * 0.53 + game.lure.x * 0.47;
        const dtZ = game.player.z * 0.53 + game.lure.z * 0.47;
        const zoomDrama = Math.max(0, (game.fight.tension - 55) / 45) * 0.28 + (game.fight.isJumping ? 0.20 : 0);
        const baseDist = isLegFight
          ? Math.max(3.3, Math.min(6.4, 2.85 + sep * 0.58))
          : Math.max(3.5, Math.min(6.6, 2.95 + sep * 0.60));
        const desiredDist = Math.max(3.1, baseDist - zoomDrama);
        const targetY = game.player.y + (isLegFight ? 0.05 : 0.12);
        const targetPitch = isLegFight ? 0.15 : 0.19;
        const camK = isLegFight ? Math.min(1, k * 1.25) : Math.min(1, k * 1.15);
        camTarget[0] += (dtX - camTarget[0]) * camK;
        camTarget[1] += (targetY - camTarget[1]) * camK;
        camTarget[2] += (dtZ - camTarget[2]) * camK;
        camDist += (desiredDist - camDist) * camK;
        camPitch += (targetPitch - camPitch) * camK;
      } else if (game.state === 'SHOWCASE') {
        const cdCam = game.showcase.catchData;
        const spCam = game.showcase.sp;
        const cmCam = (cdCam && cdCam.cm) || (spCam && (spCam.avgCm || spCam.baseCm)) || 30;
        const pTier = game.showcase.poseTier || getShowcasePoseTier(spCam, cmCam);
        const tYaw = game.showcase.camYaw !== undefined ? game.showcase.camYaw : 0.44;
        const srX = Math.cos(tYaw), srZ = -Math.sin(tYaw);
        let shiftR = 0.38, tY = game.player.y + 0.96, tDist = 3.15, tPitch = 0.14;
        if (pTier === 'MEDIUM') {
          shiftR = 0.44;
          tY = game.player.y + 0.88;
          tDist = 3.70 + Math.min(0.65, Math.max(0, cmCam - 35) * 0.008);
          tPitch = 0.15;
        } else if (pTier === 'GIANT') {
          shiftR = 0.34;
          tY = game.player.y + 1.12 + Math.min(0.45, Math.max(0, cmCam - 100) * 0.0022);
          tDist = 4.95 + Math.min(1.35, Math.max(0, cmCam - 100) * 0.0055);
          tPitch = 0.14;
        }
        camTarget[0] += ((game.player.x + srX * shiftR) - camTarget[0]) * k;
        camTarget[1] += (tY - camTarget[1]) * k;
        camTarget[2] += ((game.player.z + srZ * shiftR) - camTarget[2]) * k;
        camDist += (tDist - camDist) * k;
        camPitch += (tPitch - camPitch) * k;
        camYaw = lerpAngle(camYaw, tYaw, k);
      } else if (!game.rodEquipped) {
        const txP = isSailingBoat() ? game.boat.x : game.player.x;
        const tzP = isSailingBoat() ? game.boat.z : game.player.z;
        camTarget[0] += (txP - camTarget[0]) * k;
        camTarget[1] += ((game.player.y + 0.85) - camTarget[1]) * k;
        camTarget[2] += (tzP - camTarget[2]) * k;
        const tgtD = isSailingBoat() ? Math.max(9.5, Math.min(13.5, camDist)) : Math.max(7.2, Math.min(10.5, camDist));
        camDist += (tgtD - camDist) * k * 0.3;
      } else if (game.camRestoreTimer > 0 && game.savedCam) {
        game.camRestoreTimer = Math.max(0, game.camRestoreTimer - dt);
        camTarget[0] += (game.savedCam.target[0] - camTarget[0]) * k;
        camTarget[1] += (game.savedCam.target[1] - camTarget[1]) * k;
        camTarget[2] += (game.savedCam.target[2] - camTarget[2]) * k;
        camDist += (game.savedCam.dist - camDist) * k;
        camPitch += (game.savedCam.pitch - camPitch) * k;
        camYaw += (game.savedCam.yaw - camYaw) * k;
      }
      }
    }

    let desiredFov = 50.0;
    if (game.state === 'FIGHTING') {
      desiredFov = (game.fight.isJumping || game.fight.tension > 70) ? 40.5 : 43.0;
    } else if (game.state === 'SHOWCASE') {
      const sTier = game.showcase.poseTier || 'SMALL';
      desiredFov = sTier === 'GIANT' ? 44.5 : (sTier === 'MEDIUM' ? 43.0 : 42.0);
    }
    camFov += (desiredFov - camFov) * Math.min(1, rawDt * 4.5);

    const phaseNow = getTimePhase();
    const isRain = game.weather.type === 'RAIN';
    const biomeKey = isSanctuary() ? 'sanctuary' : 'canyon';
    const pTarget = LIGHT_PRESETS[biomeKey][phaseNow] || LIGHT_PRESETS[biomeKey].DAY;
    const fogTarget = isRain ? pTarget.fogRain : pTarget.fog;
    if (!game.lightCur || game.lightCur.biome !== biomeKey || game.lightSnap) {
      game.lightCur = {
        biome: biomeKey,
        fog: [...fogTarget],
        sunDir: [...pTarget.sunDir],
        sun: [...pTarget.sun],
        amb: [...pTarget.amb],
        lantern: [...pTarget.lantern],
        sunX: pTarget.sunX,
        sunY: pTarget.sunY,
        sunTint: [...pTarget.sunTint],
        cloudTint: [...pTarget.cloudTint],
        waterTint: [...pTarget.waterTint],
        distTint: [...pTarget.distTint],
        glintTint: [...pTarget.glintTint],
        shaftTint: [...pTarget.shaftTint],
        shaftAlpha: pTarget.shaftAlpha,
        lanternScale: pTarget.lanternScale,
        nightK: pTarget.nightK
      };
      game.lightSnap = false;
    } else {
      const lk = Math.min(1, rawDt * 2.4);
      const lerp3 = (cur, tgt) => {
        cur[0] += (tgt[0] - cur[0]) * lk;
        cur[1] += (tgt[1] - cur[1]) * lk;
        cur[2] += (tgt[2] - cur[2]) * lk;
      };
      const lc0 = game.lightCur;
      lerp3(lc0.fog, fogTarget);
      lerp3(lc0.sunDir, pTarget.sunDir);
      lerp3(lc0.sun, pTarget.sun);
      lerp3(lc0.amb, pTarget.amb);
      lerp3(lc0.lantern, pTarget.lantern);
      lerp3(lc0.sunTint, pTarget.sunTint);
      lerp3(lc0.cloudTint, pTarget.cloudTint);
      lerp3(lc0.waterTint, pTarget.waterTint);
      lerp3(lc0.distTint, pTarget.distTint);
      lerp3(lc0.glintTint, pTarget.glintTint);
      lerp3(lc0.shaftTint, pTarget.shaftTint);
      lc0.sunX += (pTarget.sunX - lc0.sunX) * lk;
      lc0.sunY += (pTarget.sunY - lc0.sunY) * lk;
      lc0.shaftAlpha += (pTarget.shaftAlpha - lc0.shaftAlpha) * lk;
      lc0.lanternScale += (pTarget.lanternScale - lc0.lanternScale) * lk;
      lc0.nightK += (pTarget.nightK - lc0.nightK) * lk;
    }
    const lc = game.lightCur;
    const flicker = 0.86 + 0.14 * (Math.sin(t * 13) * 0.6 + Math.sin(t * 29) * 0.4);
    const byC = Math.cos(game.boat.yaw), byS = Math.sin(game.boat.yaw);
    const boatLanternWx = game.boat.x + (-0.22) * byC + (-0.60) * byS;
    const boatLanternWz = game.boat.z - (-0.22) * byS + (-0.60) * byC;

    gl.clearColor(lc.fog[0], lc.fog[1], lc.fog[2], 1);
    gl.uniform3f(loc.uFogColor, lc.fog[0], lc.fog[1], lc.fog[2]);
    gl.uniform3f(loc.uSunDir, lc.sunDir[0], lc.sunDir[1], lc.sunDir[2]);
    gl.uniform3f(loc.uSunColor, lc.sun[0], lc.sun[1], lc.sun[2]);
    gl.uniform3f(loc.uAmbientColor, lc.amb[0], lc.amb[1], lc.amb[2]);
    gl.uniform3f(loc.uLanternColor, lc.lantern[0], lc.lantern[1], lc.lantern[2]);
    if (isSanctuary()) {
      gl.uniform3f(loc.uLanternPos, boatLanternWx, 0.72, boatLanternWz);
      const dockInt = lc.lanternScale * flicker;
      gl.uniform3f(loc.uCampfirePos, 11.66, 1.78, 9.60);
      gl.uniform3f(loc.uCampfireColor, 1.0 * dockInt, 0.74 * dockInt, 0.26 * dockInt);
    } else {
      gl.uniform3f(loc.uLanternPos, 0.65, 1.45, -2.35);
      const fireInt = (0.50 + lc.lanternScale * 0.65) * flicker;
      gl.uniform3f(loc.uCampfirePos, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.45, CAMPFIRE_POS.z);
      gl.uniform3f(loc.uCampfireColor, 1.0 * fireInt, 0.52 * fireInt, 0.16 * fireInt);
    }

    gl.uniform1f(loc.uFogStart, isRain ? 13.0 : 18.0); gl.uniform1f(loc.uFogEnd, isRain ? 38.0 : 54.0);
    const snapVal = game.gfxMode === 'PS1_CLASSIC' ? 2.0 : (game.gfxMode === 'HD_RETRO' ? 1.0 : 0.0);
    const ditherVal = game.gfxMode === 'PS1_CLASSIC' ? 1.0 : (game.gfxMode === 'HD_RETRO' ? 0.5 : 0.0);
    gl.uniform1f(loc.uPs1Snap, snapVal); gl.uniform1f(loc.uDither, ditherVal);
    gl.uniform1f(loc.uTime, t);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    let sx = 0, sy = 0;
    if (game.shakeTimer > 0) { sx = (Math.random() - 0.5) * game.shakePower; sy = (Math.random() - 0.5) * game.shakePower; }
    else if (game.state === 'FIGHTING' && game.fight.tension > 78) { sx = (Math.random() - 0.5) * 0.04; sy = (Math.random() - 0.5) * 0.04; }
    const cp = getCameraPose(t, sx, sy);
    if (Audio.updateSpatialAmbience) {
      const bucketWeight = game.bucket.reduce((acc, c) => acc + (c.kg || 0.4), 0);
      const inBoatAudio = isSailingBoat();
      Audio.updateSpatialAmbience({
        biome: game.biome,
        timePhase: getTimePhase(),
        weather: game.weather.type,
        dt: rawDt,
        playerX: game.player.x,
        playerZ: game.player.z,
        camRx: cp.rx,
        camRz: cp.rz,
        campfirePos: CAMPFIRE_POS,
        bucketPos: BUCKET_POS,
        waterfallPos: WATERFALL_POS,
        bellPos: BELL_TOWER_POS,
        bucketCount: game.bucket.length,
        bucketWeight,
        inBoat: inBoatAudio,
        boatSpeed: game.boat ? (game.boat.speed || 0) : 0,
        isTitle: game.titleScreen,
        isFighting: game.state === 'FIGHTING',
        isShowcase: game.state === 'SHOWCASE'
      });
    }
    const ex = cp.ex, ey = cp.ey, ez = cp.ez;
    const viewMat = M.look([cp.ex, cp.ey, cp.ez], [cp.tx, cp.ty, cp.tz], [0, 1, 0]);
    const projMat = M.persp(camFov, canvas.width / canvas.height, 0.2, 115.0);
    gl.uniform3f(loc.uCamPos, ex, ey, ez);
    gl.uniformMatrix4fv(loc.uView, false, viewMat);
    gl.uniformMatrix4fv(loc.uProj, false, projMat);
    updateTechFloatTexts(rawDt, M.mul(projMat, viewMat));

    if (fpMode && game.rodEquipped && (game.state === 'IDLE' || game.state === 'CHARGING')) {
      let nextKind = 'off';
      if (cp.fy < -0.04) {
        const tHit = -cp.ey / cp.fy;
        if (tHit > 0 && tHit < 75) {
          const hx = cp.ex + tHit * cp.fx, hz = cp.ez + tHit * cp.fz;
          const wbFp = getBiomeCfg().waterBounds;
          if (hx <= wbFp.maxX && hx >= wbFp.minX && hz >= wbFp.minZ && hz <= wbFp.maxZ) {
            const cl = clampToRiver(hx, hz);
            game.aim.x = cl.x; game.aim.z = cl.z;
            updateAimReqPower(); updateAimZoneHUD();
            const zInfo = getAimZoneInfo(cl.x, cl.z);
            if (zInfo.cls === 'aim-zone-oos') nextKind = 'off';
            else if (zInfo.cls === 'aim-zone-rune' || zInfo.cls === 'aim-zone-hot') nextKind = 'hot';
            else if (zInfo.cls === 'aim-zone-legend') nextKind = 'legend';
            else nextKind = 'water';
          }
        }
      }
      if (nextKind !== game.fpAimKind) {
        game.fpAimKind = nextKind;
        const fpCh = document.getElementById('fpCrosshair');
        fpCh.className = `fp-crosshair ${nextKind !== 'water' ? `fp-crosshair-${nextKind}` : ''}`;
      }
    }

    const drawSkyBill = (m, tImg, bx, by, bz, sxS, syS, alpha = 1, tint = [1, 1, 1]) => {
      const yaw = Math.atan2(ex - bx, ez - bz);
      const dy = ey - by, dh = Math.hypot(ex - bx, ez - bz) || 1;
      const pitch = -Math.atan2(dy, dh);
      drawMesh(m, tImg, M.mul(M.tr(bx, by, bz), M.mul(M.ry(yaw), M.mul(M.rx(pitch), M.sc(sxS, syS, 1)))), alpha, 0, 0, [0, 0], tint);
    };

    // 1. Living Sky Pass (Gradient Sky Dome + Sun / Moon / Stars / Drifting Clouds)
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.uniform1f(loc.uPlanetCurve, 0.0);
    gl.uniform1f(loc.uFogStart, 999.0); gl.uniform1f(loc.uFogEnd, 1000.0);
    const skyTex = phaseNow === 'NIGHT'
      ? tex.skyNight
      : (phaseNow === 'DAWN' ? tex.skyDawn : (phaseNow === 'DUSK' ? tex.skyDusk : tex.skyDay));
    drawMesh(meshes.skyDome, skyTex, M.tr(ex, ey - 2.0, ez), 1, 0, 0, [0, 0], isRain ? [0.72, 0.76, 0.82] : [1, 1, 1]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const skyR = 26.0;
    if (phaseNow !== 'NIGHT') {
      const sunBase = (phaseNow === 'DAWN' || phaseNow === 'DUSK') ? 7.4 : 6.4;
      const sunPulse = sunBase + Math.sin(t * 1.6) * 0.25;
      drawSkyBill(meshes.skyQuad, tex.sun, ex + lc.sunX * skyR, ey + lc.sunY * skyR, ez - 0.83 * skyR, sunPulse, sunPulse, 0.95, lc.sunTint);
      if (phaseNow === 'DAWN' || phaseNow === 'DUSK') {
        const starK = phaseNow === 'DUSK' ? 0.42 : 0.28;
        game.stars.forEach(s => {
          if (s.elev <= 0.34) return;
          const stX = ex + Math.sin(s.az) * Math.cos(s.elev) * skyR;
          const stY = ey + Math.sin(s.elev) * skyR;
          const stZ = ez + Math.cos(s.az) * Math.cos(s.elev) * skyR;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.spd + s.ph));
          drawSkyBill(meshes.skyQuad, tex.star, stX, stY, stZ, s.sz * tw * 0.9, s.sz * tw * 0.9, starK * tw, [0.95, 0.94, 1.0]);
        });
      }
      game.clouds.forEach(c => {
        const cx = ex + Math.sin(c.angle) * Math.cos(c.elev) * skyR;
        const cy = ey + Math.sin(c.elev) * skyR;
        const cz = ez + Math.cos(c.angle) * Math.cos(c.elev) * skyR;
        drawSkyBill(meshes.skyQuad, tex.cloud, cx, cy, cz, c.w, c.h, 0.78, lc.cloudTint);
      });
    } else {
      drawSkyBill(meshes.skyQuad, tex.moon, ex + lc.sunX * skyR, ey + lc.sunY * skyR, ez - 0.83 * skyR, 4.2, 4.2, 0.95);
      game.stars.forEach(s => {
        const stX = ex + Math.sin(s.az) * Math.cos(s.elev) * skyR;
        const stY = ey + Math.sin(s.elev) * skyR;
        const stZ = ez + Math.cos(s.az) * Math.cos(s.elev) * skyR;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.spd + s.ph));
        drawSkyBill(meshes.skyQuad, tex.star, stX, stY, stZ, s.sz * tw, s.sz * tw, 0.9 * tw, [0.85, 0.95, 1.0]);
      });
      game.clouds.slice(0, 5).forEach(c => {
        const cx = ex + Math.sin(c.angle) * Math.cos(c.elev) * skyR;
        const cy = ey + Math.sin(c.elev) * skyR;
        const cz = ez + Math.cos(c.angle) * Math.cos(c.elev) * skyR;
        drawSkyBill(meshes.skyQuad, tex.cloud, cx, cy, cz, c.w, c.h, 0.42, lc.cloudTint);
      });
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);

    const curveCx = camTarget[0] * 0.55 - 1.0, curveCz = camTarget[2] * 0.55;
    game.planetCurve = 0.00825;
    gl.uniform1f(loc.uPlanetCurve, 0.00825);
    gl.uniform2f(loc.uCurveCenter, curveCx, curveCz);

    const id = M.id();
    const boatBob = Math.sin(t * 2.1) * 0.026;
    const boatRoll = Math.sin(t * 1.7 + 0.6) * 0.025;
    const boatPitch = Math.cos(t * 1.9) * 0.018;
    const crystalTint = game.weather.type === 'ETHER_RAIN'
      ? [1.30, 1.60, 1.85]
      : [0.85 + 0.20 * lc.nightK, 1.05 + 0.30 * lc.nightK, 1.25 + 0.40 * lc.nightK];
    let mountedTrophies = [];

    if (isSanctuary()) {
      gl.uniform1f(loc.uFogStart, isRain ? 13.0 : 18.0); gl.uniform1f(loc.uFogEnd, isRain ? 36.0 : 52.0);
      drawMesh(meshes.sunkenFloor, tex.ground, id);
      drawMesh(meshes.sunkenCliffs, tex.mossRock, id);
      drawMesh(meshes.sunkenRuins, tex.ruinStone, id);
      const bellRunesTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.chronicleDone) ? [1.25, 1.38, 1.45] : [1, 1, 1];
      drawMesh(meshes.sunkenRunes, tex.runes, id, 1, 0, 0, [0, 0], bellRunesTint);
      drawMesh(meshes.sunkenCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], crystalTint);
      drawMesh(meshes.sunkenDockWood, tex.wood, id);
      drawMesh(meshes.sunkenDockLantern, tex.lantern, id, 1, 0, 0, [0, 0], [0.90 + 0.28 * lc.nightK, 0.85 + 0.11 * lc.nightK, 0.72 - 0.12 * lc.nightK]);
      const hasLegBell = game.fishes.some(f => f.isLegendary);
      const baseSway = Math.sin(t * 1.15) * (hasLegBell ? 0.14 : 0.045);
      const ritualSway = game.bellEvent.phase === 'TOLLING' ? Math.sin(t * 9.5) * game.bellEvent.swayAmp : 0;
      const bellSway = baseSway + ritualSway;
      const bellMat = M.mul(M.tr(BELL_TOWER_POS.x, BELL_TOWER_POS.y, BELL_TOWER_POS.z), M.rz(bellSway));
      drawMesh(meshes.sunkenBellBronze, tex.ancientBronze, bellMat);
      drawMesh(meshes.sunkenBellChime, tex.ancientBronze, id);
      const chimeOrbTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.bellRung) ? [1.35, 1.18, 0.55] : [0.35, 1.15, 1.18];
      drawMesh(meshes.sunkenBellChimeOrb, tex.robotCore, M.tr(0, Math.sin(t * 3.2) * 0.05, 0), 1, 0, 0, [0, 0], chimeOrbTint);
      const bellIconY = BELL_CHIME_POS.y + 1.05 + Math.sin(t * 3.0) * 0.08;
      const bellIconYaw = Math.atan2(ex - BELL_CHIME_POS.x, ez - BELL_CHIME_POS.z);
      drawMesh(meshes.shopIcon, tex.bellIcon, M.mul(M.tr(BELL_CHIME_POS.x, bellIconY, BELL_CHIME_POS.z), M.ry(bellIconYaw)), 1, 1);
      getActiveExploreRelics().forEach(rel => {
        const ry = (rel.spot.y || 0.42) + 0.48 + Math.sin(t * 2.8) * 0.12;
        const rMat = M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(t * 1.45));
        drawMesh(meshes.relicCrystal, tex.robotCore, rMat, 1, 0, 0, [0, 0], [1.18, 0.78, 1.35]);
        drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(-t * 1.9)));
      });
      if (!game.campaign.ruinSteleRead) {
        const steleIconY = RUIN_CLUE_POS.y + 1.35 + Math.sin(t * 2.8) * 0.07;
        const steleIconYaw = Math.atan2(ex - RUIN_CLUE_POS.x, ez - RUIN_CLUE_POS.z);
        drawMesh(meshes.shopIcon, tex.clueIcon, M.mul(M.tr(RUIN_CLUE_POS.x, steleIconY, RUIN_CLUE_POS.z), M.ry(steleIconYaw)), 1, 1);
      }

      const sailRoll = boatRoll + (game.boat.speed > 0.25 ? Math.sin(game.boat.oarPhase) * 0.032 : 0);
      const sailPitch = boatPitch - Math.min(0.055, game.boat.speed * 0.011);
      const liveBoatMat = M.mul(M.tr(game.boat.x, game.boat.y + boatBob, game.boat.z), M.mul(M.ry(game.boat.yaw), M.mul(M.rx(sailPitch), M.rz(sailRoll))));
      drawMesh(meshes.boatHull, tex.wood, liveBoatMat);
      drawMesh(meshes.boatTrim, tex.ancientBronze, liveBoatMat);
      const oarDip = game.boat.speed > 0.25 ? Math.sin(game.boat.oarPhase) * 0.14 : 0;
      const liveOarMat = M.mul(liveBoatMat, M.rx(oarDip));
      drawMesh(meshes.boatOars, tex.wood, liveOarMat);
      drawMesh(meshes.boatLantern, tex.lantern, liveBoatMat, 1, 0, 0, [0, 0], [0.85 + 0.35 * lc.nightK, 0.82 + 0.14 * lc.nightK, 0.74 - 0.12 * lc.nightK]);

      // Boias da Passagem de Retorno -> Area 1.0
      [[9.8, 13.8], [13.0, 13.8]].forEach(([bx, bz], bi) => {
        const bBob = Math.sin(t * 2.5 + bi * 1.4) * 0.04;
        const bMat = M.mul(M.tr(bx, 0.08 + bBob, bz), M.rz(Math.sin(t * 1.9 + bi) * 0.06));
        drawMesh(meshes.passageBuoyWood, tex.wood, bMat);
        const gPulse = 0.88 + 0.24 * Math.sin(t * 4.2 + bi);
        drawMesh(meshes.passageBuoyGlow, tex.lantern, bMat, 1, 0, 0, [0, 0], [1.15 * gPulse, 0.92 * gPulse, 0.42]);
      });
    } else {
      // 1b. Distant Horizon Mesas & Colossal Forgotten Monuments
      gl.uniform1f(loc.uFogStart, 18.0); gl.uniform1f(loc.uFogEnd, isRain ? 40.0 : 54.0);
      const distTint = lc.distTint;
      drawMesh(meshes.horizonMesas, tex.distantHaze, id, 1, 0, 0, [0, 0], distTint);
      drawMesh(meshes.horizonMonuments, tex.distantHaze, id, 1, 0, 0, [0, 0], distTint);
      gl.uniform1f(loc.uFogStart, isRain ? 10.5 : 14.0); gl.uniform1f(loc.uFogEnd, isRain ? 30.0 : 40.0);

      drawMesh(meshes.canyon, tex.sand, id);
      drawMesh(meshes.ground, tex.ground, id);
      drawMesh(meshes.mossRocks, tex.mossRock, id);
      drawMesh(meshes.abyssRuins, tex.ruinStone, id);
      drawMesh(meshes.runes, tex.runes, id);
      drawMesh(meshes.etherCrystals, tex.robotCore, id, 1, 0, 0, [0, 0], crystalTint);
      drawMesh(meshes.pier, tex.wood, id);
      drawMesh(meshes.pierRope, tex.rope, id);
      drawMesh(meshes.pierRocks, tex.stone, id);
      drawMesh(meshes.bucket, tex.bucket, id);
      drawMesh(meshes.rust, tex.rust, id);
      drawMesh(meshes.lantern, tex.lantern, id);
      if (game.canyonBoatMode) {
        const sailRollC = boatRoll + (game.boat.speed > 0.25 ? Math.sin(game.boat.oarPhase) * 0.032 : 0);
        const sailPitchC = boatPitch - Math.min(0.055, game.boat.speed * 0.011);
        const liveBoatMatC = M.mul(M.tr(game.boat.x, game.boat.y + boatBob, game.boat.z), M.mul(M.ry(game.boat.yaw), M.mul(M.rx(sailPitchC), M.rz(sailRollC))));
        drawMesh(meshes.boatHull, tex.wood, liveBoatMatC);
        drawMesh(meshes.boatTrim, tex.ancientBronze, liveBoatMatC);
        const oarDipC = game.boat.speed > 0.25 ? Math.sin(game.boat.oarPhase) * 0.14 : 0;
        drawMesh(meshes.boatOars, tex.wood, M.mul(liveBoatMatC, M.rx(oarDipC)));
        drawMesh(meshes.boatLantern, tex.lantern, liveBoatMatC, 1, 0, 0, [0, 0], [0.85 + 0.30 * lc.nightK, 0.80 + 0.15 * lc.nightK, 0.72 - 0.10 * lc.nightK]);
      } else if (!game.woodBoatRepaired) {
        const brokenMat = M.mul(M.tr(BOAT_POS.x, BOAT_POS.y - 0.05 + boatBob * 0.6, BOAT_POS.z), M.mul(M.ry(0.14), M.mul(M.rx(boatPitch + 0.06), M.rz(0.14 + boatRoll))));
        drawMesh(meshes.boatBrokenHull, tex.wood, brokenMat, 1, 0, 0, [0, 0], [0.76, 0.72, 0.68]);
      } else {
        const boatMat = M.mul(M.tr(BOAT_POS.x, BOAT_POS.y + boatBob, BOAT_POS.z), M.mul(M.ry(0.06), M.mul(M.rx(boatPitch), M.rz(boatRoll))));
        drawMesh(meshes.boatHull, tex.wood, boatMat);
        drawMesh(meshes.boatTrim, tex.ancientBronze, boatMat);
        drawMesh(meshes.boatOars, tex.wood, boatMat);
        drawMesh(meshes.boatLantern, tex.lantern, boatMat, 1, 0, 0, [0, 0], [0.85 + 0.30 * lc.nightK, 0.80 + 0.15 * lc.nightK, 0.72 - 0.10 * lc.nightK]);
      }
      if (!game.woodBoatRepaired && Array.isArray(game.floatingPlanks)) {
        game.floatingPlanks.forEach((p, pi) => {
          const pBob = Math.sin(t * 2.6 + (p.phase || pi)) * 0.032;
          const pMat = M.mul(M.tr(p.x, 0.04 + pBob, p.z), M.mul(M.ry((p.rot || 0) + Math.sin(t * 0.7 + pi) * 0.12), M.rz(Math.sin(t * 2.1 + pi) * 0.08)));
          drawMesh(meshes.floatingPlank, tex.wood, pMat, 1, 0, 0, [0, 0], [1.12, 0.96, 0.74]);
        });
      }
      if (game.woodBoatRepaired) {
        // Boias da Passagem Sul -> Area 1.1
        [[-5.6, 8.65], [-2.8, 8.65]].forEach(([bx, bz], bi) => {
          const bBob = Math.sin(t * 2.5 + bi * 1.4) * 0.04;
          const bMat = M.mul(M.tr(bx, 0.08 + bBob, bz), M.rz(Math.sin(t * 1.9 + bi) * 0.06));
          drawMesh(meshes.passageBuoyWood, tex.wood, bMat);
          const gPulse = 0.88 + 0.24 * Math.sin(t * 4.2 + bi);
          drawMesh(meshes.passageBuoyGlow, tex.robotCore, bMat, 1, 0, 0, [0, 0], [0.38 * gPulse, 1.15 * gPulse, 1.25 * gPulse]);
        });
      }
      drawMesh(meshes.cacti, tex.cactus, id);
      drawMesh(meshes.trunks, tex.wood, id);
      drawMesh(meshes.leaves, tex.pine, id);
      drawMesh(meshes.tent, tex.tent, id);
      drawMesh(meshes.tentInterior, tex.tentDark, id);
      drawMesh(meshes.tentPoles, tex.wood, id);
      const windMulF = game.weather.type === 'WIND' ? 1.85 : 1.0;
      const flagSway = Math.sin(t * 5.2 * windMulF) * 0.18 * windMulF;
      const flagMat = M.mul(M.tr(9.16, 2.86, -3.73), M.mul(M.ry(-0.72 + flagSway), M.sc(1.0 + Math.sin(t * 7.4 * windMulF) * 0.08, 1.0, 1.0)));
      drawMesh(meshes.tentFlag, tex.tentFlagTex, flagMat, 1, 1);

      // Etapa B: Mural de Troféus (TROPHY_POS) + Peixes montados em 2D-em-3D
      const trophyYaw = -0.22;
      const trC = Math.cos(trophyYaw), trS = Math.sin(trophyYaw);
      const trMat = M.mul(M.tr(TROPHY_POS.x, TROPHY_POS.y, TROPHY_POS.z), M.ry(trophyYaw));
      drawMesh(meshes.trophyPosts, tex.wood, trMat);
      drawMesh(meshes.trophyBoard, tex.trophyPlaqueTex, trMat);
      drawMesh(meshes.trophyTrim, tex.ancientBronze, trMat);
      const trSlots = [[-0.36, 1.04], [0.36, 1.04], [-0.36, 0.64], [0.36, 0.64]];
      mountedTrophies = getDisplayTrophies();
      mountedTrophies.forEach((trItem, idx) => {
        const [lx, ly] = trSlots[idx];
        const lz = 0.14;
        const wx = TROPHY_POS.x + lx * trC + lz * trS;
        const wy = TROPHY_POS.y + ly;
        const wz = TROPHY_POS.z - lx * trS + lz * trC;
        const fa = getFishAsset(trItem.sp);
        const tTint = trItem.isLegendary ? [0.95, 1.15, 1.15] : (trItem.isTrophy ? [1.15, 1.08, 0.88] : [1.05, 1.05, 1.05]);
        const tSc = trItem.isLegendary ? 0.52 : (trItem.isTrophy ? 0.48 : 0.44);
        drawMesh(meshes.fishCenter, fa ? fa.caught0 : trItem.sp.caughtTex, M.mul(M.tr(wx, wy, wz), M.mul(M.ry(trophyYaw), M.sc(tSc, tSc, 1))), 1, 1, 0, [0, 0], tTint);
      });

      // Etapa B: Evolução Visual do Acampamento / Oficina do Ark
      if (game.upgrades.bucketLv >= 2) {
        drawMesh(meshes.campBarrel, tex.wood, id);
        drawMesh(meshes.campBarrelTrim, tex.ancientBronze, id);
      }
      if (game.upgrades.bucketLv >= 3) {
        drawMesh(meshes.campBarrel2, tex.rust, id);
      }
      if (game.upgrades.reelLv >= 1 || game.upgrades.lineLv >= 1 || game.storyStep >= 1) {
        drawMesh(meshes.arkBoiler, tex.rust, id);
        const bPulse = 0.78 + 0.22 * Math.sin(t * (3.5 + game.upgrades.reelLv));
        drawMesh(meshes.arkBoilerGlow, tex.robotCore, id, 1, 0, 0, [0, 0], [0.25 * bPulse + 0.2, 0.98 * bPulse, 0.95 * bPulse]);
      }
      if (game.upgrades.valueLv >= 1) {
        drawMesh(meshes.merchantChest, tex.wood, id);
        drawMesh(meshes.merchantChestTrim, tex.ancientBronze, id);
      }
      if (game.upgrades.lureLv >= 1 || game.rankLv >= 2) {
        drawMesh(meshes.arkLanternPost, tex.wood, id);
        const lGlow = lc.nightK > 0.5 ? [1.1, 0.95, 0.65] : [0.55 + 0.35 * lc.nightK, 0.95, 0.98 - 0.18 * lc.nightK];
        drawMesh(meshes.arkLanternOrb, tex.lantern, id, 1, 0, 0, [0, 0], lGlow);
      }
      if (game.rankLv >= 4) {
        drawMesh(meshes.guildPole, tex.ancientBronze, id);
        const gMat = M.mul(M.tr(9.90, 3.02, 2.50), M.mul(M.ry(-0.62 + flagSway), M.sc(1.0 + Math.sin(t * 7.4 * windMulF) * 0.08, 1.0, 1.0)));
        drawMesh(meshes.tentFlag, tex.guildFlagTex, gMat, 1, 1);
      }

      // Estaleiro do Ark: Barco Escalador de Cachoeira (montagem visível 0/10 -> 10/10)
      {
        const bStage = getInstalledBoatStage();
        const sf = game.shipyardFocus;
        const vib = sf.revTimer > 0 ? Math.sin(t * 58) * 0.016 : (bStage >= 10 ? Math.sin(t * 28) * 0.005 : 0);
        const syMat = M.mul(M.tr(SHIPYARD_POS.x, SHIPYARD_POS.y + vib, SHIPYARD_POS.z), M.ry(SHIPYARD_YAW));
        const partMat = stageNum => {
          if (sf.popTimer > 0 && stageNum === sf.popStage) {
            const p = 1 - Math.min(1, sf.popTimer / 1.25);
            const bounce = 1.0 + Math.sin(p * Math.PI) * 0.22;
            return M.mul(syMat, M.mul(M.tr(0, (1 - p) * 0.16, 0), M.sc(bounce, bounce, bounce)));
          }
          return syMat;
        };
        drawMesh(meshes.shipyardBase, tex.wood, syMat);
        const bpTint = bStage >= 10 ? [0.65, 1.15, 1.20] : [0.55, 0.88, 1.08];
        drawMesh(meshes.shipyardBlueprint, tex.robotCore, syMat, 1, 0, 0, [0, 0], bpTint);
        if (bStage >= 1) drawMesh(meshes.tbStage1Keel, tex.wood, partMat(1));
        if (bStage >= 2) drawMesh(meshes.tbStage2Hull, tex.wood, partMat(2));
        if (bStage >= 3) drawMesh(meshes.tbStage3Prow, tex.ancientBronze, partMat(3));
        if (bStage >= 4) {
          const m4 = partMat(4);
          drawMesh(meshes.tbStage4HelmWood, tex.wood, m4);
          drawMesh(meshes.tbStage4HelmMetal, tex.ancientBronze, m4);
        }
        if (bStage >= 5) {
          const m5 = partMat(5);
          drawMesh(meshes.tbStage5TurbL, tex.stone, m5, 1, 0, 0, [0, 0], [0.78, 0.88, 1.02]);
          drawMesh(meshes.tbStage5TurbLTrim, tex.ancientBronze, m5);
        }
        if (bStage >= 6) {
          const m6 = partMat(6);
          drawMesh(meshes.tbStage6TurbR, tex.stone, m6, 1, 0, 0, [0, 0], [0.78, 0.88, 1.02]);
          drawMesh(meshes.tbStage6TurbRTrim, tex.ancientBronze, m6);
          const wlTint = lc.nightK > 0.3 ? [1.2, 1.05, 0.72] : [0.75, 0.96, 1.02];
          drawMesh(meshes.tbStage6LampOrb, tex.lantern, m6, 1, 0, 0, [0, 0], wlTint);
        }
        if (bStage >= 7) {
          const rAng = sf.rotorAngle || 0;
          [-0.88, 0.88].forEach((tx, idx) => {
            const dir = idx === 0 ? 1 : -1;
            const rotIn = M.mul(syMat, M.mul(M.tr(tx, 0.64, -0.14), M.rz(rAng * dir)));
            const rotOut = M.mul(syMat, M.mul(M.tr(tx, 0.64, 0.89), M.rz(-rAng * dir)));
            drawMesh(meshes.tbStage7Rotor, tex.ancientBronze, rotIn);
            drawMesh(meshes.tbStage7Rotor, tex.ancientBronze, rotOut);
          });
        }
        if (bStage >= 8) {
          const m8 = partMat(8);
          drawMesh(meshes.tbStage8Boiler, tex.stone, m8, 1, 0, 0, [0, 0], [0.74, 0.82, 0.94]);
          drawMesh(meshes.tbStage8Pipes, tex.ancientBronze, m8);
        }
        if (bStage >= 9) {
          const m9 = partMat(9);
          drawMesh(meshes.tbStage9Fins, tex.ancientBronze, m9);
          const hlPulse = 0.88 + 0.22 * Math.sin(t * 4.5);
          drawMesh(meshes.tbStage9Lamp, tex.lantern, m9, 1, 0, 0, [0, 0], [1.15 * hlPulse, 0.92 * hlPulse, 0.45]);
        }
        if (bStage >= 10) {
          const m10 = partMat(10);
          const cPulse = 0.85 + 0.28 * Math.sin(t * (sf.revTimer > 0 ? 18.0 : 5.5));
          const cTint = sf.revTimer > 0 ? [0.65 * cPulse, 1.25 * cPulse, 1.35 * cPulse] : [0.35 * cPulse + 0.25, 1.05 * cPulse, 1.18 * cPulse];
          drawMesh(meshes.tbStage10Core, tex.robotCore, m10, 1, 0, 0, [0, 0], cTint);
        }
      }

      // Fragmento do Passado de Exploração no Cânion (Mirante Norte)
      getActiveExploreRelics().forEach(rel => {
        const ry = (rel.spot.y || 0.54) + 0.52 + Math.sin(t * 2.8) * 0.11;
        const rMat = M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(t * 1.45));
        drawMesh(meshes.relicCrystal, tex.robotCore, rMat, 1, 0, 0, [0, 0], [1.18, 0.78, 1.35]);
        drawMesh(meshes.relicRing, tex.ancientBronze, M.mul(M.tr(rel.spot.x, ry, rel.spot.z), M.ry(-t * 1.9)));
      });

      drawMesh(meshes.campfireStone, tex.stone, id);
      drawMesh(meshes.campfireLogs, tex.wood, id);
      drawMesh(meshes.campfireTripod, tex.ancientBronze, id);
      drawMesh(meshes.campfirePot, tex.rust, id);
      drawMesh(meshes.windmillTower, tex.wood, id);
      drawMesh(meshes.windmillBlades, tex.wood, M.mul(M.tr(7.42, 4.15, 6.65), M.mul(M.ry(-Math.PI / 2), M.rz(t * (game.weather.type === 'WIND' ? 3.2 : 1.4)))));
      drawMesh(meshes.waterfallRuins, tex.ruinStone, id);
      drawMesh(meshes.golemPit, tex.vaultAbyss, id);
      drawMesh(meshes.leverBase, tex.ruinStone, id);
      const leverMat = M.mul(M.tr(LEVER_POS.x, LEVER_POS.y, LEVER_POS.z), M.rz(game.golemEvent.leverAngle));
      drawMesh(meshes.leverArm, tex.ancientBronze, leverMat);
      const leverOrbTint = game.golemEvent.phase === 'DORMANT' ? [0.25, 0.95, 0.9] : [1.0, 0.85, 0.35];
      drawMesh(meshes.leverOrb, tex.robotCore, leverMat, 1, 0, 0, [0, 0], leverOrbTint);
      const dOpen = game.golemEvent.doorOpen;
      drawMesh(meshes.golemDoorL, tex.ruinStone, M.tr(GOLEM_POS.x - 0.71 - dOpen * 1.38, GOLEM_POS.y, GOLEM_POS.z));
      drawMesh(meshes.golemDoorR, tex.ruinStone, M.tr(GOLEM_POS.x + 0.71 + dOpen * 1.38, GOLEM_POS.y, GOLEM_POS.z));
      if (game.golemEvent.phase === 'RISING' || game.golemEvent.phase === 'AWAKENED') {
        const rT = game.golemEvent.riseT;
        const gFloat = game.golemEvent.phase === 'AWAKENED' ? Math.sin(t * 1.1) * 0.05 : Math.sin(t * 11) * 0.025;
        const golemY = -3.15 + rT * 3.10 + gFloat;
        const gMat = M.mul(M.tr(GOLEM_POS.x, golemY, GOLEM_POS.z), M.ry(0.55));
        drawMesh(meshes.ancientGolemBody, tex.ruinStone, gMat);
        drawMesh(meshes.ancientGolemTrim, tex.ancientBronze, gMat);
        const rg = game.golemEvent.runeGlow;
        drawMesh(meshes.ancientGolemRunes, tex.robotCore, gMat, 1, 0, 0, [0, 0], [0.22 * rg + 0.15, 0.98 * rg + 0.15, 0.95 * rg + 0.15]);
      }
      drawMesh(meshes.waterfall, tex.waterfall, id, 1, 0, 0, [0, -t * 1.4]);

      // Campfire billboarded animated flame
      const fireYaw = Math.atan2(ex - CAMPFIRE_POS.x, ez - CAMPFIRE_POS.z);
      const flameTex = (Math.floor(t * 8) % 2 === 0) ? tex.flame0 : tex.flame1;
      const fSc = 0.92 + Math.sin(t * 16) * 0.08;
      drawMesh(meshes.flameQuad, flameTex, M.mul(M.tr(CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.16, CAMPFIRE_POS.z), M.mul(M.ry(fireYaw), M.sc(fSc, fSc, 1))), 1, 1);

      // Wild ARMs 2 Golem/Robot Shopkeeper with reactive greet/cheer/steam personality
      const raRender = game.robotAnim;
      const isCheering = raRender.cheerT > 0;
      const isWaving = raRender.waveT > 0;
      const roboYaw = Math.atan2(game.player.x - ROBOT_POS.x, game.player.z - ROBOT_POS.z) * 0.55 - 0.85 + (isWaving ? Math.sin(t * 12) * 0.14 : 0);
      const roboBob = Math.sin(t * 2.6) * 0.025 + (isCheering ? Math.abs(Math.sin(t * 13)) * 0.13 : 0);
      const roboRoll = isCheering ? Math.sin(t * 13) * 0.08 : (isWaving ? Math.sin(t * 10) * 0.06 : 0);
      const roboMat = M.mul(M.tr(ROBOT_POS.x, ROBOT_POS.y + roboBob, ROBOT_POS.z), M.mul(M.ry(roboYaw), M.rz(roboRoll)));
      const coreTintR = isCheering ? [1.25, 1.15, 0.72] : (isWaving ? [0.75, 1.18, 1.22] : [1, 1, 1]);
      drawMesh(meshes.robotBody, tex.robotArmor, roboMat);
      drawMesh(meshes.robotGlow, tex.robotCore, roboMat, 1, 0, 0, [0, 0], coreTintR);
      drawMesh(meshes.robotScarf, tex.robotScarf, roboMat);

      // Floating upgrade / quest (!) prompt icon above Ark
      const arkBang = shouldShowArkBang();
      const iconY = ROBOT_POS.y + (arkBang ? 2.22 : 2.08) + Math.sin(t * (arkBang ? 5.2 : 3.4)) * (arkBang ? 0.12 : 0.07);
      const iconYaw = Math.atan2(ex - ROBOT_POS.x, ez - ROBOT_POS.z);
      const iconSc = arkBang ? (1.18 + Math.sin(t * 5.2) * 0.08) : 1.0;
      drawMesh(meshes.shopIcon, arkBang ? tex.questBangIcon : tex.shopIcon, M.mul(M.tr(ROBOT_POS.x, iconY, ROBOT_POS.z), M.mul(M.ry(iconYaw), M.sc(iconSc, iconSc, 1))), 1, 1);

      if (isCartographerPresent()) {
        const cartTex = (Math.floor(t * 2.1) % 2 === 0) ? tex.cartographer0 : tex.cartographer1;
        const cartYaw = Math.atan2(ex - CARTOGRAPHER_POS.x, ez - CARTOGRAPHER_POS.z);
        const cartBreathe = 1.0 + Math.sin(t * 2.4) * 0.015;
        drawMesh(meshes.cartographerQuad, cartTex, M.mul(M.tr(CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y, CARTOGRAPHER_POS.z), M.mul(M.ry(cartYaw), M.sc(1, cartBreathe, 1))), 1, 1);
        if (!game.campaign.vesperMet) {
          const cIconY = CARTOGRAPHER_POS.y + 1.88 + Math.sin(t * 3.2) * 0.07;
          drawMesh(meshes.shopIcon, tex.clueIcon, M.mul(M.tr(CARTOGRAPHER_POS.x, cIconY, CARTOGRAPHER_POS.z), M.ry(cartYaw)), 1, 1);
        }
      }

      for (let i = 0; i < game.bucket.length && i < 6; i++) {
        const cItem = game.bucket[i];
        const fa = getFishAsset(cItem.sp);
        const bx = 2.23 + (i % 3) * 0.11, by = 0.96, bz = 0.5 + Math.floor(i / 3) * 0.1;
        const bYaw = Math.atan2(ex - bx, ez - bz);
        const bm = M.mul(M.tr(bx, by, bz), M.mul(M.ry(bYaw), M.mul(M.rz(0.35 - 0.15 * (i % 2)), M.sc(0.34, 0.34, 1))));
        drawMesh(meshes.fishCenter, fa ? fa.caught0 : cItem.sp.caughtTex, bm, 1, 1, 0, [0, 0], fa ? [1, 1, 1] : cItem.sp.tint);
      }
    }

    const inBoatNow = isSailingBoat();
    const hPos = [game.player.x, game.player.y + (inBoatNow ? boatBob : 0), game.player.z], billA = Math.atan2(ex - hPos[0], ez - hPos[2]);
    const blinkCycle = (t % 3.6) > 3.45;
    const dirInfo = resolveHeroViewDir(game.player.dirX, game.player.dirZ, billA);
    const useFourDir = !game.rodEquipped && game.state !== 'SHOWCASE';
    const viewDir = useFourDir ? dirInfo.viewDir : 'SIDE';
    game.player.viewDir = viewDir;
    const reelFrameIdx = Math.floor(t * (game.state === 'FIGHTING' ? 12.5 : 8.5)) % 3;
    const reelTexArr = [tex.heroReel0 || tex.heroReel, tex.heroReel1 || tex.heroReel, tex.heroReel2 || tex.heroReel];
    const reelKeyArr = ['REEL0', 'REEL1', 'REEL2'];

    let heroTex = blinkCycle ? tex.heroIdle2 : ((Math.floor(t * 2.4) % 2 === 0) ? tex.heroIdle0 : tex.heroIdle1);
    let poseKey = blinkCycle ? 'IDLE2' : ((Math.floor(t * 2.4) % 2 === 0) ? 'IDLE0' : 'IDLE1');
    let handOffset = -0.36, handHeight = 0.94;
    let qScaleX = 1.0, qScaleY = 1.0, qRoll = 0.0;
    if (useFourDir) {
      const isWalkingFoot = !inBoatNow && game.player.moving;
      const wIdx = isWalkingFoot ? (Math.floor((game.player.walkPhase / Math.PI) * 2) % 4) : 0;
      const idlePhase = Math.floor(t * 2.4) % 2;
      if (viewDir === 'FRONT') {
        if (isWalkingFoot) {
          heroTex = [tex.heroFrontWalk0, tex.heroFrontWalk1, tex.heroFrontWalk2, tex.heroFrontWalk3][wIdx] || tex.heroFrontIdle0;
          poseKey = ['FRONT_WALK0', 'FRONT_WALK1', 'FRONT_WALK2', 'FRONT_WALK3'][wIdx] || 'FRONT_WALK0';
        } else {
          heroTex = blinkCycle ? tex.heroFrontIdle2 : (idlePhase === 0 ? tex.heroFrontIdle0 : tex.heroFrontIdle1);
          poseKey = blinkCycle ? 'FRONT_IDLE2' : (idlePhase === 0 ? 'FRONT_IDLE0' : 'FRONT_IDLE1');
        }
      } else if (viewDir === 'BACK') {
        if (isWalkingFoot) {
          heroTex = [tex.heroBackWalk0, tex.heroBackWalk1, tex.heroBackWalk2, tex.heroBackWalk3][wIdx] || tex.heroBackIdle0;
          poseKey = ['BACK_WALK0', 'BACK_WALK1', 'BACK_WALK2', 'BACK_WALK3'][wIdx] || 'BACK_WALK0';
        } else {
          heroTex = idlePhase === 0 ? tex.heroBackIdle0 : tex.heroBackIdle1;
          poseKey = idlePhase === 0 ? 'BACK_IDLE0' : 'BACK_IDLE1';
        }
      } else {
        if (isWalkingFoot) {
          heroTex = [tex.heroWalk0, tex.heroWalk1, tex.heroWalk2, tex.heroWalk3][wIdx] || tex.heroWalk0;
          poseKey = ['WALK0', 'WALK1', 'WALK2', 'WALK3'][wIdx] || 'WALK0';
        } else {
          heroTex = blinkCycle ? tex.heroIdle2 : (idlePhase === 0 ? tex.heroIdle0 : tex.heroIdle1);
          poseKey = blinkCycle ? 'IDLE2' : (idlePhase === 0 ? 'IDLE0' : 'IDLE1');
        }
      }
      if (isWalkingFoot) {
        const spdN = Math.min(1, (game.player.speed || 0) / 3.35);
        qScaleY = 1.0 + Math.abs(Math.sin(game.player.walkPhase)) * 0.045 * spdN;
        qScaleX = 1.0 - Math.abs(Math.sin(game.player.walkPhase)) * 0.03 * spdN;
        qRoll = viewDir === 'SIDE' ? (game.player.lean || 0) : Math.sin(game.player.walkPhase) * 0.025 * spdN;
      } else {
        qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
      }
    } else if (game.state === 'SHOWCASE') {
      const pTier = game.showcase.poseTier || getShowcasePoseTier(game.showcase.sp, game.showcase.catchData && game.showcase.catchData.cm);
      if (pTier === 'GIANT') {
        heroTex = tex.heroShowcaseGiant || tex.heroShowcase;
        poseKey = 'SHOWCASE_GIANT';
        handOffset = -0.10; handHeight = 0.88;
      } else if (pTier === 'MEDIUM') {
        heroTex = tex.heroShowcaseMedium || tex.heroShowcase;
        poseKey = 'SHOWCASE_MEDIUM';
        handOffset = -0.16; handHeight = 0.78;
      } else {
        heroTex = tex.heroShowcaseSmall || tex.heroShowcase;
        poseKey = 'SHOWCASE_SMALL';
        handOffset = -0.44; handHeight = 1.02;
      }
      qScaleY = 1.02 + Math.sin(t * 3.6) * 0.012;
    } else if (game.state === 'CASTING') {
      const inSwing = (game.player.castElapsed || 0) < 0.24;
      if (inSwing) {
        heroTex = tex.heroCastSwing; poseKey = 'CAST_SWING'; handOffset = -0.48; handHeight = 1.12;
        qScaleX = 1.12; qScaleY = 0.92; qRoll = 0.14;
      } else {
        heroTex = tex.heroCastFollow || tex.heroCastSwing; poseKey = 'CAST_FOLLOW'; handOffset = -0.46; handHeight = 1.00;
        qScaleX = 1.06; qScaleY = 0.96; qRoll = 0.08;
      }
    } else if (game.state === 'FIGHTING') {
      const tNorm = game.fight.tension / 100;
      const bLean = game.player.battleLean || 0;
      const needBrace = Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || tNorm >= 0.72);
      if ((game.player.jumpCritPoseTimer || 0) > 0) {
        heroTex = tex.heroFightJumpCrit || tex.heroStrike; poseKey = 'FIGHT_JUMP_CRIT';
        handOffset = -0.34; handHeight = 1.38;
        qScaleY = 1.12; qScaleX = 0.92; qRoll = 0.08;
        game.player.fightPose = 'PULL';
      } else if (game.rodTilt < -0.22) {
        heroTex = tex.heroFightLeanL || tex.heroTwitchL; poseKey = 'FIGHT_LEAN_L';
        handOffset = -0.52; handHeight = 1.02;
        qRoll = 0.17 + Math.abs(bLean) * 0.14 + tNorm * 0.06;
        qScaleX = 1.10 + tNorm * 0.04; qScaleY = 0.91 - tNorm * 0.03;
        game.player.fightPose = 'TWITCH_L';
      } else if (game.rodTilt > 0.22) {
        heroTex = tex.heroFightLeanR || tex.heroTwitchR; poseKey = 'FIGHT_LEAN_R';
        handOffset = -0.02; handHeight = 0.90;
        qRoll = -(0.19 + Math.abs(bLean) * 0.16 + tNorm * 0.06);
        qScaleX = 1.10 + tNorm * 0.04; qScaleY = 0.90 - tNorm * 0.03;
        game.player.fightPose = 'TWITCH_R';
      } else if (needBrace) {
        heroTex = tex.heroFightBrace || tex.heroPull1; poseKey = 'FIGHT_BRACE';
        handOffset = -0.26; handHeight = 0.78;
        qScaleY = 0.85 - tNorm * 0.04; qScaleX = 1.13 + tNorm * 0.04;
        qRoll = -(0.12 + tNorm * 0.08);
        game.player.fightPose = 'PULL';
      } else {
        if (tNorm > 0.45) {
          const p0 = (Math.floor(t * 8) % 2 === 0);
          heroTex = p0 ? tex.heroPull0 : tex.heroPull1;
          poseKey = p0 ? 'PULL0' : 'PULL1';
        } else if (game.reeling) {
          heroTex = reelTexArr[reelFrameIdx];
          poseKey = reelKeyArr[reelFrameIdx];
        } else {
          heroTex = tex.heroPull0;
          poseKey = 'PULL0';
        }
        handOffset = -0.28; handHeight = 0.90;
        qRoll = -(0.06 + tNorm * 0.12) + bLean * 0.12;
        qScaleY = 0.95 - tNorm * 0.04; qScaleX = 1.05 + tNorm * 0.04;
        game.player.fightPose = 'PULL';
      }
      // Intense anime tremor starting at 50% tension
      if (tNorm >= 0.50) {
        const trem = (tNorm - 0.50) / 0.50;
        qRoll += Math.sin(t * 64) * (0.018 + trem * 0.032);
      }
    } else if (game.strikeTimer > 0 && !(game.rodEquipped && game.state === 'FISHING' && (game.player.techPoseTimer || 0) > 0)) {
      heroTex = tex.heroStrike; poseKey = 'STRIKE'; handOffset = -0.45; handHeight = 1.08;
      qScaleX = 1.10; qScaleY = 0.93; qRoll = -0.10;
    } else if (game.state === 'CHARGING') {
      const isMaxCh = game.castPower > 0.78 || getCastZone() === 'RED';
      const ch1 = game.castPower > 0.42;
      if (isMaxCh) {
        heroTex = tex.heroChargeMax || tex.heroCharge1; poseKey = 'CHARGE_MAX';
        handOffset = 0.28; handHeight = 1.24;
        qScaleY = 0.89; qScaleX = 1.10;
        qRoll = -0.15 + Math.sin(t * 54) * 0.024;
      } else {
        heroTex = ch1 ? tex.heroCharge1 : tex.heroCharge0;
        poseKey = ch1 ? 'CHARGE1' : 'CHARGE0';
        handOffset = 0.22; handHeight = 1.18;
        qScaleY = 0.95 - game.castPower * 0.06;
        qScaleX = 1.04 + game.castPower * 0.05;
        qRoll = -0.09 * game.castPower;
      }
    } else if (game.player.missReactTimer > 0 && (game.state === 'IDLE' || game.state === 'FISHING')) {
      heroTex = tex.heroReactMiss || tex.heroAim; poseKey = 'REACT_MISS'; handOffset = -0.34; handHeight = 0.96;
      qScaleY = 1.04 + Math.sin(t * 24) * 0.025;
      qRoll = -0.08;
    } else if (game.rodEquipped && (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE')) {
      const tp = (game.player.techPoseTimer || 0) > 0 ? game.player.techPose : null;
      const isAlertNow = game.state === 'FAKE_BITE' || game.state === 'BITE' || Boolean(game.strikeActive) || Boolean(game.stalkFish);
      if (tp === 'UP') {
        heroTex = tex.heroTechUp || tex.heroAim; poseKey = 'TECH_UP'; handOffset = -0.34; handHeight = 1.32;
        qScaleY = 1.09; qScaleX = 0.95; qRoll = 0.07;
      } else if (tp === 'DOWN') {
        heroTex = tex.heroTechDown || tex.heroAim; poseKey = 'TECH_DOWN'; handOffset = -0.38; handHeight = 0.74;
        qScaleY = 0.91; qScaleX = 1.07; qRoll = 0.11;
      } else if (tp === 'LEFT' || game.rodTilt < -0.28) {
        heroTex = tex.heroTwitchL; poseKey = 'TWITCH_L'; handOffset = -0.46; handHeight = 1.04;
        qScaleX = 1.07; qRoll = 0.12;
      } else if (tp === 'RIGHT' || game.rodTilt > 0.28) {
        heroTex = tex.heroTwitchR; poseKey = 'TWITCH_R'; handOffset = -0.26; handHeight = 0.88;
        qScaleX = 1.07; qRoll = -0.12;
      } else if (game.reeling) {
        heroTex = reelTexArr[reelFrameIdx]; poseKey = reelKeyArr[reelFrameIdx]; handOffset = -0.34; handHeight = 0.95;
      } else if (isAlertNow) {
        heroTex = tex.heroAlertStance || tex.heroAim; poseKey = 'ALERT_STANCE'; handOffset = -0.38; handHeight = 0.94;
        qScaleY = 0.95 + Math.sin(t * 7.5) * 0.015; qScaleX = 1.04; qRoll = 0.05;
      } else {
        heroTex = tex.heroAim; poseKey = 'AIM'; handOffset = -0.36; handHeight = 0.98;
      }
    } else if (game.rodEquipped && game.state === 'IDLE') {
      heroTex = tex.heroAim; poseKey = 'AIM';
      qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
    } else {
      qScaleY = 1.0 + Math.sin(t * 2.2) * 0.015;
    }
    game.player.activePose = poseKey;

    // Snappy draw/holster micro-pop when toggling the fishing rod [Q]
    if ((game.player.rodDrawTimer || 0) > 0) {
      const dp = Math.sin((game.player.rodDrawTimer / 0.24) * Math.PI);
      qScaleY *= (1.0 + dp * 0.075);
      qScaleX *= (1.0 - dp * 0.055);
      qRoll += dp * (game.rodEquipped ? -0.08 : 0.08);
    }

    // Compute dynamic scarf energy from weather + walking/sailing speed + fishing/battle impulse
    const weatherWind = game.weather.type === 'WIND' ? 1.0 : (game.weather.type === 'ETHER_RAIN' ? 0.68 : (game.weather.type === 'RAIN' ? 0.45 : 0.22));
    const moveSpd = inBoatNow ? (game.boat.speed || 0) : (game.player.speed || 0);
    const actImpulse = (game.state === 'CASTING' || game.strikeTimer > 0 || (game.player.jumpCritPoseTimer || 0) > 0)
      ? 1.15
      : (game.state === 'FIGHTING'
        ? Math.min(1.15, (game.fight.tension || 0) / 85 + Math.abs(game.player.battleLean || 0) * 0.42)
        : ((game.player.techPoseTimer || 0) > 0 ? 0.55 : 0));
    const targetScarfE = Math.min(1.95, weatherWind + Math.min(0.95, moveSpd / 3.6) + actImpulse);
    game.player.scarfEnergy = (game.player.scarfEnergy ?? 0.22) + (targetScarfE - (game.player.scarfEnergy ?? 0.22)) * Math.min(1, rawDt * 8.5);
    const sEnergy = game.player.scarfEnergy;

    const tgtAimX = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.x : game.lure.x;
    const tgtAimZ = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.z : game.lure.z;
    const scrAimDot = (tgtAimX - hPos[0]) * Math.cos(billA) - (tgtAimZ - hPos[2]) * Math.sin(billA);
    const rodFacing = isSailingBoat() ? (scrAimDot > 0.15 ? -1 : 1) : 1;
    const heroScaleX = game.rodEquipped ? (game.state === 'SHOWCASE' ? 1 : rodFacing) : dirInfo.scaleX;

    // Stylized anime horizontal lean shift + intense 50%+ tension tremor (shared by hero & 3D rod!)
    const fwdXHero = Math.sin(billA), fwdZHero = Math.cos(billA);
    const rgtXHero = Math.cos(billA), rgtZHero = -Math.sin(billA);
    let heroShiftR = 0, heroShiftY = 0;
    if (game.state === 'FIGHTING') {
      const bLean = game.player.battleLean || 0;
      const tNorm = game.fight.tension / 100;
      heroShiftR = bLean * 0.16 * heroScaleX;
      if (tNorm >= 0.50) {
        const trem = (tNorm - 0.50) / 0.50;
        const tAmp = 0.012 + trem * 0.026;
        heroShiftR += Math.sin(t * 72) * tAmp;
        heroShiftY += Math.cos(t * 86) * (tAmp * 0.55);
      }
    } else if (game.state === 'CHARGING' && (game.castPower > 0.78 || getCastZone() === 'RED')) {
      heroShiftR += Math.sin(t * 62) * 0.015;
    }
    const hDrawPos = [hPos[0] + rgtXHero * heroShiftR, hPos[1] + heroShiftY, hPos[2] + rgtZHero * heroShiftR];

    if (!fpMode) {
      const heroRotSc = M.mul(M.ry(billA), M.mul(M.rz(qRoll), M.sc(heroScaleX * qScaleX, qScaleY, 1)));
      const fwdX = fwdXHero, fwdZ = fwdZHero;
      const rgtX = rgtXHero, rgtZ = rgtZHero;
      const eqRodId = (game.equippedRod && game.equippedRod.id) || 'bamboo';
      const showBackRod = !game.rodEquipped && game.state !== 'SHOWCASE';
      const backRodTint = eqRodId === 'rune'
        ? [0.95 + 0.14 * Math.sin(t * 4.5), 1.08 + 0.16 * Math.sin(t * 4.5), 1.15 + 0.18 * Math.sin(t * 4.5)]
        : [1, 1, 1];

      // Side / Front view: back-holstered rod peeks cleanly BEHIND the shoulder/body
      if (showBackRod && viewDir !== 'BACK' && tex.backRodSide && tex.backRodSide[eqRodId]) {
        const brBehindMat = M.mul(M.tr(hDrawPos[0] - fwdX * 0.042, hDrawPos[1], hDrawPos[2] - fwdZ * 0.042), heroRotSc);
        drawMesh(meshes.hero, tex.backRodSide[eqRodId], brBehindMat, 1, 1, 0, [0, 0], backRodTint);
      }

      drawMesh(meshes.heroVolume, heroTex, M.mul(M.tr(hDrawPos[0], hDrawPos[1], hDrawPos[2]), heroRotSc), 1, 1, 0, [0, 0], [0.76, 0.74, 0.80]);
      drawMesh(meshes.hero, heroTex, M.mul(M.tr(hDrawPos[0] + fwdX * 0.026, hDrawPos[1], hDrawPos[2] + fwdZ * 0.026), heroRotSc), 1, 1);

      // Back view: full diagonal rod strapped across coat back (under collar/hat relief!)
      if (showBackRod && viewDir === 'BACK' && tex.backRodBack && tex.backRodBack[eqRodId]) {
        const brBackMat = M.mul(M.tr(hDrawPos[0] + fwdX * 0.048, hDrawPos[1], hDrawPos[2] + fwdZ * 0.048), heroRotSc);
        drawMesh(meshes.hero, tex.backRodBack[eqRodId], brBackMat, 1, 1, 0, [0, 0], backRodTint);
      }

      const heroReliefTex = (tex.heroRelief && tex.heroRelief[poseKey]) || null;
      if (heroReliefTex) {
        drawMesh(meshes.hero, heroReliefTex, M.mul(M.tr(hDrawPos[0] + fwdX * 0.068, hDrawPos[1] + 0.004, hDrawPos[2] + fwdZ * 0.068), heroRotSc), 1, 1);
      }

      // Dynamic Flowing Crimson Scarf Tail (reacts to weather wind, walk/boat speed & cast/battle impulse!)
      if (meshes.scarfTail && tex.scarfTail0) {
        const scFrame = Math.floor(t * (5.2 + sEnergy * 6.8)) % 3;
        const scTex = scFrame === 0 ? tex.scarfTail0 : (scFrame === 1 ? tex.scarfTail1 : tex.scarfTail2);
        const scLen = 0.72 + sEnergy * 0.44;
        const scFlutter = Math.sin(t * (6.5 + sEnergy * 8.5)) * (0.08 + sEnergy * 0.12);
        const scTilt = -0.14 + sEnergy * 0.19 + scFlutter;
        let scOffR = 0.14 * heroScaleX;
        let scOffF = 0.045;
        let scDirS = heroScaleX;
        if (viewDir === 'FRONT') {
          scOffR = 0.18;
          scOffF = -0.045;
          scDirS = 1;
        } else if (viewDir === 'BACK') {
          scOffR = 0.06;
          scOffF = 0.076;
          scDirS = 1;
        }
        const scX = hDrawPos[0] + rgtX * scOffR + fwdX * scOffF;
        const scY = hDrawPos[1] + 1.07 * qScaleY;
        const scZ = hDrawPos[2] + rgtZ * scOffR + fwdZ * scOffF;
        const scMat = M.mul(
          M.tr(scX, scY, scZ),
          M.mul(M.ry(billA), M.mul(M.rz(qRoll + scTilt * scDirS), M.sc(scDirS * scLen, 0.92 + sEnergy * 0.12, 1)))
        );
        const scTint = game.weather.type === 'ETHER_RAIN' ? [1.14, 0.94, 1.18] : [1, 1, 1];
        drawMesh(meshes.scarfTail, scTex, scMat, 1, 1, 0, [0, 0], scTint);
      }
    }

    if (phaseNow !== 'NIGHT' && !isSanctuary()) {
      game.birds.forEach(b => {
        const bx = -2.2 + Math.cos(b.angle) * b.r, bz = -5.5 + Math.sin(b.angle) * b.r;
        const flap = 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + b.angle));
        drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bx, b.y, bz), M.mul(M.ry(Math.atan2(ex - bx, ez - bz)), M.sc(1, flap, 1))), 1, 1);
      });
      game.butterflies.forEach((bf, bfi) => {
        const bfx = bf.cx + Math.cos(t * bf.spd + bf.ph) * bf.r;
        const bfz = bf.cz + Math.sin(t * bf.spd * 1.15 + bf.ph) * bf.r;
        const bfy = bf.y + Math.sin(t * 4.5 + bf.ph) * 0.16;
        const bfTex = (Math.floor(t * 9 + bfi) % 2 === 0) ? tex.butterfly0 : tex.butterfly1;
        const bfTint = bfi % 2 === 0 ? [1, 1, 1] : [0.78, 0.96, 1.0];
        drawMesh(meshes.lureQuad, bfTex, M.mul(M.tr(bfx, bfy, bfz), M.mul(M.ry(Math.atan2(ex - bfx, ez - bfz)), M.sc(0.78, 0.78, 1))), 1, 1, 0, [0, 0], bfTint);
      });
    }
    if ((phaseNow === 'NIGHT' || phaseNow === 'DUSK') && !isSanctuary()) {
      game.fireflies.forEach((ff, ffi) => {
        if (phaseNow === 'DUSK' && ffi % 2 !== 0) return;
        const fx = ff.x + Math.sin(t * 1.4 + ff.ph) * 0.4, fy = ff.y + Math.cos(t * 2.1 + ff.ph) * 0.2, fz = ff.z + Math.cos(t * 1.2 + ff.ph) * 0.4;
        const pulse = (0.65 + 0.35 * Math.sin(t * 5 + ff.ph)) * (phaseNow === 'DUSK' ? 0.85 : 1.0);
        drawMesh(meshes.particle, tex.firefly, M.mul(M.tr(fx, fy, fz), M.mul(M.ry(Math.atan2(ex - fx, ez - fz)), M.sc(pulse, pulse, 1))), 1, 1);
      });
    }

    if (game.birdThief.state !== 'IDLE') {
      const bt = game.birdThief;
      const flapB = 0.45 + 0.55 * Math.abs(Math.sin(t * (bt.state === 'SWOOPING' ? 14 : 18)));
      const bYaw = Math.atan2(ex - bt.x, ez - bt.z);
      drawMesh(meshes.birdQuad, tex.bird, M.mul(M.tr(bt.x, bt.y, bt.z), M.mul(M.ry(bYaw), M.sc(1.75, 1.45 * flapB, 1))), 1, 1, 0, [0, 0], [0.95, 0.72, 0.50]);
      if (bt.state === 'SWOOPING') {
        drawMesh(meshes.alert, tex.alert, M.mul(M.tr(bt.x, bt.y + 0.55, bt.z), M.ry(bYaw)), 1, 1);
      } else if (bt.state === 'ESCAPING' && bt.stolenFish) {
        const sFa = getFishAsset(bt.stolenFish.sp);
        const sTex = sFa ? (Math.floor(t * 9) % 2 === 0 ? sFa.caught0 : sFa.caught1) : bt.stolenFish.sp.caughtTex;
        drawMesh(meshes.fishCenter, sTex, M.mul(M.tr(bt.x, bt.y - 0.24, bt.z), M.mul(M.ry(bYaw), M.sc(0.48, 0.48, 1))), 1, 1, 0, [0, 0], sFa ? [1, 1, 1] : bt.stolenFish.sp.tint);
      }
    }

    game.fishes.forEach(f => {
      const fa = getFishAsset(f.sp);
      const isFightingFish = (game.state === 'FIGHTING' && game.fight.fish === f);
      if (f.y > 0.0) {
        const fYaw = Math.atan2(ex - f.x, ez - f.z);
        const pitch = Math.cos((f.jumpT || 0) * Math.PI) * 0.55;
        const cTex = fa ? (Math.floor(t * 10) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
        const jMat = M.mul(M.tr(f.x, f.y, f.z), M.mul(M.ry(fYaw), M.mul(M.rz(pitch), M.sc(f.sp.scale[0] * (f.dir >= 0 ? 1 : -1), f.sp.scale[1], 1))));
        drawMesh(meshes.fishCenter, cTex, jMat, 1.0, 1, 0, [0, 0], fa ? [1, 1, 1] : f.sp.tint);
      } else if (isFightingFish) {
        // Dynamic 2D-in-3D fighting animation (surface banking, runic jitter, & abyssal dive)
        const pullDir = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
        if ((game.fight.diveDepth || 0) > 0.35) {
          const diveY = -0.22 - (game.fight.diveDepth || 0) * 0.72;
          const fYaw = Math.atan2(ex - f.x, ez - f.z);
          const divePitch = -0.38 + Math.sin(t * 14) * 0.12;
          const cTex = fa ? (Math.floor(t * 12) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
          const dMat = M.mul(M.tr(f.x, diveY, f.z), M.mul(M.ry(fYaw), M.mul(M.rz(divePitch), M.sc(f.sp.scale[0] * (f.dir >= 0 ? 1 : -1) * 0.82, f.sp.scale[1] * 0.82, 1))));
          drawMesh(meshes.fishCenter, cTex, dMat, 0.88, 1, 0, [0, 0], [0.52, 0.82, 1.0]);
        } else {
          const jx = game.fight.runicShock ? Math.sin(t * 48) * 0.05 : 0;
          const jz = game.fight.runicShock ? Math.cos(t * 53) * 0.05 : 0;
          const fYaw = Math.atan2(ex - (f.x + jx), ez - (f.z + jz));
          const thrashFreq = pullDir !== 0 ? 22 : (game.reeling ? 18 : 13);
          const bankAngle = pullDir !== 0 ? (-pullDir * 0.26) : (game.reeling ? 0.22 : 0);
          const thrashRoll = bankAngle + Math.sin(t * thrashFreq) * (pullDir !== 0 ? 0.26 : 0.16);
          const cTex = fa ? (Math.floor(t * (pullDir !== 0 ? 14 : 10)) % 2 === 0 ? fa.caught0 : fa.caught1) : f.sp.caughtTex;
          const fy = Math.max(-0.22, game.lure.y - 0.04);
          const fightTint = game.fight.runicShock
            ? [0.55, 1.35, 1.50]
            : (game.fight.armorBrace ? [1.35, 1.15, 0.45] : (fa ? [1, 1, 1] : f.sp.tint));
          const jMat = M.mul(M.tr(f.x + jx, fy, f.z + jz), M.mul(M.ry(fYaw), M.mul(M.rz(thrashRoll), M.sc(f.sp.scale[0] * (f.dir >= 0 ? 1 : -1) * 0.88, f.sp.scale[1] * 0.88, 1))));
          drawMesh(meshes.fishCenter, cTex, jMat, 1.0, 1, 0, [0, 0], fightTint);
        }
      } else {
        const wob = Math.sin(f.phase) * 0.08;
        const depthNorm = Math.max(0, Math.min(1, (-f.y - 0.25) / 0.88));
        const subTint = [
          1.18 - depthNorm * 0.72,
          1.18 - depthNorm * 0.50,
          1.12 - depthNorm * 0.10
        ];
        const baseAlpha = 0.98 - depthNorm * 0.20;
        const alphaF = f.isLegendary ? baseAlpha * (f.fadeAlpha ?? 1) : baseAlpha;
        const sTex = fa ? (Math.floor(f.phase * 1.6) % 2 === 0 ? fa.swim0 : fa.swim1) : f.sp.tex;
        const scSwim = 1.22 - depthNorm * 0.08;
        const fm = M.mul(M.tr(f.x, f.y, f.z + wob), M.mul(M.ry(f.dir > 0 ? 0 : Math.PI), M.mul(M.rx(-Math.PI / 2), M.sc(f.sp.scale[0] * scSwim, f.sp.scale[1] * scSwim, 1))));
        drawMesh(meshes.fishQuad, sTex, fm, alphaF, 1, 0, [0, 0], subTint);
      }
    });

    if (game.rodEquipped && game.state !== 'SHOWCASE') {
      let hx, hy, hz, tipX, tipY, tipZ, rodBend = 0.22;
      const bLeanRod = game.player.battleLean || 0;
      const tpRod = (game.player.techPoseTimer || 0) > 0 ? game.player.techPose : null;
      const jcActive = (game.player.jumpCritPoseTimer || 0) > 0;
      if (fpMode) {
        hx = cp.ex + cp.fx * 0.52 - cp.ux * 0.42 + cp.rx * (bLeanRod * 0.14);
        hy = cp.ey + cp.fy * 0.52 - cp.uy * 0.42 + cp.ry * (bLeanRod * 0.14);
        hz = cp.ez + cp.fz * 0.52 - cp.uz * 0.42 + cp.rz * (bLeanRod * 0.14);
        let fwdLen = 2.05, upOff = 0.22, sideOff = game.rodTilt * 0.78;
        rodBend = 0.20;
        if (game.state === 'CHARGING') {
          fwdLen = 1.35 - game.castPower * 0.52;
          upOff = 0.58 + game.castPower * 0.56;
          sideOff = 0; rodBend = 0.30 + game.castPower * 0.18;
        } else if (game.state === 'CASTING') {
          const inSw = (game.player.castElapsed || 0) < 0.24;
          fwdLen = inSw ? 2.25 : 2.10;
          upOff = inSw ? 0.58 : 0.26;
          sideOff = 0; rodBend = inSw ? 0.48 : 0.24;
        } else if (jcActive) {
          fwdLen = 1.85; upOff = 1.05; sideOff = bLeanRod * 0.45; rodBend = 0.58;
        } else if (game.strikeTimer > 0) {
          fwdLen = 1.95; upOff = 0.72; sideOff = game.rodTilt * 0.45; rodBend = 0.42;
        } else if (game.state === 'FIGHTING') {
          const pullF = game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir;
          const bracing = Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || game.fight.tension >= 72);
          fwdLen = bracing ? 1.92 : 2.05;
          upOff = (bracing ? 0.04 : 0.24) - (game.fight.tension / 100) * 0.54;
          sideOff = bLeanRod * 1.12 + pullF * 0.26;
          rodBend = 0.34 + (game.fight.tension / 100) * 0.68 + (bracing ? 0.14 : 0) + Math.abs(pullF) * 0.08;
        } else if (tpRod) {
          if (tpRod === 'UP') { upOff = 0.76; rodBend = 0.38; }
          else if (tpRod === 'DOWN') { upOff = -0.32; rodBend = 0.34; }
          else if (tpRod === 'LEFT') { sideOff = -0.92; rodBend = 0.34; }
          else if (tpRod === 'RIGHT') { sideOff = 0.92; rodBend = 0.34; }
        }
        tipX = cp.ex + cp.fx * fwdLen + cp.ux * upOff + cp.rx * sideOff;
        tipY = cp.ey + cp.fy * fwdLen + cp.uy * upOff + cp.ry * sideOff;
        tipZ = cp.ez + cp.fz * fwdLen + cp.uz * upOff + cp.rz * sideOff;
      } else {
        hx = hDrawPos[0] + Math.cos(billA) * (handOffset * heroScaleX); hy = hDrawPos[1] + handHeight; hz = hDrawPos[2] - Math.sin(billA) * (handOffset * heroScaleX);
        const tgtX = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.x : game.lure.x;
        const tgtZ = (game.state === 'IDLE' || game.state === 'CHARGING') ? game.aim.z : game.lure.z;
        const aimAngle = Math.atan2(tgtZ - hDrawPos[2], tgtX - hDrawPos[0]);
        const fwdX = Math.cos(aimAngle), fwdZ = Math.sin(aimAngle);
        const latX = -fwdZ, latZ = fwdX;
        const rodLen = 1.68;
        const pullF = game.state === 'FIGHTING' ? (game.fight.armorBrace ? game.fight.braceDir : game.fight.fishDir) : 0;
        let tipLatOff = (game.state === 'FIGHTING' ? bLeanRod * 1.24 : game.rodTilt * 0.85) + pullF * 0.26;
        let tipExtraY = 0;
        if (tpRod === 'UP') tipExtraY = 0.58;
        else if (tpRod === 'DOWN') tipExtraY = -0.56;
        else if (tpRod === 'LEFT') tipLatOff = -0.98;
        else if (tpRod === 'RIGHT') tipLatOff = 0.98;
        tipX = hx + fwdX * rodLen + latX * tipLatOff;
        tipY = hDrawPos[1] + 1.58 + tipExtraY - (game.state === 'FIGHTING' ? game.fight.tension * 0.0095 : 0);
        tipZ = hz + fwdZ * rodLen + latZ * tipLatOff;
        if (game.state === 'CHARGING') {
          tipX = hDrawPos[0] + 0.95 + game.castPower * 0.75;
          tipY = hDrawPos[1] + 1.96 + game.castPower * 0.48;
          tipZ = hDrawPos[2] - fwdZ * 0.4;
          rodBend = 0.35 + game.castPower * 0.24;
        } else if (game.state === 'CASTING') {
          const inSw = (game.player.castElapsed || 0) < 0.24;
          tipX = hx + fwdX * (inSw ? 1.98 : 1.82);
          tipY = hDrawPos[1] + (inSw ? 1.92 : 1.50);
          tipZ = hz + fwdZ * (inSw ? 1.98 : 1.82);
          rodBend = inSw ? 0.52 : 0.25;
        } else if (jcActive) {
          tipX = hx + fwdX * 1.48 + latX * (bLeanRod * 0.45);
          tipY = hDrawPos[1] + 2.48;
          tipZ = hz + fwdZ * 1.48 + latZ * (bLeanRod * 0.45);
          rodBend = 0.60;
        } else if (game.strikeTimer > 0) {
          tipX = hx + fwdX * 1.92 + latX * (game.rodTilt * 0.45);
          tipY = hDrawPos[1] + 1.98;
          tipZ = hz + fwdZ * 1.92 + latZ * (game.rodTilt * 0.45);
          rodBend = 0.48;
        } else if (game.state === 'FIGHTING' || game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
          const bracing = game.state === 'FIGHTING' && Boolean(game.fight.heavyDive || game.fight.runicShock || game.fight.armorBrace || game.fight.tension >= 72);
          if (bracing) tipY -= 0.22;
          const strikeFlex = game.state !== 'FIGHTING'
            ? ((game.strikeActive ? 0.16 : 0) + (game.lure.linePulse || 0) * 0.20 + (tpRod ? 0.18 : 0))
            : 0;
          rodBend = game.state === 'FIGHTING'
            ? (0.36 + (game.fight.tension / 100) * 0.68 + (bracing ? 0.16 : 0) + Math.abs(bLeanRod) * 0.14 + Math.abs(pullF) * 0.08)
            : (0.22 + strikeFlex);
        }
      }

      // Thematic 2D-in-3D rod particles (Steam puffs & Rune motes)
      if (game.equippedRod.id === 'steam' && Math.random() < 0.09) {
        game.particles.push({
          x: hx + (tipX - hx) * 0.25, y: hy + 0.08, z: hz + (tipZ - hz) * 0.25,
          vx: (Math.random() - 0.5) * 0.25, vy: 0.7 + Math.random() * 0.35, vz: (Math.random() - 0.5) * 0.25,
          life: 0.45, maxLife: 0.45, mist: true, tint: [0.92, 0.95, 0.98]
        });
      } else if (game.equippedRod.id === 'rune' && Math.random() < 0.12) {
        const u = 0.35 + Math.random() * 0.65;
        game.particles.push({
          x: hx + (tipX - hx) * u, y: hy + (tipY - hy) * u + rodBend * 0.4, z: hz + (tipZ - hz) * u,
          vx: (Math.random() - 0.5) * 0.18, vy: 0.45 + Math.random() * 0.25, vz: (Math.random() - 0.5) * 0.18,
          life: 0.52, maxLife: 0.52, ember: true, tint: [0.22, 0.98, 0.92]
        });
      }

      let lineVib = 0, lineTint = [1, 1, 1];
      if (game.state === 'FIGHTING') {
        const tens = game.fight.tension;
        if (tens >= 50) {
          const crit = (tens - 50) / 50;
          const jAmp = (fpMode ? 0.014 : 0.022) + (fpMode ? 0.018 : 0.036) * crit;
          tipX += Math.sin(t * 62) * jAmp;
          tipY += Math.cos(t * 76) * jAmp;
          tipZ += Math.sin(t * 53) * jAmp;
        }
        if (tens > 65 && Math.random() < 0.28) {
          const mx = (tipX + game.lure.x) * 0.5 + (Math.random() - 0.5) * 0.15;
          const my = (tipY + game.lure.y) * 0.5 + (Math.random() - 0.5) * 0.12;
          const mz = (tipZ + game.lure.z) * 0.5 + (Math.random() - 0.5) * 0.15;
          game.particles.push({
            x: mx, y: my, z: mz,
            vx: (Math.random() - 0.5) * 1.1, vy: 0.9 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 1.1,
            life: 0.32, maxLife: 0.35, star: tens > 78, drop: tens <= 78,
            tint: tens > 78 ? [1.0, 0.35, 0.25] : [1.0, 0.90, 0.40]
          });
        }
        lineVib = (tens / 100) * 0.052;
        if (tens > 75) lineTint = (Math.floor(t * 14) % 2 === 0) ? [1.0, 0.25, 0.25] : [1.0, 0.78, 0.25];
        else if (tens > 45) lineTint = [1.0, 0.85, 0.35];
        else if (game.fight.fishDir !== 0 && Math.sign(game.rodTilt) === game.fight.fishDir && !game.reeling) lineTint = [0.25, 1.0, 0.95];
      } else if (game.state === 'FISHING' && (game.strikeActive || (game.lure.linePulse || 0) > 0.05)) {
        lineVib = (game.lure.linePulse || 0) * 0.022;
        if (game.strikeActive) lineTint = [1.0, 0.92, 0.48];
      }
      const isTaut = game.state === 'FIGHTING' || game.strikeActive || (game.lure.linePulse || 0) > 0.25;
      drawRodLine(hx, hy, hz, tipX, tipY, tipZ, rodBend, isTaut, game.equippedRod.tint, lineVib, lineTint, [ex, ey, ez], t);
    }

    let showcaseFx = hPos[0], showcaseFy = hPos[1] + 0.9, showcaseFz = hPos[2];
    let showcaseGantryShadow = null;
    if (game.state === 'SHOWCASE' && game.showcase.sp) {
      const sp = game.showcase.sp;
      const cd = game.showcase.catchData;
      const cm = (cd && cd.cm) || sp.avgCm || sp.baseCm || 30;
      const pTier = game.showcase.poseTier || getShowcasePoseTier(sp, cm);
      const isRay = sp.bodyShape === 'ray' || sp.id === 'ether_manta' || sp.id === 'raia_veu_cinzento';
      const isTall = isRay || sp.id === 'coroa_de_ambar' || sp.id === 'soberano_sino_afogado' || sp.id === 'bronze_nautilus' || sp.id === 'abyss_lantern' || sp.id === 'stone_guardian';
      const fa = getFishAsset(sp);
      const sTex = fa ? (Math.floor(t * 6) % 2 === 0 ? fa.caught0 : fa.caught1) : sp.caughtTex;
      const sTint = fa ? [1, 1, 1] : sp.tint;
      const fwdX = Math.sin(billA), fwdZ = Math.cos(billA);
      const latX = Math.cos(billA), latZ = -Math.sin(billA);

      if (pTier === 'GIANT') {
        const gantryScale = Math.max(1.0, Math.min(1.42, 0.94 + Math.max(0, cm - 100) / 380));
        const sideDist = -(1.14 + Math.min(0.24, Math.max(0, cm - 100) / 900));
        const gx = hPos[0] + latX * sideDist + fwdX * 0.04;
        const gy = hPos[1];
        const gz = hPos[2] + latZ * sideDist + fwdZ * 0.04;
        const gMat = M.mul(M.tr(gx, gy, gz), M.mul(M.ry(billA), M.sc(gantryScale, gantryScale, gantryScale)));
        drawMesh(meshes.showcaseGantryWood, tex.wood, gMat, 1, 0, 0, [0, 0], [0.95, 0.88, 0.78]);
        drawMesh(meshes.showcaseGantryMetal, tex.rust, gMat, 1, 0, 0, [0, 0], [0.90, 0.92, 0.96]);
        showcaseGantryShadow = [gx - latX * 0.25 * gantryScale, gy + 0.035, gz - latZ * 0.25 * gantryScale, 1.35 * gantryScale, 0.85 * gantryScale];

        const fishLen = Math.max(1.30, Math.min(gantryScale * 1.66, 1.18 + (Math.max(0, cm - 100) / 220) * 1.15));
        const fishThick = fishLen * (isRay ? 1.42 : (isTall ? 1.24 : 1.04));
        const hookY = gy + 1.96 * gantryScale;
        const fy = Math.max(gy + 0.65, hookY - fishLen * 0.40);
        const fx = gx + fwdX * 0.14;
        const fz = gz + fwdZ * 0.14;
        const rotZ = Math.PI / 2 + Math.sin(t * 2.6) * 0.045;
        const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(fishLen, fishThick, 1))));
        drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      } else if (pTier === 'MEDIUM') {
        const len = Math.max(0.82, Math.min(1.42, 0.74 + (Math.max(0, cm - 35) / 65) * 0.62));
        const hSc = len * (isRay ? 1.45 : (isTall ? 1.25 : 1.08));
        const fx = hPos[0] + latX * (-0.16) + fwdX * 0.28;
        const fy = hPos[1] + 0.78;
        const fz = hPos[2] + latZ * (-0.16) + fwdZ * 0.28;
        const rotZ = -0.06 + Math.sin(t * 6.5) * 0.045;
        const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(len, hSc, 1))));
        drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      } else {
        const len = Math.max(0.44, Math.min(0.86, 0.32 + (Math.min(48, cm) / 35) * 0.46));
        const hSc = len * (isRay ? 1.45 : (isTall ? 1.25 : 1.08));
        const fx = hPos[0] + latX * (-0.44) + fwdX * 0.22;
        const fy = hPos[1] + 1.04;
        const fz = hPos[2] + latZ * (-0.44) + fwdZ * 0.22;
        const rotZ = 0.36 + Math.sin(t * 11) * 0.11;
        const fm = M.mul(M.tr(fx, fy, fz), M.mul(M.ry(billA), M.mul(M.rz(rotZ), M.sc(len, hSc, 1))));
        drawMesh(meshes.fishCenter, sTex, fm, 1.0, 1, 0, [0, 0], sTint);
        showcaseFx = fx; showcaseFy = fy; showcaseFz = fz;
      }
    }

    if (game.state !== 'IDLE' && game.state !== 'CHARGING' && game.state !== 'SHOWCASE' && !(game.state === 'FIGHTING' && game.fight.isJumping)) {
      const lrId = game.equippedLure.id || 'popper';
      const lureAsset = tex.lures && tex.lures[lrId];
      const lureSprite = lureAsset ? lureAsset.sprite : tex.bobberStripe;
      const lYaw = Math.atan2(ex - game.lure.x, ez - game.lure.z);
      const lRoll = Math.sin(t * 4.2) * 0.08 + (game.state === 'CASTING' ? Math.sin(t * 16) * 0.22 : 0) + (game.lure.bobberWobble || 0) * Math.sin(t * 26) * 0.42;
      const perfBoost = game.perfectCast ? [1.15, 1.15, 1.15] : [1, 1, 1];
      if (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
        const surfY = game.state === 'BITE'
          ? -0.14 + Math.sin(t * 26) * 0.06
          : (game.state === 'FAKE_BITE'
            ? 0.01 + Math.sin(t * 22) * 0.05
            : 0.08 + Math.sin(t * 4) * 0.025 + (game.lure.bobberDip || 0) + Math.sin(t * 24) * (game.lure.bobberRecoil || 0) * 0.18);
        const topwater = game.lure.y > -0.18;
        const bobX = topwater ? Math.min(game.player.x - 0.8, game.lure.x + 0.24) : game.lure.x;
        const bobYaw = Math.atan2(ex - bobX, ez - game.lure.z);
        drawMesh(meshes.lureQuad, tex.bobberFloat, M.mul(M.tr(bobX, surfY, game.lure.z), M.mul(M.ry(bobYaw), M.mul(M.rz(lRoll), M.sc(0.95, 0.95, 1)))), 1, 1, 0, [0, 0], perfBoost);
        const lureDrawY = topwater ? Math.max(0.06, game.lure.y + 0.14) : game.lure.y;
        const lureSc = topwater ? 0.92 : 0.78;
        const lureDepthTint = topwater ? perfBoost : [0.82 * perfBoost[0], 0.92 * perfBoost[1], 1.0 * perfBoost[2]];
        drawMesh(meshes.lureQuad, lureSprite, M.mul(M.tr(game.lure.x, lureDrawY, game.lure.z), M.mul(M.ry(lYaw), M.mul(M.rz(-lRoll * 0.8), M.sc(lureSc, lureSc, 1)))), 1, 1, 0, [0, 0], lureDepthTint);
      } else {
        drawMesh(meshes.lureQuad, lureSprite, M.mul(M.tr(game.lure.x, Math.max(0.05, game.lure.y), game.lure.z), M.mul(M.ry(lYaw), M.mul(M.rz(lRoll), M.sc(0.96, 0.96, 1)))), 1, 1, 0, [0, 0], perfBoost);
      }
    }
    if (game.state === 'BITE' || (game.state === 'FISHING' && game.strikeAlertTimer > 0)) {
      const ax = game.lure.x, ay = 0.38 + Math.abs(Math.sin(t * 14)) * 0.22, az = game.lure.z;
      drawMesh(meshes.alert, tex.alert, M.mul(M.tr(ax, ay, az), M.ry(Math.atan2(ex - ax, ez - az))), 1, 1);
    }
    if (game.techPop.timer > 0 && game.techPop.tex) {
      const pPop = game.techPop.timer / game.techPop.maxTimer;
      const py = game.techPop.y + (1 - pPop) * 0.68;
      const pYaw = Math.atan2(ex - game.techPop.x, ez - game.techPop.z);
      const pSc = 0.95 + Math.sin((1 - pPop) * Math.PI) * 0.25;
      drawMesh(meshes.alert, game.techPop.tex, M.mul(M.tr(game.techPop.x, py, game.techPop.z), M.mul(M.ry(pYaw), M.sc(pSc, pSc, 1))), Math.min(1, pPop * 1.4), 1, 0, [0, 0], game.techPop.tint);
    }
    if (game.hookStar.timer > 0) {
      const hs = 0.7 + (0.55 - game.hookStar.timer) * 2.4;
      drawMesh(meshes.impact, tex.impactStar, M.mul(M.tr(game.hookStar.x, game.hookStar.y, game.hookStar.z), M.mul(M.ry(Math.atan2(ex - game.hookStar.x, ez - game.hookStar.z)), M.mul(M.rz(t * 6), M.sc(hs, hs, 1)))), 1, 1);
    }
    if (game.state === 'FIGHTING') {
      const ax = game.lure.x, ay = Math.max(0.58, game.lure.y + 0.55) + Math.sin(t * 9) * 0.06, az = game.lure.z, pulse = 0.95 + Math.sin(t * 12) * 0.16;
      const cueYaw = Math.atan2(ex - ax, ez - az);
      if (game.fight.isJumping) {
        const jumpWin = !game.fight.jumpCritUsed && game.fight.airT >= 0.08 && game.fight.airT <= 0.85;
        if (jumpWin) {
          drawMesh(meshes.alert, tex.alert, M.mul(M.tr(ax, game.lure.y + 0.65, az), M.mul(M.ry(cueYaw), M.sc(pulse * 1.15, pulse * 1.15, 1))), 1, 1, 0, [0, 0], [1.0, 0.92, 0.25]);
        }
      } else if (game.fight.armorBrace) {
        const hitBrace = Math.sign(game.rodTilt) === game.fight.braceDir && Math.abs(game.rodTilt) > 0.3;
        drawMesh(meshes.dirArrow, tex.dirArrow, M.mul(M.tr(ax, ay, az), M.mul(M.ry(cueYaw), M.sc(game.fight.braceDir * pulse * 1.18, pulse * 1.18, 1))), 1, 1, 0, [0, 0], hitBrace ? [0.25, 1.0, 0.95] : [1.0, 0.84, 0.20]);
      } else if (game.fight.runicShock || game.fight.heavyDive) {
        const warnTint = game.fight.runicShock ? [0.25, 0.98, 1.0] : [1.0, 0.32, 0.25];
        drawMesh(meshes.alert, tex.alert, M.mul(M.tr(ax, ay + 0.08, az), M.mul(M.ry(cueYaw), M.sc(pulse * 1.15, pulse * 1.15, 1))), 1, 1, 0, [0, 0], warnTint);
      } else if (game.fight.fishDir !== 0) {
        const okTilt = Math.sign(game.rodTilt) === game.fight.fishDir && Math.abs(game.rodTilt) > 0.3 && !game.reeling;
        const inReact = game.fight.hookSlowTimer > 0 || game.fight.graceTimer > 0;
        const dAx = ax + (-game.fight.dirZ) * game.fight.fishDir * 0.22;
        const dAz = az + (game.fight.dirX) * game.fight.fishDir * 0.22;
        const arrTint = okTilt
          ? [0.2, 1.0, 0.92]
          : (inReact ? [1.0, 0.55, 0.12] : ((Math.floor(t * 10) % 2 === 0) ? [1.0, 0.24, 0.20] : [1.0, 0.52, 0.20]));
        drawMesh(meshes.dirArrow, tex.dirArrow, M.mul(M.tr(dAx, ay, dAz), M.mul(M.ry(Math.atan2(ex - dAx, ez - dAz)), M.sc(game.fight.fishDir * pulse, pulse, 1))), 1, 1, 0, [0, 0], arrTint);
      } else {
        drawMesh(meshes.dirArrow, tex.reelCue, M.mul(M.tr(ax, ay, az), M.mul(M.ry(cueYaw), M.sc(pulse * 1.1, pulse * 1.1, 1))), 1, 1, 0, [0, 0], [0.22, 1.0, 0.45]);
      }
    }

    game.particles.forEach(p => {
      const pTex = p.star ? tex.starSpark : (p.drop ? tex.dropTex : tex.particle);
      const baseSc = p.star ? 1.35 : (p.drop ? 1.25 : (p.mist ? 1.65 : 1.0));
      const sc = baseSc * Math.max(0.24, p.life / p.maxLife);
      drawMesh(meshes.particle, pTex, M.mul(M.tr(p.x, p.y, p.z), M.mul(M.ry(Math.atan2(ex - p.x, ez - p.z)), M.sc(sc, sc, 1))), 1, 1, 0, [0, 0], p.tint || [1, 1, 1]);
    });

    if (phaseNow !== 'NIGHT') {
      const moteTint = phaseNow === 'DUSK' ? [1.0, 0.68, 0.30] : (phaseNow === 'DAWN' ? [1.0, 0.76, 0.80] : [1.0, 0.85, 0.62]);
      game.windMotes.forEach(m => {
        const my = m.y + Math.sin(t * 2.2 + m.ph) * 0.25;
        drawMesh(meshes.particle, tex.particle, M.mul(M.tr(m.x, my, m.z), M.mul(M.ry(Math.atan2(ex - m.x, ez - m.z)), M.sc(0.42, 0.42, 1))), 0.65, 1, 0, [0, 0], moteTint);
      });
    }

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);

    // 2. PS1 Contact Shadows (Hero, Robot, Tent, Trees/Cacti & Jumping Fish)
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2.0, -4.0);
    const drawShadow = (sx0, sy0, sz0, rxS, rzS, alpha = 0.72) => {
      drawMesh(meshes.shadowQuad, tex.shadow, M.mul(M.tr(sx0, sy0, sz0), M.mul(M.rx(-Math.PI / 2), M.sc(rxS, rzS, 1))), alpha, 0);
    };
    if (!fpMode && !inBoatNow) drawShadow(hPos[0], hPos[1] + 0.035, hPos[2], 1.15, 0.78, 0.75);
    if (showcaseGantryShadow) drawShadow(showcaseGantryShadow[0], showcaseGantryShadow[1], showcaseGantryShadow[2], showcaseGantryShadow[3], showcaseGantryShadow[4], 0.65);
    drawShadow(isSailingBoat() ? game.boat.x : BOAT_POS.x, 0.03, isSailingBoat() ? game.boat.z : BOAT_POS.z, 1.35, 2.05, 0.55);
    if (!isSanctuary()) {
      drawShadow(ROBOT_POS.x, ROBOT_POS.y + 0.035, ROBOT_POS.z, 1.35, 1.05, 0.80);
      if (isCartographerPresent()) drawShadow(CARTOGRAPHER_POS.x, CARTOGRAPHER_POS.y + 0.035, CARTOGRAPHER_POS.z, 1.05, 0.72, 0.72);
      drawShadow(10.05, 1.345, -4.75, 2.9, 2.9, 0.65);
      drawShadow(TROPHY_POS.x, 1.345, TROPHY_POS.z, 1.85, 0.95, 0.65);
      if (game.upgrades.bucketLv >= 2) drawShadow(9.45, 1.345, -2.15, 0.85, 0.85, 0.55);
      if (game.upgrades.valueLv >= 1) drawShadow(9.75, 1.345, -0.95, 0.85, 0.72, 0.55);
      if (game.upgrades.reelLv >= 1 || game.upgrades.lineLv >= 1 || game.storyStep >= 1) drawShadow(9.45, 1.345, -2.75, 0.95, 0.85, 0.55);
      [[5.8, -6.6], [10.6, 1.8], [9.6, 6.8]].forEach(([tx0, tz0]) => drawShadow(tx0, 1.345, tz0, 1.75, 1.75, 0.55));
      [[4.8, -5.8], [10.2, 5.2], [5.0, 6.4]].forEach(([cx0, cz0]) => drawShadow(cx0, 1.345, cz0, 0.85, 0.85, 0.45));
    }
    const seaFloorY = isSanctuary() ? -1.68 : -1.36;
    game.fishes.forEach(f => {
      if (f.y > 0.0) drawShadow(f.x, 0.04, f.z, f.sp.scale[0] * 1.1, 0.7, 0.65);
      else {
        const depthNorm = Math.max(0, Math.min(1, (-f.y - 0.25) / 0.88));
        const scBoost = 1.25 - depthNorm * 0.18;
        drawShadow(f.x, seaFloorY, f.z, f.sp.scale[0] * scBoost, 0.76 * scBoost, 0.22 + depthNorm * 0.24);
      }
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // Water + Shoreline Foam + Water Surface Sun/Moon Glints, Reflections & Species Signs
    if (isSanctuary()) {
      drawMesh(meshes.sunkenWater, tex.water, id, phaseNow === 'NIGHT' ? 0.56 : 0.60, 0, 0.055, [t * 0.012, -t * 0.032], lc.waterTint, 1);
      if (lc.nightK > 0.2) {
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(boatLanternWx, 0.055, boatLanternWz), M.mul(M.rx(-Math.PI / 2), M.sc(2.2, 2.2, 1))), 0.34 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.74, 0.28]);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(11.66, 0.055, 9.60), M.mul(M.rx(-Math.PI / 2), M.sc(2.6, 2.6, 1))), 0.28 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.70, 0.24]);
      }
    } else {
      drawMesh(meshes.water, tex.water, id, phaseNow === 'NIGHT' ? 0.52 : 0.56, 0, 0.05, [t * 0.015, -t * 0.055], lc.waterTint, 1);
      drawMesh(meshes.shoreFoam, tex.foam, id, 0.34 + 0.12 * Math.sin(t * 2.4), 0, 0.02);
      if (lc.nightK > 0.2) {
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(0.55, 0.052, -0.95), M.mul(M.rx(-Math.PI / 2), M.sc(2.2, 2.8, 1))), 0.34 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.72, 0.28]);
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(2.95, 0.052, 0.65), M.mul(M.rx(-Math.PI / 2), M.sc(2.8, 3.2, 1))), 0.24 * lc.nightK * flicker, 0, 0, [0, 0], [1.0, 0.52, 0.18]);
      }
      drawSkyBill(meshes.skyQuad, tex.glowOrb, -2.2, 0.65, -8.9, 3.6, 2.4, 0.24 + 0.10 * (1 - lc.nightK), [0.75, 0.96, 1.0]);
      if (phaseNow !== 'NIGHT' && !isRain && lc.shaftAlpha > 0.01) {
        drawMesh(meshes.lightShaft, tex.lightShaft, id, lc.shaftAlpha + 0.04 * Math.sin(t * 0.9), 0, 0, [0, 0], lc.shaftTint);
      }
      game.waterGlints.forEach(g => {
        const tw = Math.max(0, Math.sin(t * g.spd + g.ph));
        if (tw > 0.45) {
          const gs = g.sz * (tw - 0.45) * 2.2;
          drawMesh(meshes.skyQuad, tex.star, M.mul(M.tr(g.x, 0.055, g.z), M.mul(M.rx(-Math.PI / 2), M.sc(gs, gs, 1))), tw * 0.85, 0, 0, [0, 0], lc.glintTint);
        }
      });
    }
    game.waterSigns.forEach(s => {
      const u = Math.max(0, Math.min(1, s.life / s.maxLife));
      const fade = Math.sin(u * Math.PI);
      if (fade <= 0.02) return;
      const sTex = s.kind === 'prism' ? tex.starSpark : ((s.kind === 'amber' || s.kind === 'emberGlint') ? tex.glowOrb : tex.star);
      const sc = s.sz * (0.7 + 0.5 * fade);
      drawMesh(meshes.skyQuad, sTex, M.mul(M.tr(s.x, 0.058, s.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(s.rot), M.sc(sc, sc, 1)))), fade * s.alpha, 0, 0, [0, 0], s.tint);
    });

    // 3. Cast Lure Trail
    game.trail.forEach(tr => {
      const kLife = tr.life / tr.maxLife;
      const sc = 0.25 + kLife * 0.35;
      drawSkyBill(meshes.skyQuad, tex.glowOrb, tr.x, tr.y, tr.z, sc, sc, kLife * 0.78, tr.tint);
    });

    // 4. Pulsing Rune Halos, Campfire Glow & Night/Dusk Lantern/Firefly Warmth
    const runePulse = 0.28 + 0.14 * Math.sin(t * 3.0);
    if (isSanctuary()) {
      [[-9.5, 2.2, -8.5], [5.5, 5.1, -11.5], [1.6, 2.45, -11.5], [9.4, 2.45, -11.5], [-14.3, 1.5, 10.4]].forEach(([rx0, ry0, rz0]) => {
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rx0, ry0, rz0, 2.5, 3.0, runePulse * (0.85 + 0.60 * lc.nightK), [0.22, 0.94, 0.98]);
      });
      const bellGlowAlpha = game.bellEvent.phase === 'TOLLING'
        ? (0.65 + 0.25 * Math.sin(t * 14))
        : (0.28 + 0.12 * Math.sin(t * 3.4));
      const bellGlowTint = (game.bellEvent.phase === 'TOLLING' || game.campaign.bellRung) ? [1.0, 0.84, 0.34] : [0.24, 0.96, 0.98];
      drawSkyBill(meshes.skyQuad, tex.glowOrb, BELL_CHIME_POS.x, 1.0, BELL_CHIME_POS.z, 1.75, 1.75, bellGlowAlpha, bellGlowTint);
      if (game.bellEvent.phase === 'TOLLING' || game.campaign.chronicleDone) {
        drawSkyBill(meshes.skyQuad, tex.glowOrb, BELL_TOWER_POS.x, 3.55, BELL_TOWER_POS.z, 3.8, 3.8, 0.38 + 0.14 * Math.sin(t * 4.2), [1.0, 0.82, 0.34]);
      }
      drawSkyBill(meshes.skyQuad, tex.glowOrb, 11.66, 1.78, 9.60, 2.0, 2.0, 0.22 + 0.28 * lc.nightK, [1.0, 0.72, 0.28]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, boatLanternWx, game.boat.y + 0.64 + boatBob, boatLanternWz, 1.55, 1.55, 0.18 + 0.27 * lc.nightK, [1.0, 0.76, 0.30]);
      getActiveExploreRelics().forEach(rel => {
        const gA = 0.42 + 0.16 * Math.sin(t * 4.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rel.spot.x, (rel.spot.y || 0.42) + 0.55, rel.spot.z, 2.1, 2.1, gA, [0.88, 0.52, 1.0]);
      });
    } else {
      [[-11.4, 1.3, -7.2], [-7.7, 0.8, -9.1], [-14.6, 0.6, 3.2]].forEach(([rx0, ry0, rz0]) => {
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rx0, ry0, rz0, 2.5, 3.2, runePulse * (0.75 + 0.65 * lc.nightK), [0.18, 0.96, 0.92]);
      });
      drawSkyBill(meshes.skyQuad, tex.glowOrb, CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.55, CAMPFIRE_POS.z, 2.5 * flicker, 2.5 * flicker, 0.24 + 0.24 * lc.nightK, [1.0, 0.56, 0.18]);
      // Shipyard glowing beacons (Stage 6 work lamp, Stage 9 bow headlamp, Stage 10 Aether Core & turbines)
      {
        const bStGlow = getInstalledBoatStage();
        const syC = Math.cos(SHIPYARD_YAW), syS = Math.sin(SHIPYARD_YAW);
        const syWorld = (lx, ly, lz) => [
          SHIPYARD_POS.x + lx * syC + lz * syS,
          SHIPYARD_POS.y + ly,
          SHIPYARD_POS.z - lx * syS + lz * syC
        ];
        if (bStGlow >= 6) {
          const [wx, wy, wz] = syWorld(-0.78, 1.48, -0.78);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, wx, wy, wz, 1.85, 1.85, 0.24 + 0.34 * lc.nightK, [1.0, 0.82, 0.42]);
        }
        if (bStGlow >= 9) {
          const [wx, wy, wz] = syWorld(0, 0.90, -1.32);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, wx, wy, wz, 1.55, 1.55, 0.32 + 0.30 * lc.nightK, [1.0, 0.86, 0.34]);
        }
        if (bStGlow >= 10) {
          const revK = game.shipyardFocus.revTimer > 0 ? 1.45 : 1.0;
          const [cx, cy, cz] = syWorld(0, 1.26, 0.54);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, cx, cy, cz, 2.0 * revK, 2.0 * revK, (0.36 + 0.14 * Math.sin(t * 6.0)) * revK, [0.35, 0.96, 1.0]);
          [-0.88, 0.88].forEach(lx => {
            const [tx, ty, tz] = syWorld(lx, 0.64, 0.98);
            drawSkyBill(meshes.skyQuad, tex.glowOrb, tx, ty, tz, 1.35 * revK, 1.35 * revK, 0.34 * revK, [0.42, 0.94, 1.0]);
          });
        }
      }
      getActiveExploreRelics().forEach(rel => {
        const gA = 0.42 + 0.16 * Math.sin(t * 4.2);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, rel.spot.x, (rel.spot.y || 0.54) + 0.56, rel.spot.z, 1.85, 1.85, gA, [0.88, 0.52, 1.0]);
      });
      if (isCartographerPresent()) {
        drawSkyBill(meshes.skyQuad, tex.glowOrb, CARTOGRAPHER_POS.x - 0.38, CARTOGRAPHER_POS.y + 0.78, CARTOGRAPHER_POS.z + 0.12, 1.55 * flicker, 1.55 * flicker, 0.44 * flicker, [1.0, 0.76, 0.26]);
      }
      if (lc.nightK > 0.2) {
        const nk = Math.min(1, lc.nightK);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 0.65, 1.45, -2.35, 2.05, 2.05, 0.46 * nk, [1.0, 0.72, 0.24]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, BOAT_POS.x - 0.22, BOAT_POS.y + 0.64 + boatBob, BOAT_POS.z - 0.60, 1.55, 1.55, 0.42 * nk, [1.0, 0.74, 0.28]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, 9.15, 1.95, -3.75, 2.35, 2.35, 0.36 * nk * flicker, [1.0, 0.66, 0.24]);
        if (game.upgrades.lureLv >= 1 || game.rankLv >= 2) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, 7.25, 2.60, -4.08, 2.15, 2.15, 0.44 * nk * flicker, [0.35, 0.96, 0.95]);
        }
        if (mountedTrophies.some(tr => tr.isTrophy || tr.isLegendary)) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, TROPHY_POS.x, TROPHY_POS.y + 0.92, TROPHY_POS.z, 1.55, 1.55, 0.24 * nk, [1.0, 0.86, 0.32]);
        }
        if (phaseNow === 'NIGHT' || phaseNow === 'DUSK') {
          game.fireflies.forEach((ff, ffi) => {
            if (ffi % 2 !== 0) return;
            const fx = ff.x + Math.sin(t * 1.4 + ff.ph) * 0.4, fy = ff.y + Math.cos(t * 2.1 + ff.ph) * 0.2, fz = ff.z + Math.cos(t * 1.2 + ff.ph) * 0.4;
            const fPulse = (0.16 + 0.10 * Math.sin(t * 5 + ff.ph)) * nk;
            drawSkyBill(meshes.skyQuad, tex.glowOrb, fx, fy, fz, 0.65, 0.65, fPulse, [0.85, 1.0, 0.42]);
          });
        }
      }
      if (game.golemEvent.phase === 'DORMANT') {
        const lOrbY = LEVER_POS.y + Math.cos(game.golemEvent.leverAngle) * 0.90;
        const lOrbX = LEVER_POS.x - Math.sin(game.golemEvent.leverAngle) * 0.90;
        const lPulse = 0.28 + 0.16 * Math.sin(t * 3.5);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, lOrbX, lOrbY, LEVER_POS.z, 1.25, 1.25, lPulse, [0.22, 0.98, 0.92]);
      } else if (game.golemEvent.phase !== 'LEVER_PULL') {
        const vGlow = game.golemEvent.phase === 'AWAKENED' ? (0.35 + 0.12 * Math.sin(t * 2.2)) : 0.62;
        drawSkyBill(meshes.skyQuad, tex.glowOrb, GOLEM_POS.x, 1.6, GOLEM_POS.z, 4.2, 5.2, vGlow, [0.18, 0.92, 0.90]);
      }
    }
    const twNow = getTechWindow();
    const inSweet = game.state === 'FISHING' && game.tech.lastInputAt > 0 && game.tech.elapsed >= twNow.min && game.tech.elapsed <= twNow.max;
    if (inSweet) {
      const swPulse = 0.85 + Math.sin(t * 14) * 0.14;
      drawSkyBill(meshes.skyQuad, tex.glowOrb, game.lure.x, Math.max(0.06, game.lure.y + 0.12), game.lure.z, swPulse, swPulse, 0.52, [0.22, 1.0, 0.56]);
    }
    const isSpecLure = game.equippedLure && (game.equippedLure.id === 'silk_veil' || game.equippedLure.id === 'bright_rapids' || game.equippedLure.id === 'bronze_bell');
    if (game.state === 'FISHING' && (game.tech.level >= 2 || game.equippedLure.id === 'rune' || isSpecLure)) {
      const lvA = Math.max(1, game.tech.level);
      const baseSz = game.tech.level >= 2 ? 0.65 + game.tech.level * 0.22 : (game.equippedLure.id === 'rune' ? 0.62 : 0.56);
      const auraSz = baseSz + Math.sin(t * (game.equippedLure.id === 'bronze_bell' ? 5.2 : 9)) * 0.10;
      const auraA = game.tech.level >= 2 ? (0.32 + lvA * 0.08) : (game.equippedLure.id === 'rune' ? 0.28 : 0.22);
      const specTint = game.equippedLure.id === 'silk_veil' ? [0.90, 0.86, 1.0]
        : (game.equippedLure.id === 'bright_rapids' ? [0.48, 0.96, 1.0]
        : [0.95, 0.72, 0.30]);
      const auraT = (game.tech.level >= 4 || game.equippedLure.id === 'rune') ? [1.0, 0.88, 0.28]
        : (isSpecLure && game.tech.level < 2 ? specTint : [0.22, 0.96, 0.94]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, game.lure.x, Math.max(0.06, game.lure.y + 0.14), game.lure.z, auraSz, auraSz, auraA, auraT);
    }
    // Subtle aura glow on ÚNICO & LENDÁRIO silhouettes + discrete ring on focused fish
    game.fishes.forEach(f => {
      if (f.y > 0.0 || (game.state === 'FIGHTING' && game.fight.fish === f)) return;
      if (f.sp.type === 'ÚNICO' || f.sp.type === 'LENDÁRIO') {
        const isLeg = f.sp.type === 'LENDÁRIO';
        const gTint = f.sp.glowTint || (isLeg ? [0.28, 0.96, 0.92] : [0.45, 0.85, 1.0]);
        const gAlpha = (isLeg ? (0.17 + 0.05 * Math.sin(t * 3.4 + f.phase)) : (0.11 + 0.04 * Math.sin(t * 2.8 + f.phase))) * (f.fadeAlpha ?? 1);
        const gSc = Math.max(0.95, f.sp.scale[0] * (isLeg ? 1.15 : 0.95));
        drawMesh(meshes.skyQuad, tex.glowOrb, M.mul(M.tr(f.x, Math.max(-1.28, f.y + 0.04), f.z), M.mul(M.rx(-Math.PI / 2), M.sc(gSc, gSc * 0.72, 1))), gAlpha, 0, 0, [0, 0], gTint);
      }
      if (game.state === 'FISHING' && game.targetFish === f) {
        const fRingSc = 0.72 + Math.sin(t * 7) * 0.06;
        drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(f.x, 0.056, f.z), M.mul(M.rx(-Math.PI / 2), M.sc(fRingSc, fRingSc, 1))), 0.42, 0, 0, [0, 0], f.sp.type === 'LENDÁRIO' ? [1.0, 0.88, 0.35] : [0.35, 0.98, 0.95]);
      }
    });

    // 5. Rarity-scaled Showcase Aura (COMUM subtle unless record, RARO soft cyan, ÚNICO gold, LENDÁRIO/Troféu double aura)
    if (game.state === 'SHOWCASE' && game.showcase.catchData) {
      const cdA = game.showcase.catchData;
      const spA = cdA.sp || game.showcase.sp;
      const recA = game.showcase.rec;
      if (spA) {
        const ax = showcaseFx, ay = showcaseFy, az = showcaseFz;
        const pulseA = 1.0 + Math.sin(t * 7.5) * 0.12;
        const isHigh = cdA.grade === 'Troféu 👑' || spA.type === 'LENDÁRIO' || (recA && recA.isRecord);
        const isUnique = spA.type === 'ÚNICO' || cdA.grade === 'Grande ★';
        const isRare = spA.type === 'RARO';
        const giantMul = game.showcase.poseTier === 'GIANT' ? 1.32 : 1.0;
        if (isHigh) {
          const outerT = spA.type === 'LENDÁRIO' ? [0.35, 0.98, 0.96] : [1.0, 0.84, 0.24];
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.95 * pulseA * giantMul, 2.75 * pulseA * giantMul, 0.52, outerT);
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.15 * pulseA * giantMul, 1.65 * pulseA * giantMul, 0.40, [1.0, 0.96, 0.68]);
        } else if (isUnique) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.55 * pulseA * giantMul, 2.25 * pulseA * giantMul, 0.42, [1.0, 0.86, 0.28]);
        } else if (isRare) {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.35 * pulseA * giantMul, 1.85 * pulseA * giantMul, 0.30, [0.42, 0.90, 1.0]);
        } else {
          drawSkyBill(meshes.skyQuad, tex.glowOrb, ax, ay, az, 1.05 * pulseA, 1.35 * pulseA, 0.16, [0.75, 0.96, 1.0]);
        }
      }
    }

    if (!game.titleScreen && game.rodEquipped && canFishHere() && (game.state === 'IDLE' || game.state === 'CHARGING')) {
      const reachR = game.equippedRod.maxDist;
      const arcTint = game.aim.outOfRange ? [1.0, 0.35, 0.35] : [0.95, 0.82, 0.42];
      if (isSailingBoat()) {
        const cb = getBiomeCfg().clampBounds;
        for (let ai = 0; ai < 24; ai++) {
          const ang = (ai / 24) * Math.PI * 2;
          const ax = game.boat.x + Math.cos(ang) * reachR;
          const az = game.boat.z + Math.sin(ang) * reachR;
          if (ax <= cb.maxX && ax >= cb.minX && az >= cb.minZ && az <= cb.maxZ) {
            drawMesh(meshes.particle, tex.particle, M.mul(M.tr(ax, 0.06, az), M.mul(M.rx(-Math.PI / 2), M.sc(0.75, 0.75, 1))), 0.62, 0, 0, [0, 0], arcTint);
          }
        }
      } else {
        for (let ai = 0; ai <= 15; ai++) {
          const ang = Math.PI * 0.56 + (ai / 15) * (Math.PI * 0.88);
          const ax = game.player.x + Math.cos(ang) * reachR;
          const az = game.player.z + Math.sin(ang) * reachR;
          if (ax <= 0.05 && ax >= -15.95 && az >= -9.15 && az <= 9.15) {
            drawMesh(meshes.particle, tex.particle, M.mul(M.tr(ax, 0.06, az), M.mul(M.rx(-Math.PI / 2), M.sc(0.75, 0.75, 1))), 0.62, 0, 0, [0, 0], arcTint);
          }
        }
      }
      const nearLever = !isSanctuary() && game.golemEvent.phase === 'DORMANT' && Math.hypot(game.aim.x - LEVER_POS.x, game.aim.z - LEVER_POS.z) < 1.25;
      const nearBellChime = isSanctuary() && Math.hypot(game.aim.x - BELL_CHIME_POS.x, game.aim.z - BELL_CHIME_POS.z) < 1.75;
      const nearPlank = !game.aim.outOfRange && Boolean(getFloatingPlankAt(game.aim.x, game.aim.z));
      const nearEcho = !game.aim.outOfRange && Boolean(getEchoAt(game.aim.x, game.aim.z));
      let tint = game.aim.outOfRange
        ? [1.0, 0.24, 0.28]
        : (nearPlank
          ? [1.0, 0.78, 0.25]
          : (nearEcho
            ? [0.95, 0.65, 1.0]
            : ((nearLever || nearBellChime) ? [0.22, 0.98, 0.92] : [1.0, 0.85, 0.15])));
      let ringScale = game.aim.outOfRange ? 0.85 : (((nearLever || nearBellChime || nearEcho || nearPlank) ? 1.16 : 0.92) + Math.sin(t * 5) * 0.06);
      if (game.state === 'CHARGING') {
        const z = getCastZone();
        if (z === 'GREEN') { tint = [0.15, 0.98, 0.38]; ringScale = 1.08 + Math.sin(t * 10) * 0.08; }
        else if (z === 'RED') { tint = [1.0, 0.22, 0.22]; ringScale = 0.85; }
      }
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.aim.x, 0.08, game.aim.z), M.mul(M.rx(-Math.PI / 2), M.sc(ringScale, ringScale, 1))), 0.95, 0, 0, [0, 0], tint);
    }

    // Tábuas flutuantes: anéis dourados sutis para fácil localização a partir do píer
    if (!isSanctuary() && !game.woodBoatRepaired && Array.isArray(game.floatingPlanks)) {
      game.floatingPlanks.forEach((p, pi) => {
        const pSc = 0.95 + Math.sin(t * 3.4 + pi) * 0.10;
        drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(p.x, 0.062, p.z), M.mul(M.rx(-Math.PI / 2), M.sc(pSc, pSc, 1))), 0.62, 0, 0, [0, 0], [1.0, 0.78, 0.28]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, p.x, 0.24 + Math.sin(t * 3.0 + pi) * 0.05, p.z, 0.82, 0.82, 0.26, [1.0, 0.82, 0.35]);
      });
    }

    // Marcadores luminosos das Passagens Náuticas (Área 1.0 <-> Área 1.1)
    if (!isSanctuary() && game.woodBoatRepaired) {
      const pSc = 1.95 + Math.sin(t * 2.8) * 0.14;
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(CANYON_SOUTH_PASSAGE.x, 0.064, CANYON_SOUTH_PASSAGE.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(t * 0.55), M.sc(pSc, pSc, 1)))), 0.52, 0, 0, [0, 0], [0.28, 0.96, 1.0]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, CANYON_SOUTH_PASSAGE.x, 0.42, CANYON_SOUTH_PASSAGE.z, 2.4, 1.6, 0.24 + 0.08 * Math.sin(t * 3.5), [0.35, 0.95, 1.0]);
    } else if (isSanctuary()) {
      const rSc = 2.05 + Math.sin(t * 2.8) * 0.14;
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(SANCTUARY_RETURN_PASSAGE.x, 0.064, SANCTUARY_RETURN_PASSAGE.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(-t * 0.55), M.sc(rSc, rSc, 1)))), 0.56, 0, 0, [0, 0], [1.0, 0.82, 0.32]);
      drawSkyBill(meshes.skyQuad, tex.glowOrb, SANCTUARY_RETURN_PASSAGE.x, 0.44, SANCTUARY_RETURN_PASSAGE.z, 2.5, 1.7, 0.26 + 0.08 * Math.sin(t * 3.5), [1.0, 0.84, 0.36]);
    }

    if (game.hotspot.active) {
      const hsSc = 1.0 + Math.sin(t * 3.8) * 0.10;
      drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.hotspot.x, 0.06, game.hotspot.z), M.mul(M.rx(-Math.PI / 2), M.sc(hsSc, hsSc, 1))), 0.34, 0, 0, [0, 0], [0.65, 0.98, 1.0]);
    }
    // Ecos do Passado na água (anéis dourado-violeta rotativos p/ os 8 fragmentos de pesca)
    {
      const echoBoost = getInstalledBoatStage() >= 3 ? 1.24 : 1.0;
      const echoesNow = getActiveWaterEchoes();
      echoesNow.forEach((ec, ei) => {
        const scOut = (1.18 + Math.sin(t * 3.2 + ei) * 0.12) * echoBoost;
        const scIn = (0.72 + Math.cos(t * 4.4 + ei) * 0.08) * echoBoost;
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(ec.spot.x, 0.064, ec.spot.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(t * 0.9), M.sc(scOut, scOut, 1)))), 0.52 * Math.min(1.25, echoBoost), 0, 0, [0, 0], [0.85, 0.45, 1.0]);
        drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(ec.spot.x, 0.072, ec.spot.z), M.mul(M.rx(-Math.PI / 2), M.mul(M.rz(-t * 1.4), M.sc(scIn, scIn, 1)))), 0.68, 0, 0, [0, 0], [1.0, 0.86, 0.32]);
        drawSkyBill(meshes.skyQuad, tex.glowOrb, ec.spot.x, 0.36 + Math.sin(t * 3.0 + ei) * 0.08, ec.spot.z, 1.25 * echoBoost, 1.25 * echoBoost, 0.32 + 0.12 * Math.sin(t * 4.2 + ei), [0.92, 0.62, 1.0]);
      });
    }
    if (game.walkRing.timer > 0) {
      const ws = 0.6 + (0.65 - game.walkRing.timer) * 0.8;
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(game.walkRing.x, game.walkRing.y, game.walkRing.z), M.mul(M.rx(-Math.PI / 2), M.sc(ws, ws, 1))), game.walkRing.timer * 1.4, 0);
    }
    if (game.state === 'FISHING' || game.state === 'FAKE_BITE' || game.state === 'BITE') {
      const lrSc = inSweet ? (1.04 + Math.sin(t * 14) * 0.12) : (0.85 + Math.sin(t * 5) * 0.08);
      const lrTint = game.state === 'BITE'
        ? [1.0, 0.35, 0.35]
        : (game.state === 'FAKE_BITE'
          ? [1.0, 0.85, 0.25]
          : (inSweet ? [0.22, 1.0, 0.60] : (game.perfectCast ? [0.45, 1.0, 0.72] : [1.0, 1.0, 1.0])));
      drawMesh(meshes.walkRing, tex.walkRing, M.mul(M.tr(game.lure.x, 0.055, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(lrSc, lrSc, 1))), inSweet ? 0.92 : 0.65, 0, 0, [0, 0], lrTint);
      if (game.state === 'FISHING') {
        const tfFocus = game.targetFish && game.fishes.includes(game.targetFish) ? game.targetFish : null;
        if (!tfFocus) {
          const lureRegNow = getWaterRegion(game.lure.x, game.lure.z);
          const nearAny = game.fishes.some(f =>
            !f.jumping && !(f.fleeTimer > 0) && !(f.disinterestTimer > 0) &&
            getWaterRegion(f.x, f.z) === lureRegNow &&
            Math.hypot(f.x - game.lure.x, f.z - game.lure.z) <= 0.85
          );
          const capAlpha = nearAny ? (0.34 + 0.12 * Math.sin(t * 7)) : 0.18;
          drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.052, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(0.54, 0.54, 1))), capAlpha, 0, 0, [0, 0], nearAny ? [0.35, 0.98, 0.95] : [0.72, 0.92, 1.0]);
        } else {
          const dLeashDraw = Math.hypot(game.lure.x - tfFocus.x, game.lure.z - tfFocus.z);
          const maxLeashDraw = (tfFocus.sp.type === 'LENDÁRIO' || tfFocus.sp.type === 'ÚNICO') ? 1.0 : 1.3;
          if (dLeashDraw > maxLeashDraw * 0.72) {
            const warnPulse = 0.36 + 0.22 * Math.sin(t * 11);
            drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(tfFocus.x, 0.054, tfFocus.z), M.mul(M.rx(-Math.PI / 2), M.sc(maxLeashDraw * 0.92, maxLeashDraw * 0.92, 1))), warnPulse, 0, 0, [0, 0], [1.0, 0.42, 0.24]);
          }
        }
      }
    }
    if (game.state === 'FIGHTING') {
      if (game.fight.isJumping) {
        const jumpWin = !game.fight.jumpCritUsed && game.fight.airT >= 0.08 && game.fight.airT <= 0.85;
        const ringSc = 0.72 + (1 - Math.min(1, game.fight.airT)) * 0.58;
        const jRingYaw = Math.atan2(ex - game.lure.x, ez - game.lure.z);
        const jRingTint = game.fight.jumpCritUsed ? [0.25, 1.0, 0.55] : (jumpWin ? [1.0, 0.92, 0.25] : [0.75, 0.92, 1.0]);
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, Math.max(0.25, game.lure.y + 0.04), game.lure.z), M.mul(M.ry(jRingYaw), M.sc(ringSc, ringSc, 1))), jumpWin ? 0.90 : 0.65, 0, 0, [0, 0], jRingTint);
      } else if (game.fight.armorBrace) {
        const bSc = 0.92 + Math.sin(t * 10) * 0.14;
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.06, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(bSc, bSc, 1))), 0.82, 0, 0, [0, 0], [1.0, 0.84, 0.20]);
      } else if (game.fight.runicShock || game.fight.heavyDive) {
        const wSc = 0.95 + Math.sin(t * 14) * 0.18;
        const wTint = game.fight.runicShock ? [0.25, 0.98, 1.0] : [1.0, 0.32, 0.25];
        drawMesh(meshes.target, tex.targetRing, M.mul(M.tr(game.lure.x, 0.06, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(wSc, wSc, 1))), 0.85, 0, 0, [0, 0], wTint);
      }
    }

    const foamSc = 1.0 + Math.sin(t * 6) * 0.12;
    drawMesh(meshes.foam, tex.foam, M.mul(M.tr(-2.2, 0.08, -9.15), M.mul(M.rx(-Math.PI / 2), M.sc(foamSc, foamSc, 1))), 0.85, 0);
    if (game.lure.splash > 0) {
      const sr = 0.5 + (1 - game.lure.splash) * 1.4;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.08, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(sr, sr, 1))), game.lure.splash, 0, 0, [0, 0], [0.78, 0.96, 1.0]);
    }
    if (game.hookWave > 0) {
      const hr = 0.6 + (1 - game.hookWave) * 2.5;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.11, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(hr, hr, 1))), game.hookWave, 0, 0, [0, 0], [1.0, 0.88, 0.38]);
    }
    if (game.techWave > 0) {
      const tr = 0.4 + (1 - game.techWave) * 2.2;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(game.lure.x, 0.10, game.lure.z), M.mul(M.rx(-Math.PI / 2), M.sc(tr, tr, 1))), game.techWave * 0.8, 0, 0, [0, 0], [0.35, 0.98, 0.95]);
    }
    game.extraRings.forEach(r => {
      const scR = r.scale || 1.0;
      const rr = Math.max(0.28, 0.4 + (1 - r.life) * 1.6) * scR;
      drawMesh(meshes.splashRing, tex.foam, M.mul(M.tr(r.x, 0.08, r.z), M.mul(M.rx(-Math.PI / 2), M.sc(rr, rr, 1))), Math.min(1, Math.max(0, r.life)) * (r.alpha || 0.85), 0, 0, [0, 0], r.tint || [1, 1, 1]);
    });
    gl.depthMask(true); gl.disable(gl.BLEND);

    requestAnimationFrame(loop);
  }

  window.WildApp.game = game;
  window.WildApp.Debug = {
    game, SPECIES, RODS, LURES, UPGRADES, ARK_MATERIALS, CAMPFIRE_RECIPES,
    RANKS, STORY_CONTRACTS, BESTIARY_MILESTONES, BEHAVIOR_PROFILES, SHOWCASE_POSE_LIMITS,
    TIME_PHASES, TIME_PHASE_INFO, MICRO_HABITATS, SPECIES_ECOLOGY,
    BIOMES, SANCTUARY_DOCK_POS, BELL_TOWER_POS, SANCTUARY_OBSTACLES,
    ROBOT_POS, CAMPFIRE_POS, BUCKET_POS, LEVER_POS, GOLEM_POS, TROPHY_POS, BOAT_POS,
    ENTRANCE_POS, BOAT_DOCK_SIDE, CANYON_SOUTH_PASSAGE, SANCTUARY_RETURN_PASSAGE,
    CARTOGRAPHER_POS, RUIN_CLUE_POS, BELL_CHIME_POS, SHIPYARD_POS,
    WORLD_ROADMAP, PAST_FRAGMENTS, FRAGMENT_CLUE_PACKS, WOOD_PLANKS_NEEDED,
    isSailingBoat, isRodUnlocked, isLureUnlocked, getFragmentPackIndex, isFragmentClueUnlocked,
    shouldShowArkBang, buyCluePack, ensureFloatingPlanks, getFloatingPlankAt,
    awardWoodPlank, collectFloatingPlank, deliverWoodPlanks, boardCanyonBoat, disembarkCanyonBoat, openArkIntroModal,
    isFragmentFound, isFragmentInstalled, getInstalledBoatStage, getCarriedFragments, isTurbineBoatComplete,
    getActiveWaterEchoes, getActiveExploreRelics, getEchoAt, collectPastFragment, deliverPastFragments, triggerTurbineTest, openShipyardModal,
    pressAction, releaseAction, triggerTech, acquireFishFocus, getSpeciesBehavior,
    getLureBehaviorEffect, getAttractRadiusForFish, checkPrematureStalkSpook,
    beginFishStalk, acquireStalkFish, beginEffectiveAttack, triggerFishEscape, triggerFishBackoff,
    hookAndStartFight, updateTechHUD, getShowcasePoseTier, enterShowcase, exitShowcase, rollFishCatch, formatFishWeight,
    toggleRodMode, openRobotShop, openStatusModal, goToBase, resetSaveProgress, cookCampfireRecipe, setWeather, applyGfxMode,
    getTimePhase, setTimePhase, advanceTimePhase, getTimePhaseBadge, getMicroHabitat, getSpeciesEcology,
    getSpeciesTimeWeatherMult, getBiomeSpeciesPool, getBiomeSpeciesWeight, spawnWaterSign, spawnFishes, updateHabitatBadge, updateHUD,
    isCartographerPresent, discoverAmberClue, openCartographerModal, inspectRuinStele, ringSunkenBell, summonSovereignAtBell, syncCampaignOrderProgress,
    openExpeditionMap, travelToBiome, clampBoatPos, isSanctuary, getWaterRegion, getAimZoneInfo, updateAimReqPower, updateAimZoneHUD,
    computeBattleRounds, getReactionWindow, getDirChangeInterval, getRoundTargetDist,
    initTitleScreen, startGameFromTitle, switchTitleScene,
    grantXp, getRankInfo, advanceOrderProgress, claimOrderReward, getShopPrice, recordBestiary, checkBestiaryMilestones, getDisplayTrophies,
    clampPlayerPos, getActiveInteract, isModalOpen, getCameraPose, resolveHeroViewDir,
    getCamState: () => ({ camYaw, camPitch, dist: camDist, camDist, camFov, camTarget: [...camTarget], fpMode, fpYaw, fpPitch, camPreset }),
    setPlayerPos: (x, z) => { const c = clampPlayerPos(x, z); game.player.x = c.x; game.player.z = c.z; game.player.y = getTerrainY(c.x, c.z); updateHUD(); return c; },
    setBoatPos: (x, z) => { const c = clampBoatPos(x, z); game.boat.x = c.x; game.boat.z = c.z; game.boat.vx = 0; game.boat.vz = 0; game.player.x = c.x; game.player.y = 0.24; game.player.z = c.z; updateHUD(); return c; }
  };

  loadProgress();
  ensureFloatingPlanks();
  if (Audio.getVolumes) {
    const av = Audio.getVolumes();
    const btnAudioEl = document.getElementById('btnAudio');
    if (btnAudioEl) btnAudioEl.innerText = av.enabled ? '🔊 Som: ON' : '🔇 Som: OFF';
  }
  spawnFishes();
  initTitleScreen();
  applyGfxMode(game.gfxMode);
  updateHUD();
  requestAnimationFrame(loop);
})();
