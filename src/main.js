import * as THREE from 'three';
import { createTextiles, renderStockingSwatch, renderSkirtSwatch } from './textiles.js';
import {
  createAnatomy,
  createLegPose,
  applyLegPoseToPoint,
  LEG_SHAPES,
  POSES,
  setLegShape,
  setAccessoryMode,
} from './anatomy.js';
import { createSkirt } from './skirt.js';
import { createStockings } from './stocking.js';
import { createGlovedHand } from './hand.js';
import { createClothAudio } from './audio.js';
import { createInteractionController } from './controls.js';
import {
  resolveInitialLocale,
  getRequestedMarket,
  getUrlLookOverrides,
  getDict,
  MARKET_PRESETS,
} from './i18n.js';
import { applyGuideLocale } from './guide-i18n.js';

const TAU = Math.PI * 2;
const HALF_H = 1.4;
const PREFS_KEY = 'snagged-prefs-v1';
const LEGACY_PREFS_KEY = 'filament-prefs-v1';
const COLLAB_EMAIL = 'linghuavip@gmail.com';
const CANONICAL_HOST = 'snagged.fogboard.com';

const STUDIO_MOODS = {
  slate: {
    name: 'Slate Studio',
    amb: new THREE.Vector3(0.24, 0.29, 0.32),
    key: new THREE.Vector3(1.10, 0.99, 0.93),
    rim: new THREE.Vector3(0.58, 0.72, 0.78),
    rimBoost: 0.42,
    bgStops: ['#789198', '#536f78', '#344d58', '#1d303a'],
    themeColor: '#283e47',
  },
  amber: {
    name: 'Warm Amber',
    amb: new THREE.Vector3(0.30, 0.25, 0.22),
    key: new THREE.Vector3(1.16, 0.96, 0.82),
    rim: new THREE.Vector3(0.96, 0.74, 0.54),
    rimBoost: 1.0,
    bgStops: ['#967c68', '#6c5546', '#45352c', '#211814'],
    themeColor: '#3a2b24',
  },
  noir: {
    name: 'Midnight Noir',
    amb: new THREE.Vector3(0.15, 0.20, 0.27),
    key: new THREE.Vector3(0.98, 1.01, 1.08),
    rim: new THREE.Vector3(0.52, 0.72, 0.96),
    rimBoost: 1.1,
    bgStops: ['#495b6e', '#2e3c4c', '#1a2430', '#0c1219'],
    themeColor: '#141d27',
  },
};

const QUICK_PRESETS = {
  gloss12: { color: 6, denier: 12, skirt: 0, accessory: 'garter', legShape: 'classic', pose: 'contrapposto', mood: 'noir' },
  ink20: { color: 0, denier: 20, skirt: 0, accessory: 'garter', legShape: 'classic', pose: 'contrapposto', mood: 'slate' },
  jp30: { color: 0, denier: 30, skirt: 2, accessory: 'stayup', legShape: 'slender', pose: 'shy', mood: 'slate' },
  wine45: { color: 7, denier: 45, skirt: 4, accessory: 'garter', legShape: 'curvy', pose: 'contrapposto', mood: 'amber' },
  lace: { color: 3, denier: 22, skirt: 3, accessory: 'stayup', legShape: 'slender', pose: 'shy', mood: 'amber' },
  garter: { color: 6, denier: 15, skirt: 0, accessory: 'garter', legShape: 'curvy', pose: 'contrapposto', mood: 'noir' },
  camel: { color: 4, denier: 25, skirt: 4, accessory: 'seamless', legShape: 'classic', pose: 'contrapposto', mood: 'amber' },
  curvy: { color: 6, denier: 16, skirt: 0, accessory: 'garter', legShape: 'curvy', pose: 'contrapposto', mood: 'noir' },
  kr12: { color: 6, denier: 12, skirt: 0, accessory: 'seamless', legShape: 'classic', pose: 'contrapposto', mood: 'amber' },
  noir: { color: 7, denier: 18, skirt: 0, accessory: 'garter', legShape: 'athletic', pose: 'contrapposto', mood: 'noir' },
};

// DOM refs
const stageEl = document.querySelector('#stage');
const canvas = document.querySelector('#scene');
const errorEl = document.querySelector('#error');
const toastEl = document.querySelector('#toast');
const grabHintEl = document.querySelector('#grabHint');

const quickShareBtn = document.querySelector('#quickShareBtn');
const exploreToggle = document.querySelector('#exploreToggle');
const studioMenu = document.querySelector('#studioMenu');
const openShareBtn = document.querySelector('#openShareBtn');
const captureBtn = document.querySelector('#captureBtn');
const quickFrontBtn = document.querySelector('#quickFront');
const quickSideBtn = document.querySelector('#quickSide');
const helpBtn = document.querySelector('#help');
const openCollabBtn = document.querySelector('#openCollabBtn');
const openAdultBtn = document.querySelector('#openAdultBtn');

const materialsBtn = document.querySelector('#materials');
const materialChipCanvas = materialsBtn.querySelector('.chip');
const activeFabricEl = document.querySelector('#activeFabric');
const materialPanel = document.querySelector('#materialPanel');
const stockingTab = document.querySelector('#stockingTab');
const skirtTab = document.querySelector('#skirtTab');
const legShapeTab = document.querySelector('#legShapeTab');
const stockingPanel = document.querySelector('#stockingPanel');
const skirtPanel = document.querySelector('#skirtPanel');
const legShapePanel = document.querySelector('#legShapePanel');
const stockingSwatches = Array.from(document.querySelectorAll('#stockingSwatches .swatch'));
const skirtSwatches = Array.from(document.querySelectorAll('#skirtSwatches .swatch'));
const legShapeCards = Array.from(document.querySelectorAll('#legShapeList .leg-card'));
const accessoryPillBtns = Array.from(document.querySelectorAll('#accessoryPills button'));
const posePillBtns = Array.from(document.querySelectorAll('#posePills button'));
const denierInput = document.querySelector('#denier');
const denValueEl = document.querySelector('#denValue');
const elasticInput = document.querySelector('#elastic');
const elasticValueEl = document.querySelector('#elasticValue');
const strainOut = document.querySelector('#strain');
const meterBars = Array.from(document.querySelectorAll('#tensionMeter i'));
const conditionEl = document.querySelector('#condition');
const conditionTextEl = conditionEl.querySelector('span');

const unpinBtn = document.querySelector('#unpin');
const undoTearBtn = document.querySelector('#undoTear');
const repairBtn = document.querySelector('#repair');
const zoomBtn = document.querySelector('#zoom');
const zoomPanel = document.querySelector('#zoomPanel');
const magInput = document.querySelector('#magnification');
const zoomValueEl = document.querySelector('#zoomValue');
const resetZoomBtn = document.querySelector('#resetZoom');
const viewPillBtns = Array.from(document.querySelectorAll('#viewPills button'));
const moodPillBtns = Array.from(document.querySelectorAll('#moodPicker button'));
const langPillBtns = Array.from(document.querySelectorAll('#langPicker button'));
const stillAirInput = document.querySelector('#stillAir');
const sideLightInput = document.querySelector('#sideLight');
const soundOnInput = document.querySelector('#soundOn');
const touchPulseInput = document.querySelector('#touchPulse');
const musicToggleBtn = document.querySelector('#musicToggle');
const enterImmersiveBtn = document.querySelector('#enterImmersive');
const immersiveToggleBtn = document.querySelector('#immersiveToggle');
const expandBtn = document.querySelector('#expand');

const guideDialog = document.querySelector('#guide');
const shareDialog = document.querySelector('#shareDialog');
const shareSpecPreview = document.querySelector('#shareSpecPreview');
const shareWatermarkToggle = document.querySelector('#shareWatermarkToggle');
const exportCard45Btn = document.querySelector('#exportCard45Btn');
const exportCard916Btn = document.querySelector('#exportCard916Btn');
const copyLookLinkBtn = document.querySelector('#copyLookLinkBtn');
const nativeShareBtn = document.querySelector('#nativeShareBtn');
const shareXBtn = document.querySelector('#shareXBtn');
const shareRedditBtn = document.querySelector('#shareRedditBtn');
const shareTelegramBtn = document.querySelector('#shareTelegramBtn');

const adultDialog = document.querySelector('#adultDialog');
const collabDialog = document.querySelector('#collabDialog');
const copyEmailBtn = document.querySelector('#copyEmailBtn');
const collabForm = document.querySelector('#collabForm');
const collabBrandInput = document.querySelector('#collabBrand');
const collabCategorySelect = document.querySelector('#collabCategory');
const collabEmailInput = document.querySelector('#collabEmail');
const collabMsgInput = document.querySelector('#collabMsg');

// Initialize WebGL renderer gracefully
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
} catch (err) {
  errorEl.hidden = false;
  errorEl.textContent = getDict(resolveInitialLocale()).webglError;
  throw err;
}
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.75 : 2));

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-2, 2, HALF_H, -HALF_H, 0.03, 25);
camera.position.set(0, 0, 6);
camera.lookAt(0, 0, 0);

const hemiLight = new THREE.HemisphereLight(0xeef4f5, 0x30454e, 1.05);
scene.add(hemiLight);
const keyLight = new THREE.DirectionalLight(0xfff4eb, 1.35);
keyLight.position.set(-1.1, 2.2, 5.2);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x9ec4cf, 0.65);
rimLight.position.set(-3.5, 1.0, -2.5);
scene.add(rimLight);

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY) || localStorage.getItem(LEGACY_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        locale: state.locale,
        color: state.fabric.color,
        skirt: state.fabric.skirt,
        denier: state.fabric.denier,
        elastic: state.fabric.elastic,
        legShape: state.fabric.legShape,
        accessory: state.fabric.accessory,
        pose: state.pose,
        mood: state.mood,
        stillAir: state.stillAir,
        sideLight: state.sideLight,
        soundOn: state.soundOn,
        touchPulse: state.touchPulse,
      })
    );
  } catch (_) {}
}

const saved = loadPrefs();
const requestedMarket = getRequestedMarket();
const urlLook = getUrlLookOverrides();
const marketDefaults = requestedMarket ? requestedMarket.defaults : null;
const initLocale = resolveInitialLocale(saved.locale);

const pick = (k, fallback) => {
  if (urlLook && urlLook[k] !== undefined && !Number.isNaN(urlLook[k])) return urlLook[k];
  if (marketDefaults && marketDefaults[k] !== undefined) return marketDefaults[k];
  if (saved[k] !== undefined) return saved[k];
  return fallback;
};

const initMoodKey = pick('mood', 'slate');
const initMood = STUDIO_MOODS[initMoodKey] ? initMoodKey : 'slate';
const initLegShapeKey = pick('legShape', 'classic');
const initLegShape = LEG_SHAPES.some((s) => s.id === initLegShapeKey) ? initLegShapeKey : 'classic';
const initAccKey = pick('accessory', 'garter');
const initAccessory = ['seamless', 'stayup', 'garter'].includes(initAccKey) ? initAccKey : 'garter';
const initPoseKey = pick('pose', 'contrapposto');
const initPose = POSES.some((p) => p.id === initPoseKey) ? initPoseKey : 'contrapposto';
setLegShape(initLegShape);
setAccessoryMode(initAccessory);

const state = {
  locale: initLocale,
  fabric: {
    color: THREE.MathUtils.clamp(Number(pick('color', 0)) | 0, 0, 7),
    skirt: THREE.MathUtils.clamp(Number(pick('skirt', 0)) | 0, 0, 4),
    denier: THREE.MathUtils.clamp(Number(pick('denier', 20)) | 0, 8, 60),
    elastic: THREE.MathUtils.clamp(Number(saved.elastic ?? 65) | 0, 20, 95),
    legShape: initLegShape,
    accessory: initAccessory,
  },
  pose: initPose,
  mood: initMood,
  zoom: 1.0,
  panX: 0,
  panY: 0,
  yaw: 0,
  targetYaw: 0,
  stillAir: !!saved.stillAir,
  sideLight: !!saved.sideLight,
  inspectionTarget: saved.sideLight ? 1.0 : 0.0,
  soundOn: saved.soundOn !== undefined ? !!saved.soundOn : true,
  touchPulse: !!saved.touchPulse,
  hintDismissed: false,
};

const activeMoodSpec = STUDIO_MOODS[state.mood];

const sharedUniforms = {
  inspectionLight: { value: state.inspectionTarget },
  skirtLift: { value: 0 },
  silkLightPhase: { value: 0 },
  studioAmb: { value: activeMoodSpec.amb.clone() },
  studioKey: { value: activeMoodSpec.key.clone() },
  studioRim: { value: activeMoodSpec.rim.clone() },
  studioRimBoost: { value: activeMoodSpec.rimBoost },
  yarnShadowMapL: { value: null },
  yarnShadowMapR: { value: null },
  yarnShadowMatrix: { value: new THREE.Matrix4() },
  yarnShadowActive: { value: 0 },
  lightDir: { value: new THREE.Vector3(-0.22, 0.34, 0.91).normalize() },
};

const wardrobe = createTextiles(renderer);
const bodyGroup = new THREE.Group();
bodyGroup.name = 'modelRoot';
scene.add(bodyGroup);

const anatomy = createAnatomy(sharedUniforms);
const skirt = createSkirt(wardrobe, sharedUniforms);
const stockings = createStockings(renderer, wardrobe, sharedUniforms, state.fabric);
const glovedHand = createGlovedHand();
const audio = createClothAudio();

bodyGroup.add(anatomy.group);
bodyGroup.add(skirt.group);
bodyGroup.add(stockings.group);
scene.add(glovedHand.group);

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
  }, 1900);
}

function trackEvent(name, props = {}) {
  try {
    if (typeof window.pvuv === 'function') window.pvuv('event', name, props);
  } catch (_) {}
}

function closeStudioMenu() {
  if (!studioMenu || studioMenu.hidden) return;
  studioMenu.hidden = true;
  exploreToggle.setAttribute('aria-expanded', 'false');
}

function dict() {
  return getDict(state.locale);
}

function currentSpecSummary() {
  const d = dict();
  const sName = d.stockings[state.fabric.color] || 'Ink Black';
  const accName = d.accessories[state.fabric.accessory] || '';
  const skName = d.skirts[state.fabric.skirt] || '';
  return `${sName} · ${state.fabric.denier}D · ${accName}${skName ? ' · ' + skName : ''}`;
}

function buildLookUrl() {
  const isLocalOrPreview =
    /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname) ||
    window.location.pathname.startsWith('/_preview/');
  const base = isLocalOrPreview
    ? `https://${CANONICAL_HOST}/`
    : `${window.location.origin}${window.location.pathname}`;
  const q = new URLSearchParams({
    c: String(state.fabric.color),
    d: String(state.fabric.denier),
    s: String(state.fabric.skirt),
    a: state.fabric.accessory,
    l: state.fabric.legShape,
    p: state.pose,
    m: state.mood,
    lang: state.locale,
  });
  return `${base}?${q.toString()}`;
}

let swatchesRendered = false;
function refreshSwatches() {
  swatchesRendered = true;
  stockingSwatches.forEach((btn) => {
    const idx = Number(btn.dataset.color);
    renderStockingSwatch(btn.querySelector('canvas'), idx, wardrobe, state.fabric.denier);
  });
  skirtSwatches.forEach((btn) => {
    const idx = Number(btn.dataset.skirt);
    renderSkirtSwatch(btn.querySelector('canvas'), idx, wardrobe);
  });
  renderStockingSwatch(materialChipCanvas, state.fabric.color, wardrobe, state.fabric.denier);
}

function updateActiveFabricLabel() {
  const d = dict();
  const sName = d.stockings[state.fabric.color] || (wardrobe.stockings[state.fabric.color] || wardrobe.stockings[0]).name;
  activeFabricEl.textContent = `${sName} · ${state.fabric.denier} D`;
  if (shareSpecPreview) shareSpecPreview.textContent = currentSpecSummary();
}

function bindGuideViewButtons() {
  guideDialog.querySelectorAll('button[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = Number(btn.dataset.view);
      const d = dict();
      controls.setOrbitView(v === 1 ? Math.PI * 0.5 : 0, v === 1 ? d.toastSide : d.toastFront);
      guideDialog.close();
    });
  });
}

function applyLocale(locale, persist = true) {
  state.locale = locale;
  const d = getDict(locale);

  document.documentElement.lang = d.htmlLang;
  document.title = d.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', d.description);

  const setText = (sel, val) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = val;
  };
  const setAttr = (sel, attr, val) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  };

  setAttr('#stage', 'aria-label', d.stageAria);
  setAttr('#scene', 'aria-label', d.canvasAria);
  setAttr('#quickShareBtn', 'title', d.menuShare);
  setAttr('#quickShareBtn', 'aria-label', d.menuShare);
  setAttr('#exploreToggle', 'title', d.menuToggleTitle);
  setAttr('#exploreToggle', 'aria-label', d.menuToggleTitle);

  setText('#menuLangHeading', d.menuSectionLang);
  setText('#menuStudioHeading', d.menuSectionStudio);
  setText('#menuCommunityHeading', d.menuSectionCommunity);
  setText('#menuShareText', d.menuShare);
  setText('#menuCaptureText', d.menuCapture);
  setText('#menuFrontText', d.menuFront);
  setText('#menuSideText', d.menuSide);
  setText('#menuGuideText', d.menuGuide);
  setText('#menuGithubText', d.menuGithub);
  setText('#menuCollabText', d.menuCollab);
  setText('#menuAdultText', d.menuAdult);

  langPillBtns.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === locale));
  });

  setText('#grabHintText', d.grabHint);
  setText('#materialLabel', d.materialLabel);
  setText('#unpin', d.unpin);
  setAttr('#undoTear', 'title', d.undoTearTitle);
  setAttr('#undoTear', 'aria-label', d.undoTearTitle);
  setText('#repairLabel', d.repair);
  setAttr('#zoom', 'title', d.settingsTitle);
  setAttr('#zoom', 'aria-label', d.settingsTitle);
  setAttr('#expand', 'title', d.fullscreenTitle);
  setAttr('#expand', 'aria-label', d.fullscreenTitle);
  setAttr('#zoomPanel', 'aria-label', d.settingsTitle);

  setText('#zoomLabelText', d.zoomLabel);
  setText('#resetZoom', d.resetZoom);
  setText('#viewLabelText', d.viewLabel);
  viewPillBtns.forEach((btn, idx) => {
    if (d.views[idx]) btn.textContent = d.views[idx];
  });
  setText('#lightingLabelText', d.lightingLabel);
  moodPillBtns.forEach((btn) => {
    const sp = btn.querySelector('span');
    const key = btn.dataset.mood;
    if (sp && d.moods[key]) sp.textContent = d.moods[key];
  });

  setText('#inspectLegendText', d.inspectLegend);
  setText('#stillAirLabel', d.stillAir);
  setText('#sideLightLabel', d.sideLight);
  setText('#soundOnLabel', d.soundOn);
  setText('#touchPulseLabel', d.touchPulse);
  setText('#bgMusicLabel', d.bgMusic);
  setAttr('#musicToggle', 'data-on', d.musicOn);
  setAttr('#musicToggle', 'data-off', d.musicOff);
  setAttr('#musicToggle', 'title', d.bgMusic);
  setAttr('#musicToggle', 'aria-label', d.bgMusic);
  setText('#enterImmersiveLabel', d.enterImmersive);
  setText('#exitImmersiveLabel', d.exitImmersive);
  setAttr('#immersiveToggle', 'title', d.exitImmersive);
  setAttr('#immersiveToggle', 'aria-label', d.exitImmersive);

  setAttr('#closeMaterialBtn', 'aria-label', d.closePanelAria);
  setText('#materialTitle', d.materialTitle);
  setText('#stockingTab', d.tabs.stocking);
  setText('#skirtTab', d.tabs.skirt);
  setText('#legShapeTab', d.tabs.legShape);

  stockingSwatches.forEach((btn) => {
    const idx = Number(btn.dataset.color);
    const sp = btn.querySelector('span');
    if (sp && d.stockings[idx]) sp.textContent = d.stockings[idx];
  });
  skirtSwatches.forEach((btn) => {
    const idx = Number(btn.dataset.skirt);
    const sp = btn.querySelector('span');
    if (sp && d.skirts[idx]) sp.textContent = d.skirts[idx];
  });

  setText('#accessoryHeading', d.accessoryHeading);
  accessoryPillBtns.forEach((btn) => {
    const key = btn.dataset.accessory;
    if (d.accessories[key]) btn.textContent = d.accessories[key];
  });
  setText('#tuningHeading', d.tuningHeading);
  setText('#denierLabelText', d.denierLabel);
  setText('#elasticLabelText', d.elasticLabel);
  setText('#tensionHeading', d.tensionHeading);

  setText('#poseHeading', d.poseHeading);
  posePillBtns.forEach((btn) => {
    const key = btn.dataset.pose;
    if (d.poses[key]) btn.textContent = d.poses[key];
  });
  setText('#legShapeHeading', d.legShapeHeading);
  legShapeCards.forEach((card) => {
    const id = card.dataset.shape;
    const item = d.legShapes[id];
    if (item) {
      const b = card.querySelector('b');
      const sm = card.querySelector('small');
      if (b) b.textContent = item.name;
      if (sm) sm.textContent = item.desc;
    }
  });

  setAttr('#closeGuideBtn', 'aria-label', d.closeAria);
  setText('#guideTitle', d.guideTitle);
  setText('#guideStartBtn', d.guideStart);
  const guideList = document.querySelector('#guideList');
  if (guideList) {
    guideList.innerHTML = d.guideItems
      .map((item) => {
        const extra = item.hasViews
          ? `<span class="guide-views"><button type="button" data-view="0">${d.guideFrontBtn}</button><button type="button" data-view="1">${d.guideSideBtn}</button></span>`
          : '';
        return `<dt>${item.dt}</dt><dd>${item.dd}${extra}</dd>`;
      })
      .join('');
    bindGuideViewButtons();
  }

  // Share dialog
  setText('#shareTitle', d.shareTitle);
  setText('#shareDesc', d.shareDesc);
  setText('#shareWatermarkLabel', d.shareWatermark);
  setText('#copyLookLinkBtn', d.shareCopyLink);
  setText('#exportCard45Btn', d.shareCard45);
  setText('#exportCard916Btn', d.shareCard916);
  setText('#nativeShareBtn', d.shareNative);
  setText('#shareXBtn', d.shareX);
  setText('#shareRedditBtn', d.shareReddit);
  setText('#shareTelegramBtn', d.shareTelegram);

  // 18+ dialog
  setText('#adultTitle', d.adultTitle);
  setText('#adultConfirmBtn', d.adultConfirm);
  const adultList = document.querySelector('#adultBodyList');
  if (adultList) {
    adultList.innerHTML = d.adultBody.map((p) => `<p>${p}</p>`).join('');
  }

  // Brand Collab & Coffee dialog
  setText('#collabTitle', d.collabTitle);
  setText('#collabIntro', d.collabIntro);
  setText('#collabEmailLabel', d.collabEmailLabel);
  setText('#copyEmailBtn', d.collabCopyEmail);
  setAttr('#collabBrand', 'placeholder', d.collabFormBrand);
  setAttr('#collabEmail', 'placeholder', d.collabFormEmail);
  setAttr('#collabMsg', 'placeholder', d.collabFormMsg);
  setText('#collabSubmitBtn', d.collabFormSend);
  setText('#coffeeTriggerText', d.coffeePill);
  setText('#coffeePopKicker', d.coffeePopKicker);
  setText('#coffeePopTitle', d.coffeePopTitle);
  setText('#coffeePopSub', d.coffeePopSub);
  setText('#coffeePopHint', d.coffeePopHint);
  setText('#coffeePopoverCollab', d.coffeePopCollab);
  document.querySelectorAll('[data-coffee-title]').forEach((el) => { el.textContent = d.coffeePopTitle; });
  document.querySelectorAll('[data-coffee-sub]').forEach((el) => { el.textContent = d.coffeePopSub; });
  document.querySelectorAll('[data-coffee-hint]').forEach((el) => { el.textContent = d.coffeePopHint; });

  setText('#coffeeHeading', d.coffeeHeading);
  setText('#coffeeDesc', d.coffeeDesc);
  if (collabCategorySelect) {
    collabCategorySelect.innerHTML = d.collabCatOptions
      .map((opt) => `<option value="${opt}">${opt}</option>`)
      .join('');
  }

  // Translate the entire below-the-fold flagship monograph into the active locale
  applyGuideLocale(locale);

  updateActiveFabricLabel();
  updateTensionUI(stockings.grab.tension);
  if (persist) savePrefs();
}

function syncRangeFill(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const val = Number(input.value);
  input.style.setProperty('--fill', `${((val - min) / (max - min)) * 100}%`);
}

function syncActionButtons() {
  const tears = stockings.totalTears();
  repairBtn.hidden = tears === 0;
  undoTearBtn.hidden = !stockings.canUndo();
  unpinBtn.hidden = !stockings.grab.pinned;
}

function syncViewPills(yaw) {
  const norm = ((yaw % TAU) + TAU) % TAU;
  viewPillBtns.forEach((btn) => {
    const target = Number(btn.dataset.yaw);
    const diff = Math.min(Math.abs(norm - target), TAU - Math.abs(norm - target));
    btn.setAttribute('aria-pressed', String(diff < 0.28));
  });
}

function setStudioMood(moodKey, announce = false) {
  if (!STUDIO_MOODS[moodKey]) return;
  state.mood = moodKey;
  stageEl.dataset.mood = moodKey;
  moodPillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mood === moodKey)));
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', STUDIO_MOODS[moodKey].themeColor);
  savePrefs();
  if (announce) {
    const d = dict();
    showToast(d.toastMood(d.moodFull[moodKey] || STUDIO_MOODS[moodKey].name));
  }
}

// Quiet tension readout strictly inside #materialPanel (zero floating distraction during tearing!)
function updateTensionUI(tension) {
  const d = dict();
  const pct = Math.round(THREE.MathUtils.clamp(tension, 0, 1) * 100);
  strainOut.textContent = `${pct}%`;

  const lit = Math.round((pct / 100) * meterBars.length);
  for (let i = 0; i < meterBars.length; i++) {
    meterBars[i].className = i < lit ? (i >= 17 ? 'hot' : 'on') : '';
  }

  const tears = stockings.totalTears();
  if (pct >= 84) {
    conditionEl.className = 'warn';
    conditionTextEl.textContent = d.condCritical;
  } else if (pct >= 52) {
    conditionEl.className = 'warn';
    conditionTextEl.textContent = d.condHigh;
  } else if (tears > 0) {
    conditionEl.className = 'warn';
    conditionTextEl.textContent = d.condTears(tears);
  } else if (pct > 6) {
    conditionEl.className = '';
    conditionTextEl.textContent = d.condLight;
  } else {
    conditionEl.className = '';
    conditionTextEl.textContent = d.condIntact;
  }
}

const legPoses = {
  left: createLegPose(),
  right: createLegPose(),
};

const bodyPhysics = {
  tiltZ: 0,
  tiltZVel: 0,
  shiftX: 0,
  shiftXVel: 0,
  twistY: 0,
  twistYVel: 0,
  lastPullX: 0,
  lastPullZ: 0,
  lastPullSide: 1,
  lastGrabV: 0.35,
  wasGrabbing: false,
  prevShiftXVel: 0,
};

function injectLegRecoil(dirX, side, strength = 1.0) {
  const s = Math.sign(dirX || side || 1);
  const activePose = side < 0 ? legPoses.left : legPoses.right;
  const supportPose = side < 0 ? legPoses.right : legPoses.left;

  activePose.hipSwingXVel -= s * 0.36 * strength;
  activePose.kneeBendXVel -= s * 0.44 * strength;
  activePose.kneeFlexZVel += 1.05 * strength;
  activePose.twistYVel -= s * 0.52 * strength;

  supportPose.kneeFlexZVel += 0.18 * strength;
  supportPose.hipSwingXVel -= s * 0.05 * strength;

  bodyPhysics.tiltZVel += s * 0.055 * strength;
  bodyPhysics.shiftXVel -= s * 0.052 * strength;
  bodyPhysics.twistYVel -= s * 0.12 * strength;

  skirt.applyImpulse(side, 0.92 * strength);
}

// Pure uninterrupted tactile tear experience — zero floating toast banners!
function onTearOccurred(count) {
  audio.playTear();
  injectLegRecoil(bodyPhysics.lastPullX, bodyPhysics.lastPullSide, 1.15);
  if (state.touchPulse && navigator.vibrate) {
    try {
      navigator.vibrate([18, 24, 34]);
    } catch (_) {}
  }
  syncActionButtons();
  trackEvent('snag_tear', { count });
}

function doUndoTear() {
  if (stockings.undoLastTear()) {
    audio.playRepair();
    syncActionButtons();
    showToast(dict().toastUndo);
  }
}

function doRepairAll() {
  if (stockings.repairAll()) {
    audio.playRepair();
    syncActionButtons();
    showToast(dict().toastRepaired);
  }
}

function syncMusicButtons(playing) {
  if (musicToggleBtn) musicToggleBtn.setAttribute('aria-pressed', String(playing));
}

async function handleToggleMusic() {
  const playing = await audio.toggleMusic();
  syncMusicButtons(playing);
  const d = dict();
  showToast(playing ? d.toastMusicOn : d.toastMusicOff);
}

function applyLegShapePreset(shapeId, notify = true) {
  const spec = setLegShape(shapeId);
  state.fabric.legShape = spec.id;
  legShapeCards.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === spec.id)));
  anatomy.rebuildForLegShape();
  stockings.rebuildForLegShape();
  savePrefs();
  if (notify) {
    const d = dict();
    showToast(d.toastLegShape(d.legShapes[spec.id]?.name || spec.name));
  }
}

function applyAccessoryMode(mode, notify = true) {
  const resolved = setAccessoryMode(mode);
  state.fabric.accessory = resolved;
  accessoryPillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accessory === resolved)));
  anatomy.setLinerGarter(resolved === 'garter');
  anatomy.rebuildForLegShape();
  stockings.rebuildForLegShape();
  stockings.applyFabricStyle();
  updateActiveFabricLabel();
  savePrefs();
  if (notify) {
    const d = dict();
    showToast(d.toastAccessory(d.accessories[resolved] || resolved));
  }
}

function applyPosePreset(poseId, notify = true) {
  const spec = POSES.find((p) => p.id === poseId) || POSES[0];
  state.pose = spec.id;
  posePillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === spec.id)));
  savePrefs();
  if (notify) {
    const d = dict();
    showToast(d.toastPose(d.poses[spec.id] || spec.name));
  }
}

const hoverCaress = { side: 0, u: 0.5, v: 0.35, energy: 0 };

/**
 * Editorial Branded Look Card & Snapshot Renderer:
 * Supports raw stage capture ('raw'), 4:5 Instagram/X feed ('4:5' -> 1080x1350),
 * and 9:16 Story/TikTok/Xiaohongshu vertical card ('9:16' -> 1080x1920).
 */
function renderCompositeCanvas(format = 'raw', withWatermark = true) {
  const cw = canvas.width;
  const ch = canvas.height;
  let outW = cw;
  let outH = ch;
  if (format === '4:5') {
    outW = 1080;
    outH = 1350;
  } else if (format === '9:16') {
    outW = 1080;
    outH = 1920;
  }

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');

  // Matching editorial studio backdrop gradient
  const mood = STUDIO_MOODS[state.mood] || STUDIO_MOODS.slate;
  const grad = ctx.createRadialGradient(
    outW * 0.38,
    outH * 0.70,
    0,
    outW * 0.38,
    outH * 0.70,
    Math.hypot(outW, outH) * 0.78
  );
  grad.addColorStop(0, mood.bgStops[0]);
  grad.addColorStop(0.34, mood.bgStops[1]);
  grad.addColorStop(0.64, mood.bgStops[2]);
  grad.addColorStop(1, mood.bgStops[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, outW, outH);

  // Render fresh synchronous WebGL frame
  stockings.renderYarnShadows(bodyGroup.matrixWorld);
  renderer.render(scene, camera);

  // Center-cover fit WebGL frame cleanly onto target card aspect ratio
  const srcAspect = cw / Math.max(ch, 1);
  const dstAspect = outW / Math.max(outH, 1);
  let drawW = outW;
  let drawH = outH;
  if (srcAspect > dstAspect) {
    drawH = outH;
    drawW = outH * srcAspect;
  } else {
    drawW = outW;
    drawH = outW / srcAspect;
  }
  const dx = (outW - drawW) * 0.5;
  const dy = (outH - drawH) * 0.5;
  ctx.drawImage(canvas, dx, dy, drawW, drawH);

  if (withWatermark) {
    const barH = Math.round(outH * (format === 'raw' ? 0.095 : 0.11));
    const vig = ctx.createLinearGradient(0, outH - barH * 2.1, 0, outH);
    vig.addColorStop(0, 'rgba(12, 16, 20, 0)');
    vig.addColorStop(0.55, 'rgba(12, 16, 20, 0.58)');
    vig.addColorStop(1, 'rgba(10, 14, 18, 0.88)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, outH - barH * 2.1, outW, barH * 2.1);

    const padX = Math.round(outW * 0.045);
    const baseY = outH - Math.round(barH * 0.42);
    const markImg = document.querySelector('.brand-mark');
    const wordImg = document.querySelector('.brand-wordmark');
    let curX = padX;
    const markSize = Math.round(barH * 0.42);
    if (markImg && markImg.complete && markImg.naturalWidth > 0) {
      ctx.drawImage(markImg, curX, baseY - markSize * 0.78, markSize, markSize);
      curX += markSize + Math.round(markSize * 0.28);
    }
    if (wordImg && wordImg.complete && wordImg.naturalWidth > 0) {
      const wh = Math.round(barH * 0.22);
      const ww = Math.round((wordImg.naturalWidth / wordImg.naturalHeight) * wh);
      ctx.drawImage(wordImg, curX, baseY - wh * 0.86, ww, wh);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(244, 239, 232, 0.92)';
    ctx.font = `600 ${Math.max(14, Math.round(outW * 0.021))}px "DM Sans", -apple-system, sans-serif`;
    ctx.fillText(currentSpecSummary(), outW - padX, baseY - Math.round(barH * 0.12));

    ctx.fillStyle = 'rgba(224, 214, 206, 0.65)';
    ctx.font = `500 ${Math.max(11, Math.round(outW * 0.016))}px "DM Sans", -apple-system, sans-serif`;
    ctx.fillText(CANONICAL_HOST, outW - padX, baseY + Math.round(barH * 0.16));
    ctx.textAlign = 'left';
  }

  return out;
}

function captureSnapshot(format = 'raw', withWatermark = false) {
  const out = renderCompositeCanvas(format, withWatermark);
  const link = document.createElement('a');
  const d = dict();
  const sName = (d.stockings[state.fabric.color] || 'hosiery').replace(/\s+/g, '-');
  const tag = format === 'raw' ? 'hd' : format.replace(':', 'x');
  link.download = `snagged-${sName}-${state.fabric.denier}D-${tag}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
  showToast(d.toastSaved);
  trackEvent('export_card', { format, watermark: withWatermark });
}

// Interaction Controller
const controls = createInteractionController({
  canvas,
  camera,
  bodyGroup,
  stockings,
  skirt,
  audio,
  state,
  callbacks: {
    getDict: dict,
    onZoomChanged(z) {
      magInput.value = z.toFixed(2);
      zoomValueEl.textContent = `${z.toFixed(2)}×`;
    },
    onHintDismissed() {
      grabHintEl.classList.add('gone');
    },
    onPinChanged(pinned) {
      unpinBtn.hidden = !pinned;
    },
    onHoverCaress(side, uv, speed) {
      if (side === 0 || !uv) {
        hoverCaress.side = 0;
        return;
      }
      hoverCaress.side = side;
      hoverCaress.u = uv.x;
      hoverCaress.v = uv.y;
      hoverCaress.energy = Math.min(1, Math.max(hoverCaress.energy, 0.28 + speed * 0.72));
    },
    undoTear: doUndoTear,
    repairAll: doRepairAll,
    toggleMusic: handleToggleMusic,
    captureSnapshot: () => captureSnapshot('raw', false),
    showToast,
    onEscape() {
      if (stageEl.classList.contains('immersive')) {
        stageEl.classList.remove('immersive');
        return;
      }
      if (!zoomPanel.hidden) {
        zoomPanel.hidden = true;
        zoomBtn.setAttribute('aria-expanded', 'false');
      }
      closeStudioMenu();
    },
  },
});

// Standalone Hover-Triggered Buy Me a Coffee Popovers (Topbar + Footer)
const coffeeWraps = Array.from(document.querySelectorAll('.coffee-wrap'));
function closeAllCoffeePopovers() {
  coffeeWraps.forEach((wrap) => {
    wrap.classList.remove('is-open');
    const trigger = wrap.querySelector('[aria-expanded]');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  });
}

coffeeWraps.forEach((wrap) => {
  const trigger = wrap.querySelector('button');
  let closeTimer = null;
  let tracked = false;
  const openPop = () => {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    closeStudioMenu();
    wrap.classList.add('is-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    if (!tracked) {
      tracked = true;
      trackEvent('coffee_popover_open', { location: wrap.id || 'coffee' });
    }
  };
  const scheduleClose = () => {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      wrap.classList.remove('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }, 180);
  };
  wrap.addEventListener('mouseenter', openPop);
  wrap.addEventListener('mouseleave', scheduleClose);
  if (trigger) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (wrap.classList.contains('is-open')) {
        closeAllCoffeePopovers();
      } else {
        closeAllCoffeePopovers();
        openPop();
      }
    });
  }
});

// Top-Right Studio Menu wiring
exploreToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  closeAllCoffeePopovers();
  const nextOpen = studioMenu.hidden;
  studioMenu.hidden = !nextOpen;
  exploreToggle.setAttribute('aria-expanded', String(nextOpen));
});

document.addEventListener('click', (e) => {
  if (!studioMenu.hidden && !studioMenu.contains(e.target) && e.target !== exploreToggle) {
    closeStudioMenu();
  }
  if (!coffeeWraps.some((w) => w.contains(e.target))) {
    closeAllCoffeePopovers();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllCoffeePopovers();
});

let pendingShareBlob = null;
let pendingShareFile = null;

function prepareShareImageAsync() {
  pendingShareBlob = null;
  pendingShareFile = null;
  try {
    const out = renderCompositeCanvas('4:5', shareWatermarkToggle.checked);
    out.toBlob((blob) => {
      if (!blob) return;
      pendingShareBlob = blob;
      try {
        pendingShareFile = new File([blob], `snagged-${state.fabric.denier}D.png`, { type: 'image/png' });
      } catch (_) {
        pendingShareFile = null;
      }
    }, 'image/png');
  } catch (_) {}
}

function openShareModal() {
  closeStudioMenu();
  if (shareSpecPreview) shareSpecPreview.textContent = currentSpecSummary();
  if (nativeShareBtn) nativeShareBtn.hidden = !navigator.share;
  if (!shareDialog.open) shareDialog.showModal();
  prepareShareImageAsync();
}

shareWatermarkToggle.addEventListener('change', prepareShareImageAsync);

quickShareBtn.addEventListener('click', openShareModal);
openShareBtn.addEventListener('click', openShareModal);

captureBtn.addEventListener('click', () => {
  closeStudioMenu();
  captureSnapshot('raw', true);
});

quickFrontBtn.addEventListener('click', () => {
  closeStudioMenu();
  controls.setOrbitView(0, dict().toastFront);
});

quickSideBtn.addEventListener('click', () => {
  closeStudioMenu();
  controls.setOrbitView(Math.PI * 0.5, dict().toastSide);
});

helpBtn.addEventListener('click', () => {
  closeStudioMenu();
  if (!guideDialog.open) guideDialog.showModal();
});

openAdultBtn.addEventListener('click', () => {
  closeStudioMenu();
  if (!adultDialog.open) adultDialog.showModal();
});

function openCollabModal() {
  closeStudioMenu();
  closeAllCoffeePopovers();
  if (!collabDialog.open) collabDialog.showModal();
}

openCollabBtn.addEventListener('click', openCollabModal);
document.querySelector('#coffeePopoverCollab')?.addEventListener('click', (e) => {
  if (e.currentTarget.tagName === 'BUTTON') openCollabModal();
});
document.querySelector('#guideOpenCollabBtn')?.addEventListener('click', openCollabModal);
document.querySelector('#footerCollabBtn')?.addEventListener('click', openCollabModal);
document.querySelector('#footerAdultBtn')?.addEventListener('click', () => {
  if (!adultDialog.open) adultDialog.showModal();
});

// Share Dialog Actions
exportCard45Btn.addEventListener('click', () => {
  captureSnapshot('4:5', shareWatermarkToggle.checked);
});
exportCard916Btn.addEventListener('click', () => {
  captureSnapshot('9:16', shareWatermarkToggle.checked);
});

copyLookLinkBtn.addEventListener('click', async () => {
  const url = buildLookUrl();
  try {
    await navigator.clipboard.writeText(url);
  } catch (_) {
    const tmp = document.createElement('input');
    tmp.value = url;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
  }
  showToast(dict().toastLinkCopied);
  trackEvent('share', { via: 'copy' });
});

nativeShareBtn.addEventListener('click', async () => {
  const url = buildLookUrl();
  const text = dict().shareText(currentSpecSummary());
  try {
    if (pendingShareFile && navigator.canShare && navigator.canShare({ files: [pendingShareFile] })) {
      await navigator.share({ title: 'SNAGGED', text: `${text}\n${url}`, files: [pendingShareFile] });
      showToast(dict().toastSharedWithImage);
      trackEvent('share', { via: 'native_image' });
      return;
    }
    await navigator.share({ title: 'SNAGGED', text, url });
    trackEvent('share', { via: 'native' });
  } catch (_) {}
});

shareXBtn.addEventListener('click', () => {
  const url = buildLookUrl();
  const text = dict().shareText(currentSpecSummary());
  const d = dict();

  // Mobile (iOS Safari / Android Chrome): hand real 3D lookbook PNG + text directly to system/X share sheet!
  if (
    isCoarsePointer &&
    pendingShareFile &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [pendingShareFile] })
  ) {
    navigator
      .share({ title: 'SNAGGED', text: `${text}\n${url}`, files: [pendingShareFile] })
      .then(() => {
        showToast(d.toastSharedWithImage);
        trackEvent('share', { via: 'x_mobile_file' });
      })
      .catch(() => {});
    return;
  }

  // Desktop: copy current 3D 4:5 PNG directly to system clipboard + synchronously open X composer (0 popup blocks!)
  let copiedPromise = null;
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
    const blobPromise = pendingShareBlob
      ? Promise.resolve(pendingShareBlob)
      : new Promise((resolve) => {
          const out = renderCompositeCanvas('4:5', shareWatermarkToggle.checked);
          out.toBlob((b) => resolve(b), 'image/png');
        });
    try {
      copiedPromise = navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
    } catch (_) {}
  }

  window.open(
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    '_blank',
    'noopener,noreferrer'
  );

  if (copiedPromise) {
    copiedPromise
      .then(() => showToast(d.toastXImageCopied))
      .catch(() => {});
  }
  trackEvent('share', { via: 'x_with_clipboard_img' });
});

shareRedditBtn.addEventListener('click', () => {
  const url = buildLookUrl();
  const title = `SNAGGED — ${currentSpecSummary()} (Interactive 3D Hosiery Physics)`;
  window.open(
    `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
    '_blank',
    'noopener,noreferrer'
  );
  trackEvent('share', { via: 'reddit' });
});

shareTelegramBtn.addEventListener('click', () => {
  const url = buildLookUrl();
  const text = dict().shareText(currentSpecSummary());
  window.open(
    `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener,noreferrer'
  );
  trackEvent('share', { via: 'telegram' });
});

// Brand Collaboration Email Copy + Form -> mailto
copyEmailBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(COLLAB_EMAIL);
  } catch (_) {}
  showToast(dict().toastEmailCopied);
});

collabForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const brand = collabBrandInput.value.trim();
  const category = collabCategorySelect.value;
  const sender = collabEmailInput.value.trim();
  const msg = collabMsgInput.value.trim();
  const subject = `[SNAGGED Brand Collaboration] ${brand} (${category})`;
  const body = `Brand: ${brand}\nCategory: ${category}\nContact Email: ${sender}\n\nCollaboration Details:\n${msg}\n\nSent from: ${window.location.href}`;
  window.location.href = `mailto:${COLLAB_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  trackEvent('collab_inquiry', { category });
});

// Close dialogs on backdrop click
[guideDialog, shareDialog, adultDialog, collabDialog, materialPanel].forEach((dlg) => {
  if (!dlg) return;
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

// Below-the-fold interactive Denier/Preset Try-in-3D buttons!
document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = QUICK_PRESETS[btn.dataset.preset];
    if (!p) return;
    snaggedAPI.setStocking(p.color, p.denier);
    snaggedAPI.setSkirt(p.skirt);
    snaggedAPI.setAccessory(p.accessory);
    snaggedAPI.setLegShape(p.legShape);
    snaggedAPI.setPose(p.pose);
    setStudioMood(p.mood, false);
    stageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    trackEvent('preset_try', { preset: btn.dataset.preset });
  });
});

// Material Panel Dialog
materialsBtn.addEventListener('click', () => {
  if (!swatchesRendered) refreshSwatches();
  if (materialPanel.open) {
    materialPanel.close();
  } else {
    materialPanel.showModal();
    materialsBtn.setAttribute('aria-expanded', 'true');
  }
});

materialPanel.addEventListener('close', () => {
  materialsBtn.setAttribute('aria-expanded', 'false');
});

function selectGarmentTab(tabName) {
  const tabs = [
    { name: 'stocking', btn: stockingTab, panel: stockingPanel },
    { name: 'skirt', btn: skirtTab, panel: skirtPanel },
    { name: 'legShape', btn: legShapeTab, panel: legShapePanel },
  ];
  for (const t of tabs) {
    const active = t.name === tabName;
    t.btn.setAttribute('aria-selected', String(active));
    t.btn.tabIndex = active ? 0 : -1;
    t.panel.hidden = !active;
  }
}

stockingTab.addEventListener('click', () => selectGarmentTab('stocking'));
skirtTab.addEventListener('click', () => selectGarmentTab('skirt'));
legShapeTab.addEventListener('click', () => selectGarmentTab('legShape'));

legShapeCards.forEach((btn) => btn.addEventListener('click', () => applyLegShapePreset(btn.dataset.shape, true)));
accessoryPillBtns.forEach((btn) => btn.addEventListener('click', () => applyAccessoryMode(btn.dataset.accessory, true)));
posePillBtns.forEach((btn) => btn.addEventListener('click', () => applyPosePreset(btn.dataset.pose, true)));

stockingSwatches.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.color);
    state.fabric.color = idx;
    stockingSwatches.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    stockings.applyFabricStyle();
    updateActiveFabricLabel();
    renderStockingSwatch(materialChipCanvas, idx, wardrobe, state.fabric.denier);
    savePrefs();
  });
});

skirtSwatches.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.skirt);
    state.fabric.skirt = idx;
    skirtSwatches.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    skirt.setStyle(idx);
    anatomy.setLinerTheme(idx === 3);
    updateActiveFabricLabel();
    savePrefs();
  });
});

denierInput.addEventListener('input', () => {
  const val = Number(denierInput.value);
  state.fabric.denier = val;
  denValueEl.textContent = `${val} D`;
  syncRangeFill(denierInput);
  stockings.applyFabricStyle();
  updateActiveFabricLabel();
  refreshSwatches();
  savePrefs();
});

elasticInput.addEventListener('input', () => {
  const val = Number(elasticInput.value);
  state.fabric.elastic = val;
  elasticValueEl.textContent = `${val}%`;
  syncRangeFill(elasticInput);
  savePrefs();
});

// Dock action tools
unpinBtn.addEventListener('click', () => {
  if (stockings.grab.pinned) {
    audio.playRelease(stockings.grab.tension);
    stockings.releaseGrab();
    syncActionButtons();
    showToast(dict().toastUnpin);
  }
});

undoTearBtn.addEventListener('click', doUndoTear);
repairBtn.addEventListener('click', doRepairAll);
musicToggleBtn.addEventListener('click', handleToggleMusic);

// Settings / Zoom Panel
zoomBtn.addEventListener('click', () => {
  const open = !zoomPanel.hidden;
  zoomPanel.hidden = open;
  zoomBtn.setAttribute('aria-expanded', String(!open));
});

magInput.addEventListener('input', () => controls.setZoom(Number(magInput.value)));

resetZoomBtn.addEventListener('click', () => {
  controls.resetZoom();
  showToast(dict().toastResetZoom);
});

viewPillBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    controls.setOrbitView(Number(btn.dataset.yaw), dict().toastView(btn.textContent));
  });
});

moodPillBtns.forEach((btn) => {
  btn.addEventListener('click', () => setStudioMood(btn.dataset.mood, true));
});

langPillBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyLocale(btn.dataset.lang, true));
});

stillAirInput.addEventListener('change', () => {
  state.stillAir = stillAirInput.checked;
  savePrefs();
});

sideLightInput.addEventListener('change', () => {
  state.sideLight = sideLightInput.checked;
  state.inspectionTarget = state.sideLight ? 1.0 : 0.0;
  savePrefs();
});

soundOnInput.addEventListener('change', () => {
  state.soundOn = soundOnInput.checked;
  audio.setSoundEnabled(state.soundOn);
  savePrefs();
});

touchPulseInput.addEventListener('change', () => {
  state.touchPulse = touchPulseInput.checked;
  savePrefs();
});

enterImmersiveBtn.addEventListener('click', () => {
  zoomPanel.hidden = true;
  zoomBtn.setAttribute('aria-expanded', 'false');
  stageEl.classList.add('immersive');
});

immersiveToggleBtn.addEventListener('click', () => {
  stageEl.classList.remove('immersive');
});

expandBtn.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (stageEl.requestFullscreen) {
      await stageEl.requestFullscreen();
    } else {
      stageEl.classList.toggle('expand-fallback');
    }
  } catch (_) {
    stageEl.classList.toggle('expand-fallback');
  }
});

function hydrateInitialState() {
  stockingSwatches.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.color) === state.fabric.color)));
  skirtSwatches.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.skirt) === state.fabric.skirt)));
  legShapeCards.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === state.fabric.legShape)));
  accessoryPillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accessory === state.fabric.accessory)));
  posePillBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === state.pose)));
  denierInput.value = String(state.fabric.denier);
  denValueEl.textContent = `${state.fabric.denier} D`;
  elasticInput.value = String(state.fabric.elastic);
  elasticValueEl.textContent = `${state.fabric.elastic}%`;
  stillAirInput.checked = state.stillAir;
  sideLightInput.checked = state.sideLight;
  soundOnInput.checked = state.soundOn;
  touchPulseInput.checked = state.touchPulse;

  audio.setSoundEnabled(state.soundOn);
  skirt.setStyle(state.fabric.skirt);
  anatomy.setLinerTheme(state.fabric.skirt === 3);
  anatomy.setLinerGarter(state.fabric.accessory === 'garter');
  stockings.applyFabricStyle();
  setStudioMood(state.mood, false);
  applyLocale(state.locale, false);
  // Paint only the visible dock chip immediately; defer 13 hidden panel swatches to idle for faster Frame 1!
  renderStockingSwatch(materialChipCanvas, state.fabric.color, wardrobe, state.fabric.denier);
  const scheduleIdle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 180));
  scheduleIdle(() => {
    if (!swatchesRendered) refreshSwatches();
  });
  updateActiveFabricLabel();
  syncRangeFill(denierInput);
  syncRangeFill(elasticInput);
}

function handleResize() {
  const w = stageEl.clientWidth || window.innerWidth;
  const h = stageEl.clientHeight || window.innerHeight;
  const aspect = w / Math.max(h, 1);

  const baseHalfH = aspect < 0.72 ? Math.min(1.92, HALF_H * (0.76 / Math.max(aspect, 0.44)) * 0.88) : HALF_H;
  const halfW = baseHalfH * aspect;

  camera.left = -halfW;
  camera.right = halfW;
  camera.top = baseHalfH;
  camera.bottom = -baseHalfH;
  camera.updateProjectionMatrix();

  renderer.setSize(w, h, false);
  controls.clampPan();
}

window.addEventListener('resize', handleResize);
handleResize();
hydrateInitialState();

// Mobile-safe synchronous first-gesture audio unlock + background foley prefetch
function onFirstUserGesture() {
  audio.unlockFromGesture(true);
  window.setTimeout(() => {
    if (audio.isMusicPlaying()) {
      syncMusicButtons(true);
      detachAutoMusicListeners();
    }
  }, 120);
}

function detachAutoMusicListeners() {
  window.removeEventListener('pointerdown', onFirstUserGesture, true);
  window.removeEventListener('touchstart', onFirstUserGesture, true);
  window.removeEventListener('touchend', onFirstUserGesture, true);
  window.removeEventListener('click', onFirstUserGesture, true);
  window.removeEventListener('keydown', onFirstUserGesture, true);
}

window.addEventListener('pointerdown', onFirstUserGesture, { capture: true, passive: true });
window.addEventListener('touchstart', onFirstUserGesture, { capture: true, passive: true });
window.addEventListener('touchend', onFirstUserGesture, { capture: true, passive: true });
window.addEventListener('click', onFirstUserGesture, { capture: true, passive: true });
window.addEventListener('keydown', onFirstUserGesture, { capture: true, passive: true });

// Pre-fetch the 5 tiny foley WAVs (~216 KB) after Frame 1 so first drag plays sound instantaneously!
window.setTimeout(() => {
  if (audio.prefetchFoley) audio.prefetchFoley();
}, 260);

// Pause WebGL render loop cleanly when user scrolls past the 3D stage into the below-the-fold guide
let stageInView = true;
if (typeof IntersectionObserver !== 'undefined') {
  const stageObserver = new IntersectionObserver(
    (entries) => {
      stageInView = entries[0] ? entries[0].isIntersecting : true;
    },
    { threshold: 0.02 }
  );
  stageObserver.observe(stageEl);
}

const _hintWorld = new THREE.Vector3();
function updateGrabHintPosition() {
  if (state.hintDismissed) return;
  stockings.getDefaultHintLocal(_hintWorld);
  applyLegPoseToPoint(+1, _hintWorld.x, _hintWorld.y, _hintWorld.z, legPoses.right, _hintWorld);
  _hintWorld.applyMatrix4(bodyGroup.matrixWorld);
  _hintWorld.project(camera);

  const w = stageEl.clientWidth || window.innerWidth;
  const h = stageEl.clientHeight || window.innerHeight;
  grabHintEl.style.left = `${((_hintWorld.x * 0.5 + 0.5) * w).toFixed(2)}px`;
  grabHintEl.style.top = `${((-_hintWorld.y * 0.5 + 0.5) * h).toFixed(2)}px`;
}

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastMs = performance.now();
let elapsed = 0;

function animate(ms) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (ms - lastMs) / 1000));
  lastMs = ms;
  if (!stageInView) return;

  const reduced = reducedMotionQuery.matches;
  if (!state.stillAir && !reduced) {
    elapsed += dt;
  }

  controls.updateKeyboard(dt);

  const isPulling = stockings.grab.active && stockings.grab.leg;
  const activePoseSpec = POSES.find((p) => p.id === state.pose) || POSES[0];
  let targetTiltZ = activePoseSpec.bodyTiltZ;
  let targetShiftX = activePoseSpec.bodyShiftX;
  let targetTwistY = activePoseSpec.bodyTwistY;

  const legTargets = {
    left: { ...activePoseSpec.left },
    right: { ...activePoseSpec.right },
  };

  hoverCaress.energy = Math.max(0, hoverCaress.energy - dt * (hoverCaress.side ? 1.4 : 2.8));

  if (isPulling) {
    const px = stockings.grab.pullLocal.x;
    const pz = stockings.grab.pullLocal.z;
    const tens = stockings.grab.tension;
    const activeSide = stockings.grab.leg.side;
    const grabV = stockings.grab.v;

    bodyPhysics.lastPullX = px;
    bodyPhysics.lastPullZ = pz;
    bodyPhysics.lastPullSide = activeSide;
    bodyPhysics.lastGrabV = grabV;
    bodyPhysics.wasGrabbing = true;

    const actT = activeSide < 0 ? legTargets.left : legTargets.right;
    const supT = activeSide < 0 ? legTargets.right : legTargets.left;

    actT.hipSwingX += THREE.MathUtils.clamp(px * 0.165, -0.056, 0.056);
    actT.kneeBendX += THREE.MathUtils.clamp(px * 0.145 + activeSide * tens * 0.010, -0.056, 0.056);
    actT.kneeFlexZ = THREE.MathUtils.clamp(actT.kneeFlexZ + tens * 0.62 + Math.max(-0.12, pz * 0.80), 0, 0.92);
    const calfWeight = THREE.MathUtils.smoothstep(grabV, 0.34, 0.66);
    actT.calfShiftX += THREE.MathUtils.clamp(px * 0.14 * calfWeight, -0.042, 0.042);
    actT.twistY += THREE.MathUtils.clamp(-activeSide * (px * 0.28 - pz * 0.14), -0.11, 0.11);

    if (!stockings.grab.pinned && tens > 0.82 && !reduced) {
      const tr = (tens - 0.82) / 0.18;
      actT.kneeBendX += Math.sin(ms * 0.058) * 0.0042 * tr;
      actT.kneeFlexZ += Math.cos(ms * 0.072) * 0.028 * tr;
    }

    supT.hipSwingX += THREE.MathUtils.clamp(px * 0.022, -0.008, 0.008);
    supT.kneeFlexZ += tens * 0.10;

    targetShiftX += THREE.MathUtils.clamp(px * 0.022, -0.010, 0.010);
    targetTiltZ += THREE.MathUtils.clamp(-px * 0.014, -0.006, 0.006);
    targetTwistY += THREE.MathUtils.clamp(-activeSide * (px * 0.036 - pz * 0.022), -0.024, 0.024);
  } else if (bodyPhysics.wasGrabbing) {
    bodyPhysics.wasGrabbing = false;
    const mag = Math.min(1, Math.abs(bodyPhysics.lastPullX) * 2.2);
    if (mag > 0.12) injectLegRecoil(bodyPhysics.lastPullX, bodyPhysics.lastPullSide, mag * 0.55);
  } else if (hoverCaress.energy > 0.02 && hoverCaress.side !== 0 && !reduced) {
    const hLeg = hoverCaress.side < 0 ? legTargets.left : legTargets.right;
    const e = hoverCaress.energy;
    hLeg.kneeFlexZ += 0.055 * e;
    hLeg.twistY += -hoverCaress.side * 0.032 * e;
    hLeg.kneeBendX += Math.sin(ms * 0.014) * 0.0032 * e;
  }

  const breathTension = isPulling && !stockings.grab.pinned ? stockings.grab.tension : 0;
  audio.setTensionBreath(breathTension);
  const breathPush = THREE.MathUtils.smoothstep(breathTension, 0.72, 0.99) * 0.032;

  if (!state.stillAir && !reduced && !isPulling) {
    const breath = Math.sin(elapsed * 0.82) * 0.5 + 0.5;
    legTargets.right.kneeFlexZ += breath * 0.028;
    legTargets.left.kneeFlexZ += (1 - breath) * 0.018;
  }

  const pStep = Math.min(dt, 0.032);
  const kLeg = 62.0;
  const dLeg = 5.5;
  for (const key of ['left', 'right']) {
    const p = legPoses[key];
    const t = legTargets[key];
    p.hipSwingXVel += ((t.hipSwingX - p.hipSwingX) * kLeg - p.hipSwingXVel * dLeg) * pStep;
    p.kneeBendXVel += ((t.kneeBendX - p.kneeBendX) * kLeg - p.kneeBendXVel * dLeg) * pStep;
    p.kneeFlexZVel += ((t.kneeFlexZ - p.kneeFlexZ) * (kLeg * 0.92) - p.kneeFlexZVel * (dLeg * 0.96)) * pStep;
    p.calfShiftXVel += ((t.calfShiftX - p.calfShiftX) * kLeg - p.calfShiftXVel * dLeg) * pStep;
    p.twistYVel += ((t.twistY - p.twistY) * kLeg - p.twistYVel * dLeg) * pStep;

    p.hipSwingX += p.hipSwingXVel * pStep;
    p.kneeBendX += p.kneeBendXVel * pStep;
    p.kneeFlexZ += p.kneeFlexZVel * pStep;
    p.calfShiftX += p.calfShiftXVel * pStep;
    p.twistY += p.twistYVel * pStep;
  }

  const kBody = 76.0;
  const dBody = 7.4;
  bodyPhysics.tiltZVel += ((targetTiltZ - bodyPhysics.tiltZ) * kBody - bodyPhysics.tiltZVel * dBody) * pStep;
  bodyPhysics.shiftXVel += ((targetShiftX - bodyPhysics.shiftX) * kBody - bodyPhysics.shiftXVel * dBody) * pStep;
  bodyPhysics.twistYVel += ((targetTwistY - bodyPhysics.twistY) * kBody - bodyPhysics.twistYVel * dBody) * pStep;

  const bodyAccelX = (bodyPhysics.shiftXVel - bodyPhysics.prevShiftXVel) / Math.max(pStep, 0.004);
  bodyPhysics.prevShiftXVel = bodyPhysics.shiftXVel;

  bodyPhysics.tiltZ += bodyPhysics.tiltZVel * pStep;
  bodyPhysics.shiftX += bodyPhysics.shiftXVel * pStep;
  bodyPhysics.twistY += bodyPhysics.twistYVel * pStep;

  anatomy.applyLegPoses(legPoses.left, legPoses.right);
  stockings.update(dt, onTearOccurred, legPoses);

  state.yaw += (state.targetYaw - state.yaw) * Math.min(1, dt * 11);
  syncViewPills(state.yaw);
  const idleSwayZ = reduced || state.stillAir ? 0 : Math.sin(elapsed * 0.77) * 0.0022;
  bodyGroup.rotation.y = state.yaw + bodyPhysics.twistY;
  bodyGroup.rotation.z = idleSwayZ + bodyPhysics.tiltZ;
  bodyGroup.position.x = Math.sin(idleSwayZ) * 0.14 + bodyPhysics.shiftX;
  bodyGroup.updateMatrixWorld(true);

  const targetCamZoom = state.zoom * (1 + breathPush);
  camera.zoom += (targetCamZoom - camera.zoom) * Math.min(1, dt * 14);
  camera.position.x += (state.panX - camera.position.x) * Math.min(1, dt * 14);
  camera.position.y += (state.panY - camera.position.y) * Math.min(1, dt * 14);
  camera.updateProjectionMatrix();

  const targetMood = STUDIO_MOODS[state.mood] || STUDIO_MOODS.slate;
  const moodLerp = Math.min(1, dt * 6.5);
  sharedUniforms.studioAmb.value.lerp(targetMood.amb, moodLerp);
  sharedUniforms.studioKey.value.lerp(targetMood.key, moodLerp);
  sharedUniforms.studioRim.value.lerp(targetMood.rim, moodLerp);
  sharedUniforms.studioRimBoost.value += (targetMood.rimBoost - sharedUniforms.studioRimBoost.value) * moodLerp;

  sharedUniforms.inspectionLight.value +=
    (state.inspectionTarget - sharedUniforms.inspectionLight.value) * Math.min(1, dt * 8);
  const insp = sharedUniforms.inspectionLight.value;
  keyLight.position.set(
    THREE.MathUtils.lerp(-1.1, 4.8, insp),
    THREE.MathUtils.lerp(2.2, 0.9, insp),
    THREE.MathUtils.lerp(5.2, 2.6, insp)
  );
  keyLight.intensity = THREE.MathUtils.lerp(1.35, 1.7, insp);

  const handInfo = stockings.getGrabHandInfo(bodyGroup);
  skirt.update(dt, elapsed, state.stillAir || reduced, stockings.getSkirtCoupling(), {
    accelX: bodyAccelX,
    left: legPoses.left,
    right: legPoses.right,
  });

  glovedHand.update(dt, handInfo, stockings.grab.tension, stockings.grab.pinned);
  audio.tick();

  updateTensionUI(stockings.grab.tension);
  updateGrabHintPosition();

  sharedUniforms.silkLightPhase.value = reduced ? 0 : (ms * 0.00068) % TAU;

  stockings.renderYarnShadows(bodyGroup.matrixWorld);
  renderer.render(scene, camera);
  if (!stageEl.classList.contains('is-ready')) stageEl.classList.add('is-ready');
}

requestAnimationFrame(animate);

const snaggedAPI = {
  brand: 'SNAGGED',
  state,
  bodyPhysics,
  legPoses,
  stockings,
  skirt,
  controls,
  audio,
  handleToggleMusic,
  setStudioMood,
  captureSnapshot,
  buildLookUrl,
  getLocale: () => state.locale,
  setLocale(locale) {
    applyLocale(locale, true);
  },
  applyMarketPreset(marketId) {
    const preset = MARKET_PRESETS[marketId];
    if (!preset) return;
    applyLocale(preset.locale, false);
    const cfg = preset.defaults;
    this.setStocking(cfg.color, cfg.denier);
    this.setSkirt(cfg.skirt);
    this.setAccessory(cfg.accessory);
    this.setLegShape(cfg.legShape);
    this.setPose(cfg.pose);
    setStudioMood(cfg.mood, false);
    savePrefs();
  },
  setStocking(idx, denier) {
    state.fabric.color = idx;
    if (typeof denier === 'number') {
      state.fabric.denier = denier;
      denierInput.value = String(denier);
      denValueEl.textContent = `${denier} D`;
      syncRangeFill(denierInput);
    }
    stockingSwatches.forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.color) === idx))
    );
    stockings.applyFabricStyle();
    updateActiveFabricLabel();
    refreshSwatches();
    savePrefs();
  },
  setSkirt(idx) {
    state.fabric.skirt = idx;
    skirtSwatches.forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.skirt) === idx))
    );
    skirt.setStyle(idx);
    anatomy.setLinerTheme(idx === 3);
    updateActiveFabricLabel();
    savePrefs();
  },
  setLegShape(shapeId) {
    applyLegShapePreset(shapeId, false);
  },
  setAccessory(mode) {
    applyAccessoryMode(mode, false);
  },
  setPose(poseId) {
    applyPosePreset(poseId, false);
  },
  simulateStretch(pullX = 0.24, pullY = -0.02, pullZ = 0.08, pin = true) {
    const anchor = stockings.getDefaultHintLocal();
    stockings.startGrab(stockings.right, stockings.getDefaultHintUV(), anchor);
    stockings.updateGrabTarget(anchor.clone().add(new THREE.Vector3(pullX, pullY, pullZ)));
    if (pin) stockings.setPinned(true);
    state.hintDismissed = true;
    grabHintEl.classList.add('gone');
    syncActionButtons();
  },
};

window.__SNAGGED__ = snaggedAPI;
window.__FILAMENT__ = snaggedAPI;
