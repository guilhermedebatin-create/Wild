window.WildApp = window.WildApp || {};



// Especialista de História & Sistemas (wild-systems)

// Catálogos estáticos, coordenadas do mundo, equipamentos, ecologia, campanha, fragmentos e constantes.

(function () {

  const ROBOT_POS = { x: 10.20, y: 1.31, z: -4.25 };

  const CAMPFIRE_POS = { x: 12.10, y: 1.31, z: 6.45 };

  const BUCKET_POS = { x: 2.35, y: 0.76, z: 0.55 };

  const LEVER_POS = { x: -15.95, y: 0.86, z: -16.25 };

  const GOLEM_POS = { x: -18.6, y: 0.14, z: -17.8 };

  const TROPHY_POS = { x: 5.55, y: 1.31, z: 5.20 };

  const BOAT_POS = { x: -0.08, y: 0.08, z: 5.35 };

  const CARTOGRAPHER_POS = { x: 6.45, y: 1.31, z: 2.05 };

  const RUIN_CLUE_POS = { x: -14.3, y: 1.15, z: 10.4 };

  const BELL_CHIME_POS = { x: -18.5, y: 0.85, z: -14.75 };

  const WATERFALL_POS = { x: -5.2, y: 0.08, z: -19.15 };

  const SHIPYARD_POS = { x: 7.45, y: 1.31, z: -5.25 };

  const SHIPYARD_YAW = 1.24;

  const ENTRANCE_POS = { x: 19.85, y: 1.31, z: 0.25 };

  const WINDMILL_POS = { x: 8.90, y: 1.31, z: 7.60 };

  const GUILD_POLE_POS = { x: 5.55, y: 1.31, z: 3.85 };

  const HOUSE_LOT = { minX: 13.20, maxX: 18.20, minZ: 3.20, maxZ: 8.20 };

  const HOUSE_CENTER = { x: 15.70, y: 1.31, z: 5.70 };

  const HOUSE_DOOR_POS = { x: 15.25, y: 1.31, z: 3.65 };

  const HOUSE_CHIMNEY_POS = { x: 17.65, y: 4.65, z: 5.70 };

  const HOUSE_OLD_WOOD_NEEDED = 6;

  const HOUSE_BUILD_COST = 120;

  const OLD_WOOD_SPOTS = [
    [15.0, 1.31, -8.9],
    [18.85, 1.31, -5.3],
    [14.2, 1.31, -8.5],
    [10.8, 1.31, 9.55],
    [18.2, 1.31, 2.2],
    [6.6, 1.31, -8.4],
    [6.4, 1.31, 8.8],
    [14.2, 1.31, 9.2]
  ];

  // Galhos caídos sob as árvores do acampamento (renascem ao dormir / mudar de período)
  const TREE_BRANCH_SPOTS = [
    [16.3, 1.31, -7.1],
    [17.5, 1.31, -2.0],
    [12.7, 1.31, -8.3],
    [11.9, 1.31, 10.2],
    [5.1, 1.31, -6.4],
    [5.8, 1.31, 7.1]
  ];

  const CAMP_UPGRADES = [
    { lv: 1, name: 'Cabana Inicial do Pescador', wood: 6, gold: 120, desc: 'Cama de palha (salvar/dormir), janela dinâmica, baú, quadro de peixe e aquecedor com chaminé metálica.' },
    { lv: 2, name: 'Expansão Oficina de Cristais (Mundo 2)', locked: true, desc: 'Requer Cristais e Ferro encontrados na Gruta Celestial (Mundo 2).' }
  ];

  const PATH_LANTERNS = [
    [6.0, -1.25], [9.8, 1.75], [13.8, -1.25], [17.6, 1.75]
  ];

  // Camp vegetation is shared by the scene and the walking collision system.
  const CANYON_CAMP_TREES = [
    [16.80, 1.31, -9.40, 1.18], [18.20, 1.31, -2.40, 1.06],
    [13.10, 1.31, -9.20, 1.12], [12.40, 1.31, 9.20, 1.14],
    [6.30, 1.31, 9.30, 1.02], [18.85, 1.31, 9.80, 1.00]
  ];
  const CANYON_CAMP_CACTI = [
    [5.10, 1.31, -8.80, 1.05], [18.10, 1.31, -8.40, 1.15],
    [10.80, 1.31, -9.45, 1.00], [16.30, 1.31, 9.60, 1.10],
    [5.20, 1.31, 9.10, 0.95], [11.40, 1.31, 8.90, 1.05]
  ];

  const BOAT_DOCK_SIDE = { x: 1.42, y: 0.54, z: 5.35 };

  const CANYON_SOUTH_PASSAGE = { x: -4.2, z: 18.65 };

  const SANCTUARY_RETURN_PASSAGE = { x: 11.4, z: 13.8 };

  const WOOD_PLANKS_NEEDED = 4;

  const BOF_SPAM_SEC = 0.34;

  const BOF_SWEET_MIN = 0.58;

  const BOF_SWEET_MAX = 1.24;

  const BOF_BAR_MAX = 1.85;

  const BOF_GRACE_SEC = 2.60;

  const BOF_DECAY_RATE = 0.20;

  const SAVE_KEY = 'wild_waters_save_v1';

  const NORMAL_ZONE = { minX: -34.2, maxX: -0.65, minZ: -17.6, maxZ: 17.6 };

  const LEGEND_ZONES = {
    ruins_abyss: { name: 'Abismo das Ruínas (Oeste)', minX: -34.5, maxX: -25.0, minZ: -11.0, maxZ: 12.0 },
    golem_pool:  { name: 'Santuário Noroeste (Golem)', minX: -21.0, maxX: -14.5, minZ: -18.8, maxZ: -14.2 }
  };

  const RODS = [
    { id:'bamboo', name:'Vara de Bambu', short:'Bambu', price:0, owned:true, artifactSlots:0, maxDist:8.0, tensionMult:1.0, reelMult:1.0, tol:0.14, tint:[0.92,0.76,0.42], desc:'Leve para começar na margem do píer.' },
    { id:'filgaia', name:'Vara Flexível Filgaia', short:'Filgaia', price:240, owned:false, artifactSlots:1, maxDist:11.0, tensionMult:0.85, reelMult:1.15, tol:0.15, tint:[0.45,0.78,0.95], desc:'Mais alcance pelo canal central e controle suave.' },
    { id:'steam', name:'Vara Reforçada a Vapor', short:'Vapor', price:650, owned:false, artifactSlots:2, maxDist:15.5, tensionMult:0.72, reelMult:1.30, tol:0.16, tint:[0.95,0.45,0.25], desc:'Alcança as águas fundas e a borda das ruínas.' },
    { id:'rune', name:'Vara Ancestral das Runas', short:'Runas', price:1650, owned:false, artifactSlots:3, maxDist:21.0, tensionMult:0.58, reelMult:1.45, tol:0.18, tint:[0.22,0.98,0.92], desc:'Relíquia de Filgaia. Alcança todo o lago e os lendários.' }
  ];

  const ARTIFACTS = [
    {
      id: 'voltaic_coil',
      name: 'Bobina Voltaica',
      short: 'Choque',
      icon: '⚡',
      kind: 'active',
      cooldown: 14.0,
      chargeStep: 18,
      stunDur: 3.5,
      tensionDrop: 28,
      passiveMods: null,
      vfx: {
        color: '#38bdf8',
        lineTint: [0.35, 0.98, 1.0],
        chargeLineTint: [1.0, 0.92, 0.35],
        reelGlow: [0.35, 0.96, 1.0],
        stunTint: [0.55, 1.25, 1.48],
        burstColor: [0.35, 0.98, 1.0],
        flashColor: 'rgba(56, 189, 248, 0.42)',
        jitter: 0.055
      },
      sfx: {
        chargeBaseFreq: 440,
        chargeWave: 'sawtooth',
        dischargeStartFreq: 1680,
        dischargeEndFreq: 220,
        dischargeWave: 'sawtooth'
      },
      spawn: {
        biome: 'sunken_bell',
        pos: { x: 5.5, y: 0.48, z: -11.0 },
        sonarLabel: 'Bobina Voltaica (Artefato)'
      },
      desc: 'Ative na batalha e alterne A ↔ D para carregar um choque pela linha: atordoa o peixe por 3.5s e reduz a tensão.'
    }
  ];

  const SANCTUARY_SHOCK_ARTIFACT_POS = { x: 5.5, y: 0.48, z: -11.0 };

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
    { key:'valueLv', name:'Conservador Térmico', max:3, prices:[260, 600, 1150], descFn: lv => `Venda dos peixes: +${lv*20}% → +${(lv+1)*20}% moedas` },
    { key:'sonarLv', name:'Sonar de Filgaia', max:1, fixedPrice:true, prices:[2000], descFn: () => 'Libera o Radar Search (F) de 3m no estilo Wild Arms' }
  ];

  const ARK_MATERIALS = [
    { id: 'coffee_beans', name: 'Grãos Torrados de Filgaia', icon: '☕', price: 60, desc: 'Grãos aromáticos do cânion. Usado na Fogueira com Truta Arco-Íris.' },
    { id: 'frontier_herbs', name: 'Ervas da Fronteira', icon: '🌿', price: 110, desc: 'Temperos resistentes do deserto. Usado na Fogueira com Bagre de Canal.' },
    { id: 'ether_salt', name: 'Sal Cristalino de Éter', icon: '💎', price: 220, desc: 'Cristal condensado das ruínas. Usado na Fogueira com Carpa Dourada.' }
  ];

  const CAMPFIRE_RECIPES = [
    { id: 'canyon_roast', name: 'Assado Aromático do Cânion', icon: '☕', fishId: 'trout', fishName: 'Truta Cobre-Íris', matId: 'coffee_beans', matName: 'Grãos Torrados de Filgaia', desc: '+0.8s no Combo Timer das técnicas até o próximo descanso.' },
    { id: 'frontier_stew', name: 'Ensopado de Fronteira', icon: '🍲', fishId: 'catfish', fishName: 'Bagre-Cobre de Canal', matId: 'frontier_herbs', matName: 'Ervas da Fronteira', desc: '-20% tensão da linha na briga até o próximo descanso.' },
    { id: 'ether_broth', name: 'Caldo Real de Éter', icon: '✨', fishId: 'carp', fishName: 'Carpa de Latão Forjado', matId: 'ether_salt', matName: 'Sal Cristalino de Éter', desc: '100% foco em Únicos/Lendários + invoca Chuva de Éter por 90s!' }
  ];

  const MAX_ACTIVE_FISH = 28;

  const NORMAL_FISH_CAP = 24;

  const TIME_PHASES = ['DAY', 'DUSK', 'NIGHT', 'DAWN'];

  const TIME_PHASE_INFO = {
    DAWN:  { icon: '🌅', label: 'Amanhecer',  nightK: 0.25, badgeCls: 'badge-time-dawn',  faunaHint: 'Riscafio, Lambari, Truta e Lúcio de Vidralume muito ativos ao nascer do sol!' },
    DAY:   { icon: '☀️', label: 'Dia',        nightK: 0.0,  badgeCls: '',                 faunaHint: 'Dourado, Tilápia e espécies solares dominam as corredeiras e o canal central.' },
    DUSK:  { icon: '🌇', label: 'Entardecer', nightK: 0.55, badgeCls: 'badge-time-dusk',  faunaHint: 'Golden Hour! Coroa de Âmbar, Lúcio de Vidralume, Black Bass e Arraia de Éter mais ativos!' },
    NIGHT: { icon: '🌙', label: 'Noite',      nightK: 1.0,  badgeCls: 'badge-time-night', faunaHint: 'Enguia-Runa, Pirarucu Couraçado, Bagre e Peixe-Lanterna Abissal emergem sob o luar!' }
  };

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

  const MICRO_HABITATS = {
    canyon: {
      SHALLOWS: { id: 'SHALLOWS', name: 'Corredeira da Cachoeira', short: 'Corredeira',    icon: '🌊', rect: { minX: -15.5, maxX: -0.8,  minZ: -17.8, maxZ: -7.5 }, hint: 'Águas rasas e oxigenadas — Riscafio & Trutas' },
      ROCKY:    { id: 'ROCKY',    name: 'Fundo Rochoso do Píer',   short: 'Fundo Rochoso', icon: '🪨', rect: { minX: -14.0, maxX: -0.65, minZ: -5.5,  maxZ: 17.5 }, hint: 'Leito pedregoso — Cascudo Campanário & Bagres' },
      ABYSS:    { id: 'ABYSS',    name: 'Abismo das Ruínas',       short: 'Abismo',        icon: '🕳️', rect: { minX: -34.2, maxX: -23.5, minZ: -15.0, maxZ: 14.5 }, hint: 'Fossa funda a oeste — Raia, Coroa de Âmbar & Lendários' },
      OPEN:     { id: 'OPEN',     name: 'Lagoa Central & Ilhota',  short: 'Lagoa Central', icon: '🏞️', rect: { minX: -26.5, maxX: -8.0,  minZ: -13.0, maxZ: 14.0 }, hint: 'Águas abertas — Lúcio de Vidralume & Carpas' }
    },
    sanctuary: {
      SHALLOWS: { id: 'SHALLOWS', name: 'Rasos do Arco Submerso',  short: 'Arco Submerso', icon: '⛩️', rect: { minX: 0.5,   maxX: 11.2,  minZ: -16.2, maxZ: -7.0 }, hint: 'Águas rasas e cristalinas sob o arco' },
      ROCKY:    { id: 'ROCKY',    name: 'Colunata de Pedra',       short: 'Colunata',      icon: '🏛️', rect: { minX: -21.8, maxX: -14.2, minZ: -14.2, maxZ: 6.2 },  hint: 'Leito de colunas antigas e placas' },
      ABYSS:    { id: 'ABYSS',    name: 'Fossa do Sino Afogado',   short: 'Fossa do Sino', icon: '🔔', rect: { minX: -15.0, maxX: -4.0,  minZ: -14.2, maxZ: -2.8 }, hint: 'Profundezas ao redor da Torre do Sino' },
      OPEN:     { id: 'OPEN',     name: 'Bacia do Santuário',      short: 'Bacia',         icon: '🌊', rect: { minX: -13.5, maxX: 12.5,  minZ: -7.0,  maxZ: 12.5 }, hint: 'Águas centrais do santuário' }
    },
    celestial_grotto: {
      SHALLOWS: { id: 'SHALLOWS', name: 'Margem dos Cristais',     short: 'Cristais',      icon: '💎', rect: { minX: 8.5,   maxX: 15.5,  minZ: -6.5,  maxZ: 8.5 },  hint: 'Jazidas luminosas — Lascazul & Prisma' },
      ROCKY:    { id: 'ROCKY',    name: 'Fábrica Abandonada',      short: 'Fábrica',       icon: '⚙️', rect: { minX: 2.0,   maxX: 12.5,  minZ: -13.5, maxZ: -1.5 }, hint: 'Tubulações e ponte — Rebitado, Válvula & Autômato' },
      ABYSS:    { id: 'ABYSS',    name: 'Vórtice do Redemoinho',   short: 'Redemoinho',    icon: '🌀', rect: { minX: -17.5, maxX: -5.5,  minZ: -13.5, maxZ: -2.0 }, hint: 'Correntes abissais — Leviatã da Fenda' },
      OPEN:     { id: 'OPEN',     name: 'Lago da Gruta Celestial', short: 'Lago da Gruta', icon: '💠', rect: { minX: -16.5, maxX: 11.5,  minZ: -3.5,  maxZ: 11.5 }, hint: 'Lago cristalino interno' }
    }
  };

  const CANYON_SPAWN_SUBZONES = [
    { id: 'pier_east',        hab: 'ROCKY',    rect: { minX: -9.5,  maxX: -0.8,  minZ: -6.5,  maxZ: 7.5 } },
    { id: 'waterfall_north',  hab: 'SHALLOWS', rect: { minX: -14.5, maxX: -1.2,  minZ: -17.8, maxZ: -9.2 } },
    { id: 'islet_center',     hab: 'OPEN',     rect: { minX: -24.5, maxX: -11.0, minZ: -6.5,  maxZ: 9.5 } },
    { id: 'arches_nw',        hab: 'OPEN',     rect: { minX: -29.5, maxX: -17.5, minZ: -15.5, maxZ: -7.0 } },
    { id: 'arches_sw',        hab: 'ROCKY',    rect: { minX: -30.5, maxX: -18.0, minZ: 8.0,   maxZ: 17.0 } },
    { id: 'west_wreck_abyss', hab: 'ABYSS',    rect: { minX: -34.2, maxX: -25.0, minZ: -14.5, maxZ: 12.5 } },
    { id: 'south_channel',    hab: 'ROCKY',    rect: { minX: -15.5, maxX: -1.5,  minZ: 8.5,   maxZ: 17.6 } }
  ];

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
    soberano_sino_afogado: { hab: 'ABYSS',    phase: { DUSK: 1.5, NIGHT: 1.8 }, weather: { RAIN: 1.35, ETHER_RAIN: 2.0 }, cue: 'sovereignWake', peakLabel: '🔔 Sino / 🌇🌙' },
    prisma_caverna:        { hab: 'SHALLOWS', phase: { DAY: 1.2, DUSK: 1.4, NIGHT: 1.5 }, weather: { ETHER_RAIN: 1.8 }, cue: 'prism', peakLabel: '💎 Cristais' },
    automato_escamado:     { hab: 'ROCKY',    phase: { DAY: 1.25, DUSK: 1.35, NIGHT: 1.4 }, cue: 'bottomBubbles', peakLabel: '⚙️ Fábrica' },
    rebitado_usina:        { hab: 'ROCKY',    phase: { DAY: 1.2, DUSK: 1.3, NIGHT: 1.2 }, cue: 'bottomBubbles', peakLabel: '🔩 Fábrica' },
    lascazul:              { hab: 'SHALLOWS', phase: { DAWN: 1.25, DAY: 1.2, DUSK: 1.35, NIGHT: 1.3 }, cue: 'prism', peakLabel: '💠 Margem de Cristal' },
    carapaca_valvula:      { hab: 'ROCKY',    phase: { DAY: 1.2, DUSK: 1.35, NIGHT: 1.35 }, cue: 'bottomBubbles', peakLabel: '🌉 Sob a Ponte' },
    leviata_fenda:         { hab: 'ABYSS',    phase: { DAWN: 1.2, DAY: 1.2, DUSK: 1.4, NIGHT: 1.5 }, cue: 'sovereignWake', peakLabel: '🌀 Redemoinho' }
  };

  const HABITAT_SPAWN_BIAS = 0.78;

  const ORDER_POOL = [
    { id: 'any_3', title: 'Abastecer a Forja', desc: 'Capture 3 peixes quaisquer', target: 3, reward: 65, check: () => true },
    { id: 'grade_big', title: 'Espécime de Qualidade', desc: 'Capture 1 peixe Grande ★ ou Troféu 👑', target: 1, reward: 95, check: cd => cd.grade === 'Grande ★' || cd.grade === 'Troféu 👑' },
    { id: 'catfish_1', title: 'Peixe de Fundo', desc: 'Capture 1 Bagre-Cobre de Canal', target: 1, reward: 110, check: cd => cd.sp.id === 'catfish' },
    { id: 'carp_1', title: 'Escamas de Latão', desc: 'Capture 1 Carpa de Latão Forjado', target: 1, reward: 105, check: cd => cd.sp.id === 'carp' },
    { id: 'night_2', title: 'Pesca Noturna', desc: 'Capture 2 peixes durante a Noite', target: 2, reward: 130, check: (cd, isNight) => isNight },
    { id: 'imag_1', title: 'Criatura de Filgaia', desc: 'Capture 1 espécie ÚNICA ou LENDÁRIA', target: 1, reward: 165, xp: 100, check: cd => cd.sp.type === 'ÚNICO' || cd.sp.type === 'LENDÁRIO' },
    { id: 'bass_2', title: 'Predadores do Canal', desc: 'Capture 2 Robalos-Ferro ou Dourados Áureos', target: 2, reward: 120, xp: 75, check: cd => cd.sp.id === 'bass' || cd.sp.id === 'dorado' }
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
    { id: 'c2_tecnica',  cap: 2, title: 'O Ritmo das Águas',      desc: 'Pesque 4 peixes de Meia-Água/Fundo (Carpa de Latão ou Bagre-Cobre)', target: 4, reward: 180, xp: 120, check: cd => cd.sp.id === 'carp' || cd.sp.id === 'catfish' || cd.sp.id === 'pike' },
    { id: 'c3_noite',    cap: 3, title: 'Turno Noturno',          desc: 'Descanse na Fogueira e capture 4 peixes à Noite',     target: 4, reward: 220, xp: 150, check: (cd, isNight) => isNight },
    { id: 'c4_grande',   cap: 4, title: 'Escamas de Campeão',     desc: 'Capture 2 espécimes Grande ★ ou Troféu 👑',           target: 2, reward: 280, xp: 190, check: cd => cd.grade === 'Grande ★' || cd.grade === 'Troféu 👑' },
    { id: 'c5_golem',    cap: 5, title: 'Segredo da Cachoeira',   desc: 'Acerte com a isca a alavanca antiga na cachoeira',    target: 1, reward: 360, xp: 240, check: () => false },
    { id: 'c6_guardiao', cap: 6, title: 'Desafio das Profundezas',desc: 'Capture 2 espécies ÚNICAS ou LENDÁRIAS',              target: 2, reward: 650, xp: 400, check: cd => cd.sp.type === 'ÚNICO' || cd.sp.type === 'LENDÁRIO' },
    {
      id: 'c7_sonar', cap: 7, arc: 'O Mistério do Sino Afogado', title: 'Ressonância do Cânion',
      desc: 'Capture 1 Riscafio Solar (Corredeira) e 1 Cascudo Campanário (Fundo Rochoso) para calibrar o sonar do Ark',
      target: 2, reward: 420, xp: 280, check: () => false,
      arkIntro: 'Meu sonar captou ecos antigos vindo do oeste! Traga 1 Riscafio Solar da corredeira e 1 Cascudo Campanário do fundo rochoso para calibrar o ressonador.'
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

  const TIER_CFG = {
    EASY:   { calmChance: 0.36, reelRate: 3.25, penReel: 22, penIdle: 11, dragPull: 0.72 },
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

  const SANCTUARY_DOCK_POS = { x: 11.8, y: 0.24, z: 10.6 };

  const SANCTUARY_CAMP_ISLAND = { x: 6.2, y: 0.42, z: 0.2, r: 2.95 };

  const SANCTUARY_CAMPFIRE_POS = { x: 5.35, y: 0.42, z: 0.35 };

  const SANCTUARY_TIP_BOARD_POS = { x: 6.15, y: 0.42, z: 1.60 };

  const SANCTUARY_DOCK_ISLAND_POS = { x: 3.15, y: 0.22, z: 0.20 };

  const BELL_TOWER_POS = { x: -9.5, y: 5.10, z: -8.5 };

  const SANCTUARY_OBSTACLES = [
    { x: -9.5, z: -8.5, hx: 3.45, hz: 3.45, label: 'Torre do Sino Afogado' },
    { x: -13.8, z: 10.2, r: 3.15, label: 'Ilhota Submersa' },
    { x: 6.2, z: 0.2, r: 2.95, label: 'Ilha do Acampamento' },
    { x: 1.6, z: -11.5, r: 1.75, label: 'Pilar do Arco Leste' },
    { x: 9.4, z: -11.5, r: 1.75, label: 'Pilar do Arco Leste' },
    { x: -17.5, z: -12.0, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: -5.5, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: 1.0, r: 1.15, label: 'Colunata Oeste' },
    { x: -17.5, z: 7.5, r: 1.15, label: 'Colunata Oeste' },
    { x: 13.9, z: 10.6, hx: 3.05, hz: 1.75, label: 'Ancoradouro Sudeste' }
  ];

  const CANYON_MOON_ISLET = { x: -18.0, y: 0.42, z: 2.0, r: 2.85 };

  const CANYON_LAKE_OBSTACLES = [
    { x: -18.0, z: 2.0, r: 2.85, label: 'Ilhota do Santuário Lunar' },
    { x: -24.5, z: -9.5, r: 1.05, label: 'Pilar do Aqueduto Norte' },
    { x: -20.5, z: -9.5, r: 1.05, label: 'Pilar do Aqueduto Norte' },
    { x: -28.0, z: 11.5, r: 1.05, label: 'Pilar do Aqueduto Sul' },
    { x: -24.0, z: 11.5, r: 1.05, label: 'Pilar do Aqueduto Sul' },
    { x: -31.4, z: -4.1, r: 0.78, label: 'Pilar Submerso do Abismo' },
    { x: -33.0, z: -11.5, r: 1.85, label: 'Barco Encalhado Oeste' },
    { x: -5.85, z: 18.65, r: 0.42, label: 'Pilar Portal Sul' },
    { x: -2.55, z: 18.65, r: 0.42, label: 'Pilar Portal Sul' }
  ];

  const BIOMES = {
    canyon: {
      id: 'canyon',
      areaCode: '1.0',
      name: 'Área 1.0 • Cânion de Filgaia',
      shortName: '1.0 Cânion',
      waterBounds: { minX: -36.0, maxX: 0.35, minZ: -20.0, maxZ: 20.0 },
      clampBounds: { minX: -35.2, maxX: -0.35, minZ: -19.2, maxZ: 19.2 },
      boatBounds: { minX: -34.0, maxX: -0.55, minZ: -17.8, maxZ: 18.8 },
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
    },
    octopus_arena: {
      id: 'octopus_arena',
      areaCode: '1.2',
      name: 'Área 1.2 • Fenda do Oráculo',
      shortName: '1.2 Fenda do Polvo',
      waterBounds: { minX: -16.0, maxX: 16.0, minZ: -16.0, maxZ: 16.0 },
      clampBounds: { minX: -14.0, maxX: 14.0, minZ: -14.0, maxZ: 14.0 },
      boatBounds: { minX: -7.5, maxX: 7.5, minZ: 4.5, maxZ: 8.5 },
      normalZone: { minX: -10.0, maxX: 10.0, minZ: -10.0, maxZ: 4.0 },
      legendZones: {}
    },
    celestial_grotto: {
      id: 'celestial_grotto',
      areaCode: '2.0',
      name: 'Área 2.0 • Gruta Celestial',
      shortName: '2.0 Gruta Celestial',
      waterBounds: { minX: -22, maxX: 18, minZ: -18, maxZ: 16 },
      clampBounds: { minX: -20.5, maxX: 16.5, minZ: -16.5, maxZ: 14.5 },
      boatBounds: { minX: -19.5, maxX: 15.5, minZ: -15.5, maxZ: 13.5 },
      normalZone: { minX: -18.0, maxX: 14.0, minZ: -14.0, maxZ: 12.0 },
      legendZones: {
        whirlpool: { minX: -14.5, maxX: -6.5, minZ: -11.2, maxZ: -3.2 }
      }
    }
  };

  const GROTTO_DOCK_POS = { x: 10.5, y: 0.24, z: 9.8 };

  const GROTTO_WHIRLPOOL_POS = { x: -10.5, y: 0.08, z: -7.2 };

  const GROTTO_FACTORY_LEVER_POS = { x: 6.2, y: 0.55, z: -5.2 };

  const GROTTO_CRYSTAL_SPOTS = [[13.5, 0.25, 1.5], [12.0, 0.25, -4.0], [-4.5, 0.25, 10.2]];

  const GROTTO_ISLAND_POS = { x: -4.8, y: 0.72, z: -7.8 };

  const GROTTO_TERMINAL_POS = { x: -5.3, y: 1.25, z: -7.8 };

  const GROTTO_CHIMNEY_TOPS = [[12.2, 7.95, -9.6], [7.1, 6.95, -9.8]];

  // Colisões sólidas da Gruta Celestial (vão sob a ponte x: -1.6..4.2 permanece 100% livre!)
  const GROTTO_OBSTACLES = [
    { x: 9.5, z: -7.5, hx: 4.95, hz: 3.95 }, // Plataforma da Fábrica Abandonada
    { x: -4.8, z: -7.8, r: 2.15 },           // Ilha Central-NO (Terminal)
    { x: -2.4, z: -7.8, r: 0.72 },           // Pilar oeste da ponte elevada
    { x: 5.0,  z: -7.8, r: 0.72 },           // Pilar leste da ponte elevada
    { x: 8.2,  z: 11.4, r: 1.25 },           // Pilar esquerdo da entrada em caverna
    { x: 12.8, z: 11.4, r: 1.25 }            // Pilar direito da entrada em caverna
  ];

  const WORLD_ROADMAP = {
    world1: {
      id: 'filgaia_desert',
      title: 'Mundo 1 • Deserto de Filgaia',
      areas: ['canyon', 'sunken_bell']
    },
    world2: {
      id: 'celestial_grotto',
      title: 'Mundo 2 • Gruta Celestial',
      status: 'AVAILABLE',
      requiredArtifact: 'Barco Escalador de Cachoeira (2 Turbinas)',
      concept: 'Caverna cristalina com lago interno, fábrica abandonada de mineração/processamento de cristais e um redemoinho inacessível reservado para a passagem à Fase 3.'
    }
  };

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

  const FRAGMENT_CLUE_PACKS = [
    { pack: 1, title: 'Lote 1 • Pistas #1–#3', stages: [1, 2, 3], price: 120, desc: 'Revela no mapa: Quilha, Casco e Proa (Área 1.0).' },
    { pack: 2, title: 'Lote 2 • Pistas #4–#6', stages: [4, 5, 6], price: 320, desc: 'Revela no mapa: Leme e as 2 Turbinas (Área 1.0).' },
    { pack: 3, title: 'Lote 3 • Pistas #7–#9', stages: [7, 8, 9], price: 650, desc: 'Revela no mapa: Rotores, Caldeira e Aletas (Área 1.1).' },
    { pack: 4, title: 'Lote 4 • Pista Final #10', stages: [10], price: 1200, desc: 'Revela no mapa o Núcleo de Éter da Cachoeira.' }
  ];

  const TECH_STEP_TIMEOUT_HIGH = 2.4;

  const TECH_STEP_TIMEOUT_NORMAL = 3.2;

  const PLANK_SPOTS = [
    { x: -1.8, z: -0.9 }, { x: -2.6, z: 0.7 }, { x: -1.7, z: 1.7 },
    { x: -3.2, z: -0.3 }, { x: -2.4, z: -2.4 }, { x: -2.9, z: 2.8 }
  ];

  const DIR_TO_KEY = { LEFT: 'A', RIGHT: 'D', UP: 'W', DOWN: 'S' };

  const TECH_PILLS = [
    { id: 'techRowTwitch', key: 'TWITCHING', icon: '⚡', name: 'Twitch', label: 'A→D', keys: ['A', 'D'], mode: 'ALT', seqDirs: ['LEFT', 'RIGHT'] },
    { id: 'techRowDouble', key: 'PULO_DUPLO', icon: '⬆️', name: 'Pulo Duplo', label: 'W→W', keys: ['W', 'W'], mode: 'EXACT', reqDirs: ['UP', 'UP'], seqDirs: ['UP'] },
    { id: 'techRowDrop', key: 'QUEDA_FUNDO', icon: '⬇️', name: 'Queda Fundo', label: 'S→S', keys: ['S', 'S'], mode: 'EXACT', reqDirs: ['DOWN', 'DOWN'], seqDirs: ['DOWN'] },
    { id: 'techRowOnda', key: 'ONDA_TRIPLA', icon: '🌀', name: 'Onda Tripla', label: 'A→S→D', keys: ['A', 'S', 'D'], mode: 'EXACT', reqDirs: ['LEFT', 'DOWN', 'RIGHT'], seqDirs: ['LEFT', 'DOWN', 'RIGHT'] }
  ];

  const WALK_RECTS = [
    { id: 'pier', minX: 0.72, maxX: 2.05, minZ: -2.18, maxZ: 2.18 },
    { id: 'gangway', minX: 2.05, maxX: 4.15, minZ: -0.82, maxZ: 0.82 },
    { id: 'mirante_norte', minX: 1.20, maxX: 4.15, minZ: -5.05, maxZ: -3.95 },
    { id: 'mirante_sul', minX: 1.20, maxX: 4.15, minZ: 3.55, maxZ: 4.65 },
    { id: 'boardwalk_norte', minX: 1.22, maxX: 1.98, minZ: -3.98, maxZ: -2.15 },
    { id: 'boardwalk_sul', minX: 1.15, maxX: 2.02, minZ: 2.15, maxZ: 5.75 },
    { id: 'south_boat', minX: -0.25, maxX: 0.92, minZ: 4.92, maxZ: 5.78 },
    { id: 'camp', minX: 4.12, maxX: 19.60, minZ: -10.80, maxZ: 10.80 },
    { id: 'frontier_trail', minX: 19.55, maxX: 22.80, minZ: -0.85, maxZ: 1.35 }
  ];

  const PLAYER_OBSTACLES = [
    [BUCKET_POS.x, BUCKET_POS.z, 0.40],
    [0.65, -2.35, 0.22], [0.65, 2.35, 0.22], [1.90, -2.35, 0.22], [1.90, 2.35, 0.22],
    [1.28, -5.00, 0.20], [1.28, -4.00, 0.20], [1.28, 3.60, 0.20], [1.28, 4.60, 0.20],
    [1.02, 5.72, 0.24],
    [CAMPFIRE_POS.x, CAMPFIRE_POS.z, 0.88],
    [ROBOT_POS.x, ROBOT_POS.z, 0.76],
    [SHIPYARD_POS.x, SHIPYARD_POS.z, 1.25],
    [12.60, -6.10, 1.60],
    [11.80, -3.55, 0.55],
    [11.40, -2.55, 0.46],
    [12.00, -2.30, 0.42],
    [11.85, -1.50, 0.46],
    [8.70, -6.85, 0.34],
    [TROPHY_POS.x, TROPHY_POS.z, 0.92],
    [6.32, 4.18, 0.36],
    [GUILD_POLE_POS.x, GUILD_POLE_POS.z, 0.30],
    [WINDMILL_POS.x, WINDMILL_POS.z, 1.28],
    [9.95, 7.15, 0.46], [7.72, 7.80, 0.42],
    [7.48, 2.15, 0.56], [6.95, 2.98, 0.32], [6.78, 1.48, 0.28], [7.82, 1.56, 0.32], [8.15, 2.30, 0.36], [7.62, 2.75, 0.26], [8.25, 1.42, 0.22], [8.25, 3.12, 0.22],
    [11.18, -4.88, 0.44], [12.55, -4.35, 0.26], [12.55, -2.35, 0.26],
    [4.18, -1.12, 0.24], [4.18, 1.12, 0.24],
    [ENTRANCE_POS.x, -0.95, 0.34], [ENTRANCE_POS.x, 1.45, 0.34],
    [8.05, -1.15, 0.24], [14.28, 1.62, 0.24], [5.20, -1.55, 0.24],
    [6.0, -1.25, 0.24], [9.8, 1.75, 0.24], [13.8, -1.25, 0.24], [17.6, 1.75, 0.24]
  ];

  const TECH_INPUT_COOLDOWN = 0.14;

  const TECH_SPECIAL_META = {
    TWITCHING:   { title: 'TWITCH',      color: '#67e8f9', flash: 'electric', vig: '#22d3ee' },
    PULO_DUPLO:  { title: 'PULO DUPLO',  color: '#fef08a', flash: 'sky',      vig: '#e0f2fe' },
    QUEDA_FUNDO: { title: 'QUEDA FUNDO', color: '#93c5fd', flash: 'abyss',    vig: '#1d4ed8' },
    ONDA_TRIPLA: { title: 'ONDA TRIPLA', color: '#5eead4', flash: 'rune',     vig: '#a855f7' }
  };

  const SPECIES_DEFS = [
    // COMUNS (1 técnica)
    { id:'lambari', name:'Lambari de Prata-Cânion', type:'COMUM', tier:'EASY', val:25, baseCm:14, minCm:10, avgCm:14, maxCm:20, baseKg:0.12, minKg:0.05, maxKg:0.28, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.85,0.92,1.0], big:false, canFightJump:false, biteMin:0.85, biteMax:1.30, scale:[0.58,0.52], y:-0.32, speed:0.75, power:0.85, spawnWeight:1.20, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'BOTH', behavior:{ profile:'NIBBLER', nibbles:[2,4], fakeBites:[0,0], observeDur:[0.30,0.55] }, lore:'Cardumes velozes cujas escamas espelhadas cintilam sob a correnteza solar do cânion.', zoneHint:'Superfície • 1 técnica' },
    { id:'riscafio', name:'Riscafio Solar', type:'COMUM', tier:'EASY', val:32, baseCm:21, minCm:14, avgCm:21, maxCm:29, baseKg:0.20, minKg:0.08, maxKg:0.35, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.28,0.88,0.92], big:false, canFightJump:false, biteMin:0.80, biteMax:1.25, scale:[0.62,0.56], y:-0.26, speed:0.95, power:0.88, spawnWeight:1.30, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO'], reqTechLv:1, time:'DAY', behavior:{ profile:'NIBBLER', approachSpeedMult:1.35, nibbles:[2,4], fakeBites:[0,1], observeDur:[0.22,0.48] }, lore:'Nadador veloz em forma de lâmina cuja crista cobre-laranja brilha ao nascer do sol.', zoneHint:'Superfície • Dia • 1 técnica' },
    { id:'trout', name:'Truta Cobre-Íris', type:'COMUM', tier:'EASY', val:45, baseCm:36, minCm:25, avgCm:36, maxCm:52, baseKg:0.90, minKg:0.40, maxKg:2.10, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.95,0.68,0.75], big:false, canFightJump:true, biteMin:0.95, biteMax:1.45, scale:[0.75,0.65], y:-0.45, speed:0.80, power:1.0, spawnWeight:1.05, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO'], reqTechLv:1, time:'BOTH', behavior:{ profile:'AGGRESSIVE', nibbles:[0,1], fakeBites:[0,0], observeDur:[0.20,0.45] }, lore:'Ágil nadadora de águas frias com opérculos acobreados que salta contra a cascata.', zoneHint:'Superfície • 1 técnica' },
    { id:'cascudo_campanario', name:'Cascudo Campanário', type:'COMUM', tier:'EASY', val:62, baseCm:34, minCm:24, avgCm:34, maxCm:47, baseKg:0.75, minKg:0.30, maxKg:1.50, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.72,0.58,0.44], big:false, canFightJump:false, biteMin:1.10, biteMax:1.65, scale:[0.90,0.84], y:-1.25, speed:0.55, power:1.08, spawnWeight:1.15, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO'], reqTechLv:1, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.65, nibbles:[2,3], fakeBites:[0,1], observeDur:[0.95,1.55] }, lore:'Seu nome vem do som oco de sino produzido quando suas placas dorsais de bronze raspam nas pedras.', zoneHint:'Fundo • 1 técnica' },
    { id:'tilapia', name:'Tilápia de Arenito', type:'COMUM', tier:'EASY', val:55, baseCm:32, minCm:22, avgCm:32, maxCm:46, baseKg:1.10, minKg:0.45, maxKg:2.30, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.75,0.82,0.62], big:false, canFightJump:false, biteMin:1.05, biteMax:1.60, scale:[0.82,0.75], y:-0.72, speed:0.70, power:1.0, spawnWeight:1.00, reqTech:'ONDA_TRIPLA', techOrder:['ONDA_TRIPLA'], reqTechLv:1, time:'DAY', behavior:{ profile:'NIBBLER', nibbles:[2,3], fakeBites:[0,1], observeDur:[0.55,0.95] }, lore:'De crista dorsal serrilhada e listras cor de arenito, camufla-se entre os paredões ao meio-dia.', zoneHint:'Meia-Água • Dia • 1 técnica' },
    { id:'bass', name:'Robalo-Ferro do Cânion', type:'COMUM', tier:'EASY', val:75, baseCm:44, minCm:30, avgCm:44, maxCm:64, baseKg:1.80, minKg:0.75, maxKg:4.20, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.48,0.88,0.45], big:false, canFightJump:true, biteMin:1.10, biteMax:1.65, scale:[0.95,0.9], y:-0.92, speed:0.85, power:1.1, spawnWeight:1.00, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'DAY', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:1.55, nibbles:[0,0], fakeBites:[0,1], observeDur:[0.15,0.35] }, lore:'Predador territorial com placas de ferro esverdeado no crânio que estala a mandíbula ao atacar.', zoneHint:'Meia-Água • Dia • 1 técnica' },
    // RAROS (2 ou 3 técnicas)
    { id:'carp', name:'Carpa de Latão Forjado', type:'RARO', tier:'MEDIUM', val:110, baseCm:58, minCm:40, avgCm:58, maxCm:84, baseKg:3.40, minKg:1.40, maxKg:7.80, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[1.0,0.82,0.28], big:false, canFightJump:false, biteMin:1.30, biteMax:2.00, scale:[1.05,0.95], y:-1.48, speed:0.75, power:1.25, spawnWeight:0.72, reqTech:'TWITCHING', techOrder:['TWITCHING', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', observeDur:[1.15,1.95], nibbles:[1,2], fakeBites:[1,1], spookOnEarly:'FLEE' }, lore:'Suas escamas em fileiras de latão polido lembram moedas antigas forjadas nas fundições de Filgaia.', zoneHint:'Meia-Água • 2 técnicas' },
    { id:'lucio_vidralume', name:'Lúcio de Vidralume', type:'RARO', tier:'MEDIUM', val:185, baseCm:65, minCm:45, avgCm:65, maxCm:88, baseKg:3.40, minKg:1.50, maxKg:6.50, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.72,0.86,1.0], big:true, canFightJump:true, biteMin:1.45, biteMax:2.20, scale:[1.24,1.08], y:-1.18, speed:1.18, power:1.45, spawnWeight:0.65, reqTech:'TWITCHING', techOrder:['TWITCHING', 'PULO_DUPLO'], reqTechLv:2, time:'BOTH', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:0.88, circleRadius:0.78, circleSpeed:1.55, nibbles:[0,1], fakeBites:[1,2], observeDur:[0.85,1.35], spookOnEarly:'FLEE' }, lore:'Predador esguio de placas laterais vítreas cujos reflexos prismáticos cintilam antes mesmo de surgir.', zoneHint:'Meia-Água • 2 técnicas' },
    { id:'catfish', name:'Bagre-Cobre de Canal', type:'RARO', tier:'MEDIUM', val:125, baseCm:76, minCm:52, avgCm:76, maxCm:112, baseKg:6.80, minKg:2.80, maxKg:14.50, texKey:'fishCatfish', caughtTexKey:'caughtCatfish', tint:[0.78,0.62,0.46], big:true, canFightJump:false, biteMin:1.65, biteMax:2.55, scale:[1.25,1.1], y:-2.25, speed:0.55, power:1.35, spawnWeight:0.68, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.60, observeDur:[1.30,2.10], nibbles:[1,2], fakeBites:[0,1], spookOnEarly:'FLEE' }, lore:'Crânio largo blindado em placas de cobre escovado e quatro longos barbilhões que vasculham o leito.', zoneHint:'Fundo • 2 técnicas' },
    { id:'raia_veu_cinzento', name:'Raia do Véu Cinzento', type:'RARO', tier:'HARD', val:220, baseCm:90, minCm:65, avgCm:90, maxCm:125, baseKg:5.60, minKg:2.00, maxKg:11.00, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.78,0.88,0.96], big:true, canFightJump:false, biteMin:1.60, biteMax:2.45, scale:[1.36,1.22], y:-2.55, speed:0.74, power:1.62, spawnWeight:0.55, bodyShape:'ray', sizeLabel:'Envergadura', preferWest:true, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.66, circleRadius:0.92, circleSpeed:1.18, nibbles:[2,3], fakeBites:[1,2], observeDur:[1.40,2.30], spookOnEarly:'FLEE' }, lore:'Plana em silêncio com asas esfumaçadas e esporão de ferro sobre as ruínas submersas.', zoneHint:'Fundo • 2 técnicas' },
    { id:'dorado', name:'Dourado Áureo de Filgaia', type:'RARO', tier:'HARD', val:240, baseCm:82, minCm:58, avgCm:82, maxCm:118, baseKg:8.50, minKg:3.60, maxKg:18.50, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[1.0,0.78,0.18], big:true, canFightJump:true, biteMin:1.60, biteMax:2.40, scale:[1.35,1.15], y:-1.35, speed:1.15, power:1.65, spawnWeight:0.56, reqTech:'TWITCHING', techOrder:['TWITCHING', 'PULO_DUPLO', 'ONDA_TRIPLA'], reqTechLv:3, time:'DAY', behavior:{ profile:'AGGRESSIVE', approachSpeedMult:1.65, observeDur:[0.25,0.55], nibbles:[0,1], fakeBites:[1,1], spookOnEarly:'FLEE' }, lore:'Rei dourado das corredeiras de crista solar e mandíbula potente que golpeia sob a luz do dia.', zoneHint:'Meia-Água • Dia • 3 técnicas' },
    // ÚNICOS (Wild ARMs 2 — 3 técnicas)
    { id:'sand_trout', name:'Truta Relíquia de Arenito', type:'ÚNICO', tier:'MEDIUM', val:195, baseCm:48, minCm:34, avgCm:48, maxCm:68, baseKg:2.20, minKg:1.00, maxKg:4.80, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[1.0,0.65,0.3], big:false, canFightJump:true, biteMin:1.40, biteMax:2.10, scale:[1.1,1.0], y:-1.65, speed:1.05, power:1.45, spawnWeight:0.42, reqTech:'TWITCHING', techOrder:['TWITCHING', 'QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:3, time:'DAY', behavior:{ profile:'CAUTIOUS', observeDur:[1.10,1.75], nibbles:[1,2], fakeBites:[1,2], spookOnEarly:'FLEE' }, specialMove:'ARMOR_BRACE', glowTint:[1.0, 0.72, 0.32], lore:'Esculpida em placas escalonadas de arenito e juntas de latão como uma relíquia viva do deserto.', zoneHint:'Único • Dia • 3 técnicas' },
    { id:'coroa_de_ambar', name:'Coroa de Âmbar', type:'ÚNICO', tier:'HARD', val:410, baseCm:110, minCm:80, avgCm:110, maxCm:150, baseKg:12.50, minKg:5.00, maxKg:24.00, texKey:'fishGiant', caughtTexKey:'caughtGiant', tint:[1.0,0.82,0.35], big:true, canFightJump:true, biteMin:1.80, biteMax:2.75, scale:[1.52,1.32], y:-2.75, speed:1.10, power:1.86, spawnWeight:0.24, preferWest:true, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'ONDA_TRIPLA', 'QUEDA_FUNDO'], reqTechLv:3, time:'BOTH', behavior:{ profile:'APEX', approachSpeedMult:0.70, circleRadius:0.88, circleSpeed:1.42, nibbles:[1,2], fakeBites:[2,3], observeDur:[1.65,2.55], spookOnEarly:'FLEE' }, specialMove:'ETHER_GLIDE', glowTint:[1.0, 0.78, 0.28], lore:'Sua coroa de cinco pontas em âmbar luminoso reflete a luz de eras antigas de Filgaia.', zoneHint:'Único • Ruínas • 3 técnicas' },
    { id:'rune_eel', name:'Enguia-Runa', type:'ÚNICO', tier:'HARD', val:310, baseCm:115, minCm:84, avgCm:115, maxCm:158, baseKg:9.20, minKg:4.20, maxKg:18.00, texKey:'fishEel', caughtTexKey:'caughtEel', tint:[0.22,0.98,0.92], big:true, canFightJump:true, biteMin:1.85, biteMax:2.85, scale:[1.45,0.85], y:-2.45, speed:1.20, power:1.75, spawnWeight:0.38, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'TWITCHING', 'QUEDA_FUNDO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', circleSpeed:1.75, observeDur:[1.20,2.00], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'RUNIC_SHOCK', glowTint:[0.22, 0.96, 0.92], lore:'Serpenteia entre as pedras à noite emitindo pulsos elétricos pelos glifos rúnicos do flanco.', zoneHint:'Único • Noite • 3 técnicas' },
    { id:'pirarucu', name:'Pirarucu Couraçado', type:'ÚNICO', tier:'HARD', val:420, baseCm:145, minCm:105, avgCm:145, maxCm:198, baseKg:26.00, minKg:12.00, maxKg:54.00, texKey:'fishGiant', caughtTexKey:'caughtGiant', tint:[0.92,0.38,0.32], big:true, canFightJump:true, biteMin:1.90, biteMax:2.90, scale:[1.65,1.35], y:-3.20, speed:0.95, power:1.85, spawnWeight:0.34, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA', 'PULO_DUPLO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', approachSpeedMult:0.72, observeDur:[1.45,2.30], nibbles:[1,1], fakeBites:[1,2] }, specialMove:'ARMOR_BRACE', glowTint:[0.98, 0.45, 0.36], lore:'Colosso de cabeça blindada em aço rebitado e placas dorsais carmesim que guarda o canal noturno.', zoneHint:'Único • Fundo Noite • 3 técnicas' },
    { id:'ether_manta', name:'Arraia de Éter', type:'ÚNICO', tier:'HARD', val:280, baseCm:105, minCm:74, avgCm:105, maxCm:145, baseKg:14.50, minKg:6.50, maxKg:28.00, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.32,0.84,1.0], big:true, canFightJump:true, biteMin:1.70, biteMax:2.55, scale:[1.42,1.25], y:-2.15, speed:1.05, power:1.68, spawnWeight:0.36, bodyShape:'ray', sizeLabel:'Envergadura', reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'ONDA_TRIPLA', 'TWITCHING'], reqTechLv:3, time:'BOTH', behavior:{ profile:'APEX', circleRadius:0.88, circleSpeed:1.45, observeDur:[1.25,2.05], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'ETHER_GLIDE', glowTint:[0.35, 0.88, 1.0], lore:'Planadora azul-celeste cujo brasão dorsal pulsa em sintonia com o fluxo mágico da água.', zoneHint:'Único • Meia-Água • 3 técnicas' },
    { id:'bronze_nautilus', name:'Náutilo de Bronze', type:'ÚNICO', tier:'HARD', val:340, baseCm:64, minCm:44, avgCm:64, maxCm:90, baseKg:11.20, minKg:5.00, maxKg:21.50, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.92,0.68,0.32], big:false, canFightJump:false, biteMin:1.75, biteMax:2.65, scale:[1.18,1.08], y:-2.95, speed:0.72, power:1.72, spawnWeight:0.36, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'TWITCHING', 'ONDA_TRIPLA'], reqTechLv:3, time:'BOTH', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.58, observeDur:[1.50,2.35], nibbles:[2,3], fakeBites:[1,1], spookOnEarly:'FLEE' }, specialMove:'ARMOR_BRACE', glowTint:[0.95, 0.78, 0.38], lore:'Concha espiralada em bronze oxidado que move uma engrenagem orgânica viva sob o visor.', zoneHint:'Único • Fundo • 3 técnicas' },
    { id:'abyss_lantern', name:'Peixe-Lanterna Abissal', type:'ÚNICO', tier:'HARD', val:390, baseCm:92, minCm:65, avgCm:92, maxCm:128, baseKg:15.80, minKg:7.20, maxKg:31.00, texKey:'fishGiant', caughtTexKey:'caughtGiant', tint:[0.58,0.48,1.0], big:true, canFightJump:true, biteMin:1.80, biteMax:2.75, scale:[1.36,1.18], y:-3.45, speed:0.88, power:1.80, spawnWeight:0.35, reqTech:'ONDA_TRIPLA', techOrder:['ONDA_TRIPLA', 'QUEDA_FUNDO', 'PULO_DUPLO'], reqTechLv:3, time:'NIGHT', behavior:{ profile:'APEX', observeDur:[1.35,2.20], nibbles:[1,3], fakeBites:[1,2] }, specialMove:'RUNIC_SHOCK', glowTint:[0.52, 0.85, 1.0], lore:'Atrai presas com seu fanal rúnico pendente diante de uma mandíbula repleta de presas luminosas.', zoneHint:'Único • Fundo Noite • 3 técnicas' },
    // LENDÁRIOS (4 técnicas)
    { id:'leviathan', name:'Lúcio Guardião de Meria', type:'LENDÁRIO', tier:'HARD', val:560, baseCm:185, minCm:140, avgCm:185, maxCm:248, baseKg:34.00, minKg:18.00, maxKg:68.00, texKey:'fishLegendary', caughtTexKey:'caughtLegendary', tint:[1.0,0.86,0.28], big:true, canFightJump:true, biteMin:2.05, biteMax:3.10, scale:[1.75,1.5], y:-3.65, speed:1.30, power:2.0, spawnWeight:0.44, reqTech:'PULO_DUPLO', techOrder:['PULO_DUPLO', 'TWITCHING', 'ONDA_TRIPLA', 'QUEDA_FUNDO'], reqTechLv:4, time:'BOTH', zone:'ruins_abyss', behavior:{ profile:'APEX', approachSpeedMult:1.05, circleRadius:0.86, observeDur:[1.50,2.45], nibbles:[1,2], fakeBites:[1,2] }, specialMove:'DOUBLE_JUMP', glowTint:[1.0, 0.86, 0.34], lore:'Soberano solar das antigas muralhas de Meria, coroado por sete espinhos áureos e placas douradas.', zoneHint:'Lendário • Ruínas • 4 técnicas' },
    { id:'stone_guardian', name:'Guardião Abissal de Pedra', type:'LENDÁRIO', tier:'HARD', val:720, baseCm:215, minCm:165, avgCm:215, maxCm:285, baseKg:48.00, minKg:26.00, maxKg:96.00, texKey:'fishLegendary', caughtTexKey:'caughtLegendary', tint:[0.35,0.96,0.88], big:true, canFightJump:true, biteMin:2.00, biteMax:3.05, scale:[1.85,1.55], y:-3.95, speed:1.25, power:2.15, spawnWeight:0.34, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'PULO_DUPLO', 'TWITCHING', 'ONDA_TRIPLA'], reqTechLv:4, time:'BOTH', zone:'golem_pool', golemOnly:true, behavior:{ profile:'APEX', approachSpeedMult:0.78, circleRadius:0.82, observeDur:[1.65,2.60], nibbles:[1,2], fakeBites:[2,2] }, specialMove:'HEAVY_DIVE', glowTint:[0.28, 0.96, 0.92], lore:'Peixe-Golem moldado em rocha viva e bronze com núcleo turquesa exposto junto à cachoeira.', zoneHint:'Lendário • Cachoeira • 4 técnicas' },
    { id:'soberano_sino_afogado', name:'Soberano do Sino Afogado', type:'LENDÁRIO', tier:'HARD', val:850, baseCm:240, minCm:180, avgCm:240, maxCm:320, baseKg:92.00, minKg:40.00, maxKg:160.00, texKey:'fishLegendary', caughtTexKey:'caughtLegendary', tint:[0.42,0.82,1.0], big:true, canFightJump:true, biteMin:2.15, biteMax:3.25, scale:[2.05,1.72], y:-4.15, speed:1.16, power:2.28, spawnWeight:0.22, heavyWake:true, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA', 'PULO_DUPLO', 'TWITCHING'], reqTechLv:4, time:'BOTH', zone:'ruins_abyss', behavior:{ profile:'APEX', approachSpeedMult:0.62, circleRadius:0.96, circleSpeed:1.25, nibbles:[1,3], fakeBites:[2,3], observeDur:[1.85,2.85] }, specialMove:'HEAVY_DIVE', glowTint:[0.30, 0.88, 1.0], lore:'Seu elmo em sino de bronze e badalos ressoam pelas profundezas como os antigos sinos afogados.', zoneHint:'Lendário • Abismo • 4 técnicas' },
    // GRUTA CELESTIAL (Mundo 2 — cristalino-mecânicas)
    { id:'prisma_caverna', name:'Prisma de Caverna', type:'RARO', tier:'MEDIUM', val:260, baseCm:45, minCm:32, avgCm:45, maxCm:58, baseKg:2.40, minKg:1.10, maxKg:4.60, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.48,0.86,1.0], big:false, canFightJump:true, biteMin:1.35, biteMax:2.05, scale:[1.02,0.92], y:-1.62, speed:0.96, power:1.42, spawnWeight:0.52, reqTech:'ONDA_TRIPLA', techOrder:['ONDA_TRIPLA', 'TWITCHING'], reqTechLv:2, time:'BOTH', biomeOnly:'celestial_grotto', behavior:{ profile:'CAUTIOUS', observeDur:[0.95,1.65], nibbles:[1,2], fakeBites:[1,1], spookOnEarly:'BACKOFF' }, glowTint:[0.62, 0.42, 1.0], lore:'Corpo facetado em quartzo ciano-violeta cujo núcleo luminoso refrata os cristais da gruta.', zoneHint:'Raro • Gruta Celestial • 2 técnicas' },
    { id:'automato_escamado', name:'Autômato Escamado', type:'ÚNICO', tier:'HARD', val:460, baseCm:80, minCm:62, avgCm:80, maxCm:98, baseKg:14.20, minKg:7.50, maxKg:24.50, texKey:'fishGiant', caughtTexKey:'caughtGiant', tint:[0.84,0.62,0.34], big:true, canFightJump:false, biteMin:1.75, biteMax:2.65, scale:[1.34,1.18], y:-2.95, speed:0.86, power:1.78, spawnWeight:0.32, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'TWITCHING', 'ONDA_TRIPLA'], reqTechLv:3, time:'BOTH', biomeOnly:'celestial_grotto', behavior:{ profile:'APEX', approachSpeedMult:0.68, observeDur:[1.35,2.20], nibbles:[1,2], fakeBites:[1,2], spookOnEarly:'FLEE' }, specialMove:'ARMOR_BRACE', glowTint:[0.24, 0.96, 0.94], lore:'Chassi mecânico de bronze rebitado com pistões laterais e visor ciano da fábrica submersa.', zoneHint:'Único • Gruta Celestial • 3 técnicas' },
    { id:'rebitado_usina', name:'Rebitado da Usina', type:'COMUM', tier:'EASY', val:95, baseCm:28, minCm:19, avgCm:28, maxCm:39, baseKg:0.85, minKg:0.32, maxKg:1.95, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.62,0.68,0.58], big:false, canFightJump:false, biteMin:1.05, biteMax:1.70, scale:[0.92,0.88], y:-1.05, speed:0.82, power:1.08, spawnWeight:0.95, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'BOTH', biomeOnly:'celestial_grotto', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.88, observeDur:[0.65,1.20], nibbles:[1,2], fakeBites:[0,1], spookOnEarly:'BACKOFF' }, lore:'Peixe encouraçado de chapas oliva rebitadas em costelas que patrulha os dutos da usina.', zoneHint:'Comum • Fábrica • 1 técnica' },
    { id:'lascazul', name:'Lascazul', type:'COMUM', tier:'EASY', val:105, baseCm:24, minCm:16, avgCm:24, maxCm:33, baseKg:0.52, minKg:0.18, maxKg:1.15, texKey:'fishSleek', caughtTexKey:'caughtSleek', tint:[0.24,0.88,1.0], big:false, canFightJump:true, biteMin:0.95, biteMax:1.60, scale:[0.88,0.78], y:-0.82, speed:1.14, power:1.05, spawnWeight:0.98, reqTech:'TWITCHING', techOrder:['TWITCHING'], reqTechLv:1, time:'BOTH', biomeOnly:'celestial_grotto', behavior:{ profile:'CURIOUS', approachSpeedMult:1.15, observeDur:[0.45,0.95], nibbles:[1,3], fakeBites:[0,1], spookOnEarly:'BACKOFF' }, glowTint:[0.22, 0.92, 1.0], lore:'Corpo esguio facetado com cristais ciano brotando do dorso que tilintam ao vibrar.', zoneHint:'Comum • Cristais • 1 técnica' },
    { id:'carapaca_valvula', name:'Carapaça-Válvula', type:'RARO', tier:'MEDIUM', val:295, baseCm:56, minCm:40, avgCm:56, maxCm:74, baseKg:5.40, minKg:2.30, maxKg:10.80, texKey:'fishChunky', caughtTexKey:'caughtChunky', tint:[0.44,0.68,0.58], big:false, canFightJump:false, biteMin:1.45, biteMax:2.25, scale:[1.18,1.08], y:-1.95, speed:0.78, power:1.54, spawnWeight:0.46, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA'], reqTechLv:2, time:'BOTH', biomeOnly:'celestial_grotto', behavior:{ profile:'CAUTIOUS', approachSpeedMult:0.65, observeDur:[1.15,1.85], nibbles:[2,3], fakeBites:[1,2], spookOnEarly:'BACKOFF' }, specialMove:'ARMOR_BRACE', glowTint:[0.28, 0.88, 0.96], lore:'Carapaça pesada de liga metálica com três válvulas dorsais que sibilam vapor sob a ponte.', zoneHint:'Raro • Sob a Ponte • 2 técnicas' },
    { id:'leviata_fenda', name:'Leviatã da Fenda', type:'LENDÁRIO', tier:'HARD', val:980, baseCm:265, minCm:198, avgCm:265, maxCm:348, baseKg:118.00, minKg:52.00, maxKg:195.00, texKey:'fishLegendary', caughtTexKey:'caughtLegendary', tint:[0.30,0.92,0.96], big:true, canFightJump:true, biteMin:2.15, biteMax:3.30, scale:[2.12,1.76], y:-4.35, speed:1.22, power:2.36, spawnWeight:0.26, heavyWake:true, reqTech:'QUEDA_FUNDO', techOrder:['QUEDA_FUNDO', 'ONDA_TRIPLA', 'PULO_DUPLO', 'TWITCHING'], reqTechLv:4, time:'BOTH', biomeOnly:'celestial_grotto', zone:'whirlpool', behavior:{ profile:'APEX', approachSpeedMult:0.60, circleRadius:0.98, circleSpeed:1.22, nibbles:[1,3], fakeBites:[2,3], observeDur:[1.90,2.95] }, specialMove:'HEAVY_DIVE', glowTint:[0.20, 0.98, 0.94], lore:'Titã de aço oxidado, turbinas dorsais giratórias e veios de éter ciano que guarda o redemoinho.', zoneHint:'Lendário • Redemoinho • 4 técnicas' }
  ];

  const REWARD_SKINS = [
    // 3 Chapéus
    { id:'hat_canyon', slot:'hat', name:'Chapéu Rubi do Cânion', cost:3, palette:{ outline:'#1a090d', main:'#991b1b', dark:'#7f1d1d', hi:'#ef4444', band:'#fbbf24', bandHi:'#fef08a' }, desc:'Feltro escarlate do cânion com fivela dourada.' },
    { id:'hat_bell', slot:'hat', name:'Chapéu Vigia do Sino', cost:6, palette:{ outline:'#091522', main:'#0e7490', dark:'#155e75', hi:'#22d3ee', band:'#e2e8f0', bandHi:'#ffffff' }, desc:'Chapéu turquesa usado pelos guardiões do santuário.' },
    { id:'hat_celestial', slot:'hat', name:'Coroa da Fenda', cost:10, palette:{ outline:'#0d0a1a', main:'#312e81', dark:'#1e1b4b', hi:'#818cf8', band:'#facc15', bandHi:'#fef9c3' }, desc:'Aba obsidiana com aro dourado de éter celestial.' },
    // 3 Camisas / Casacos
    { id:'shirt_frontier', slot:'shirt', name:'Casaco Carmesim', cost:3, palette:{ coat:'#991b1b', coatMid:'#b91c1c', coatHi:'#ef4444', trim:'#facc15', trimHi:'#fef08a', shirt:'#fffbeb', scarf:'#0f766e', scarfHi:'#2dd4bf' }, desc:'Sobretudo rubi da fronteira com lenço turquesa.' },
    { id:'shirt_leyline', slot:'shirt', name:'Túnica Leyline', cost:6, palette:{ coat:'#0f766e', coatMid:'#0d9488', coatHi:'#2dd4bf', trim:'#cbd5e1', trimHi:'#f8fafc', shirt:'#ecfeff', scarf:'#d97706', scarfHi:'#fbbf24' }, desc:'Manto das águas antigas com brilho prateado.' },
    { id:'shirt_aether', slot:'shirt', name:'Sobretudo Celestial', cost:10, palette:{ coat:'#1e1b4b', coatMid:'#312e81', coatHi:'#6366f1', trim:'#facc15', trimHi:'#fef9c3', shirt:'#f5f3ff', scarf:'#0891b2', scarfHi:'#67e8f9' }, desc:'Veste cerimonial da Gruta Celestial.' },
    // 3 Calças
    { id:'pants_sand', slot:'pants', name:'Calça Arenito', cost:2, palette:{ main:'#92400e', hi:'#b45309', dark:'#78350f', darkHi:'#92400e' }, desc:'Brim resistente tingido pela areia de Filgaia.' },
    { id:'pants_abyss', slot:'pants', name:'Calça Abissal', cost:5, palette:{ main:'#164e63', hi:'#0e7490', dark:'#083344', darkHi:'#155e75' }, desc:'Tecido marinho escuro com costura impermeável.' },
    { id:'pants_royal', slot:'pants', name:'Calça Imperial', cost:8, palette:{ main:'#3b0764', hi:'#581c87', dark:'#2e1065', darkHi:'#4c1d95' }, desc:'Calça escura de gala com friso violeta.' },
    // 3 Sapatos / Botas
    { id:'shoes_copper', slot:'shoes', name:'Botas de Cobre', cost:2, palette:{ main:'#9a3412', hi:'#c2410c', dark:'#7c2d12', darkHi:'#9a3412', sole:'#292524', spur:'#fbbf24' }, desc:'Botas curtidas com esporas de cobre polido.' },
    { id:'shoes_iron', slot:'shoes', name:'Botas de Aço', cost:5, palette:{ main:'#334155', hi:'#475569', dark:'#1e293b', darkHi:'#334155', sole:'#0f172a', spur:'#38bdf8' }, desc:'Grevas reforçadas da oficina do Ark.' },
    { id:'shoes_gold', slot:'shoes', name:'Botas Solares', cost:8, palette:{ main:'#1c1917', hi:'#44403c', dark:'#0c0a09', darkHi:'#292524', sole:'#000000', spur:'#facc15' }, desc:'Botas negras com esporas de ouro antigo.' },
    // 3 Skins de Vara
    { id:'rod_brass', slot:'rod', name:'Vara Latão Real', cost:4, tint:[1.28, 1.02, 0.45], lineTint:[1.0, 0.90, 0.48], desc:'Acabamento dourado-cobre na haste e linha luminosa.' },
    { id:'rod_abyss', slot:'rod', name:'Vara Abissal Ciano', cost:7, tint:[0.42, 1.15, 1.38], lineTint:[0.38, 0.96, 1.0], desc:'Haste azul-turquesa com brilho das profundezas.' },
    { id:'rod_crimson', slot:'rod', name:'Vara Carmesim Rubi', cost:11, tint:[1.35, 0.45, 0.48], lineTint:[1.0, 0.55, 0.45], desc:'Haste escarlate forjada com liga rara.' },
    // 3 Skins de Isca
    { id:'lure_sun', slot:'lure', name:'Isca Brilho Solar', cost:3, tint:[1.35, 1.12, 0.40], desc:'Reflexo dourado intenso na água.' },
    { id:'lure_ether', slot:'lure', name:'Isca Brilho Éter', cost:6, tint:[0.42, 1.25, 1.45], desc:'Brilho ciano-violeta da Gruta Celestial.' },
    { id:'lure_ember', slot:'lure', name:'Isca Brilho Brasa', cost:9, tint:[1.42, 0.52, 0.35], desc:'Centelha rubi visível mesmo à noite.' },
    // 3 Skins de Barco
    { id:'boat_crimson', slot:'boat', name:'Casco Fronteira Rubi', cost:5, hullTint:[1.28, 0.56, 0.46], trimTint:[1.35, 1.12, 0.52], desc:'Pintura rubi com ferragens em latão dourado.' },
    { id:'boat_leyline', slot:'boat', name:'Casco Turquesa Leyline', cost:8, hullTint:[0.48, 1.08, 1.22], trimTint:[0.72, 1.25, 1.35], desc:'Casco azul-petróleo energizado pelas leylines.' },
    { id:'boat_obsidian', slot:'boat', name:'Casco Soberano', cost:12, hullTint:[0.42, 0.44, 0.56], trimTint:[1.45, 1.18, 0.42], desc:'Casco grafite-escuro com ornamentos de ouro.' }
  ];

  const HOUSE_COLLECTIBLES = [
    { id:'col_bell', name:'Sino Afogado em Miniatura', icon:'🔔', cost:4, tint:[0.85, 0.72, 0.35], desc:'Réplica em bronze que ressoa suavemente na estante da cabana.' },
    { id:'col_compass', name:'Bússola de Filgaia', icon:'🧭', cost:6, tint:[0.38, 0.92, 1.0], desc:'Instrumento antigo que aponta para as correntes subterrâneas.' },
    { id:'col_amber', name:'Fóssil de Âmbar Rúnico', icon:'🪨', cost:8, tint:[1.0, 0.72, 0.25], desc:'Fragmento pré-cataclismo com escamas preservadas em âmbar.' },
    { id:'col_golem', name:'Elmo de Golem em Miniatura', icon:'🤖', cost:12, tint:[0.62, 0.85, 1.0], desc:'Peça esculpida em homenagem aos titãs adormecidos no cânion.' }
  ];

  function buildSpecies(tex) {
    return SPECIES_DEFS.map(def => {
      const goalMinCm = def.goalMinCm || Math.max(def.minCm, Math.round(def.minCm + (def.avgCm - def.minCm) * 0.28));
      const goalMaxCm = def.goalMaxCm || Math.min(def.maxCm, Math.round(def.avgCm + (def.maxCm - def.avgCm) * 0.78));
      const tokenReward = (def.type === 'LENDÁRIO' || def.type === 'ÚNICO' || def.type === 'RARO') ? 2 : 1;
      return {
        ...def,
        goalMinCm,
        goalMaxCm,
        tokenReward,
        tex: tex[def.texKey],
        caughtTex: tex[def.caughtTexKey]
      };
    });
  }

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

  function getSpeciesBehavior(sp) {
    const cfg = (sp && sp.behavior) || {};
    const base = BEHAVIOR_PROFILES[cfg.profile] || BEHAVIOR_PROFILES.NIBBLER;
    return { ...base, ...cfg, profile: cfg.profile || 'NIBBLER' };
  }

  function getSpeciesEcology(sp) {
    return SPECIES_ECOLOGY[sp && sp.id] || { hab: 'OPEN' };
  }

  window.WildApp.Data = {
    ROBOT_POS,
    CAMPFIRE_POS,
    BUCKET_POS,
    LEVER_POS,
    GOLEM_POS,
    TROPHY_POS,
    BOAT_POS,
    CARTOGRAPHER_POS,
    RUIN_CLUE_POS,
    BELL_CHIME_POS,
    WATERFALL_POS,
    SHIPYARD_POS,
    SHIPYARD_YAW,
    ENTRANCE_POS,
    WINDMILL_POS,
    GUILD_POLE_POS,
    HOUSE_LOT,
    HOUSE_CENTER,
    HOUSE_DOOR_POS,
    HOUSE_CHIMNEY_POS,
    HOUSE_OLD_WOOD_NEEDED,
    HOUSE_BUILD_COST,
    OLD_WOOD_SPOTS,
    TREE_BRANCH_SPOTS,
    CAMP_UPGRADES,
    PATH_LANTERNS, CANYON_CAMP_TREES, CANYON_CAMP_CACTI,
    BOAT_DOCK_SIDE,
    CANYON_SOUTH_PASSAGE,
    SANCTUARY_RETURN_PASSAGE,
    CANYON_MOON_ISLET,
    CANYON_LAKE_OBSTACLES,
    WOOD_PLANKS_NEEDED,
    BOF_SPAM_SEC,
    BOF_SWEET_MIN,
    BOF_SWEET_MAX,
    BOF_BAR_MAX,
    BOF_GRACE_SEC,
    BOF_DECAY_RATE,
    SAVE_KEY,
    NORMAL_ZONE,
    LEGEND_ZONES,
    RODS,
    ARTIFACTS,
    REWARD_SKINS,
    HOUSE_COLLECTIBLES,
    SANCTUARY_SHOCK_ARTIFACT_POS,
    LURES,
    UPGRADES,
    ARK_MATERIALS,
    CAMPFIRE_RECIPES,
    MAX_ACTIVE_FISH,
    NORMAL_FISH_CAP,
    TIME_PHASES,
    TIME_PHASE_INFO,
    LIGHT_PRESETS,
    MICRO_HABITATS,
    CANYON_SPAWN_SUBZONES,
    SPECIES_ECOLOGY,
    HABITAT_SPAWN_BIAS,
    ORDER_POOL,
    RANKS,
    STORY_CONTRACTS,
    BESTIARY_MILESTONES,
    SHOWCASE_POSE_LIMITS,
    TIER_CFG,
    BEHAVIOR_PROFILES,
    SANCTUARY_DOCK_POS,
    SANCTUARY_CAMP_ISLAND,
    SANCTUARY_CAMPFIRE_POS,
    SANCTUARY_TIP_BOARD_POS,
    SANCTUARY_DOCK_ISLAND_POS,
    BELL_TOWER_POS,
    SANCTUARY_OBSTACLES,
    BIOMES,
    GROTTO_DOCK_POS,
    GROTTO_WHIRLPOOL_POS,
    GROTTO_FACTORY_LEVER_POS,
    GROTTO_CRYSTAL_SPOTS,
    GROTTO_ISLAND_POS,
    GROTTO_TERMINAL_POS,
    GROTTO_CHIMNEY_TOPS,
    GROTTO_OBSTACLES,
    WORLD_ROADMAP,
    PAST_FRAGMENTS,
    FRAGMENT_CLUE_PACKS,
    TECH_STEP_TIMEOUT_HIGH,
    TECH_STEP_TIMEOUT_NORMAL,
    PLANK_SPOTS,
    DIR_TO_KEY,
    TECH_PILLS,
    WALK_RECTS,
    PLAYER_OBSTACLES,
    TECH_INPUT_COOLDOWN,
    TECH_SPECIAL_META,
    SPECIES_DEFS,
    buildSpecies,
    getShowcasePoseTier,
    formatFishWeight,
    getSpeciesBehavior,
    getSpeciesEcology
  };

})();
