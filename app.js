/**
 * app.js — Controlador principal de Mi Espacio
 * Separa completamente el Modo Comunicador (libre de distracciones)
 * del Modo Familia / Equipo (administración colaborativa, preguntas del día e historial).
 */

import {
  initSpeech,
  getSpanishVoices,
  speak,
  speakCard,
  playAudioDataUrl,
  stopAllAudio,
  isAudioRecordingSupported,
  startVoiceRecording,
  createVoiceLevelMeter,
  startLiveTranscript,
  listenSingleCommand,
  startWakeWordListener
} from './speech.js';

import {
  parseLocalVoiceIntent,
  extractWakeWordCommand,
  askAssistantAI,
  getDailyAiUsage,
  buildAuthorizedContacts
} from './voiceAssistant.js';

import { MUSIC_CATEGORIES } from './musicCatalog.js';
import { pushConfig } from './firebaseConfig.js';
import {
  NEWS_TV_CHANNELS,
  NEWS_AUDIO_TOPICS,
  loadArgentineStations,
  loadMusicStationsByGenre,
  searchArasaacPictograms,
  filterStationsLocal,
  searchRadioStations,
  filterCitiesLocal,
  searchCities,
  filterHealthPlans,
  getCurrentDeviceLocation,
  fetchWeatherSummary,
  getDateTimeSummary,
  fetchNewsHeadlines
} from './seniorServices.js';
import {
  CATEGORIES,
  TEMPLATE_PACKS,
  isFirebaseConfigured,
  isPushConfigured,
  initBackend,
  registerPushToken,
  subscribeToBoard,
  ensureSeedData,
  getCards,
  saveCard,
  removeCard,
  importTemplatePack,
  syncCardsForUserProfile,
  getQuickQuestions,
  saveQuickQuestion,
  removeQuickQuestion,
  getLiveEvents,
  sendTeenRequest,
  sendParentQuestion,
  answerParentQuestion,
  replyToTeenRequest,
  acknowledgeReply,
  markEventSeen,
  clearLiveEvents,
  logUsageEvent,
  getTodayUsageLogs,
  clearUsageLogs,
  getSettings,
  saveSettings,
  saveBoardPreference,
  generatePairingCode,
  compressImageFile
} from './dataService.js';

const CURATED_ICONS = [
  // Necesidades básicas e higiene
  { icon: '💬', label: 'Hablar / Mensaje', use: 'Frases generales, pedidos o avisos' },
  { icon: '💧', label: 'Agua / Sed', use: 'Tomar agua, sed o estar mojada' },
  { icon: '🍽️', label: 'Comida / Cenar', use: 'Hambre, almuerzo, cena o merienda' },
  { icon: '🚻', label: 'Baño', use: 'Ir al baño o higiene personal' },
  { icon: '🛁', label: 'Ducha / Bañarse', use: 'Bañarse, lavarse o refrescarse' },
  { icon: '🪥', label: 'Lavarse los dientes', use: 'Higiene bucal o rutina de noche' },
  { icon: '👕', label: 'Ropa / Cambiarse', use: 'Cambiarse de ropa, comodidad o abrigo' },
  { icon: '🧥', label: 'Frío / Abrigo', use: 'Tengo frío o necesito campera' },
  { icon: '☀️', label: 'Calor / Sol', use: 'Tengo calor, aire o día soleado' },
  { icon: '❄️', label: 'Aire / Fresco', use: 'Prender ventilador, aire o frío' },
  { icon: '🛌', label: 'Descansar / Dormir', use: 'Cansancio, siesta o ir a dormir' },
  { icon: '🩹', label: 'Dolor / Molestia', use: 'Me duele algo o me lastimé' },
  { icon: '💊', label: 'Medicación / Salud', use: 'Remedio, médico o malestar físico' },
  { icon: '🤒', label: 'Malestar / Fiebre', use: 'No me siento bien o tengo fiebre' },
  { icon: '🧻', label: 'Pañuelos / Limpiar', use: 'Necesito servilleta, papel o limpiar' },
  // Límites, calma y regulación sensorial
  { icon: '🔇', label: 'Mucho ruido', use: 'Bajar el volumen o ambiente ruidoso' },
  { icon: '🎧', label: 'Auriculares', use: 'Pedir auriculares o aislamiento sonoro' },
  { icon: '🕶️', label: 'Mucha luz', use: 'Bajar la luz o sensibilidad visual' },
  { icon: '🚪', label: 'Mi pieza / Privacidad', use: 'Ir a mi habitación o estar sola' },
  { icon: '⏸️', label: 'Pausa / Frenar', use: 'Necesito un descanso o parar un momento' },
  { icon: '✋', label: 'Espacio personal', use: 'No me toquen ahora o mantener distancia' },
  { icon: '🌊', label: 'Abrumada / Ansiedad', use: 'Sobrecarga sensorial o necesidad de calma' },
  { icon: '😤', label: 'Enojo / Frustración', use: 'Estoy molesta o frustrada' },
  { icon: '😢', label: 'Tristeza', use: 'Estoy triste o necesito contención' },
  { icon: '✨', label: 'Tranquila / Bien', use: 'Estoy bien, calma o contenta' },
  { icon: '🫁', label: 'Respirar / Calma', use: 'Tomar aire o ejercicio de relajación' },
  { icon: '🛋️', label: 'Quedarme acá', use: 'Prefiero no moverme o quedarme tranquila' },
  { icon: '🛑', label: 'Basta / Detener', use: 'Parar una actividad o límite firme' },
  { icon: '⏱️', label: 'Esperar / Tiempo', use: 'Necesito unos minutos o cuánto falta' },
  { icon: '❓', label: 'Duda / Pregunta', use: 'No entiendo o quiero preguntar algo' },
  // Comidas y gustos cotidianos
  { icon: '🥪', label: 'Tostadas / Merienda', use: 'Desayuno, tostadas o sándwich' },
  { icon: '🍎', label: 'Fruta', use: 'Manzana, banana u otra fruta' },
  { icon: '🍨', label: 'Helado / Postre', use: 'Postre, helado o algo dulce' },
  { icon: '🍕', label: 'Pizza / Comida rica', use: 'Cena especial o comida favorita' },
  { icon: '🍝', label: 'Fideos / Almuerzo', use: 'Pastas o plato principal' },
  { icon: '☕', label: 'Té / Leche / Mate', use: 'Bebida caliente o merienda' },
  { icon: '🧃', label: 'Jugo / Bebida', use: 'Jugo, licuado o gaseosa' },
  { icon: '🍪', label: 'Galletitas / Snack', use: 'Algo liviano para picar' },
  // Ocio, tecnología y salidas
  { icon: '🎵', label: 'Música', use: 'Escuchar música o playlist' },
  { icon: '🎬', label: 'Series / Película', use: 'Ver tele, serie o película' },
  { icon: '📱', label: 'Celular / Tablet', use: 'Usar el teléfono o ver videos' },
  { icon: '💻', label: 'Computadora', use: 'Usar la compu, jugar o estudiar' },
  { icon: '🎮', label: 'Videojuegos', use: 'Jugar un rato en consola o PC' },
  { icon: '🎨', label: 'Dibujar / Arte', use: 'Pintar, dibujar o manualidades' },
  { icon: '📚', label: 'Leer / Estudiar', use: 'Libros, tarea o escuela' },
  { icon: '🚶‍♀️', label: 'Salir a caminar', use: 'Dar una vuelta o tomar aire afuera' },
  { icon: '🚗', label: 'Viajar en auto', use: 'Salir en auto o ir a algún lugar' },
  { icon: '🏠', label: 'Volver a casa', use: 'Quiero irme a casa' },
  { icon: '🌳', label: 'Parque / Plaza', use: 'Ir a la plaza o espacio verde' },
  { icon: '🛍️', label: 'Compras / Paseo', use: 'Ir al súper, shopping o comprar algo' },
  // Familia, vínculos y apoyos
  { icon: '👩', label: 'Mamá', use: 'Llamar o hablar con mamá' },
  { icon: '👨', label: 'Papá', use: 'Llamar o hablar con papá' },
  { icon: '👵', label: 'Abuela / Familia', use: 'Hablar o visitar a familiares' },
  { icon: '💌', label: 'Mandar mensaje', use: 'Escribir a un familiar o amigo' },
  { icon: '📞', label: 'Llamar / Videollamada', use: 'Hacer una llamada o videollamada' },
  { icon: '👥', label: 'Amigos', use: 'Ver o hablar con amigos' },
  { icon: '🐶', label: 'Mascota', use: 'Estar con el perro, gato o mascota' },
  { icon: '🏫', label: 'Escuela / Terapia', use: 'Colegio, actividad o sesión' },
  { icon: '🤝', label: 'Necesito ayuda', use: 'Pedir ayuda o acompañamiento' },
  { icon: '❤️', label: 'Cariño / Abrazo', use: 'Quiero un abrazo o expresar afecto' }
];

const state = {
  settings: getSettings(),
  cards: [],
  quickQuestions: [],
  usageLogs: [],
  liveEvents: [],
  activeIncomingQuestionId: null,
  dismissedPushQuestionId: null,
  activeFamilyAlertId: null,
  dismissedFamilyAlertId: null,
  activeTeenReplyId: null,
  cardSearchQuery: '',
  familyReply: {
    recorder: null,
    meter: null,
    transcriber: null,
    companionTranscriber: null,
    isRecording: false,
    audioData: null,
    autoStopTimer: null
  },
  teenVoice: {
    recorder: null,
    meter: null,
    transcriber: null,
    transcriptText: '',
    isRecording: false,
    autoStopTimer: null,
    tickInterval: null
  },
  music: {
    audio: null,
    trackIndex: 0,
    isPlaying: false,
    previewAudio: null,
    previewPlaying: false,
    previewTrackIndex: 0
  },
  radio: {
    audio: null,
    isPlaying: false,
    previewAudio: null,
    previewPlaying: false,
    directory: [],
    band: 'all',
    searchDebounce: null,
    searchResults: []
  },
  weather: {
    searchResults: [],
    searchDebounce: null
  },
  healthSuggestions: [],
  selectedVisibleIds: new Set(),
  selectedHiddenIds: new Set(),
  collapsedCatGroups: new Set(), // Solo colapsa grupos visualmente en Organizar Tarjetas
  qqForm: {
    kind: 'yesno', // 'yesno' | 'choice'
    imageData: null,
    imageDataA: null,
    imageDataB: null
  },
  qqFilter: 'all', // 'all' | 'yesno' | 'choice'
  commInfoSpeech: '',
  lastNotifiedEventId: null,
  pushTokenRegistered: false,
  unsubscribeBoard: null,
  firebaseReady: false,
  commTab: 'voice',
  famTab: 'live',
  activeCategory: 'all',
  familyCategory: 'all',
  familyShowHidden: true,
  familyMoveSourceId: null,
  organizeMode: false,
  showHiddenInOrganize: true,
  organizeMoveSourceId: null,
  phraseTokens: [],
  ask: {
    kind: 'yesno', // 'yesno' | 'choice'
    questionText: '¿Querés cenar?',
    icon: '🍽️',
    imageData: './assets/cards/comida.svg',
    optionA: { text: 'Tostadas', icon: '🥪', imageData: null },
    optionB: { text: 'Fruta', icon: '🍎', imageData: null },
    readingSequenceId: 0
  },
  liveQuestionMode: 'yesno',
  form: {
    editingId: null,
    selectedIcon: '💬',
    imageData: null,
    audioData: null,
    recorderController: null,
    isRecording: false
  }
};

const dom = {};

document.addEventListener('DOMContentLoaded', async () => {
  cacheDom();
  registerServiceWorker();
  bindRoleGate();
  bindQuickBar();
  bindCommunicatorNav();
  bindCommOrganizeMode();
  bindPhraseBar();
  bindFamilyMode();

  initSpeech((voices) => populateVoiceSelect(voices));

  state.firebaseReady = await initBackend();
  const seeded = await ensureSeedData();
  state.cards = seeded.cards;
  state.quickQuestions = seeded.quickQuestions;
  state.liveEvents = seeded.liveEvents || [];
  state.usageLogs = await getTodayUsageLogs();

  startBoardSubscription();

  // Solo el Comunicador se abre solo (es el dispositivo de la persona que usa la app).
  // Modo Familia siempre pasa por la portada, que ofrece un acceso directo para continuar.
  if (state.settings.role === 'family') {
    state.settings = saveSettings({ role: null, lastRole: 'family' });
  }

  applySettingsToUI();
  renderAllViews();
  applyRoleScreen(state.settings.role === 'communicator' ? 'communicator' : null);
});

function cacheDom() {
  // Role Gate
  dom.roleGate = document.getElementById('role-gate');
  dom.btnChooseCommunicator = document.getElementById('btn-choose-communicator');
  dom.btnChooseFamily = document.getElementById('btn-choose-family');
  dom.gatePairingInput = document.getElementById('gate-pairing-input');

  // Shells
  dom.commShell = document.getElementById('communicator-shell');
  dom.familyShell = document.getElementById('family-shell');

  // Quick Bar & discrete exit
  dom.quickBar = document.getElementById('quick-bar');
  dom.quickBarGrid = document.getElementById('quick-bar-grid');
  dom.quickBarCompactBrand = document.getElementById('quick-bar-compact-brand');
  dom.quickButtons = document.querySelectorAll('.quick-btn');
  dom.btnExitComm = document.getElementById('btn-exit-communicator');
  dom.exitHoldRing = document.getElementById('exit-hold-ring');

  // Communicator Navigation & Views (solo Mi Voz + Mensajes)
  dom.commNavBtns = document.querySelectorAll('[data-comm-tab]');
  dom.commViews = {
    voice: document.getElementById('comm-view-voice'),
    messages: document.getElementById('comm-view-messages')
  };
  dom.commMessagesList = document.getElementById('comm-messages-list');
  dom.commMsgBadge = document.getElementById('comm-msg-badge');

  // Mi Voz & Doble vía en vivo
  dom.incomingBanner = document.getElementById('incoming-question-banner');
  dom.incomingQuestionText = document.getElementById('incoming-question-text');
  dom.commSentStatus = document.getElementById('comm-sent-status');
  dom.commChannelPill = document.getElementById('comm-channel-pill');
  dom.btnTeenVoiceMsg = document.getElementById('btn-teen-voice-msg');
  dom.btnCommEnablePush = document.getElementById('btn-comm-enable-push');
  dom.btnToggleRemoteNotify = document.getElementById('btn-toggle-remote-notify');
  dom.btnCommOrganize = document.getElementById('btn-comm-organize');
  dom.commOrganizeHoldFill = document.getElementById('comm-organize-hold-fill');
  dom.commOrganizeBar = document.getElementById('comm-organize-bar');
  dom.commOrganizeDesc = document.getElementById('comm-organize-desc');
  dom.btnCommShowHidden = document.getElementById('btn-comm-show-hidden');
  dom.commHiddenCountLabel = document.getElementById('comm-hidden-count-label');
  dom.btnCommOrganizeDone = document.getElementById('btn-comm-organize-done');
  dom.commVoiceToolbar = document.getElementById('comm-voice-toolbar');
  dom.commBottomNav = document.getElementById('comm-bottom-nav');
  dom.commScanBar = document.getElementById('comm-scan-bar');
  dom.commScanVideo = document.getElementById('comm-scan-video');
  dom.commScanStatus = document.getElementById('comm-scan-status');
  dom.commScanGestureFill = document.getElementById('comm-scan-gesture-fill');
  dom.btnCommScanRecal = document.getElementById('btn-comm-scan-recal');
  dom.commScanRecalFill = document.getElementById('comm-scan-recal-fill');
  dom.btnCommScanSelect = document.getElementById('btn-comm-scan-select');
  dom.btnCommScanToggle = document.getElementById('btn-comm-scan-toggle');
  dom.btnCommScanToggleFill = document.getElementById('comm-scan-toggle-fill');
  dom.btnCommScanToggleLabel = document.getElementById('comm-scan-toggle-label');
  dom.commGazePointer = document.getElementById('comm-gaze-pointer');
  dom.commGazePointerRing = document.getElementById('comm-gaze-pointer-ring');

  // Modal de grabación de mensaje hablado del adolescente
  dom.teenRecordModal = document.getElementById('teen-record-modal');
  dom.teenRecordTitle = document.getElementById('teen-record-title');
  dom.teenRecordStatus = document.getElementById('teen-record-status');
  dom.btnTeenSendVoice = document.getElementById('btn-teen-send-voice');
  dom.btnTeenCancelVoice = document.getElementById('btn-teen-cancel-voice');

  // Modal push visual para pregunta entrante
  dom.pushModal = document.getElementById('push-question-modal');
  dom.pushVisual = document.getElementById('push-question-visual');
  dom.pushTitle = document.getElementById('push-question-title');
  dom.btnPushSpeak = document.getElementById('btn-push-speak');
  dom.pushGazeBar = document.getElementById('push-gaze-bar');
  dom.pushGazeVideo = document.getElementById('push-gaze-video');
  dom.pushGazeStatus = document.getElementById('push-gaze-status');
  dom.btnPushGazePause = document.getElementById('btn-push-gaze-pause');
  dom.btnPushA = document.getElementById('btn-push-a');
  dom.btnPushB = document.getElementById('btn-push-b');
  dom.pushAGazeFill = document.getElementById('push-a-gaze-fill');
  dom.pushBGazeFill = document.getElementById('push-b-gaze-fill');
  dom.pushAVisual = document.getElementById('push-a-visual');
  dom.pushBVisual = document.getElementById('push-b-visual');
  dom.pushAText = document.getElementById('push-a-text');
  dom.pushBText = document.getElementById('push-b-text');
  dom.btnPushDismiss = document.getElementById('btn-push-dismiss');

  // Modal de respuesta de Familia en Modo Comunicador
  dom.teenReplyModal = document.getElementById('teen-reply-modal');
  dom.teenReplyOrigVisual = document.getElementById('teen-reply-orig-visual');
  dom.teenReplyContext = document.getElementById('teen-reply-context');
  dom.teenReplyVisual = document.getElementById('teen-reply-visual');
  dom.teenReplyTitle = document.getElementById('teen-reply-title');
  dom.btnTeenPlayReply = document.getElementById('btn-teen-play-reply');
  dom.btnTeenAckReply = document.getElementById('btn-teen-ack-reply');

  // Modal de aviso entrante en Modo Familia
  dom.famAlertModal = document.getElementById('family-alert-modal');
  dom.famAlertTime = document.getElementById('fam-alert-time');
  dom.famAlertVisual = document.getElementById('fam-alert-visual');
  dom.famAlertTitle = document.getElementById('fam-alert-title');
  dom.famAlertTranscript = document.getElementById('fam-alert-transcript');
  dom.btnFamPlayTeenAudio = document.getElementById('btn-fam-play-teen-audio');
  dom.btnFamRecord = document.getElementById('btn-fam-record');
  dom.btnFamPlayAudio = document.getElementById('btn-fam-play-audio');
  dom.btnFamSendAudio = document.getElementById('btn-fam-send-audio');
  dom.famTranscriptInput = document.getElementById('fam-transcript-input');
  dom.btnFamDictate = document.getElementById('btn-fam-dictate');
  dom.famRecordStatus = document.getElementById('fam-record-status');
  dom.btnFamJustSeen = document.getElementById('btn-fam-just-seen');
  dom.btnFamCloseModal = document.getElementById('btn-fam-close-modal');
  dom.famQuickReplyBtns = document.querySelectorAll('[data-quick-reply]');
  dom.phraseBar = document.getElementById('phrase-bar');
  dom.phraseTokens = document.getElementById('phrase-tokens');
  dom.btnPlayPhrase = document.getElementById('btn-play-phrase');
  dom.btnBackspacePhrase = document.getElementById('btn-backspace-phrase');
  dom.btnClearPhrase = document.getElementById('btn-clear-phrase');
  dom.btnCommSearchToggle = document.getElementById('btn-comm-search-toggle');
  dom.commCardSearchBar = document.getElementById('comm-card-search-bar');
  dom.commCardSearchInput = document.getElementById('comm-card-search-input');
  dom.btnCommSearchClear = document.getElementById('btn-comm-search-clear');
  dom.landingProfileBtns = document.querySelectorAll('[data-profile-choice]');
  dom.roleGate = document.getElementById('role-gate');
  dom.btnLandingTheme = document.getElementById('btn-landing-theme');
  dom.landingThemeIcon = document.getElementById('landing-theme-icon');
  dom.landingThemeLabel = document.getElementById('landing-theme-label');
  dom.landingProfileStatus = document.getElementById('landing-profile-status');
  dom.landingTeaserEyebrow = document.getElementById('landing-teaser-eyebrow');
  dom.landingTeaserTitle = document.getElementById('landing-teaser-title');
  dom.landingTeaserDesc = document.getElementById('landing-teaser-desc');
  dom.landingTeaserTags = document.getElementById('landing-teaser-tags');
  dom.landingTeaserImg = document.getElementById('landing-teaser-img');
  dom.landingTeaserCaption = document.getElementById('landing-teaser-caption');
  dom.landingPillarPrivacyDesc = document.getElementById('landing-pillar-privacy-desc');
  dom.categoryFilters = document.getElementById('category-filters');
  dom.cardsGrid = document.getElementById('cards-grid');

  // Explorar / Plantillas (ahora en Modo Familia)
  dom.templatesGrid = document.getElementById('templates-grid');

  // Familia / Equipo
  dom.btnSwitchToComm = document.getElementById('btn-switch-to-comm');
  dom.btnFamilyTheme = document.getElementById('btn-family-theme');
  dom.familyThemeIcon = document.getElementById('family-theme-icon');
  dom.familyThemeLabel = document.getElementById('family-theme-label');
  dom.displayPairingCode = document.getElementById('display-pairing-code');
  dom.syncStatusPill = document.getElementById('sync-status-pill');
  dom.btnEnableNotifications = document.getElementById('btn-enable-notifications');
  dom.liveBadge = document.getElementById('live-badge');
  dom.btnCopyCode = document.getElementById('btn-copy-code');
  dom.btnNewCode = document.getElementById('btn-new-code');
  dom.famTabBtns = document.querySelectorAll('[data-fam-tab]');
  dom.famViews = {
    live: document.getElementById('fam-view-live'),
    cards: document.getElementById('fam-view-cards'),
    questions: document.getElementById('fam-view-questions'),
    history: document.getElementById('fam-view-history'),
    settings: document.getElementById('fam-view-settings')
  };
  dom.liveQuestionForm = document.getElementById('live-question-form');
  dom.btnModeYesNo = document.getElementById('btn-mode-yesno');
  dom.btnModeChoice = document.getElementById('btn-mode-choice');
  dom.liveYesNoFields = document.getElementById('live-yesno-fields');
  dom.liveChoiceFields = document.getElementById('live-choice-fields');
  dom.liveDailyChips = document.getElementById('live-daily-chips');
  dom.liveQuestionInput = document.getElementById('live-question-input');
  dom.liveChoiceA = document.getElementById('live-choice-a');
  dom.liveChoiceB = document.getElementById('live-choice-b');
  dom.liveSelectA = document.getElementById('live-select-a');
  dom.liveQuestionLabel = document.getElementById('live-question-label');
  dom.liveCombo = document.getElementById('live-combo');
  dom.liveComboList = document.getElementById('live-combo-list');
  dom.liveComboToggle = document.getElementById('live-combo-toggle');
  dom.btnLiveSaveQuestion = document.getElementById('btn-live-save-question');
  dom.liveSaveStatus = document.getElementById('live-save-status');
  dom.btnResumeFamily = document.getElementById('btn-resume-family');
  dom.landingResumeCode = document.getElementById('landing-resume-code');
  dom.btnQqKindYesNo = document.getElementById('btn-qq-kind-yesno');
  dom.btnQqKindChoice = document.getElementById('btn-qq-kind-choice');
  dom.qqOptionsGrid = document.getElementById('qq-options-grid');
  dom.qqTitleLabel = document.getElementById('qq-title-label');
  dom.qqFilterBar = document.getElementById('qq-filter-bar');
  dom.btnClearEvents = document.getElementById('btn-clear-events');
  dom.liveEventsList = document.getElementById('live-events-list');

  // Formulario Tarjetas + MediaRecorder
  dom.cardForm = document.getElementById('card-form');
  dom.cardEditorModal = document.getElementById('card-editor-modal');
  dom.btnCloseCardEditor = document.getElementById('btn-close-card-editor');
  dom.btnNewCard = document.getElementById('btn-new-card');
  dom.btnFamilyShowHidden = document.getElementById('btn-family-show-hidden');
  dom.familyHiddenCountLabel = document.getElementById('family-hidden-count-label');
  dom.familyCardsGrid = document.getElementById('family-cards-grid');
  dom.familyBoardSurface = document.getElementById('family-board-surface');
  dom.familyBoardCats = document.getElementById('family-board-cats');
  dom.familyBoardSummary = document.getElementById('family-board-summary');
  dom.familyBoardHelp = document.getElementById('family-board-help');
  dom.formTitle = document.getElementById('form-title');
  dom.cardId = document.getElementById('card-id');
  dom.cardText = document.getElementById('card-text');
  dom.cardCategory = document.getElementById('card-category');
  dom.cardPhoto = document.getElementById('card-photo');
  dom.btnClearPhoto = document.getElementById('btn-clear-photo');
  dom.photoPreviewWrap = document.getElementById('photo-preview-wrap');
  dom.photoPreview = document.getElementById('photo-preview');
  dom.arasaacSearchInput = document.getElementById('arasaac-search-input');
  dom.btnArasaacSearch = document.getElementById('btn-arasaac-search');
  dom.arasaacStatus = document.getElementById('arasaac-status');
  dom.arasaacResults = document.getElementById('arasaac-results');
  dom.btnRecordVoice = document.getElementById('btn-record-voice');
  dom.btnPlayRecorded = document.getElementById('btn-play-recorded');
  dom.btnClearRecorded = document.getElementById('btn-clear-recorded');
  dom.recordStatus = document.getElementById('record-status');
  dom.iconPicker = document.getElementById('icon-picker');
  dom.iconPreviewGlyph = document.getElementById('icon-preview-glyph');
  dom.iconPreviewTitle = document.getElementById('icon-preview-title');
  dom.iconPreviewDesc = document.getElementById('icon-preview-desc');
  dom.btnTestVoice = document.getElementById('btn-test-voice');
  dom.btnCancelEdit = document.getElementById('btn-cancel-edit');
  dom.manageCardsSearch = document.getElementById('manage-cards-search');
  dom.btnShowAllCards = document.getElementById('btn-show-all-cards');
  dom.btnHideAllCards = document.getElementById('btn-hide-all-cards');
  dom.manageCatOrderBar = document.getElementById('manage-cat-order-bar');
  dom.appConfirmModal = document.getElementById('app-confirm-modal');
  dom.appConfirmTitle = document.getElementById('app-confirm-title');
  dom.appConfirmMessage = document.getElementById('app-confirm-message');
  dom.btnAppConfirmCancel = document.getElementById('btn-app-confirm-cancel');
  dom.btnAppConfirmOk = document.getElementById('btn-app-confirm-ok');

  // Preguntas del día
  dom.questionForm = document.getElementById('question-form');
  dom.qqFormHeading = document.getElementById('qq-form-heading');
  dom.btnQqCancelEdit = document.getElementById('btn-qq-cancel-edit');
  dom.qqId = document.getElementById('qq-id');
  dom.qqTitle = document.getElementById('qq-title');
  dom.qqIcon = document.getElementById('qq-icon');
  dom.qqIconPicker = document.getElementById('qq-icon-picker');
  dom.qqSelectA = document.getElementById('qq-select-a');
  dom.qqOptA = document.getElementById('qq-opt-a');
  dom.qqIconA = document.getElementById('qq-icon-a');
  dom.qqIconAPicker = document.getElementById('qq-icon-a-picker');
  dom.qqSelectB = document.getElementById('qq-select-b');
  dom.qqOptB = document.getElementById('qq-opt-b');
  dom.qqIconB = document.getElementById('qq-icon-b');
  dom.qqIconBPicker = document.getElementById('qq-icon-b-picker');
  dom.qqFormStatus = document.getElementById('qq-form-status');
  dom.btnQqSubmit = document.getElementById('btn-qq-submit');
  dom.manageQuestionsList = document.getElementById('manage-questions-list');
  dom.famQqPreviewModal = document.getElementById('fam-qq-preview-modal');
  dom.btnQqPreviewSpeak = document.getElementById('btn-qq-preview-speak');
  dom.qqPreviewVisual = document.getElementById('qq-preview-visual');
  dom.qqPreviewTitle = document.getElementById('qq-preview-title');
  dom.qqPreviewCardA = document.getElementById('qq-preview-card-a');
  dom.qqPreviewAVisual = document.getElementById('qq-preview-a-visual');
  dom.qqPreviewAText = document.getElementById('qq-preview-a-text');
  dom.qqPreviewCardB = document.getElementById('qq-preview-card-b');
  dom.qqPreviewBVisual = document.getElementById('qq-preview-b-visual');
  dom.qqPreviewBText = document.getElementById('qq-preview-b-text');
  dom.btnQqPreviewClose = document.getElementById('btn-qq-preview-close');
  dom.btnQqPreviewSend = document.getElementById('btn-qq-preview-send');

  // Historial y Ajustes
  dom.usageLogsList = document.getElementById('usage-logs-list');
  dom.btnClearLogs = document.getElementById('btn-clear-logs');
  dom.settingVoice = document.getElementById('setting-voice');
  dom.btnTestSettingVoice = document.getElementById('btn-test-setting-voice');
  dom.settingRate = document.getElementById('setting-rate');
  dom.rateValue = document.getElementById('rate-value');
  dom.settingPhraseBar = document.getElementById('setting-phrase-bar');
  dom.settingQuickBar = document.getElementById('setting-quick-bar');
  dom.settingCategoryBar = document.getElementById('setting-category-bar');
  dom.settingCommBottomNav = document.getElementById('setting-comm-bottom-nav');
  dom.settingCommTheme = document.getElementById('setting-comm-theme');
  dom.settingTeenVoiceMsg = document.getElementById('setting-teen-voice-msg');
  dom.settingTeenVoiceMode = document.getElementById('setting-teen-voice-mode');
  dom.teenReadyBadge = document.getElementById('teen-ready-badge');
  dom.teenVoiceOrb = document.getElementById('teen-voice-orb');
  dom.teenVoiceBars = document.querySelectorAll('#teen-voice-orb .voice-orb__bar');
  dom.teenRecordTimer = document.getElementById('teen-record-timer');
  dom.teenLiveTranscript = document.getElementById('teen-live-transcript');
  dom.settingMusicCategory = document.getElementById('setting-music-category');
  dom.musicStreamPicker = document.getElementById('music-stream-picker');
  dom.settingMusicGenre = document.getElementById('setting-music-genre');
  dom.settingMusicStation = document.getElementById('setting-music-station');
  dom.musicStreamActive = document.getElementById('music-stream-active');
  dom.btnTestMusic = document.getElementById('btn-test-music');
  dom.musicPreviewStatus = document.getElementById('music-preview-status');
  dom.settingMusicVolume = document.getElementById('setting-music-volume');
  dom.musicVolumeValue = document.getElementById('music-volume-value');
  dom.joinCodeInput = document.getElementById('join-code-input');
  dom.btnJoinCode = document.getElementById('btn-join-code');

  // Funciones para personas mayores (Radio, Clima, Día y Hora)
  dom.commInfoModal = document.getElementById('comm-info-modal');
  dom.commInfoEyebrow = document.getElementById('comm-info-eyebrow');
  dom.commInfoIcon = document.getElementById('comm-info-icon');
  dom.commInfoHeadline = document.getElementById('comm-info-headline');
  dom.commInfoDetails = document.getElementById('comm-info-details');
  dom.btnCommInfoRepeat = document.getElementById('btn-comm-info-repeat');
  dom.btnCommInfoClose = document.getElementById('btn-comm-info-close');

  dom.settingEnableRadio = document.getElementById('setting-enable-radio');
  dom.radioBandBtns = document.querySelectorAll('[data-radio-band]');
  dom.radioSearchInput = document.getElementById('radio-search-input');
  dom.btnSearchRadio = document.getElementById('btn-search-radio');
  dom.radioResultsRow = document.getElementById('radio-results-row');
  dom.radioResultsSelect = document.getElementById('radio-results-select');
  dom.btnSaveRadio = document.getElementById('btn-save-radio');
  dom.radioActiveLabel = document.getElementById('radio-active-label');
  dom.btnTestRadio = document.getElementById('btn-test-radio');
  dom.radioSearchStatus = document.getElementById('radio-search-status');

  dom.settingEnableWeather = document.getElementById('setting-enable-weather');
  dom.settingWeatherGeolocation = document.getElementById('setting-weather-geolocation');
  dom.weatherCityInput = document.getElementById('weather-city-input');
  dom.btnSearchCity = document.getElementById('btn-search-city');
  dom.weatherResultsRow = document.getElementById('weather-results-row');
  dom.weatherCityResults = document.getElementById('weather-city-results');
  dom.btnSaveCity = document.getElementById('btn-save-city');
  dom.weatherActiveLabel = document.getElementById('weather-active-label');
  dom.btnTestWeather = document.getElementById('btn-test-weather');
  dom.weatherSearchStatus = document.getElementById('weather-search-status');

  dom.settingEnableDateTime = document.getElementById('setting-enable-datetime');

  dom.settingEnableContactCall = document.getElementById('setting-enable-contact-call');
  dom.contactCallName = document.getElementById('contact-call-name');
  dom.contactCallPhone = document.getElementById('contact-call-phone');
  dom.contactCallMode = document.getElementById('contact-call-mode');
  dom.btnSaveContactCall = document.getElementById('btn-save-contact-call');
  dom.contactCallStatus = document.getElementById('contact-call-status');

  dom.settingEnableHealthCall = document.getElementById('setting-enable-health-call');
  dom.healthCallName = document.getElementById('health-call-name');
  dom.healthCallPhone = document.getElementById('health-call-phone');
  dom.healthSuggestionsRow = document.getElementById('health-suggestions-row');
  dom.healthSuggestionsSelect = document.getElementById('health-suggestions-select');
  dom.btnApplyHealthSuggestion = document.getElementById('btn-apply-health-suggestion');
  dom.btnSaveHealthCall = document.getElementById('btn-save-health-call');
  dom.healthCallStatus = document.getElementById('health-call-status');

  dom.settingEnableNewsTv = document.getElementById('setting-enable-news-tv');
  dom.settingNewsTvChannel = document.getElementById('setting-news-tv-channel');
  dom.btnTestNewsTv = document.getElementById('btn-test-news-tv');
  dom.newsTvStatus = document.getElementById('news-tv-status');
  dom.commNewsTvModal = document.getElementById('comm-news-tv-modal');
  dom.newsTvTitle = document.getElementById('news-tv-title');
  dom.newsTvIframe = document.getElementById('news-tv-iframe');
  dom.newsTvChannelsBar = document.getElementById('news-tv-channels-bar');
  dom.btnNewsTvFullscreen = document.getElementById('btn-news-tv-fullscreen');
  dom.btnCloseNewsTv = document.getElementById('btn-close-news-tv');

  dom.settingEnableNewsAudio = document.getElementById('setting-enable-news-audio');
  dom.settingNewsAudioCount = document.getElementById('setting-news-audio-count');
  dom.btnTestNewsAudio = document.getElementById('btn-test-news-audio');
  dom.newsAudioStatus = document.getElementById('news-audio-status');
  dom.commNewsAudioModal = document.getElementById('comm-news-audio-modal');
  dom.newsAudioTitle = document.getElementById('news-audio-title');
  dom.newsAudioProgress = document.getElementById('news-audio-progress');
  dom.newsAudioSpeakingPill = document.getElementById('news-audio-speaking-pill');
  dom.newsAudioHeadline = document.getElementById('news-audio-headline');
  dom.newsAudioSource = document.getElementById('news-audio-source');
  dom.btnNewsAudioPrev = document.getElementById('btn-news-audio-prev');
  dom.btnNewsAudioReplay = document.getElementById('btn-news-audio-replay');
  dom.btnNewsAudioNext = document.getElementById('btn-news-audio-next');
  dom.btnNewsAudioStop = document.getElementById('btn-news-audio-stop');
  dom.btnNewsAudioRefresh = document.getElementById('btn-news-audio-refresh');
  dom.btnCloseNewsAudio = document.getElementById('btn-close-news-audio');

  dom.settingsSubtabs = document.querySelectorAll('[data-settings-tab]');
  dom.settingsSubpanels = {
    voice: document.getElementById('settings-panel-voice'),
    assist: document.getElementById('settings-panel-assist'),
    safety: document.getElementById('settings-panel-safety')
  };
  dom.settingsActiveProfileLabel = document.getElementById('settings-active-profile-label');
  dom.btnRestoreProfileDefaults = document.getElementById('btn-restore-profile-defaults');

  dom.settingEnableVoiceAssistant = document.getElementById('setting-enable-voice-assistant');
  dom.settingVoiceAssistantMode = document.getElementById('setting-voice-assistant-mode');
  dom.voiceAssistantAiLimitRow = document.getElementById('voice-assistant-ai-limit-row');
  dom.settingVoiceAssistantLimit = document.getElementById('setting-voice-assistant-limit');
  dom.voiceAssistantAiUsage = document.getElementById('voice-assistant-ai-usage');
  dom.settingVoiceWakeWord = document.getElementById('setting-voice-wake-word');
  dom.voiceWakeNameRow = document.getElementById('voice-wake-name-row');
  dom.settingVoiceWakeName = document.getElementById('setting-voice-wake-name');
  dom.commWakePill = document.getElementById('comm-wake-pill');
  dom.vaContactName = document.getElementById('va-contact-name');
  dom.vaContactPhone = document.getElementById('va-contact-phone');
  dom.vaContactAliases = document.getElementById('va-contact-aliases');
  dom.vaContactMode = document.getElementById('va-contact-mode');
  dom.btnAddVaContact = document.getElementById('btn-add-va-contact');
  dom.vaContactsList = document.getElementById('va-contacts-list');
  dom.voiceAssistantStatus = document.getElementById('voice-assistant-status');
  dom.btnTestVoiceAssistant = document.getElementById('btn-test-voice-assistant');

  dom.commVoiceAssistantModal = document.getElementById('comm-voice-assistant-modal');
  dom.btnCloseVoiceAssistant = document.getElementById('btn-close-voice-assistant');
  dom.vaModeBadge = document.getElementById('va-mode-badge');
  dom.btnVaTalk = document.getElementById('btn-va-talk');
  dom.vaTalkIcon = document.getElementById('va-talk-icon');
  dom.vaTalkLabel = document.getElementById('va-talk-label');
  dom.vaTalkHint = document.getElementById('va-talk-hint');
  dom.vaHeardBox = document.getElementById('va-heard-box');
  dom.vaHeardText = document.getElementById('va-heard-text');
  dom.vaCallConfirm = document.getElementById('va-call-confirm');
  dom.vaCallAvatar = document.getElementById('va-call-avatar');
  dom.vaCallName = document.getElementById('va-call-name');
  dom.vaCallPhone = document.getElementById('va-call-phone');
  dom.btnVaConfirmCall = document.getElementById('btn-va-confirm-call');
  dom.btnVaCancelCall = document.getElementById('btn-va-cancel-call');
  dom.vaResponseText = document.getElementById('va-response-text');
  dom.btnVaRepeat = document.getElementById('btn-va-repeat');
  dom.vaTextForm = document.getElementById('va-text-form');
  dom.vaTextInput = document.getElementById('va-text-input');

  dom.settingExitPin = document.getElementById('setting-exit-pin');
  dom.btnSaveExitPin = document.getElementById('btn-save-exit-pin');
  dom.btnClearExitPin = document.getElementById('btn-clear-exit-pin');
  dom.exitPinStatus = document.getElementById('exit-pin-status');
  dom.settingTapCooldown = document.getElementById('setting-tap-cooldown');
  dom.settingEnableGazeAnswer = document.getElementById('setting-enable-gaze-answer');
  dom.settingGazeDwell = document.getElementById('setting-gaze-dwell');
  dom.gazeAnswerStatus = document.getElementById('gaze-answer-status');
  dom.btnTestGaze = document.getElementById('btn-test-gaze');
  dom.settingEnableAutoScan = document.getElementById('setting-enable-auto-scan');
  dom.settingHandsFreeMode = document.getElementById('setting-hands-free-mode');
  dom.settingPointerDwell = document.getElementById('setting-pointer-dwell');
  dom.pointerDwellRow = document.getElementById('pointer-dwell-row');
  dom.scanModeRows = document.getElementById('scan-mode-rows');
  dom.settingScanGesture = document.getElementById('setting-scan-gesture');
  dom.settingScanHold = document.getElementById('setting-scan-hold');
  dom.settingScanInterval = document.getElementById('setting-scan-interval');
  dom.settingScanAfterSelect = document.getElementById('setting-scan-after-select');
  dom.btnTestAutoScan = document.getElementById('btn-test-auto-scan');
  dom.commPinModal = document.getElementById('comm-pin-modal');
  dom.commPinInput = document.getElementById('comm-pin-input');
  dom.commPinError = document.getElementById('comm-pin-error');
  dom.btnCommPinCancel = document.getElementById('btn-comm-pin-cancel');
  dom.btnCommPinConfirm = document.getElementById('btn-comm-pin-confirm');

  // Primero -> Después + Temporizador visual
  dom.commFirstThenBanner = document.getElementById('comm-first-then-banner');
  dom.ftFirstText = document.getElementById('ft-first-text');
  dom.ftThenText = document.getElementById('ft-then-text');
  dom.ftTimerWrap = document.getElementById('ft-timer-wrap');
  dom.ftTimerLabel = document.getElementById('ft-timer-label');
  dom.ftTimerClock = document.getElementById('ft-timer-clock');
  dom.ftTimerBar = document.getElementById('ft-timer-bar');
  dom.btnFtSpeak = document.getElementById('btn-ft-speak');
  dom.btnFtDone = document.getElementById('btn-ft-done');
  dom.ftInputFirst = document.getElementById('ft-input-first');
  dom.ftInputThen = document.getElementById('ft-input-then');
  dom.ftInputMinutes = document.getElementById('ft-input-minutes');
  dom.btnStartFirstThen = document.getElementById('btn-start-first-then');
  dom.btnStopFirstThen = document.getElementById('btn-stop-first-then');
  dom.ftFamilyStatus = document.getElementById('ft-family-status');
  dom.ftPresetBtns = document.querySelectorAll('[data-ft-first]');

  // Controles adicionales del rediseño Stitch
  dom.btnShareWhatsapp = document.getElementById('btn-share-whatsapp');
  dom.speedPresetBtns = document.querySelectorAll('[data-speed-preset]');
  dom.settingLargeText = document.getElementById('setting-large-text');
  dom.autosaveBanner = document.getElementById('stitch-autosave-banner');
  dom.btnDismissAutosave = document.getElementById('btn-dismiss-autosave');
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function ttsOptions() {
  return {
    rate: state.settings.speechRate,
    voiceURI: state.settings.voiceURI
  };
}

/* ==========================================================================
   FLUJO DE ROLES (Comunicador vs Familia / Equipo)
   ========================================================================== */
function bindRoleGate() {
  // Auto-formato 482-915 al escribir el código de 6 dígitos
  dom.gatePairingInput?.addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
    e.target.value = digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
  });

  // Accesos rápidos del header y enlaces secundarios de la landing
  document.querySelectorAll('[data-landing-go]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (el.dataset.landingGo === 'communicator') {
        dom.btnChooseCommunicator.click();
      } else {
        dom.btnChooseFamily.click();
      }
    });
  });

  // Botón ☀️/🌙 de portada y familia: comparte el tema en toda la aplicación
  const handleThemeToggle = async () => {
    const current =
      document.body.dataset.commTheme === 'light' || dom.roleGate?.dataset.theme === 'light'
        ? 'light'
        : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    state.settings = saveSettings({ communicatorTheme: next });
    applySettingsToUI();
    await saveBoardPreference({ communicatorTheme: next });
  };
  dom.btnLandingTheme?.addEventListener('click', handleThemeToggle);
  dom.btnFamilyTheme?.addEventListener('click', handleThemeToggle);

  dom.btnChooseCommunicator.addEventListener('click', () => {
    state.settings = saveSettings({ role: 'communicator', lastRole: 'communicator' });
    applyRoleScreen('communicator');
  });

  dom.btnChooseFamily.addEventListener('click', () => {
    const code = dom.gatePairingInput.value.replace(/\D/g, '');
    const updates = { role: 'family', lastRole: 'family' };
    if (code.length === 6) {
      updates.pairingCode = code;
    }
    state.settings = saveSettings(updates);
    startBoardSubscription();
    applySettingsToUI();
    applyRoleScreen('family');
  });

  // Acceso directo "Continuar en Modo Familia" (usa el código ya vinculado en este dispositivo)
  dom.btnResumeFamily?.addEventListener('click', () => {
    state.settings = saveSettings({ role: 'family', lastRole: 'family' });
    startBoardSubscription();
    applySettingsToUI();
    applyRoleScreen('family');
  });

  const performExitToRoleGate = () => {
    stopAllAudio();
    state.settings = saveSettings({ role: null });
    applyRoleScreen(null);
  };

  const openCommPinModal = () => {
    if (!dom.commPinModal) {
      performExitToRoleGate();
      return;
    }
    if (dom.commPinInput) dom.commPinInput.value = '';
    if (dom.commPinError) dom.commPinError.textContent = '';
    dom.commPinModal.hidden = false;
    setTimeout(() => dom.commPinInput?.focus(), 60);
  };

  let pendingPinCallback = null;

  const closeCommPinModal = () => {
    pendingPinCallback = null;
    if (dom.commPinModal) dom.commPinModal.hidden = true;
    if (dom.commPinInput) dom.commPinInput.value = '';
    if (dom.commPinError) dom.commPinError.textContent = '';
  };

  window.__requestFamilyPin = (onSuccess) => {
    const pin = String(state.settings.exitPin || '').replace(/\D/g, '');
    if (pin.length === 4) {
      pendingPinCallback = onSuccess;
      openCommPinModal();
    } else if (typeof onSuccess === 'function') {
      onSuccess();
    }
  };

  const confirmCommPin = () => {
    const entered = (dom.commPinInput?.value || '').replace(/\D/g, '');
    const expected = String(state.settings.exitPin || '').replace(/\D/g, '');
    if (entered === expected) {
      const cb = pendingPinCallback;
      closeCommPinModal();
      if (typeof cb === 'function') {
        cb();
      } else {
        performExitToRoleGate();
      }
    } else if (dom.commPinError) {
      dom.commPinError.textContent = 'PIN incorrecto. Probá de nuevo.';
      if (dom.commPinInput) {
        dom.commPinInput.value = '';
        dom.commPinInput.focus();
      }
    }
  };

  dom.btnCommPinCancel?.addEventListener('click', closeCommPinModal);
  dom.btnCommPinConfirm?.addEventListener('click', confirmCommPin);
  dom.commPinInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmCommPin();
    } else if (e.key === 'Escape') {
      closeCommPinModal();
    }
  });
  dom.commPinModal?.addEventListener('click', (e) => {
    if (e.target === dom.commPinModal) closeCommPinModal();
  });

  // Salida discreta del Modo Comunicador mediante toque largo de 2 segundos (+ PIN opcional)
  let exitTimer = null;
  let exitStart = 0;
  const HOLD_MS = 2000;

  const startHold = () => {
    if (exitTimer) return;
    exitStart = performance.now();
    exitTimer = setInterval(() => {
      const pct = Math.min(100, ((performance.now() - exitStart) / HOLD_MS) * 100);
      dom.exitHoldRing.style.height = `${pct}%`;
      if (pct >= 100) {
        cancelHold();
        const pin = String(state.settings.exitPin || '').replace(/\D/g, '');
        if (pin.length === 4) {
          openCommPinModal();
        } else {
          performExitToRoleGate();
        }
      }
    }, 40);
  };

  const cancelHold = () => {
    if (exitTimer) {
      clearInterval(exitTimer);
      exitTimer = null;
    }
    dom.exitHoldRing.style.height = '0%';
  };

  dom.btnExitComm.addEventListener('pointerdown', startHold);
  dom.btnExitComm.addEventListener('pointerup', cancelHold);
  dom.btnExitComm.addEventListener('pointerleave', cancelHold);
  dom.btnExitComm.addEventListener('pointercancel', cancelHold);
}

async function applyRoleScreen(role) {
  stopAllAudio();
  stopMusicPreview();
  stopRadioPreview();
  if (role !== 'communicator' && state.radio.audio) {
    state.radio.audio.pause();
    state.radio.isPlaying = false;
  }
  dom.roleGate.hidden = role !== null;
  dom.commShell.hidden = role !== 'communicator';
  dom.familyShell.hidden = role !== 'family';
  state.activeRole = role;

  if (role === 'family') {
    applySettingsLayoutForProfile(state.settings.userProfile);
    state.usageLogs = await getTodayUsageLogs();
    state.liveEvents = await getLiveEvents();
    renderUsageLogs();
    renderLiveEvents();
    registerPushToken('family').then((tok) => {
      if (tok) state.pushTokenRegistered = true;
    });
  } else if (role === 'communicator') {
    registerPushToken('communicator');
  }
  syncAutoScanState();
  window.__syncWakeWordListener?.();
}

/* ==========================================================================
   SINCRONIZACIÓN EN TIEMPO REAL Y NOTIFICACIONES
   ========================================================================== */
const seededCloudBoards = new Set();

function startBoardSubscription() {
  if (state.unsubscribeBoard) {
    state.unsubscribeBoard();
    state.unsubscribeBoard = null;
  }

  const activeCode = state.settings.pairingCode;

  state.unsubscribeBoard = subscribeToBoard(activeCode, {
    onCards: async (cards) => {
      // Si el tablero en la nube está vacío o incompleto (<=1 tarjeta), subir las 12 base sin cortar el bucle
      if (cards.length <= 1 && !seededCloudBoards.has(activeCode)) {
        seededCloudBoards.add(activeCode);
        await importTemplatePack('pack-adolescente');
        await importTemplatePack('pack-emociones');
        const fullLocal = await getCards();
        await Promise.all(fullLocal.map((c) => saveCard(c)));
        state.cards = fullLocal;
        renderCardsGrid();
        populateAskCardSelectors();
        renderManageCardsList();
        return;
      }
      // Deduplicar automáticamente si dos dispositivos subieron tarjetas repetidas con distinto ID
      const seenByText = new Map();
      const duplicateIds = [];
      const uniqueCards = [];

      for (const c of cards) {
        const key = (c.text || '').trim().toLowerCase();
        if (!key) continue;
        if (!seenByText.has(key)) {
          seenByText.set(key, c);
          uniqueCards.push(c);
        } else {
          const prev = seenByText.get(key);
          // Conservar la que tenga foto/audio si la primera no tenía
          if ((!prev.imageData && c.imageData) || (!prev.audioData && c.audioData)) {
            duplicateIds.push(prev.id);
            const idx = uniqueCards.indexOf(prev);
            if (idx !== -1) uniqueCards[idx] = c;
            seenByText.set(key, c);
          } else {
            duplicateIds.push(c.id);
          }
        }
      }

      if (duplicateIds.length > 0) {
        Promise.all(duplicateIds.map((id) => removeCard(id))).catch(() => {});
      }

      state.cards = uniqueCards;
      renderCardsGrid();
      populateAskCardSelectors();
      renderManageCardsList();
    },
    onQuestions: async (questions) => {
      if (questions.length <= 1 && !seededCloudBoards.has(`q-${activeCode}`)) {
        seededCloudBoards.add(`q-${activeCode}`);
        const toUpload = [...state.quickQuestions];
        await Promise.all(toUpload.map((q) => saveQuickQuestion(q)));
        return;
      }
      state.quickQuestions = questions;
      renderAskDailyChips();
      renderManageQuestionsList();
    },
    onLiveEvents: (events) => {
      handleIncomingLiveEvents(events);
    },
    onBoardSettings: (remoteSettings) => {
      const updates = {};
      if (typeof remoteSettings.allowTeenVoiceMessage === 'boolean') {
        updates.allowTeenVoiceMessage = remoteSettings.allowTeenVoiceMessage;
      }
      if (typeof remoteSettings.teenVoiceMode === 'string') {
        updates.teenVoiceMode = remoteSettings.teenVoiceMode;
      }
      if (typeof remoteSettings.musicCategory === 'string') {
        updates.musicCategory = remoteSettings.musicCategory;
      }
      if (typeof remoteSettings.musicStreamGenre === 'string') {
        updates.musicStreamGenre = remoteSettings.musicStreamGenre;
      }
      if (typeof remoteSettings.musicStreamName === 'string') {
        updates.musicStreamName = remoteSettings.musicStreamName;
      }
      if (typeof remoteSettings.musicStreamUrl === 'string') {
        updates.musicStreamUrl = remoteSettings.musicStreamUrl;
      }
      if (typeof remoteSettings.musicVolume === 'number' && !Number.isNaN(remoteSettings.musicVolume)) {
        updates.musicVolume = Math.min(1, Math.max(0.1, remoteSettings.musicVolume));
      }
      if (typeof remoteSettings.enableRadioCard === 'boolean') {
        updates.enableRadioCard = remoteSettings.enableRadioCard;
      }
      if (typeof remoteSettings.radioName === 'string') {
        updates.radioName = remoteSettings.radioName;
      }
      if (typeof remoteSettings.radioUrl === 'string') {
        updates.radioUrl = remoteSettings.radioUrl;
      }
      if (typeof remoteSettings.enableWeatherCard === 'boolean') {
        updates.enableWeatherCard = remoteSettings.enableWeatherCard;
      }
      if (typeof remoteSettings.weatherUseGeolocation === 'boolean') {
        updates.weatherUseGeolocation = remoteSettings.weatherUseGeolocation;
      }
      if (typeof remoteSettings.weatherCity === 'string') {
        updates.weatherCity = remoteSettings.weatherCity;
      }
      if (typeof remoteSettings.weatherLat === 'number') {
        updates.weatherLat = remoteSettings.weatherLat;
      }
      if (typeof remoteSettings.weatherLon === 'number') {
        updates.weatherLon = remoteSettings.weatherLon;
      }
      if (typeof remoteSettings.enableDateTimeCard === 'boolean') {
        updates.enableDateTimeCard = remoteSettings.enableDateTimeCard;
      }
      if (typeof remoteSettings.enableContactCall === 'boolean') {
        updates.enableContactCall = remoteSettings.enableContactCall;
      }
      if (typeof remoteSettings.contactCallName === 'string') {
        updates.contactCallName = remoteSettings.contactCallName;
      }
      if (typeof remoteSettings.contactCallPhone === 'string') {
        updates.contactCallPhone = remoteSettings.contactCallPhone;
      }
      if (typeof remoteSettings.contactCallMode === 'string') {
        updates.contactCallMode = remoteSettings.contactCallMode;
      }
      if (typeof remoteSettings.enableHealthCall === 'boolean') {
        updates.enableHealthCall = remoteSettings.enableHealthCall;
      }
      if (typeof remoteSettings.healthCallName === 'string') {
        updates.healthCallName = remoteSettings.healthCallName;
      }
      if (typeof remoteSettings.healthCallPhone === 'string') {
        updates.healthCallPhone = remoteSettings.healthCallPhone;
      }
      if (typeof remoteSettings.enableNewsTvCard === 'boolean') {
        updates.enableNewsTvCard = remoteSettings.enableNewsTvCard;
      }
      if (typeof remoteSettings.newsTvChannelId === 'string') {
        updates.newsTvChannelId = remoteSettings.newsTvChannelId;
      }
      if (typeof remoteSettings.enableNewsAudioCard === 'boolean') {
        updates.enableNewsAudioCard = remoteSettings.enableNewsAudioCard;
      }
      if (typeof remoteSettings.newsAudioTopic === 'string') {
        updates.newsAudioTopic = remoteSettings.newsAudioTopic;
      }
      if (typeof remoteSettings.newsAudioCount === 'number' && !Number.isNaN(remoteSettings.newsAudioCount)) {
        updates.newsAudioCount = Math.max(3, Math.min(8, remoteSettings.newsAudioCount));
      }
      if (typeof remoteSettings.enableVoiceAssistant === 'boolean') {
        updates.enableVoiceAssistant = remoteSettings.enableVoiceAssistant;
      }
      if (typeof remoteSettings.voiceWakeWordEnabled === 'boolean') {
        updates.voiceWakeWordEnabled = remoteSettings.voiceWakeWordEnabled;
      }
      if (typeof remoteSettings.voiceWakeWordName === 'string' && remoteSettings.voiceWakeWordName.trim()) {
        updates.voiceWakeWordName = remoteSettings.voiceWakeWordName.trim().slice(0, 20);
      }
      if (remoteSettings.voiceAssistantMode === 'local' || remoteSettings.voiceAssistantMode === 'ai') {
        updates.voiceAssistantMode = remoteSettings.voiceAssistantMode;
      }
      if (typeof remoteSettings.voiceAssistantDailyLimit === 'number' && !Number.isNaN(remoteSettings.voiceAssistantDailyLimit)) {
        updates.voiceAssistantDailyLimit = Math.max(1, Math.min(100, remoteSettings.voiceAssistantDailyLimit));
      }
      if (Array.isArray(remoteSettings.voiceContacts)) {
        updates.voiceContacts = remoteSettings.voiceContacts;
      }
      if (remoteSettings.userProfile === 'teen' || remoteSettings.userProfile === 'senior') {
        updates.userProfile = remoteSettings.userProfile;
      }
      if (typeof remoteSettings.showPhraseBar === 'boolean') {
        updates.showPhraseBar = remoteSettings.showPhraseBar;
      }
      if (typeof remoteSettings.showQuickBar === 'boolean') {
        updates.showQuickBar = remoteSettings.showQuickBar;
      }
      if (remoteSettings.communicatorTheme === 'dark' || remoteSettings.communicatorTheme === 'light') {
        updates.communicatorTheme = remoteSettings.communicatorTheme;
      }
      if (typeof remoteSettings.exitPin === 'string') {
        updates.exitPin = remoteSettings.exitPin;
      }
      if (typeof remoteSettings.tapCooldownMs === 'number' && !Number.isNaN(remoteSettings.tapCooldownMs)) {
        updates.tapCooldownMs = Math.max(0, Math.min(3000, remoteSettings.tapCooldownMs));
      }
      if (typeof remoteSettings.enableGazeAnswer === 'boolean') {
        updates.enableGazeAnswer = remoteSettings.enableGazeAnswer;
      }
      if (typeof remoteSettings.gazeDwellMs === 'number' && !Number.isNaN(remoteSettings.gazeDwellMs)) {
        updates.gazeDwellMs = Math.max(600, Math.min(3000, remoteSettings.gazeDwellMs));
      }
      if (typeof remoteSettings.enableAutoScan === 'boolean') {
        updates.enableAutoScan = remoteSettings.enableAutoScan;
      }
      if (remoteSettings.handsFreeMode === 'pointer' || remoteSettings.handsFreeMode === 'scan') {
        updates.handsFreeMode = remoteSettings.handsFreeMode;
      }
      if (typeof remoteSettings.pointerDwellMs === 'number' && !Number.isNaN(remoteSettings.pointerDwellMs)) {
        updates.pointerDwellMs = Math.max(500, Math.min(2500, remoteSettings.pointerDwellMs));
      }
      if (typeof remoteSettings.showCategoryBar === 'boolean') {
        updates.showCategoryBar = remoteSettings.showCategoryBar;
      }
      if (typeof remoteSettings.showCommBottomNav === 'boolean') {
        updates.showCommBottomNav = remoteSettings.showCommBottomNav;
      }
      if (typeof remoteSettings.scanIntervalMs === 'number' && !Number.isNaN(remoteSettings.scanIntervalMs)) {
        updates.scanIntervalMs = Math.max(1000, Math.min(8000, remoteSettings.scanIntervalMs));
      }
      if (remoteSettings.scanGesture === 'mouth' || remoteSettings.scanGesture === 'blink' || remoteSettings.scanGesture === 'brows') {
        updates.scanGesture = remoteSettings.scanGesture;
      }
      if (typeof remoteSettings.scanHoldMs === 'number' && !Number.isNaN(remoteSettings.scanHoldMs)) {
        updates.scanHoldMs = Math.max(250, Math.min(1500, remoteSettings.scanHoldMs));
      }
      if (
        remoteSettings.scanAfterSelect === 'pause' ||
        remoteSettings.scanAfterSelect === 'gesture-resume' ||
        remoteSettings.scanAfterSelect === 'continue'
      ) {
        updates.scanAfterSelect = remoteSettings.scanAfterSelect;
      }
      if (typeof remoteSettings.firstThenActive === 'boolean') {
        updates.firstThenActive = remoteSettings.firstThenActive;
      }
      if (typeof remoteSettings.firstThenFirst === 'string') {
        updates.firstThenFirst = remoteSettings.firstThenFirst;
      }
      if (typeof remoteSettings.firstThenThen === 'string') {
        updates.firstThenThen = remoteSettings.firstThenThen;
      }
      if (typeof remoteSettings.firstThenMinutes === 'number' && !Number.isNaN(remoteSettings.firstThenMinutes)) {
        updates.firstThenMinutes = Math.max(0, Math.min(60, remoteSettings.firstThenMinutes));
      }
      if (typeof remoteSettings.firstThenStartedAt === 'number' && !Number.isNaN(remoteSettings.firstThenStartedAt)) {
        updates.firstThenStartedAt = remoteSettings.firstThenStartedAt;
      }
      if (typeof remoteSettings.largeTextMode === 'boolean') {
        updates.largeTextMode = remoteSettings.largeTextMode;
      }
      if (Array.isArray(remoteSettings.categoryOrder) && remoteSettings.categoryOrder.length > 0) {
        updates.categoryOrder = remoteSettings.categoryOrder;
      }
      if (Array.isArray(remoteSettings.boardCardOrder)) {
        updates.boardCardOrder = remoteSettings.boardCardOrder;
      }
      if (Array.isArray(remoteSettings.hiddenSystemCards)) {
        updates.hiddenSystemCards = remoteSettings.hiddenSystemCards;
      }
      if (Object.keys(updates).length > 0) {
        state.settings = saveSettings(updates);
        if (updates.musicCategory === 'off' && state.music.audio) {
          state.music.audio.pause();
          state.music.isPlaying = false;
        }
        if (updates.enableRadioCard === false && state.radio.audio) {
          state.radio.audio.pause();
          state.radio.isPlaying = false;
        }
        if (typeof updates.musicVolume === 'number') {
          if (state.music.audio) state.music.audio.volume = updates.musicVolume;
          if (state.music.previewAudio) state.music.previewAudio.volume = updates.musicVolume;
          if (state.radio.audio) state.radio.audio.volume = updates.musicVolume;
          if (state.radio.previewAudio) state.radio.previewAudio.volume = updates.musicVolume;
        }
        applySettingsToUI();
        renderCategories();
        renderCardsGrid();
        renderManageCardsList();
      }
    }
  });
}

function handleIncomingLiveEvents(events) {
  state.liveEvents = events || [];
  renderLiveEvents();
  renderCommMessagesList();

  // 1. Modo Comunicador: mostrar aviso calmo si hay pregunta pendiente de Familia
  const pendingQuestion = state.liveEvents.find(
    (e) => e.type === 'parent_question' && e.status === 'pending'
  );
  if (pendingQuestion) {
    const isChoice = pendingQuestion.kind === 'choice' && pendingQuestion.optionA && pendingQuestion.optionB;
    const label = isChoice
      ? `"${pendingQuestion.optionA.text}" o "${pendingQuestion.optionB.text}"`
      : `"${pendingQuestion.questionText || pendingQuestion.optionA?.text || 'Pregunta nueva'}"`;
    dom.incomingBanner.hidden = false;
    dom.incomingQuestionText.textContent = `Pregunta de Familia: ${label} — Tocar para responder`;

    // Mostrar automáticamente el modal visual push en Modo Comunicador si aún no fue descartado
    if (
      state.settings.role === 'communicator' &&
      state.dismissedPushQuestionId !== pendingQuestion.id
    ) {
      openPushQuestionModal(pendingQuestion);
      if (navigator.vibrate) navigator.vibrate(60);
    }
  } else {
    dom.incomingBanner.hidden = true;
    if (!state.gazeDemoActive) {
      closePushQuestionModal();
    }
  }

  // 2. Modo Comunicador: mostrar modal calmo cuando Familia respondió con audio o texto
  const repliedReq = state.liveEvents.find(
    (e) => e.type === 'teen_request' && e.status === 'replied'
  );
  if (state.settings.role === 'communicator' && repliedReq) {
    openTeenReplyModal(repliedReq);
  } else {
    dom.teenReplyModal.hidden = true;
  }

  // 2b. Modo Comunicador: actualizar confirmación si Familia marcó "Visto"
  const latestReq = state.liveEvents.find((e) => e.type === 'teen_request');
  if (latestReq && (latestReq.status === 'seen' || latestReq.status === 'acknowledged') && !dom.commSentStatus.hidden) {
    dom.commSentStatus.textContent = `Familia vio: "${latestReq.label}" ✓✓`;
  }

  // 3. Modo Familia: abrir modal grande de aviso entrante + disparar notificación nativa
  const pendingTeenAlert = state.liveEvents.find(
    (e) => e.type === 'teen_request' && e.status === 'sent'
  );
  if (
    state.settings.role === 'family' &&
    pendingTeenAlert &&
    state.dismissedFamilyAlertId !== pendingTeenAlert.id &&
    dom.famAlertModal.hidden
  ) {
    openFamilyAlertModal(pendingTeenAlert);
  }

  const newestAlert = state.liveEvents.find(
    (e) =>
      (e.type === 'teen_request' && e.status === 'sent') ||
      (e.type === 'parent_question' && e.status === 'answered')
  );
  if (
    state.settings.role === 'family' &&
    newestAlert &&
    newestAlert.id !== state.lastNotifiedEventId
  ) {
    state.lastNotifiedEventId = newestAlert.id;
    const isFresh = !newestAlert.createdAt || (Date.now() - newestAlert.createdAt) < 60000;
    if (isFresh) {
      playFamilyAlertChime();
    }
    // Si FCM Push ya está registrado en este dispositivo, el Service Worker (sw.js)
    // ya muestra la notificación nativa con "Abrir y responder" — evitamos duplicarla.
    if (!state.pushTokenRegistered) {
      const body =
        newestAlert.type === 'teen_request'
          ? `Pedido: "${newestAlert.label}"`
          : `Respondió: "${newestAlert.answerText}"`;
      showBrowserNotification('Mi Espacio — Nuevo aviso', body, { tag: 'mi-espacio-push' });
    }
  }
}

function playFamilyAlertChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // Re5 -> La5 (suave y claro)
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {}
}

async function showBrowserNotification(title, body, { tag = null } = {}) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const notifTag = tag || `mi-espacio-aviso-${Date.now()}`;
  const options = {
    body,
    icon: './icons/logo-192.png',
    badge: './icons/logo-192.png',
    tag: notifTag,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [200, 100, 200],
    data: { url: './' }
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {}
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

async function dispatchTeenRequest(label, category) {
  if (!state.settings.notifyFamilyOnTap) return;
  dom.commSentStatus.textContent = `Enviando "${label}"...`;
  dom.commSentStatus.hidden = false;
  try {
    await sendTeenRequest({ label, category });
    dom.commSentStatus.textContent = `Enviado a Familia: "${label}" ✓`;
  } catch (err) {
    console.error('Error enviando aviso a Familia:', err);
    dom.commSentStatus.textContent = `Error al enviar: ${err?.message || 'sin conexión'}`;
  }
}

/* ==========================================================================
   MODO COMUNICADOR: Barra Superior, Navegación y Mi Voz
   ========================================================================== */
let lastCommunicatorTapTs = 0;

function isTapBlockedByCooldown() {
  const cooldown = Number(state.settings.tapCooldownMs) || 0;
  if (cooldown <= 0) return false;
  const now = performance.now();
  if (now - lastCommunicatorTapTs < cooldown) {
    return true;
  }
  lastCommunicatorTapTs = now;
  return false;
}

function bindQuickBar() {
  dom.quickButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (isTapBlockedByCooldown()) return;
      const phrase = btn.dataset.quickPhrase;
      dom.quickButtons.forEach((b) => b.classList.remove('is-speaking'));
      btn.classList.add('is-speaking');

      dispatchTeenRequest(phrase, 'respuesta_rapida');
      logUsageEvent({ actionType: 'quick', label: phrase, category: 'respuesta_rapida' });
      await speak(phrase, ttsOptions());
      btn.classList.remove('is-speaking');
    });
  });
}

function bindCommunicatorNav() {
  dom.commNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.commTab;
      state.commTab = target;
      stopAllAudio();
      state.ask.readingSequenceId += 1;

      dom.commNavBtns.forEach((b) => {
        const active = b.dataset.commTab === target;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      Object.entries(dom.commViews).forEach(([key, el]) => {
        const active = key === target;
        el.classList.toggle('is-active', active);
        el.hidden = !active;
      });
      if (dom.commVoiceToolbar) {
        dom.commVoiceToolbar.hidden = target !== 'voice';
      }
      syncAutoScanState();
    });
  });
}

function buildQuestionSpeechText(q) {
  const title = (q?.questionText || q?.title || '').trim();
  const isChoice = Boolean(q?.optionA?.text && q?.optionB?.text);
  if (!isChoice) return title;
  return title
    ? `${title}. ${q.optionA.text}, o ${q.optionB.text}`
    : `${q.optionA.text}, o ${q.optionB.text}`;
}

let activeGazeController = null;
let gazeSessionSeq = 0;

function resetGazeVisualProgress() {
  if (dom.pushAGazeFill) dom.pushAGazeFill.style.width = '0%';
  if (dom.pushBGazeFill) dom.pushBGazeFill.style.width = '0%';
  dom.btnPushA?.classList.remove('is-gaze-hover');
  dom.btnPushB?.classList.remove('is-gaze-hover');
}

function stopPushGazeSession({ keepBar = false } = {}) {
  gazeSessionSeq += 1;
  if (activeGazeController) {
    activeGazeController.stop();
    activeGazeController = null;
  }
  resetGazeVisualProgress();
  if (!keepBar && dom.pushGazeBar) {
    dom.pushGazeBar.hidden = true;
  }
}

async function startPushGazeSession() {
  stopPushGazeSession({ keepBar: true });
  const mySeq = gazeSessionSeq;
  if (!dom.pushGazeBar || !dom.pushGazeVideo) return;

  dom.pushGazeBar.hidden = false;
  if (dom.pushGazeStatus) dom.pushGazeStatus.textContent = '👁️ Activando modo mirada...';
  if (dom.btnPushGazePause) dom.btnPushGazePause.textContent = 'Pausar';

  try {
    const { createGazeController } = await import('./gazeControl.js');
    if (mySeq !== gazeSessionSeq || dom.pushModal?.hidden) return;

    activeGazeController = createGazeController({
      videoEl: dom.pushGazeVideo,
      dwellMs: Number(state.settings.gazeDwellMs) || 1200,
      onStatus: (msg) => {
        if (mySeq === gazeSessionSeq && dom.pushGazeStatus) {
          dom.pushGazeStatus.textContent = msg;
        }
      },
      onProgress: (side, pct) => {
        if (mySeq !== gazeSessionSeq) return;
        const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
        if (dom.pushAGazeFill) dom.pushAGazeFill.style.width = side === 'A' ? `${safePct}%` : '0%';
        if (dom.pushBGazeFill) dom.pushBGazeFill.style.width = side === 'B' ? `${safePct}%` : '0%';
        dom.btnPushA?.classList.toggle('is-gaze-hover', side === 'A' && safePct > 0);
        dom.btnPushB?.classList.toggle('is-gaze-hover', side === 'B' && safePct > 0);
      },
      onSelect: (side) => {
        if (mySeq === gazeSessionSeq) {
          answerFromPushModal(side);
        }
      },
      onError: (msg) => {
        if (mySeq !== gazeSessionSeq) return;
        activeGazeController = null;
        resetGazeVisualProgress();
        if (dom.pushGazeStatus) dom.pushGazeStatus.textContent = msg;
        if (dom.btnPushGazePause) dom.btnPushGazePause.textContent = 'Reintentar';
      }
    });
  } catch {
    if (mySeq !== gazeSessionSeq) return;
    if (dom.pushGazeStatus) {
      dom.pushGazeStatus.textContent = 'No se pudo cargar el detector de mirada (podés responder tocando).';
    }
    if (dom.btnPushGazePause) dom.btnPushGazePause.textContent = 'Reintentar';
  }
}

function closePushQuestionModal() {
  stopPushGazeSession();
  state.gazeDemoActive = false;
  if (dom.pushModal) dom.pushModal.hidden = true;
  syncAutoScanState();
}

function openPushQuestionModal(question, { demo = false } = {}) {
  if (!demo && !dom.pushModal.hidden && state.activeIncomingQuestionId === question.id) {
    return;
  }

  state.gazeDemoActive = Boolean(demo);
  state.activeIncomingQuestionId = question.id;
  const isChoice = question.kind === 'choice' && question.optionA && question.optionB;

  dom.btnPushA.classList.remove('is-chosen', 'is-dimmed');
  dom.btnPushB.classList.remove('is-chosen', 'is-dimmed');
  resetGazeVisualProgress();

  // Auto-buscar imagen de tarjeta solo si no es una pregunta de 2 opciones con ícono elegido
  let visualImg = question.imageData || null;
  let visualIcon = question.icon || '❓';
  if (!isChoice && !visualImg && question.questionText) {
    const qLower = question.questionText.toLowerCase();
    const match = state.cards.find((c) => {
      const words = c.text.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      return words.some((w) => qLower.includes(w));
    });
    if (match?.imageData) {
      visualImg = match.imageData;
      visualIcon = match.icon || visualIcon;
    } else if (qLower.includes('cenar') || qLower.includes('comer') || qLower.includes('almorzar')) {
      visualImg = './assets/cards/comida.svg';
    }
  }

  dom.pushVisual.innerHTML = '';
  if (visualImg) {
    const img = document.createElement('img');
    img.src = visualImg;
    img.alt = question.questionText || '';
    dom.pushVisual.appendChild(img);
  } else {
    dom.pushVisual.textContent = visualIcon;
  }

  if (isChoice) {
    dom.pushTitle.textContent = question.questionText || '¿Cuál preferís?';
    dom.btnPushA.classList.remove('push-answer-btn--yes');
    dom.btnPushB.classList.remove('push-answer-btn--no');
    renderAskVisual(dom.pushAVisual, question.optionA);
    renderAskVisual(dom.pushBVisual, question.optionB);
    dom.pushAText.textContent = question.optionA.text;
    dom.pushBText.textContent = question.optionB.text;
  } else {
    dom.pushTitle.textContent = question.questionText || '¿Todo bien?';
    dom.btnPushA.classList.add('push-answer-btn--yes');
    dom.btnPushB.classList.add('push-answer-btn--no');
    dom.pushAVisual.textContent = '✓';
    dom.pushBVisual.textContent = '✕';
    dom.pushAText.textContent = 'SÍ';
    dom.pushBText.textContent = 'NO';
  }

  dom.pushModal.hidden = false;
  syncAutoScanState();

  if (demo || state.settings.enableGazeAnswer) {
    startPushGazeSession();
  } else {
    stopPushGazeSession();
  }
}

async function answerFromPushModal(side) {
  stopPushGazeSession();

  if (state.gazeDemoActive) {
    const isA = side === 'A';
    const chosenBtn = isA ? dom.btnPushA : dom.btnPushB;
    const otherBtn = isA ? dom.btnPushB : dom.btnPushA;
    chosenBtn.classList.add('is-chosen');
    otherBtn.classList.add('is-dimmed');
    state.activeIncomingQuestionId = null;
    await speak(`Prueba completada. Elegiste ${isA ? 'Sí' : 'No'}.`, ttsOptions());
    setTimeout(() => {
      closePushQuestionModal();
    }, 700);
    return;
  }

  const pending = state.liveEvents.find(
    (e) => e.id === state.activeIncomingQuestionId && e.type === 'parent_question'
  );
  if (!pending) {
    closePushQuestionModal();
    return;
  }

  const isA = side === 'A';
  const isChoice = pending.kind === 'choice' && pending.optionA && pending.optionB;
  const answerLabel = isChoice
    ? (isA ? pending.optionA.text : pending.optionB.text)
    : (isA ? 'SÍ' : 'NO');

  const chosenBtn = isA ? dom.btnPushA : dom.btnPushB;
  const otherBtn = isA ? dom.btnPushB : dom.btnPushA;
  chosenBtn.classList.add('is-chosen');
  otherBtn.classList.add('is-dimmed');

  await answerParentQuestion(pending.id, side, answerLabel);
  state.activeIncomingQuestionId = null;
  dom.incomingBanner.hidden = true;
  await speak(isChoice ? answerLabel : (isA ? 'Sí' : 'No'), ttsOptions());

  setTimeout(() => {
    closePushQuestionModal();
  }, 700);
}

function openTeenReplyModal(ev) {
  state.activeTeenReplyId = ev.id;
  dom.teenReplyContext.textContent = ev.label || 'Tu aviso';

  // 1. Dibujo del pedido original al que está contestando
  const origCard = state.cards.find(
    (c) => c.text.toLowerCase() === (ev.label || '').toLowerCase()
  );
  dom.teenReplyOrigVisual.innerHTML = '';
  if (origCard?.imageData) {
    const img = document.createElement('img');
    img.src = origCard.imageData;
    img.alt = ev.label;
    dom.teenReplyOrigVisual.appendChild(img);
  } else {
    dom.teenReplyOrigVisual.textContent = origCard?.icon || '📣';
  }

  // 2. Imagen representativa de la respuesta (Ya voy / 5 min / Ok / Voz)
  let replyImg = ev.replyImageData || null;
  if (!replyImg) {
    const txt = (ev.replyText || '').toLowerCase();
    if (txt.includes('ya voy')) replyImg = './assets/cards/ya-voy.svg';
    else if (txt.includes('5 min')) replyImg = './assets/cards/cinco-min.svg';
    else if (txt.includes('entendido') || txt.includes('ok')) replyImg = './assets/cards/entendido.svg';
    else if (ev.replyAudioData) replyImg = './assets/cards/audio-familia.svg';
    else replyImg = './assets/cards/entendido.svg';
  }

  dom.teenReplyVisual.innerHTML = '';
  const rImg = document.createElement('img');
  rImg.src = replyImg;
  rImg.alt = ev.replyText || 'Respuesta de Familia';
  dom.teenReplyVisual.appendChild(rImg);

  if (ev.replyAudioData) {
    dom.teenReplyTitle.textContent = ev.replyText || 'Tenés un mensaje de voz de Familia';
    dom.btnTeenPlayReply.textContent = '▶ Escuchar mensaje de Familia';
  } else {
    dom.teenReplyTitle.textContent = ev.replyText || 'Familia vio tu aviso';
    dom.btnTeenPlayReply.textContent = '🔊 Escuchar respuesta';
  }
  dom.teenReplyModal.hidden = false;
}

function createFamilyVoiceOrb() {
  const orb = document.createElement('div');
  orb.id = 'fam-voice-orb';
  orb.className = 'voice-orb voice-orb--sm';
  orb.setAttribute('aria-hidden', 'true');

  const barsWrap = document.createElement('div');
  barsWrap.className = 'voice-orb__bars';
  const colors = ['sky', 'emerald', 'sky', 'emerald', 'sky'];
  colors.forEach((c) => {
    const bar = document.createElement('span');
    bar.className = `voice-orb__bar voice-orb__bar--${c}`;
    barsWrap.appendChild(bar);
  });
  orb.appendChild(barsWrap);
  return orb;
}

function setFamOrbLevels(levels) {
  const orb = document.getElementById('fam-voice-orb');
  if (!orb) return;
  orb.classList.add('is-live');
  orb.classList.remove('is-pulsing');
  const bars = orb.querySelectorAll('.voice-orb__bar');
  const baseHeights = [10, 14, 18, 14, 10];
  bars.forEach((bar, i) => {
    const lvl = levels[i] || 0;
    const h = Math.round(baseHeights[i] + lvl * 28);
    bar.style.height = `${Math.min(42, h)}px`;
  });
}

function setFamOrbState({ live = false, pulsing = false } = {}) {
  const orb = document.getElementById('fam-voice-orb');
  if (!orb) return;
  orb.classList.toggle('is-live', Boolean(live));
  orb.classList.toggle('is-pulsing', Boolean(pulsing));
  if (!live || pulsing) {
    orb.querySelectorAll('.voice-orb__bar').forEach((bar) => {
      bar.style.height = '';
    });
  }
}

function stopFamOrbVisuals() {
  if (state.familyReply.meter) {
    state.familyReply.meter.stop();
    state.familyReply.meter = null;
  }
  setFamOrbState({ live: false, pulsing: false });
}

function openFamilyAlertModal(ev) {
  state.activeFamilyAlertId = ev.id;
  resetFamilyReplyRecorder();

  const time = new Date(ev.createdAt).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit'
  });
  dom.famAlertTime.textContent = time;
  dom.famAlertTitle.textContent = ev.label;

  if (dom.famAlertTranscript) {
    const cleanTranscript = (ev.transcript || '').trim();
    if (cleanTranscript && cleanTranscript.toLowerCase() !== (ev.label || '').trim().toLowerCase()) {
      dom.famAlertTranscript.textContent = `«${cleanTranscript}»`;
      dom.famAlertTranscript.hidden = false;
    } else {
      dom.famAlertTranscript.textContent = '';
      dom.famAlertTranscript.hidden = true;
    }
  }

  // Buscar imagen de tarjeta coincidente
  const match = state.cards.find(
    (c) => c.text.toLowerCase() === (ev.label || '').toLowerCase()
  );
  dom.famAlertVisual.innerHTML = '';
  if (ev.audioData || ev.category === 'mensaje_hablado') {
    dom.famAlertVisual.appendChild(createFamilyVoiceOrb());
  } else if (match?.imageData) {
    const img = document.createElement('img');
    img.src = match.imageData;
    img.alt = ev.label;
    dom.famAlertVisual.appendChild(img);
  } else {
    dom.famAlertVisual.textContent = match?.icon || '📣';
  }

  if (dom.btnFamPlayTeenAudio) {
    dom.btnFamPlayTeenAudio.hidden = !ev.audioData;
    dom.btnFamPlayTeenAudio.textContent = '▶ Escuchar mensaje hablado';
  }

  dom.famAlertModal.hidden = false;
}

function resetFamilyReplyRecorder() {
  clearTimeout(state.familyReply.autoStopTimer);
  stopAllAudio();
  stopFamOrbVisuals();
  if (state.familyReply.transcriber) {
    state.familyReply.transcriber.stop();
    state.familyReply.transcriber = null;
  }
  if (state.familyReply.companionTranscriber) {
    state.familyReply.companionTranscriber.stop();
    state.familyReply.companionTranscriber = null;
  }
  state.familyReply.isRecording = false;
  state.familyReply.recorder = null;
  state.familyReply.audioData = null;
  dom.btnFamRecord.textContent = '🎙️ Grabar nota de voz';
  dom.btnFamRecord.classList.remove('btn--danger');
  if (dom.btnFamDictate) {
    dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
    dom.btnFamDictate.classList.remove('btn--danger');
  }
  if (dom.btnFamPlayTeenAudio) {
    dom.btnFamPlayTeenAudio.textContent = '▶ Escuchar mensaje hablado';
  }
  dom.btnFamPlayAudio.hidden = true;
  dom.btnFamPlayAudio.textContent = '▶ Escuchar';
  if (dom.famTranscriptInput) dom.famTranscriptInput.value = '';
  dom.famRecordStatus.textContent = '';
}

function renderMusicPlayerUI() {
  if (typeof window.__renderMusicPlayerUI === 'function') {
    window.__renderMusicPlayerUI();
  }
}

function bindPhraseBar() {
  dom.btnTeenPlayReply.addEventListener('click', () => {
    const ev = state.liveEvents.find((e) => e.id === state.activeTeenReplyId);
    if (!ev) return;
    if (ev.replyAudioData) {
      playAudioDataUrl(ev.replyAudioData);
    } else if (ev.replyText) {
      speak(ev.replyText, ttsOptions());
    }
  });

  dom.btnTeenAckReply.addEventListener('click', async () => {
    const id = state.activeTeenReplyId;
    dom.teenReplyModal.hidden = true;
    state.activeTeenReplyId = null;
    if (id) {
      await acknowledgeReply(id);
    }
  });

  // Botón/tarjeta de mensaje hablado del adolescente (barras animadas + aviso "Ya podés hablar" + modo transcripción opcional)
  const resetTeenVoiceVisuals = () => {
    clearTimeout(state.teenVoice.autoStopTimer);
    clearInterval(state.teenVoice.tickInterval);
    if (state.teenVoice.meter) {
      state.teenVoice.meter.stop();
      state.teenVoice.meter = null;
    }
    if (dom.teenVoiceOrb) {
      dom.teenVoiceOrb.classList.remove('is-live', 'is-pulsing');
    }
    dom.teenVoiceBars?.forEach((bar) => {
      bar.style.height = '';
    });
  };

  const closeTeenVoiceModal = async (shouldSend) => {
    resetTeenVoiceVisuals();
    const rec = state.teenVoice.recorder;
    const tr = state.teenVoice.transcriber;
    const spokenText = (state.teenVoice.transcriptText || '').trim();
    state.teenVoice.recorder = null;
    state.teenVoice.transcriber = null;
    state.teenVoice.transcriptText = '';
    state.teenVoice.isRecording = false;

    if (tr && !rec) {
      try { tr.stop(); } catch {}
      if (shouldSend) {
        if (!spokenText) {
          dom.commSentStatus.textContent = 'No se detectó voz para enviar. Probá hablar un poco más cerca.';
          dom.commSentStatus.hidden = false;
        } else {
          dom.teenRecordTitle.textContent = 'Enviando mensaje...';
          dom.btnTeenSendVoice.disabled = true;
          try {
            await sendTeenRequest({
              label: spokenText,
              category: 'mensaje_hablado',
              audioData: null,
              transcript: spokenText
            });
            dom.commSentStatus.textContent = `Enviado a Familia: "${spokenText}" ✓`;
            dom.commSentStatus.hidden = false;
          } catch {
            dom.commSentStatus.textContent = 'No se pudo enviar el mensaje.';
            dom.commSentStatus.hidden = false;
          }
          dom.btnTeenSendVoice.disabled = false;
        }
      }
      dom.teenRecordModal.hidden = true;
      return;
    }

    if (tr) {
      try { tr.stop(); } catch {}
    }

    if (rec && shouldSend) {
      dom.teenRecordTitle.textContent = 'Enviando mensaje...';
      dom.btnTeenSendVoice.disabled = true;
      try {
        const audioData = await rec.stop();
        await sendTeenRequest({
          label: 'Mensaje hablado 🎙️',
          category: 'mensaje_hablado',
          audioData,
          transcript: spokenText
        });
        dom.commSentStatus.textContent = spokenText
          ? `Enviado a Familia: "${spokenText}" ✓`
          : 'Enviado a Familia: "Mensaje hablado 🎙️" ✓';
        dom.commSentStatus.hidden = false;
      } catch (err) {
        dom.commSentStatus.textContent = 'No se pudo enviar el mensaje de voz.';
        dom.commSentStatus.hidden = false;
      }
      dom.btnTeenSendVoice.disabled = false;
    } else if (rec) {
      rec.stop().catch(() => {});
    }

    dom.teenRecordModal.hidden = true;
  };

  const openTeenVoiceModal = async () => {
    const mode = state.settings.teenVoiceMode === 'transcript' ? 'transcript' : 'audio';

    stopAllAudio();
    resetTeenVoiceVisuals();
    state.teenVoice.transcriptText = '';

    // Estado inicial mientras abre el micrófono
    if (dom.teenReadyBadge) {
      dom.teenReadyBadge.textContent = '⏳ Preparando micrófono...';
      dom.teenReadyBadge.classList.remove('is-ready');
    }
    dom.teenRecordTitle.textContent = 'Preparando micrófono...';
    dom.teenRecordStatus.textContent = 'Esperá un segundo a que aparezca la señal verde.';
    if (dom.teenRecordTimer) dom.teenRecordTimer.textContent = '0:00 / 0:15';
    if (dom.teenLiveTranscript) {
      dom.teenLiveTranscript.hidden = mode !== 'transcript';
      dom.teenLiveTranscript.textContent = 'Lo que digas va a aparecer escrito acá...';
    }
    dom.btnTeenSendVoice.disabled = true;
    dom.teenRecordModal.hidden = false;

    const markReadyToSpeak = () => {
      if (dom.teenReadyBadge) {
        dom.teenReadyBadge.textContent = '🟢 ¡Ya podés hablar!';
        dom.teenReadyBadge.classList.add('is-ready');
      }
      dom.teenRecordTitle.textContent = 'Te estamos escuchando...';
      dom.teenRecordStatus.textContent = 'Hablá tranquilo/a y tocá "Enviar" cuando termines.';
      if (dom.teenVoiceOrb) dom.teenVoiceOrb.classList.add('is-live');
      dom.btnTeenSendVoice.disabled = false;

      let secs = 0;
      state.teenVoice.tickInterval = setInterval(() => {
        secs += 1;
        if (dom.teenRecordTimer) {
          dom.teenRecordTimer.textContent = `0:${String(secs).padStart(2, '0')} / 0:15`;
        }
      }, 1000);
    };

    if (mode === 'transcript') {
      const transcriber = startLiveTranscript({
        lang: 'es-AR',
        onUpdate: (text) => {
          state.teenVoice.transcriptText = text;
          if (dom.teenLiveTranscript) {
            dom.teenLiveTranscript.textContent = text || 'Escuchando...';
          }
        },
        onError: () => {
          dom.teenRecordStatus.textContent = 'No se pudo transcribir en este navegador. Probá el modo Nota de voz en Ajustes.';
        },
        onEnd: () => {
          if (dom.teenVoiceOrb) dom.teenVoiceOrb.classList.remove('is-pulsing');
        }
      });

      if (!transcriber) {
        dom.teenRecordModal.hidden = true;
        dom.commSentStatus.textContent = 'Este navegador no soporta transcripción en vivo. Cambiá a "Nota de voz" en Ajustes.';
        dom.commSentStatus.hidden = false;
        return;
      }

      state.teenVoice.transcriber = transcriber;
      state.teenVoice.isRecording = true;
      if (dom.teenVoiceOrb) dom.teenVoiceOrb.classList.add('is-pulsing');
      markReadyToSpeak();

      state.teenVoice.autoStopTimer = setTimeout(() => {
        if (state.teenVoice.isRecording) closeTeenVoiceModal(true);
      }, 15000);
      return;
    }

    // Modo por defecto: Nota de voz real con barras animadas en vivo por volumen del micrófono
    if (!isAudioRecordingSupported()) {
      dom.teenRecordModal.hidden = true;
      dom.commSentStatus.textContent = 'Tu navegador no permite grabar audio.';
      dom.commSentStatus.hidden = false;
      return;
    }
    try {
      const rec = await startVoiceRecording();
      state.teenVoice.recorder = rec;
      state.teenVoice.isRecording = true;

      if (rec.stream && dom.teenVoiceBars?.length) {
        const baseHeights = [14, 18, 22, 18, 14];
        state.teenVoice.meter = createVoiceLevelMeter(rec.stream, (levels) => {
          dom.teenVoiceBars.forEach((bar, i) => {
            const lvl = levels[i] || 0;
            const h = Math.round(baseHeights[i] + lvl * 42);
            bar.style.height = `${Math.min(60, h)}px`;
          });
        });
      }

      // Best-effort: transcripción paralela para que Familia también pueda leer el mensaje si el navegador lo permite
      try {
        state.teenVoice.transcriber = startLiveTranscript({
          lang: 'es-AR',
          onUpdate: (text) => {
            state.teenVoice.transcriptText = text;
          },
          onError: () => {},
          onEnd: () => {}
        });
      } catch {}

      markReadyToSpeak();

      state.teenVoice.autoStopTimer = setTimeout(() => {
        if (state.teenVoice.isRecording) {
          closeTeenVoiceModal(true);
        }
      }, 15000);
    } catch {
      resetTeenVoiceVisuals();
      dom.teenRecordModal.hidden = true;
      dom.commSentStatus.textContent = 'Necesitás permitir el micrófono para enviar mensajes hablados.';
      dom.commSentStatus.hidden = false;
    }
  };

  window.__openTeenVoiceModal = openTeenVoiceModal;
  dom.btnTeenVoiceMsg?.addEventListener('click', openTeenVoiceModal);

  dom.btnTeenSendVoice?.addEventListener('click', () => closeTeenVoiceModal(true));
  dom.btnTeenCancelVoice?.addEventListener('click', () => closeTeenVoiceModal(false));

  // Reproductor directo por tarjeta (1 toque enciende, 1 toque pausa)
  const ensureMusicAudio = () => {
    if (!state.music.audio) {
      const audio = new Audio();
      audio.volume = state.settings.musicVolume ?? 0.65;
      audio.addEventListener('ended', () => {
        if ((state.settings.musicCategory || 'calma') !== 'stream') {
          playMusicTrack(state.music.trackIndex + 1);
        }
      });
      audio.addEventListener('error', () => {
        if (!audio.getAttribute('src')) return;
        state.music.isPlaying = false;
        const isStream = (state.settings.musicCategory || 'calma') === 'stream';
        dom.commSentStatus.textContent = isStream
          ? 'No se pudo conectar con esta estación musical ahora. Probá elegir otra en Ajustes.'
          : 'Todavía falta subir los archivos MP3 en assets/music/.';
        dom.commSentStatus.hidden = false;
        renderCardsGrid();
      });
      state.music.audio = audio;
    }
    return state.music.audio;
  };

  const playMusicTrack = (index) => {
    const key = state.settings.musicCategory || 'calma';
    const audio = ensureMusicAudio();
    audio.volume = state.settings.musicVolume ?? 0.65;

    if (key === 'stream') {
      const streamUrl = (state.settings.musicStreamUrl || '').trim();
      if (!streamUrl) {
        dom.commSentStatus.textContent = 'Elegí una estación musical en Ajustes de Familia.';
        dom.commSentStatus.hidden = false;
        return;
      }
      audio.src = streamUrl;
      audio
        .play()
        .then(() => {
          state.music.isPlaying = true;
          renderCardsGrid();
        })
        .catch(() => {
          state.music.isPlaying = false;
          dom.commSentStatus.textContent =
            'No se pudo conectar con esta estación musical ahora. Probá elegir otra en Ajustes.';
          dom.commSentStatus.hidden = false;
          renderCardsGrid();
        });
      return;
    }

    const cat = MUSIC_CATEGORIES[key] || MUSIC_CATEGORIES.calma;
    const total = cat.tracks.length;
    const safeIdx = ((index % total) + total) % total;
    state.music.trackIndex = safeIdx;
    const track = cat.tracks[safeIdx];

    audio.src = track.src;
    audio
      .play()
      .then(() => {
        state.music.isPlaying = true;
        renderCardsGrid();
      })
      .catch(() => {
        state.music.isPlaying = false;
        dom.commSentStatus.textContent = 'Todavía falta subir los archivos MP3 en assets/music/.';
        dom.commSentStatus.hidden = false;
        renderCardsGrid();
      });
  };

  window.__toggleMusicCard = () => {
    const audio = ensureMusicAudio();
    if (state.music.isPlaying) {
      audio.pause();
      if ((state.settings.musicCategory || 'calma') === 'stream') {
        audio.removeAttribute('src');
        audio.load();
      }
      state.music.isPlaying = false;
      renderCardsGrid();
    } else {
      // Si la radio estaba sonando, apagarla para que no se superpongan
      if (state.radio.audio && state.radio.isPlaying) {
        state.radio.audio.pause();
        state.radio.audio.removeAttribute('src');
        state.radio.audio.load();
        state.radio.isPlaying = false;
      }
      playMusicTrack(state.music.trackIndex);
    }
  };

  // Reproductor de Radio en vivo (1 toque prende, 1 toque apaga)
  const ensureRadioAudio = () => {
    if (!state.radio.audio) {
      const audio = new Audio();
      audio.volume = state.settings.musicVolume ?? 0.65;
      audio.addEventListener('error', () => {
        if (!audio.getAttribute('src')) return;
        state.radio.isPlaying = false;
        dom.commSentStatus.textContent = 'No se pudo conectar con esta radio ahora. Probá elegir otra en Ajustes.';
        dom.commSentStatus.hidden = false;
        renderCardsGrid();
      });
      state.radio.audio = audio;
    }
    return state.radio.audio;
  };

  window.__toggleRadioCard = () => {
    const url = state.settings.radioUrl;
    if (!url) {
      dom.commSentStatus.textContent = 'Elegí una radio en Modo Familia → Ajustes.';
      dom.commSentStatus.hidden = false;
      return;
    }
    const audio = ensureRadioAudio();
    if (state.radio.isPlaying) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      state.radio.isPlaying = false;
      renderCardsGrid();
    } else {
      // Si la música MP3 estaba sonando, pausarla
      if (state.music.audio && state.music.isPlaying) {
        state.music.audio.pause();
        state.music.isPlaying = false;
      }
      audio.volume = state.settings.musicVolume ?? 0.65;
      audio.src = url;
      audio
        .play()
        .then(() => {
          state.radio.isPlaying = true;
          renderCardsGrid();
        })
        .catch(() => {
          state.radio.isPlaying = false;
          dom.commSentStatus.textContent = 'No se pudo conectar con esta radio ahora.';
          dom.commSentStatus.hidden = false;
          renderCardsGrid();
        });
    }
  };

  const openCommInfoModal = ({ eyebrow, icon, headline, details, speechText }) => {
    state.commInfoSpeech = speechText || '';
    if (dom.commInfoEyebrow) dom.commInfoEyebrow.textContent = eyebrow || 'Información';
    if (dom.commInfoIcon) dom.commInfoIcon.textContent = icon || 'ℹ️';
    if (dom.commInfoHeadline) dom.commInfoHeadline.textContent = headline || '';
    if (dom.commInfoDetails) dom.commInfoDetails.textContent = details || '';
    if (dom.commInfoModal) dom.commInfoModal.hidden = false;
    if (speechText) {
      speak(speechText, ttsOptions());
    }
  };

  dom.btnCommInfoRepeat?.addEventListener('click', () => {
    if (state.commInfoSpeech) {
      speak(state.commInfoSpeech, ttsOptions());
    }
  });

  dom.btnCommInfoClose?.addEventListener('click', () => {
    if (dom.commInfoModal) dom.commInfoModal.hidden = true;
  });

  const resolveActiveWeatherTarget = async () => {
    const fallback = {
      city: state.settings.weatherCity || 'Buenos Aires',
      lat: typeof state.settings.weatherLat === 'number' ? state.settings.weatherLat : -34.6037,
      lon: typeof state.settings.weatherLon === 'number' ? state.settings.weatherLon : -58.3816,
      fromGeolocation: false
    };
    if (state.settings.weatherUseGeolocation === false) return fallback;
    try {
      const geo = await getCurrentDeviceLocation();
      return { ...geo, fromGeolocation: true };
    } catch {
      return fallback;
    }
  };
  window.__resolveActiveWeatherTarget = resolveActiveWeatherTarget;

  window.__openWeatherCard = async () => {
    const useGeo = state.settings.weatherUseGeolocation !== false;
    const fallbackCity = state.settings.weatherCity || 'Buenos Aires';

    openCommInfoModal({
      eyebrow: useGeo ? 'Clima en tu ubicación' : `Clima en ${fallbackCity}`,
      icon: '🌤️',
      headline: 'Consultando el tiempo...',
      details: useGeo ? 'Detectando ubicación actual...' : 'Un segundo por favor',
      speechText: ''
    });

    try {
      const target = await resolveActiveWeatherTarget();
      const summary = await fetchWeatherSummary({
        city: target.city,
        lat: target.lat,
        lon: target.lon
      });
      openCommInfoModal({
        eyebrow: `Clima en ${target.city}`,
        icon: summary.icon,
        headline: summary.headline,
        details: summary.details,
        speechText: summary.speechText
      });
    } catch {
      openCommInfoModal({
        eyebrow: `Clima en ${fallbackCity}`,
        icon: '📡',
        headline: 'Sin conexión',
        details: 'No se pudo consultar el clima en este momento.',
        speechText: 'En este momento no hay conexión para consultar el clima.'
      });
    }
  };

  window.__openDateTimeCard = () => {
    const summary = getDateTimeSummary(new Date());
    openCommInfoModal({
      eyebrow: 'Día y Hora de Hoy',
      icon: summary.icon,
      headline: summary.headline,
      details: summary.details,
      speechText: summary.speechText
    });
  };

  window.__triggerDirectCall = ({ name, phone, mode = 'tel' }) => {
    const cleanTel = String(phone || '').replace(/[^\d+*#]/g, '');
    if (!cleanTel) return;
    const label = name || 'Contacto';

    if (mode === 'whatsapp') {
      let waDigits = cleanTel.replace(/\D/g, '');
      // Si es número argentino local de 10 dígitos (ej. 1155554444), agregar prefijo 549
      if (waDigits.length === 10) waDigits = `549${waDigits}`;
      speak(`Abriendo WhatsApp de ${label}`, ttsOptions());
      window.open(`https://wa.me/${waDigits}`, '_blank', 'noopener');
    } else {
      speak(`Llamando a ${label}`, ttsOptions());
      window.location.href = `tel:${cleanTel}`;
    }
  };

  const loadNewsTvChannel = (channelId) => {
    const ch = NEWS_TV_CHANNELS.find((c) => c.id === channelId) || NEWS_TV_CHANNELS[0];
    if (!ch) return;
    if (dom.newsTvTitle) dom.newsTvTitle.textContent = ch.name;
    if (dom.newsTvIframe) {
      dom.newsTvIframe.src = `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(ch.channelId)}&autoplay=1&rel=0&modestbranding=1&hl=es`;
    }
    dom.newsTvChannelsBar?.querySelectorAll('.news-tv-ch-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.channelId === ch.id);
    });
  };

  const renderNewsTvChannelButtons = () => {
    if (!dom.newsTvChannelsBar || dom.newsTvChannelsBar.children.length > 0) return;
    NEWS_TV_CHANNELS.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'news-tv-ch-btn';
      btn.dataset.channelId = ch.id;
      btn.innerHTML = `${ch.logoSvg || ''}<span>${ch.shortName}</span>`;
      btn.addEventListener('click', () => loadNewsTvChannel(ch.id));
      dom.newsTvChannelsBar.appendChild(btn);
    });
  };

  const toggleNewsTvFullscreen = async () => {
    const modal = dom.commNewsTvModal;
    if (!modal) return;
    const card = modal.querySelector('.news-tv-modal__card');
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      modal.classList.remove('is-tv-fullscreen');
      return;
    }
    if (card?.requestFullscreen) {
      try {
        await card.requestFullscreen();
        return;
      } catch {
        // Fallback CSS fullscreen (p. ej. iOS Safari)
      }
    }
    modal.classList.toggle('is-tv-fullscreen');
  };

  const closeNewsTvModal = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (dom.newsTvIframe) {
      dom.newsTvIframe.src = 'about:blank';
    }
    if (dom.commNewsTvModal) {
      dom.commNewsTvModal.classList.remove('is-tv-fullscreen');
      dom.commNewsTvModal.hidden = true;
    }
    window.__syncWakeWordListener?.();
  };

  window.__openNewsTvModal = (overrideChannelId) => {
    // Pausar radio, música y TTS para que no se superponga el audio con la TV
    stopAllAudio();
    stopMusicPreview();
    stopRadioPreview();
    if (state.music.audio && state.music.isPlaying) {
      state.music.audio.pause();
      if ((state.settings.musicCategory || 'calma') === 'stream') {
        state.music.audio.removeAttribute('src');
        state.music.audio.load();
      }
      state.music.isPlaying = false;
      renderCardsGrid();
    }
    if (state.radio.audio && state.radio.isPlaying) {
      state.radio.audio.pause();
      state.radio.audio.removeAttribute('src');
      state.radio.audio.load();
      state.radio.isPlaying = false;
      renderCardsGrid();
    }

    renderNewsTvChannelButtons();
    const targetId = overrideChannelId || state.settings.newsTvChannelId || 'tn';
    loadNewsTvChannel(targetId);
    if (dom.commNewsTvModal) {
      dom.commNewsTvModal.hidden = false;
    }
  };

  dom.btnNewsTvFullscreen?.addEventListener('click', toggleNewsTvFullscreen);
  dom.btnCloseNewsTv?.addEventListener('click', closeNewsTvModal);
  dom.commNewsTvModal?.addEventListener('click', (e) => {
    if (e.target === dom.commNewsTvModal) closeNewsTvModal();
  });

  // =========================================================================
  // ESCUCHAR NOTICIAS (Resumen hablado de titulares en español)
  // =========================================================================
  const newsAudioState = {
    sessionId: 0,
    topicId: 'argentina',
    limit: 5,
    items: [],
    currentIndex: 0,
    isSpeaking: false,
    isLoading: false
  };

  const pauseMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const updateNewsAudioUI = () => {
    const topicObj =
      NEWS_AUDIO_TOPICS.find((t) => t.id === newsAudioState.topicId) || NEWS_AUDIO_TOPICS[0];
    if (dom.newsAudioTitle) {
      dom.newsAudioTitle.textContent = `Noticias · ${topicObj.shortName}`;
    }

    const total = newsAudioState.items.length;
    const idx = newsAudioState.currentIndex;
    const item = newsAudioState.items[idx] || null;

    if (dom.newsAudioSpeakingPill) {
      dom.newsAudioSpeakingPill.hidden = !newsAudioState.isSpeaking;
    }

    if (newsAudioState.isLoading) {
      if (dom.newsAudioProgress) dom.newsAudioProgress.textContent = 'Buscando noticias de hoy...';
      if (dom.newsAudioHeadline) dom.newsAudioHeadline.textContent = 'Cargando los titulares más recientes...';
      if (dom.newsAudioSource) dom.newsAudioSource.textContent = '';
    } else if (item) {
      if (dom.newsAudioProgress) {
        dom.newsAudioProgress.textContent = `Noticia ${idx + 1} de ${total}`;
      }
      if (dom.newsAudioHeadline) {
        dom.newsAudioHeadline.textContent = item.title;
      }
      if (dom.newsAudioSource) {
        const meta = [item.source, item.publishedLabel].filter(Boolean).join(' · ');
        dom.newsAudioSource.textContent = meta;
      }
    }

    const hasItems = total > 0 && !newsAudioState.isLoading;
    if (dom.btnNewsAudioPrev) dom.btnNewsAudioPrev.disabled = !hasItems || idx <= 0;
    if (dom.btnNewsAudioNext) dom.btnNewsAudioNext.disabled = !hasItems || idx >= total - 1;
    if (dom.btnNewsAudioReplay) dom.btnNewsAudioReplay.disabled = !hasItems;
    if (dom.btnNewsAudioStop) dom.btnNewsAudioStop.disabled = !newsAudioState.isSpeaking;

    dom.newsAudioTopicsBar?.querySelectorAll('.news-tv-ch-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.topicId === newsAudioState.topicId);
    });
  };

  const stopNewsAudioReading = () => {
    newsAudioState.sessionId += 1;
    newsAudioState.isSpeaking = false;
    stopAllAudio();
    updateNewsAudioUI();
  };

  const closeNewsAudioModal = () => {
    stopNewsAudioReading();
    if (dom.commNewsAudioModal) {
      dom.commNewsAudioModal.hidden = true;
    }
  };

  const speakNewsFromIndex = async (startIndex, { announceIntro = false } = {}) => {
    const total = newsAudioState.items.length;
    if (total === 0) return;

    const mySession = ++newsAudioState.sessionId;
    const safeStart = Math.max(0, Math.min(total - 1, startIndex));
    newsAudioState.currentIndex = safeStart;
    newsAudioState.isSpeaking = true;
    updateNewsAudioUI();

    const topicObj =
      NEWS_AUDIO_TOPICS.find((t) => t.id === newsAudioState.topicId) || NEWS_AUDIO_TOPICS[0];

    if (announceIntro) {
      await speak(`Noticias de ${topicObj.shortName}.`, ttsOptions());
      if (newsAudioState.sessionId !== mySession) return;
      await pauseMs(350);
      if (newsAudioState.sessionId !== mySession) return;
    }

    for (let i = safeStart; i < total; i += 1) {
      if (newsAudioState.sessionId !== mySession) return;
      newsAudioState.currentIndex = i;
      newsAudioState.isSpeaking = true;
      updateNewsAudioUI();

      const item = newsAudioState.items[i];
      const prefix = total > 1 ? `Titular ${i + 1}. ` : '';
      await speak(`${prefix}${item.title}.`, ttsOptions());
      if (newsAudioState.sessionId !== mySession) return;

      if (i < total - 1) {
        await pauseMs(650);
        if (newsAudioState.sessionId !== mySession) return;
      }
    }

    if (newsAudioState.sessionId === mySession) {
      await pauseMs(300);
      if (newsAudioState.sessionId !== mySession) return;
      await speak('Esas fueron las noticias principales de hoy.', ttsOptions());
    }

    if (newsAudioState.sessionId === mySession) {
      newsAudioState.isSpeaking = false;
      updateNewsAudioUI();
    }
  };

  const loadNewsAudioTopic = async (limit, { forceRefresh = false } = {}) => {
    const mySession = ++newsAudioState.sessionId;
    stopAllAudio();
    newsAudioState.topicId = 'argentina';
    newsAudioState.limit = Math.max(3, Math.min(8, Number(limit) || 5));
    newsAudioState.items = [];
    newsAudioState.currentIndex = 0;
    newsAudioState.isSpeaking = false;
    newsAudioState.isLoading = true;
    updateNewsAudioUI();

    try {
      const data = await fetchNewsHeadlines({
        limit: newsAudioState.limit,
        workerUrl: pushConfig?.workerUrl || '',
        forceRefresh
      });
      if (newsAudioState.sessionId !== mySession) return;

      newsAudioState.items = data.items || [];
      newsAudioState.isLoading = false;
      newsAudioState.currentIndex = 0;
      updateNewsAudioUI();

      if (newsAudioState.items.length > 0) {
        speakNewsFromIndex(0, { announceIntro: true });
      }
    } catch {
      if (newsAudioState.sessionId !== mySession) return;
      newsAudioState.isLoading = false;
      newsAudioState.isSpeaking = false;
      if (dom.newsAudioProgress) dom.newsAudioProgress.textContent = 'Sin conexión';
      if (dom.newsAudioHeadline) {
        dom.newsAudioHeadline.textContent = 'No se pudieron cargar las noticias en este momento. Verificá la conexión a internet e intentá de nuevo.';
      }
      if (dom.newsAudioSource) dom.newsAudioSource.textContent = '';
      updateNewsAudioUI();
      speak('No se pudieron cargar las noticias en este momento.', ttsOptions());
    }
  };

  window.__openNewsAudioModal = (_overrideTopic, overrideCount) => {
    // Pausar radio, música y cualquier locución previa
    stopAllAudio();
    stopMusicPreview();
    stopRadioPreview();
    if (state.music.audio && state.music.isPlaying) {
      state.music.audio.pause();
      if ((state.settings.musicCategory || 'calma') === 'stream') {
        state.music.audio.removeAttribute('src');
        state.music.audio.load();
      }
      state.music.isPlaying = false;
      renderCardsGrid();
    }
    if (state.radio.audio && state.radio.isPlaying) {
      state.radio.audio.pause();
      state.radio.audio.removeAttribute('src');
      state.radio.audio.load();
      state.radio.isPlaying = false;
      renderCardsGrid();
    }

    if (dom.commNewsAudioModal) {
      dom.commNewsAudioModal.hidden = false;
    }

    const count = Number(overrideCount) || Number(state.settings.newsAudioCount) || 5;
    loadNewsAudioTopic(count);
  };

  dom.btnNewsAudioRefresh?.addEventListener('click', () => {
    loadNewsAudioTopic(newsAudioState.limit, { forceRefresh: true });
  });

  dom.btnCloseNewsAudio?.addEventListener('click', closeNewsAudioModal);
  dom.commNewsAudioModal?.addEventListener('click', (e) => {
    if (e.target === dom.commNewsAudioModal) closeNewsAudioModal();
  });
  dom.btnNewsAudioPrev?.addEventListener('click', () => {
    if (newsAudioState.currentIndex > 0) {
      speakNewsFromIndex(newsAudioState.currentIndex - 1);
    }
  });
  dom.btnNewsAudioNext?.addEventListener('click', () => {
    if (newsAudioState.currentIndex < newsAudioState.items.length - 1) {
      speakNewsFromIndex(newsAudioState.currentIndex + 1);
    }
  });
  dom.btnNewsAudioReplay?.addEventListener('click', () => {
    speakNewsFromIndex(newsAudioState.currentIndex);
  });
  dom.btnNewsAudioStop?.addEventListener('click', stopNewsAudioReading);

  // =========================================================================
  // ASISTENTE DE VOZ (Híbrido: comandos locales 0 tokens + IA opcional)
  // =========================================================================
  const vaState = {
    listening: false,
    thinking: false,
    speaking: false,
    speakToken: 0,
    controller: null,
    lastSpokenReply: '',
    pendingCall: null
  };

  const setVaButtonState = (mode) => {
    if (!dom.btnVaTalk) return;
    dom.btnVaTalk.classList.toggle('is-listening', mode === 'listening');
    dom.btnVaTalk.classList.toggle('is-thinking', mode === 'thinking' || mode === 'speaking');
    dom.btnVaTalk.setAttribute('aria-pressed', mode === 'listening' ? 'true' : 'false');

    if (mode === 'listening') {
      if (dom.vaTalkIcon) dom.vaTalkIcon.textContent = '⏹️';
      if (dom.vaTalkLabel) dom.vaTalkLabel.textContent = 'Escuchando... Hablá ahora';
      if (dom.vaTalkHint) dom.vaTalkHint.textContent = 'Tocá de nuevo para detener si ya terminaste.';
    } else if (mode === 'speaking') {
      if (dom.vaTalkIcon) dom.vaTalkIcon.textContent = '🔊';
      if (dom.vaTalkLabel) dom.vaTalkLabel.textContent = '¿Sí, te escucho?';
      if (dom.vaTalkHint) dom.vaTalkHint.textContent = 'Esperá el pitido para empezar a hablar.';
    } else if (mode === 'thinking') {
      if (dom.vaTalkIcon) dom.vaTalkIcon.textContent = '⏳';
      if (dom.vaTalkLabel) dom.vaTalkLabel.textContent = 'Pensando...';
      if (dom.vaTalkHint) dom.vaTalkHint.textContent = 'Un segundito, ya te respondo.';
    } else {
      if (dom.vaTalkIcon) dom.vaTalkIcon.textContent = '🎤';
      if (dom.vaTalkLabel) dom.vaTalkLabel.textContent = 'Tocá para hablar';
      if (dom.vaTalkHint) {
        dom.vaTalkHint.textContent = 'Decí por ejemplo: "Llamá a mi hijo", "¿Qué hora es?" o "¿Cómo está el clima?"';
      }
    }
  };

  const hideVaCallConfirm = () => {
    vaState.pendingCall = null;
    if (dom.vaCallConfirm) dom.vaCallConfirm.hidden = true;
  };

  const showVaCallConfirm = (contact, mode) => {
    const finalMode = mode === 'whatsapp' ? 'whatsapp' : 'tel';
    vaState.pendingCall = { ...contact, mode: finalMode };
    if (dom.vaCallAvatar) dom.vaCallAvatar.textContent = finalMode === 'whatsapp' ? '💬' : '📞';
    if (dom.vaCallName) dom.vaCallName.textContent = contact.name;
    if (dom.vaCallPhone) {
      const aliasHint = contact.roleHint || (contact.aliases?.length ? contact.aliases[0] : '');
      dom.vaCallPhone.textContent = aliasHint ? `${aliasHint} · ${contact.phone}` : contact.phone;
    }
    if (dom.btnVaConfirmCall) {
      dom.btnVaConfirmCall.textContent =
        finalMode === 'whatsapp' ? `💬 Abrir WhatsApp de ${contact.name}` : `📞 Confirmar llamada`;
    }
    if (dom.vaCallConfirm) dom.vaCallConfirm.hidden = false;
  };

  const setVaReply = (text, { shouldSpeak = true } = {}) => {
    const clean = String(text || '').trim();
    vaState.lastSpokenReply = clean;
    if (dom.vaResponseText) dom.vaResponseText.textContent = clean;
    if (dom.btnVaRepeat) dom.btnVaRepeat.hidden = !clean;
    if (shouldSpeak && clean) {
      const token = ++vaState.speakToken;
      vaState.speaking = true;
      window.__syncWakeWordListener?.();
      speak(clean, ttsOptions()).finally(() => {
        if (vaState.speakToken === token) {
          vaState.speaking = false;
          window.__syncWakeWordListener?.();
        }
      });
    }
  };

  const stopVaListening = () => {
    if (vaState.controller) {
      try {
        vaState.controller.stop();
      } catch {}
      vaState.controller = null;
    }
    vaState.listening = false;
    if (!vaState.thinking && !vaState.speaking) setVaButtonState('idle');
  };

  const closeVoiceAssistantModal = () => {
    stopVaListening();
    vaState.speakToken += 1;
    vaState.speaking = false;
    stopAllAudio();
    hideVaCallConfirm();
    if (typeof window.__cancelWakeCapture === 'function') {
      window.__cancelWakeCapture();
    }
    if (dom.commVoiceAssistantModal) {
      dom.commVoiceAssistantModal.hidden = true;
    }
    window.__syncWakeWordListener?.();
  };

  const pauseBackgroundMediaForVoice = () => {
    stopAllAudio();
    stopMusicPreview();
    stopRadioPreview();
    if (state.music.audio && state.music.isPlaying) {
      state.music.audio.pause();
      state.music.isPlaying = false;
      renderCardsGrid();
    }
    if (state.radio.audio && state.radio.isPlaying) {
      state.radio.audio.pause();
      state.radio.isPlaying = false;
      renderCardsGrid();
    }
  };

  const handleVoiceAssistantCommand = async (rawText) => {
    const spoken = String(rawText || '').trim();
    if (!spoken) return;

    hideVaCallConfirm();
    if (dom.vaHeardBox) dom.vaHeardBox.hidden = false;
    if (dom.vaHeardText) dom.vaHeardText.textContent = `“${spoken}”`;

    const intent = parseLocalVoiceIntent(spoken, state.settings);

    // 1. Llamada a contacto autorizado (siempre con confirmación visual grande)
    if (intent.type === 'call_contact') {
      showVaCallConfirm(intent.contact, intent.preferredMode);
      const verb = intent.preferredMode === 'whatsapp' ? 'abrir WhatsApp con' : 'llamar a';
      setVaReply(`¿Querés ${verb} ${intent.contact.name}? Tocá el botón verde para confirmar.`);
      return;
    }

    // 2. Contacto no autorizado / no encontrado (nunca marcar números desconocidos)
    if (intent.type === 'call_not_found') {
      const authorized = buildAuthorizedContacts(state.settings);
      const names = authorized.slice(0, 4).map((c) => c.name).join(', ');
      const extra = names
        ? `Los contactos autorizados son: ${names}.`
        : 'Todavía no hay contactos cargados en la agenda de Modo Familia.';
      setVaReply(`No encontré a "${intent.requestedTarget || 'esa persona'}" en tu agenda autorizada. ${extra}`);
      return;
    }

    // 3. Avisar a la familia en tiempo real
    if (intent.type === 'notify_family') {
      vaState.thinking = true;
      setVaButtonState('thinking');
      try {
        await sendTeenRequest({
          label: `🎙️ ${intent.message}`,
          category: 'familia',
          transcript: intent.message
        });
        logUsageEvent({ label: `Asistente: ${intent.message}`, category: 'familia' }).catch(() => {});
        setVaReply(`Listo, ya le avisé a tu familia: "${intent.message}".`);
      } catch {
        setVaReply('No pude enviar el aviso en este momento. Verificá la conexión a internet.');
      } finally {
        vaState.thinking = false;
        setVaButtonState('idle');
      }
      return;
    }

    // 4. Día y hora (100% offline, 0 tokens)
    if (intent.type === 'time') {
      const dt = getDateTimeSummary(new Date());
      setVaReply(`${dt.headline} · ${dt.details}. ${dt.speechText}`);
      return;
    }

    // 5. Clima (Geolocalización o ciudad respaldo -> Open-Meteo, 0 tokens)
    if (intent.type === 'weather') {
      vaState.thinking = true;
      setVaButtonState('thinking');
      try {
        const target =
          typeof window.__resolveActiveWeatherTarget === 'function'
            ? await window.__resolveActiveWeatherTarget()
            : {
                city: state.settings.weatherCity || 'Buenos Aires',
                lat: Number(state.settings.weatherLat) || -34.6037,
                lon: Number(state.settings.weatherLon) || -58.3816
              };
        const summary = await fetchWeatherSummary({
          city: target.city,
          lat: target.lat,
          lon: target.lon
        });
        setVaReply(`${summary.icon} ${summary.headline}. ${summary.speechText}`);
      } catch {
        setVaReply('No pude consultar el clima en este momento. Revisá tu conexión a internet.');
      } finally {
        vaState.thinking = false;
        setVaButtonState('idle');
      }
      return;
    }

    // 6. Noticias (abre el lector de noticias existente con botones grandes)
    if (intent.type === 'news') {
      closeVoiceAssistantModal();
      if (typeof window.__openNewsAudioModal === 'function') {
        window.__openNewsAudioModal(intent.topic || state.settings.newsAudioTopic || 'argentina');
      }
      return;
    }

    // 7. Apagar radio
    if (intent.type === 'radio_off') {
      if (state.radio.audio && state.radio.isPlaying) {
        state.radio.audio.pause();
        state.radio.audio.removeAttribute('src');
        state.radio.audio.load();
        state.radio.isPlaying = false;
        renderCardsGrid();
        setVaReply('Listo, apagué la radio.');
      } else {
        setVaReply('La radio ya estaba apagada.');
      }
      return;
    }

    // 8. Prender radio (usa la radio configurada o busca por nombre)
    if (intent.type === 'radio_on') {
      if (intent.query) {
        vaState.thinking = true;
        setVaButtonState('thinking');
        try {
          const found = await searchRadioStations(intent.query);
          if (found && found.length > 0) {
            const st = found[0];
            state.settings = saveSettings({
              enableRadioCard: true,
              radioName: st.name,
              radioUrl: st.url
            });
            setVaReply(`Poniendo ${st.name}.`, { shouldSpeak: false });
            closeVoiceAssistantModal();
            if (typeof window.__toggleRadioCard === 'function') {
              window.__toggleRadioCard();
            }
            return;
          }
        } catch {
          // Seguir con la radio por defecto
        } finally {
          vaState.thinking = false;
          setVaButtonState('idle');
        }
      }

      if (!state.settings.radioUrl) {
        state.settings = saveSettings({
          enableRadioCard: true,
          radioName: 'Radio Nacional Folklórica FM 98.7',
          radioUrl: 'https://sa.mp3.icecast.magma.edge-access.net/sc_rad38'
        });
      }
      closeVoiceAssistantModal();
      if (typeof window.__toggleRadioCard === 'function' && !state.radio.isPlaying) {
        window.__toggleRadioCard();
      }
      return;
    }

    // 8b. Prender / apagar TV en vivo
    if (intent.type === 'tv_off') {
      if (dom.commNewsTvModal && !dom.commNewsTvModal.hidden) {
        closeNewsTvModal();
        setVaReply('Listo, cerré la tele.');
      } else {
        setVaReply('La tele ya estaba cerrada.');
      }
      return;
    }

    if (intent.type === 'tv_on') {
      closeVoiceAssistantModal();
      if (typeof window.__openNewsTvModal === 'function') {
        window.__openNewsTvModal(intent.channelId || undefined);
      }
      return;
    }

    // 9. Ayuda
    if (intent.type === 'help') {
      setVaReply(
        'Podés pedirme: llamar a un familiar de tu agenda, preguntar qué hora es, cómo está el clima, escuchar las noticias de hoy, poner la radio o avisarle algo a tu familia.'
      );
      return;
    }

    // 10. Consulta abierta -> Solo usar IA si está activado el modo 'ai'
    const aiEnabled = state.settings.voiceAssistantMode === 'ai';
    if (!aiEnabled) {
      setVaReply(
        'Entendí lo que dijiste, pero estoy en modo local sin inteligencia artificial. Podés pedirme la hora, el clima, las noticias, poner la radio, avisar a tu familia o llamar a un contacto guardado.'
      );
      return;
    }

    vaState.thinking = true;
    setVaButtonState('thinking');
    setVaReply('Consultando tu pregunta...', { shouldSpeak: false });

    try {
      const res = await askAssistantAI({
        workerUrl: pushConfig.workerUrl,
        question: intent.text,
        boardId: state.settings.pairingCode || 'local',
        city: state.settings.weatherCity || 'Buenos Aires',
        dailyLimit: Number(state.settings.voiceAssistantDailyLimit) || 10
      });
      setVaReply(res.reply);
      applySettingsToUI();
    } catch {
      setVaReply('No pude conectarme para responder esa pregunta. Intentemos de nuevo en un momento.');
    } finally {
      vaState.thinking = false;
      setVaButtonState('idle');
    }
  };

  const startVaListening = async () => {
    if (vaState.thinking || vaState.listening) return;

    if (wakeState?.controller) {
      await wakeState.controller.pause();
    }
    pauseBackgroundMediaForVoice();
    hideVaCallConfirm();

    const ctrl = listenSingleCommand({
      lang: 'es-AR',
      onStart: () => {
        vaState.listening = true;
        setVaButtonState('listening');
        if (dom.vaHeardBox) dom.vaHeardBox.hidden = false;
        if (dom.vaHeardText) dom.vaHeardText.textContent = 'Escuchando...';
      },
      onInterim: (partial) => {
        if (dom.vaHeardBox) dom.vaHeardBox.hidden = false;
        if (dom.vaHeardText) dom.vaHeardText.textContent = `“${partial}”`;
      },
      onResult: (finalText) => {
        vaState.listening = false;
        vaState.controller = null;
        setVaButtonState('idle');
        handleVoiceAssistantCommand(finalText);
      },
      onError: (code) => {
        vaState.listening = false;
        vaState.controller = null;
        setVaButtonState('idle');
        if (code === 'unsupported') {
          setVaReply('Este navegador no soporta reconocimiento de voz. Podés usar los botones rápidos de abajo o abrir la app en Chrome.');
        } else if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVaReply('Necesito permiso para usar el micrófono. Pedile a un familiar que habilite el micrófono para Mi Espacio.');
        } else if (code === 'no-speech') {
          setVaReply('No detecté sonido del micrófono. Revisá el ícono del micrófono en la barra de Chrome para elegir el dispositivo correcto, o escribí tu pregunta abajo.');
        } else {
          setVaReply('Hubo un problemita con el micrófono. Tocá el botón para intentar otra vez.');
        }
      },
      onEnd: () => {
        vaState.listening = false;
        vaState.controller = null;
        if (!vaState.thinking && !vaState.speaking) setVaButtonState('idle');
        window.__syncWakeWordListener?.();
      }
    });

    if (ctrl) {
      vaState.controller = ctrl;
    } else {
      window.__syncWakeWordListener?.();
    }
  };

  const toggleVaListening = () => {
    if (vaState.thinking) return;
    if (vaState.listening) {
      stopVaListening();
      window.__syncWakeWordListener?.();
      return;
    }
    if (vaState.speaking || wakeState?.capturing) {
      vaState.speakToken += 1;
      vaState.speaking = false;
      stopAllAudio();
      window.__cancelWakeCapture?.();
    }
    startVaListening();
  };

  window.__openVoiceAssistantModal = ({ initialReply } = {}) => {
    pauseBackgroundMediaForVoice();
    hideVaCallConfirm();
    vaState.thinking = false;
    vaState.listening = false;
    setVaButtonState('idle');

    if (dom.vaHeardBox) dom.vaHeardBox.hidden = true;
    if (dom.vaModeBadge) {
      const isAi = state.settings.voiceAssistantMode === 'ai';
      const limit = Number(state.settings.voiceAssistantDailyLimit) || 10;
      const usage = getDailyAiUsage();
      dom.vaModeBadge.textContent = isAi
        ? `✨ Híbrido con IA (hoy ${usage.count}/${limit})`
        : '⚡ Comandos locales (gratis)';
    }
    const initialText =
      typeof initialReply === 'string'
        ? initialReply
        : 'Tocá el botón grande y decime en qué te puedo ayudar.';
    setVaReply(initialText, { shouldSpeak: false });

    if (dom.commVoiceAssistantModal) {
      dom.commVoiceAssistantModal.hidden = false;
    }
    window.__syncWakeWordListener?.();
  };

  dom.btnCloseVoiceAssistant?.addEventListener('click', closeVoiceAssistantModal);
  dom.commVoiceAssistantModal?.addEventListener('click', (e) => {
    if (e.target === dom.commVoiceAssistantModal) closeVoiceAssistantModal();
  });
  dom.btnVaTalk?.addEventListener('click', toggleVaListening);
  dom.btnVaRepeat?.addEventListener('click', () => {
    if (vaState.lastSpokenReply) {
      speak(vaState.lastSpokenReply, ttsOptions());
    }
  });
  dom.btnVaCancelCall?.addEventListener('click', () => {
    hideVaCallConfirm();
    setVaReply('Llamada cancelada.');
  });
  dom.btnVaConfirmCall?.addEventListener('click', () => {
    const pending = vaState.pendingCall;
    if (!pending) return;
    hideVaCallConfirm();
    closeVoiceAssistantModal();
    if (typeof window.__triggerDirectCall === 'function') {
      window.__triggerDirectCall({
        name: pending.name,
        phone: pending.phone,
        mode: pending.mode || 'tel'
      });
    }
  });
  document.querySelectorAll('[data-va-sample]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const sample = chip.dataset.vaSample || '';
      if (sample) handleVoiceAssistantCommand(sample);
    });
  });
  dom.vaTextForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = (dom.vaTextInput?.value || '').trim();
    if (!typed) return;
    if (dom.vaTextInput) dom.vaTextInput.value = '';
    stopVaListening();
    handleVoiceAssistantCommand(typed);
  });

  // =========================================================================
  // ACTIVACIÓN POR VOZ CONTINUA ("René") EN MODO COMUNICADOR
  // =========================================================================
  const wakeState = {
    controller: null,
    mutedByUser: false,
    lastTriggerAt: 0,
    wakeLock: null,
    status: 'stopped',
    capturing: false,
    captureSessionId: 0,
    debounceTimer: null,
    audioCtx: null
  };

  const getWakeAudioContext = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!wakeState.audioCtx || wakeState.audioCtx.state === 'closed') {
      wakeState.audioCtx = new AudioCtx();
    }
    if (wakeState.audioCtx.state === 'suspended') {
      wakeState.audioCtx.resume().catch(() => {});
    }
    return wakeState.audioCtx;
  };

  const unlockWakeAudio = () => {
    try {
      getWakeAudioContext();
    } catch {}
  };
  document.addEventListener('pointerdown', unlockWakeAudio, { passive: true });
  document.addEventListener('keydown', unlockWakeAudio, { passive: true });

  const playWakeChime = (variant = 'wake') => {
    try {
      const ctx = getWakeAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const tones =
        variant === 'ready'
          ? [{ freq: 880, start: 0, dur: 0.1, peak: 0.16 }]
          : [
              { freq: 523.25, start: 0, dur: 0.14, peak: 0.22 },
              { freq: 783.99, start: 0.1, dur: 0.2, peak: 0.24 }
            ];

      tones.forEach(({ freq, start, dur, peak }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      });
    } catch {}
  };

  const clearWakeDebounce = () => {
    if (wakeState.debounceTimer) {
      clearTimeout(wakeState.debounceTimer);
      wakeState.debounceTimer = null;
    }
  };

  window.__cancelWakeCapture = () => {
    clearWakeDebounce();
    wakeState.capturing = false;
    wakeState.captureSessionId += 1;
  };

  const updateWakePillUI = () => {
    if (!dom.commWakePill) return;
    const isComm = state.activeRole === 'communicator';
    const enabled = Boolean(state.settings.enableVoiceAssistant && state.settings.voiceWakeWordEnabled);
    dom.commWakePill.hidden = !(isComm && enabled);
    if (!isComm || !enabled) return;

    const wakeName = (state.settings.voiceWakeWordName || 'René').trim() || 'René';
    const isMuted = wakeState.mutedByUser;
    const isDenied = wakeState.status === 'denied' || wakeState.status === 'unsupported';

    dom.commWakePill.classList.toggle('is-active', !isMuted && !isDenied);
    dom.commWakePill.classList.toggle('is-muted', isMuted || isDenied);
    dom.commWakePill.setAttribute('aria-pressed', String(!isMuted && !isDenied));

    if (wakeState.status === 'unsupported') {
      dom.commWakePill.textContent = '🎙️ Voz continua no soportada';
    } else if (wakeState.status === 'denied') {
      dom.commWakePill.textContent = '🎙️ Habilitá micrófono para "' + wakeName + '"';
    } else if (isMuted) {
      dom.commWakePill.textContent = `🔇 "${wakeName}" pausado (tocar para activar)`;
    } else {
      dom.commWakePill.textContent = `🎙️ Decí "${wakeName}" para hablar`;
    }
  };

  const releaseScreenWakeLock = () => {
    if (wakeState.wakeLock) {
      wakeState.wakeLock.release().catch(() => {});
      wakeState.wakeLock = null;
    }
  };

  const acquireScreenWakeLock = async () => {
    if (wakeState.wakeLock || !navigator.wakeLock?.request) return;
    try {
      wakeState.wakeLock = await navigator.wakeLock.request('screen');
      wakeState.wakeLock.addEventListener('release', () => {
        wakeState.wakeLock = null;
      });
    } catch {}
  };

  const stopWakeWord = () => {
    clearWakeDebounce();
    wakeState.capturing = false;
    wakeState.captureSessionId += 1;
    if (wakeState.controller) {
      wakeState.controller.stop();
      wakeState.controller = null;
    }
    wakeState.status = 'stopped';
    releaseScreenWakeLock();
    updateWakePillUI();
  };

  const executeWakeCommand = async (commandText) => {
    clearWakeDebounce();
    wakeState.capturing = true;
    wakeState.lastTriggerAt = Date.now();
    const mySession = ++wakeState.captureSessionId;

    await wakeState.controller?.pause();
    if (wakeState.captureSessionId !== mySession) return;

    playWakeChime('wake');

    const intent = parseLocalVoiceIntent(commandText, state.settings);
    const opensOwnScreen = intent.type === 'tv_on' || intent.type === 'news' || intent.type === 'radio_on';
    if (!opensOwnScreen) {
      window.__openVoiceAssistantModal?.({ initialReply: '' });
    }
    try {
      await handleVoiceAssistantCommand(commandText);
    } finally {
      if (wakeState.captureSessionId === mySession) {
        wakeState.capturing = false;
        window.__syncWakeWordListener?.();
      }
    }
  };

  const triggerWakePromptAndListen = async () => {
    clearWakeDebounce();
    wakeState.capturing = true;
    wakeState.lastTriggerAt = Date.now();
    const mySession = ++wakeState.captureSessionId;

    // Esperar a que SpeechRecognition libere el micrófono antes de hablar y escuchar el comando
    await wakeState.controller?.pause();
    if (wakeState.captureSessionId !== mySession) return;

    pauseBackgroundMediaForVoice();
    playWakeChime('wake');
    window.__openVoiceAssistantModal?.({ initialReply: '¿Sí, te escucho?' });
    setVaButtonState('speaking');

    vaState.speaking = true;
    const speakToken = ++vaState.speakToken;
    try {
      await speak('¿Sí, te escucho?', ttsOptions());
    } finally {
      if (vaState.speakToken === speakToken) {
        vaState.speaking = false;
      }
    }

    if (
      wakeState.captureSessionId !== mySession ||
      !wakeState.capturing ||
      !dom.commVoiceAssistantModal ||
      dom.commVoiceAssistantModal.hidden ||
      vaState.listening
    ) {
      wakeState.capturing = false;
      window.__syncWakeWordListener?.();
      return;
    }

    playWakeChime('ready');
    await pauseMs(120);

    if (
      wakeState.captureSessionId !== mySession ||
      !wakeState.capturing ||
      !dom.commVoiceAssistantModal ||
      dom.commVoiceAssistantModal.hidden
    ) {
      wakeState.capturing = false;
      window.__syncWakeWordListener?.();
      return;
    }

    wakeState.capturing = false;
    await startVaListening();
  };

  const handleWakeTranscript = (text, isFinal) => {
    if (wakeState.capturing || vaState.listening || vaState.thinking || vaState.speaking) return;

    const now = Date.now();
    if (now - wakeState.lastTriggerAt < 1800) return;

    const wakeName = (state.settings.voiceWakeWordName || 'René').trim() || 'René';
    const extracted = extractWakeWordCommand(text, wakeName);
    if (!extracted.matched) return;

    clearWakeDebounce();

    if (extracted.command) {
      if (isFinal) {
        executeWakeCommand(extracted.command);
      } else {
        // Esperar a que termine la frase (o ~1.1s de pausa) para no cortar a mitad de oración
        wakeState.debounceTimer = setTimeout(() => {
          wakeState.debounceTimer = null;
          if (!wakeState.capturing && !vaState.listening && !vaState.thinking && !vaState.speaking) {
            executeWakeCommand(extracted.command);
          }
        }, 1100);
      }
      return;
    }

    // Solo dijo el nombre ("René"): pitido + "¿Sí, te escucho?" + abrir micrófono
    if (isFinal) {
      triggerWakePromptAndListen();
    } else {
      wakeState.debounceTimer = setTimeout(() => {
        wakeState.debounceTimer = null;
        if (!wakeState.capturing && !vaState.listening && !vaState.thinking && !vaState.speaking) {
          triggerWakePromptAndListen();
        }
      }, 900);
    }
  };

  const syncWakeWordListener = () => {
    const shouldRun =
      state.activeRole === 'communicator' &&
      Boolean(state.settings.enableVoiceAssistant) &&
      Boolean(state.settings.voiceWakeWordEnabled) &&
      !wakeState.mutedByUser;

    if (!shouldRun) {
      stopWakeWord();
      return;
    }

    acquireScreenWakeLock();

    const tvOpen = dom.commNewsTvModal && !dom.commNewsTvModal.hidden;
    const mediaPlaying = Boolean(state.radio.isPlaying || state.music.isPlaying);
    const busyWithVoice = Boolean(
      wakeState.capturing || vaState.listening || vaState.thinking || vaState.speaking
    );

    if (!wakeState.controller) {
      wakeState.controller = startWakeWordListener({
        lang: 'es-AR',
        onTranscript: handleWakeTranscript,
        onStateChange: (status) => {
          wakeState.status = status;
          updateWakePillUI();
        },
        onFatalError: () => {
          updateWakePillUI();
        }
      });
    }

    if (wakeState.controller) {
      if (busyWithVoice || tvOpen || mediaPlaying) {
        wakeState.controller.pause();
      } else {
        wakeState.controller.resume();
      }
    }
    updateWakePillUI();
  };

  window.__syncWakeWordListener = syncWakeWordListener;

  dom.commWakePill?.addEventListener('click', () => {
    wakeState.mutedByUser = !wakeState.mutedByUser;
    syncWakeWordListener();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncWakeWordListener();
    } else {
      wakeState.controller?.pause();
    }
  });

  // =========================================================================
  // PERFIL INICIAL (Adolescente / TEA vs. Persona Mayor) + BÚSQUEDA COMPACTA 🔍
  // =========================================================================
  const applyUserProfilePreset = async (profile) => {
    const target = profile === 'senior' ? 'senior' : 'teen';
    const patch =
      target === 'senior'
        ? {
            userProfile: 'senior',
            showPhraseBar: false,
            showQuickBar: false,
            communicatorTheme: 'light',
            largeTextMode: true,
            enableNewsAudioCard: true,
            enableNewsTvCard: true,
            enableWeatherCard: true,
            enableDateTimeCard: true,
            enableRadioCard: true,
            enableVoiceAssistant: true,
            voiceWakeWordEnabled: true,
            enableHealthCall: Boolean(state.settings.healthCallPhone),
            radioName: state.settings.radioUrl
              ? state.settings.radioName
              : 'Radio Nacional Folklórica FM 98.7',
            radioUrl:
              state.settings.radioUrl ||
              'https://sa.mp3.icecast.magma.edge-access.net/sc_rad38'
          }
        : {
            userProfile: 'teen',
            showPhraseBar: true,
            showQuickBar: true,
            communicatorTheme: 'dark',
            largeTextMode: false,
            enableNewsAudioCard: false,
            enableNewsTvCard: false,
            enableWeatherCard: false,
            enableDateTimeCard: false,
            enableRadioCard: false,
            enableVoiceAssistant: false,
            enableHealthCall: false
          };

    state.settings = saveSettings(patch);
    if (target === 'teen') {
      state.cardSearchQuery = '';
      if (dom.commCardSearchInput) dom.commCardSearchInput.value = '';
      if (dom.commCardSearchBar) dom.commCardSearchBar.hidden = true;
      if (dom.btnCommSearchToggle) dom.btnCommSearchToggle.setAttribute('aria-expanded', 'false');
    }
    applySettingsToUI();
    applySettingsLayoutForProfile(target);
    renderPhraseBar();
    renderCardsGrid();
    await saveBoardPreference(patch);
    state.cards = await syncCardsForUserProfile(target);
    renderCardsGrid();
    renderManageCardsList();
  };
  window.__applyUserProfilePreset = applyUserProfilePreset;

  dom.landingProfileBtns?.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyUserProfilePreset(btn.dataset.profileChoice);
    });
  });

  const closeCardSearchBar = () => {
    state.cardSearchQuery = '';
    if (dom.commCardSearchInput) dom.commCardSearchInput.value = '';
    if (dom.commCardSearchBar) dom.commCardSearchBar.hidden = true;
    if (dom.btnCommSearchToggle) {
      dom.btnCommSearchToggle.setAttribute('aria-expanded', 'false');
      dom.btnCommSearchToggle.classList.remove('is-active');
    }
    renderCardsGrid();
  };

  dom.btnCommSearchToggle?.addEventListener('click', () => {
    if (!dom.commCardSearchBar) return;
    const willOpen = dom.commCardSearchBar.hidden;
    if (willOpen) {
      dom.commCardSearchBar.hidden = false;
      dom.btnCommSearchToggle.setAttribute('aria-expanded', 'true');
      dom.btnCommSearchToggle.classList.add('is-active');
      dom.commCardSearchInput?.focus();
    } else {
      closeCardSearchBar();
    }
  });

  dom.commCardSearchInput?.addEventListener('input', () => {
    state.cardSearchQuery = dom.commCardSearchInput.value || '';
    renderCardsGrid();
  });

  dom.btnCommSearchClear?.addEventListener('click', closeCardSearchBar);

  dom.btnCommEnablePush?.addEventListener('click', async () => {
    if (typeof Notification === 'undefined') return;
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      await registerPushToken('communicator');
      dom.btnCommEnablePush.hidden = true;
    }
  });

  dom.btnToggleRemoteNotify.addEventListener('click', () => {
    const next = !state.settings.notifyFamilyOnTap;
    state.settings = saveSettings({ notifyFamilyOnTap: next });
    applySettingsToUI();
  });

  dom.btnPushSpeak.addEventListener('click', () => {
    if (state.gazeDemoActive) {
      speak('Prueba de modo mirada: ¿Querés tomar agua? Sí, o No.', ttsOptions());
      return;
    }
    const pending = state.liveEvents.find((e) => e.id === state.activeIncomingQuestionId);
    if (!pending) return;
    speak(buildQuestionSpeechText(pending), ttsOptions());
  });

  dom.btnPushGazePause?.addEventListener('click', () => {
    if (activeGazeController) {
      stopPushGazeSession({ keepBar: true });
      if (dom.pushGazeStatus) dom.pushGazeStatus.textContent = 'Modo mirada en pausa';
      if (dom.btnPushGazePause) dom.btnPushGazePause.textContent = 'Reanudar';
    } else {
      startPushGazeSession();
    }
  });

  dom.btnPushA.addEventListener('click', () => answerFromPushModal('A'));
  dom.btnPushB.addEventListener('click', () => answerFromPushModal('B'));
  dom.btnPushDismiss.addEventListener('click', () => {
    if (!state.gazeDemoActive) {
      state.dismissedPushQuestionId = state.activeIncomingQuestionId;
    }
    closePushQuestionModal();
  });

  dom.incomingBanner.addEventListener('click', () => {
    const pending = state.liveEvents.find(
      (e) => e.type === 'parent_question' && e.status === 'pending'
    );
    if (!pending) return;
    state.dismissedPushQuestionId = null;
    openPushQuestionModal(pending);
  });

  dom.btnPlayPhrase.addEventListener('click', async () => {
    if (state.phraseTokens.length === 0) return;
    await speak(state.phraseTokens.join('. '), ttsOptions());
  });

  dom.btnBackspacePhrase.addEventListener('click', () => {
    state.phraseTokens.pop();
    renderPhraseBar();
  });

  dom.btnClearPhrase.addEventListener('click', () => {
    state.phraseTokens = [];
    renderPhraseBar();
  });
}

function renderPhraseBar() {
  dom.phraseBar.hidden = !state.settings.showPhraseBar;
  const hasTokens = state.phraseTokens.length > 0;
  dom.btnPlayPhrase.disabled = !hasTokens;
  dom.btnBackspacePhrase.disabled = !hasTokens;
  dom.btnClearPhrase.disabled = !hasTokens;

  if (!hasTokens) {
    dom.phraseTokens.innerHTML =
      '<span class="phrase-bar__placeholder">Tocá las tarjetas para armar una frase...</span>';
    return;
  }

  dom.phraseTokens.innerHTML = '';
  state.phraseTokens.forEach((txt) => {
    const chip = document.createElement('span');
    chip.className = 'phrase-token';
    chip.textContent = txt;
    dom.phraseTokens.appendChild(chip);
  });
}

function getOrderedCategories() {
  const realCats = CATEGORIES.filter((c) => c.id !== 'all');
  const savedOrder = Array.isArray(state.settings.categoryOrder)
    ? state.settings.categoryOrder
    : ['limites', 'necesidades', 'familia', 'ocio'];
  const orderMap = new Map(savedOrder.map((id, i) => [id, i]));
  return [...realCats].sort((a, b) => {
    const ia = orderMap.has(a.id) ? orderMap.get(a.id) : 99;
    const ib = orderMap.has(b.id) ? orderMap.get(b.id) : 99;
    return ia - ib;
  });
}

function getCategoryOrderIndex(catId) {
  const ordered = getOrderedCategories();
  const idx = ordered.findIndex((c) => c.id === catId);
  return idx === -1 ? 99 : idx;
}

function renderCategories() {
  dom.categoryFilters.innerHTML = '';
  const allCat = CATEGORIES.find((c) => c.id === 'all');
  const orderedList = [allCat, ...getOrderedCategories()].filter(Boolean);
  const catIconMap = {
    all: { icon: 'fa-table-cells-large', tone: 'cyan' },
    limites: { icon: 'fa-heart-pulse', tone: 'rose' },
    necesidades: { icon: 'fa-utensils', tone: 'amber' },
    familia: { icon: 'fa-users', tone: 'purple' },
    ocio: { icon: 'fa-headphones', tone: 'emerald' }
  };
  orderedList.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `category-pill ${state.activeCategory === cat.id ? 'is-active' : ''}`;
    const meta = catIconMap[cat.id] || { icon: 'fa-tag', tone: 'cyan' };
    btn.dataset.catTone = meta.tone;
    const ico = document.createElement('i');
    ico.className = `fa-solid ${meta.icon} category-pill__icon`;
    ico.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = cat.label;
    btn.append(ico, txt);
    btn.addEventListener('click', () => {
      state.activeCategory = cat.id;
      renderCategories();
      renderCardsGrid();
    });
    dom.categoryFilters.appendChild(btn);
  });
}

function bindCommOrganizeMode() {
  if (!dom.btnCommOrganize) return;

  const updateOrganizeUI = () => {
    if (dom.commOrganizeBar) dom.commOrganizeBar.hidden = !state.organizeMode;
    dom.btnCommOrganize.classList.toggle('is-active', state.organizeMode);
    dom.btnCommOrganize.setAttribute('aria-pressed', String(state.organizeMode));
    if (dom.btnCommShowHidden) {
      dom.btnCommShowHidden.classList.toggle('is-active', state.showHiddenInOrganize);
      dom.btnCommShowHidden.setAttribute('aria-pressed', String(state.showHiddenInOrganize));
    }
    if (dom.commShell) {
      dom.commShell.classList.toggle('is-organizing-board', state.organizeMode);
    }
  };

  const enterOrganizeMode = () => {
    state.organizeMode = true;
    state.showHiddenInOrganize = true;
    state.organizeMoveSourceId = null;
    updateOrganizeUI();
    renderCardsGrid();
    syncAutoScanState();
  };

  const exitOrganizeMode = () => {
    state.organizeMode = false;
    state.showHiddenInOrganize = true;
    state.organizeMoveSourceId = null;
    updateOrganizeUI();
    renderCardsGrid();
    syncAutoScanState();
  };

  // Toque largo de 1.3s para activar (protege contra toques accidentales); 1 toque para salir
  let holdTimer = null;
  let holdStart = 0;
  const ORG_HOLD_MS = 1300;

  const cancelOrgHold = () => {
    if (holdTimer) {
      clearInterval(holdTimer);
      holdTimer = null;
    }
    if (dom.commOrganizeHoldFill) dom.commOrganizeHoldFill.style.width = '0%';
  };

  const startOrgHold = (e) => {
    if (state.organizeMode) {
      e.preventDefault();
      exitOrganizeMode();
      return;
    }
    if (holdTimer) return;
    holdStart = performance.now();
    holdTimer = setInterval(() => {
      const pct = Math.min(100, ((performance.now() - holdStart) / ORG_HOLD_MS) * 100);
      if (dom.commOrganizeHoldFill) dom.commOrganizeHoldFill.style.width = `${pct}%`;
      if (pct >= 100) {
        cancelOrgHold();
        if (typeof window.__requestFamilyPin === 'function') {
          window.__requestFamilyPin(enterOrganizeMode);
        } else {
          enterOrganizeMode();
        }
      }
    }, 35);
  };

  dom.btnCommOrganize.addEventListener('pointerdown', startOrgHold);
  dom.btnCommOrganize.addEventListener('pointerup', cancelOrgHold);
  dom.btnCommOrganize.addEventListener('pointerleave', cancelOrgHold);
  dom.btnCommOrganize.addEventListener('pointercancel', cancelOrgHold);

  dom.btnCommOrganizeDone?.addEventListener('click', exitOrganizeMode);
  dom.btnCommShowHidden?.addEventListener('click', () => {
    state.showHiddenInOrganize = !state.showHiddenInOrganize;
    updateOrganizeUI();
    renderCardsGrid();
  });
}

async function moveBoardItem(boardId, delta, currentVisibleIds) {
  const idx = currentVisibleIds.indexOf(boardId);
  const targetIdx = idx + delta;
  if (idx < 0 || targetIdx < 0 || targetIdx >= currentVisibleIds.length) return;

  const swapId = currentVisibleIds[targetIdx];
  const existing = Array.isArray(state.settings.boardCardOrder) ? [...state.settings.boardCardOrder] : [];

  // Asegurar que todos los IDs visibles estén presentes en la lista base manteniendo orden actual
  const merged = [];
  const seen = new Set();
  currentVisibleIds.forEach((id) => {
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  });
  existing.forEach((id) => {
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  });

  const a = merged.indexOf(boardId);
  const b = merged.indexOf(swapId);
  if (a >= 0 && b >= 0) {
    [merged[a], merged[b]] = [merged[b], merged[a]];
  }

  state.settings = saveSettings({ boardCardOrder: merged });
  renderCardsGrid();
  await saveBoardPreference({ boardCardOrder: merged });
}

async function reorderBoardItemTo(sourceId, targetId, currentVisibleIds) {
  if (!sourceId || !targetId || sourceId === targetId) return;
  const existing = Array.isArray(state.settings.boardCardOrder) ? state.settings.boardCardOrder : [];
  const merged = [];
  const seen = new Set();
  [...currentVisibleIds, ...existing].forEach((id) => {
    if (id && !seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  });

  const from = merged.indexOf(sourceId);
  if (from < 0) return;
  merged.splice(from, 1);
  const to = merged.indexOf(targetId);
  if (to < 0) return;
  // Si se mueve hacia atrás en la lista queda después del destino; si se mueve hacia adelante, antes
  const insertAt = from <= to ? to + 1 : to;
  merged.splice(insertAt, 0, sourceId);

  state.settings = saveSettings({ boardCardOrder: merged });
  renderCardsGrid();
  await saveBoardPreference({ boardCardOrder: merged });
}

async function toggleBoardItemHidden(boardId) {
  if (boardId.startsWith('sys:')) {
    const current = Array.isArray(state.settings.hiddenSystemCards)
      ? [...state.settings.hiddenSystemCards]
      : [];
    const idx = current.indexOf(boardId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(boardId);
    }
    state.settings = saveSettings({ hiddenSystemCards: current });
    renderCardsGrid();
    await saveBoardPreference({ hiddenSystemCards: current });
    return;
  }

  const card = state.cards.find((c) => c.id === boardId);
  if (!card) return;
  const updated = { ...card, hidden: !card.hidden };
  await saveCard(updated);
  state.cards = state.cards.map((c) => (c.id === boardId ? updated : c));
  renderCardsGrid();
  renderManageCardsList();
}

function isPredefinedBoardCard(card) {
  if (!card) return false;
  const id = String(card.id || '');
  return (
    id.startsWith('tpl-') ||
    id.startsWith('sys:') ||
    card.authorRole === 'template' ||
    card.authorRole === 'system'
  );
}

function renderBoardInto(cfg) {
  const gridEl = cfg.target;
  const activeCategory = cfg.category;
  const searchQuery = cfg.query;
  const organizeMode = cfg.organize;
  const getMoveSource = () => cfg.getMoveSource();
  const setMoveSource = (v) => cfg.setMoveSource(v);

  const allSortedCards = [...state.cards].sort((a, b) => {
    const catDiff = getCategoryOrderIndex(a.category) - getCategoryOrderIndex(b.category);
    if (catDiff !== 0) return catDiff;
    return (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0);
  });
  const categoryCards =
    activeCategory === 'all'
      ? allSortedCards
      : allSortedCards.filter((c) => c.category === activeCategory);
  const includeHidden = cfg.includeHidden;
  const filtered = includeHidden ? categoryCards : categoryCards.filter((c) => !c.hidden);

  const hiddenSystemSet = new Set(
    Array.isArray(state.settings.hiddenSystemCards) ? state.settings.hiddenSystemCards : []
  );

  gridEl.innerHTML = '';

  // Tarjeta integrada "🎙️ Hablar a Familia" (1 toque para grabar y enviar audio)
  const allowVoiceMsg = state.settings.allowTeenVoiceMessage !== false;
  const showVoiceMsgCard =
    allowVoiceMsg && (activeCategory === 'all' || activeCategory === 'familia');

  const cleanMediaLabel = (raw, fallback, maxLen = 24) => {
    const cleaned = String(raw || '')
      .replace(/[.\-–—|]*\s*\b(aac|mp3|hd|hq|alta|baja|stereo|live|stream)\b.*$/i, '')
      .replace(/\s*\([^)]*$/g, '')
      .trim();
    const base = cleaned || String(raw || '').trim() || fallback;
    return base.length > maxLen ? `${base.slice(0, maxLen - 1).trimEnd()}…` : base;
  };

  const buildStitchBadge = (faClass) => {
    const badge = document.createElement('div');
    badge.className = 'aac-card__badge';
    const ico = document.createElement('i');
    ico.className = `fa-solid ${faClass}`;
    ico.setAttribute('aria-hidden', 'true');
    badge.appendChild(ico);
    return badge;
  };

  const buildStitchCardBody = (title, subtitle = '') => {
    const body = document.createElement('div');
    body.className = 'aac-card__body';
    const label = document.createElement('span');
    label.className = 'aac-card__text';
    label.textContent = title;
    body.appendChild(label);
    if (subtitle) {
      const sub = document.createElement('span');
      sub.className = 'aac-card__sub';
      sub.textContent = subtitle;
      body.appendChild(sub);
    }
    return body;
  };

  const resolveStitchCardMeta = (card) => {
    const t = String(card.text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    // Orden específico primero para garantizar ícono y subtítulo 100% único por tarjeta
    if (t.includes('helado')) return { icon: 'fa-ice-cream', tone: 'rose', sub: 'Postre favorito' };
    if (t.includes('fruta')) return { icon: 'fa-apple-whole', tone: 'emerald', sub: 'Algo fresco' };
    if (t.includes('merendar')) return { icon: 'fa-cookie-bite', tone: 'orange', sub: 'Merienda' };
    if (t.includes('hambre') || t.includes('comer')) return { icon: 'fa-utensils', tone: 'amber', sub: 'Comer algo rico' };
    if (t.includes('agua') || t.includes('sed')) return { icon: 'fa-droplet', tone: 'cyan', sub: 'Tengo sed' };
    if (t.includes('bano') && !t.includes('banarme')) return { icon: 'fa-restroom', tone: 'sky', sub: 'Necesidad urgente' };
    if (t.includes('banarme')) return { icon: 'fa-bath', tone: 'teal', sub: 'Higiene personal' };
    if (t.includes('duele')) return { icon: 'fa-kit-medical', tone: 'rose', sub: 'Avisar dolor' };
    if (t.includes('no me siento bien')) return { icon: 'fa-face-dizzy', tone: 'orange', sub: 'Malestar físico' };
    if (t.includes('medicacion') || t.includes('pastilla')) return { icon: 'fa-pills', tone: 'emerald', sub: 'Aviso médico' };
    if (t.includes('anteojos')) return { icon: 'fa-glasses', tone: 'sky', sub: 'Para ver mejor' };
    if (t.includes('frio')) return { icon: 'fa-snowflake', tone: 'indigo', sub: 'Abrigarse / manta' };
    if (t.includes('calor')) return { icon: 'fa-temperature-high', tone: 'orange', sub: 'Ventilador / aire' };
    if (t.includes('ropa')) return { icon: 'fa-shirt', tone: 'sky', sub: 'Cambiarme' };
    if (t.includes('dormir') || t.includes('cansad')) return { icon: 'fa-moon', tone: 'indigo', sub: 'Ir a dormir' };
    if (t.includes('recostarme') || t.includes('descanso')) return { icon: 'fa-bed', tone: 'purple', sub: 'Descansar un rato' };
    if (t.includes('pausa')) return { icon: 'fa-circle-pause', tone: 'teal', sub: 'Pausa y calma' };
    if (t.includes('ruido') || t.includes('silencio')) return { icon: 'fa-volume-xmark', tone: 'purple', sub: 'Hay mucho ruido' };
    if (t.includes('auriculares')) return { icon: 'fa-headphones', tone: 'cyan', sub: 'Calma sensorial' };
    if (t.includes('pieza')) return { icon: 'fa-door-closed', tone: 'indigo', sub: 'Espacio tranquilo' };
    if (t.includes('toquen')) return { icon: 'fa-hand', tone: 'rose', sub: 'Espacio personal' };
    if (t.includes('no quiero hacer')) return { icon: 'fa-ban', tone: 'rose', sub: 'Más tarde' };
    if (t.includes('abrumad')) return { icon: 'fa-water', tone: 'indigo', sub: 'Sobrecarga sensorial' };
    if (t.includes('respirar')) return { icon: 'fa-wind', tone: 'teal', sub: 'Bajar el ritmo' };
    if (t.includes('tranquil')) return { icon: 'fa-face-smile', tone: 'emerald', sub: 'Me siento bien' };
    if (t.includes('quedarme')) return { icon: 'fa-couch', tone: 'amber', sub: 'Estar acá' };
    if (t.includes('luz')) return { icon: 'fa-sun', tone: 'amber', sub: 'Bajar iluminación' };
    if (t.includes('enojad')) return { icon: 'fa-face-angry', tone: 'rose', sub: 'Siento enojo' };
    if (t.includes('triste')) return { icon: 'fa-face-sad-tear', tone: 'indigo', sub: 'Siento tristeza' };
    if (t.includes('despacio')) return { icon: 'fa-comments', tone: 'cyan', sub: 'Hablar más lento' };
    if (t.includes('casa')) return { icon: 'fa-house', tone: 'teal', sub: 'Volver tranquilo' };
    if (t.includes('acompanen')) return { icon: 'fa-people-arrows', tone: 'teal', sub: 'Estar acompañado' };
    if (t.includes('ayuda')) return { icon: 'fa-hand-holding-heart', tone: 'emerald', sub: 'Pedir apoyo' };
    if (t.includes('celular')) return { icon: 'fa-mobile-screen-button', tone: 'sky', sub: 'Usar teléfono' };
    if (t.includes('computadora')) return { icon: 'fa-laptop', tone: 'indigo', sub: 'Usar computadora' };
    if (t.includes('musica')) return { icon: 'fa-music', tone: 'cyan', sub: 'Calma y relajación' };
    if (t.includes('serie')) return { icon: 'fa-film', tone: 'purple', sub: 'Ver capítulo' };
    if (t.includes('plaza')) return { icon: 'fa-tree', tone: 'emerald', sub: 'Paseo al aire libre' };
    if (t.includes('caminar')) return { icon: 'fa-person-walking', tone: 'teal', sub: 'Salir a caminar' };
    if (t.includes('videojuegos')) return { icon: 'fa-gamepad', tone: 'purple', sub: 'Jugar un rato' };
    if (t.includes('dibujar') || t.includes('pintar')) return { icon: 'fa-palette', tone: 'amber', sub: 'Actividad creativa' };
    if (t.includes('leer')) return { icon: 'fa-book-open', tone: 'indigo', sub: 'Lectura tranquila' };
    if (t.includes('auto')) return { icon: 'fa-car-side', tone: 'sky', sub: 'Salir a pasear' };
    if (t.includes('mate')) return { icon: 'fa-mug-saucer', tone: 'emerald', sub: 'Té o mate' };
    if (t.includes('caliente') || t.includes('te ')) return { icon: 'fa-mug-hot', tone: 'amber', sub: 'Bebida caliente' };
    if (t.includes('mensaje')) return { icon: 'fa-paper-plane', tone: 'cyan', sub: 'Enviar aviso' };
    if (t.includes('llamar') || t.includes('telefono')) return { icon: 'fa-phone', tone: 'emerald', sub: 'Llamada familiar' };
    if (t.includes('mama')) return { icon: 'fa-person-dress', tone: 'rose', sub: 'Hablar con mamá' };
    if (t.includes('papa')) return { icon: 'fa-person', tone: 'sky', sub: 'Hablar con papá' };
    if (t.includes('abuela')) return { icon: 'fa-heart-circle-check', tone: 'purple', sub: 'Hablar con abuela' };
    if (t.includes('amigos')) return { icon: 'fa-user-group', tone: 'amber', sub: 'Ver a mis amigos' };
    if (t.includes('familia')) return { icon: 'fa-house-user', tone: 'emerald', sub: 'Hablar en familia' };
    if (t.includes('abrazo')) return { icon: 'fa-heart', tone: 'rose', sub: 'Cariño y contención' };
    if (t.includes('gracias')) return { icon: 'fa-hands-praying', tone: 'teal', sub: 'Agradecer' };
    if (t.includes('mascota')) return { icon: 'fa-paw', tone: 'amber', sub: 'Compañía animal' };
    if (t.includes('tarea')) return { icon: 'fa-graduation-cap', tone: 'indigo', sub: 'Ayuda escolar' };
    const catDefaults = {
      limites: { icon: 'fa-heart-pulse', tone: 'purple', sub: 'Límites y calma' },
      necesidades: { icon: 'fa-hand-holding-heart', tone: 'cyan', sub: 'Necesidad' },
      familia: { icon: 'fa-users', tone: 'emerald', sub: 'Familia y amigos' },
      ocio: { icon: 'fa-star', tone: 'amber', sub: 'Música y ocio' }
    };
    return catDefaults[card.category] || { icon: 'fa-comment-dots', tone: 'cyan', sub: '' };
  };

  if (showVoiceMsgCard) {
    const voiceBtn = document.createElement('button');
    voiceBtn.type = 'button';
    voiceBtn.className = 'aac-card aac-card--featured';
    voiceBtn.dataset.tone = 'emerald';
    voiceBtn.dataset.boardId = 'sys:voice';
    voiceBtn.setAttribute('aria-label', 'Hablar a Familia');

    voiceBtn.append(
      buildStitchBadge('fa-microphone-lines'),
      buildStitchCardBody('Hablar a Familia', 'Enviar mensaje de voz')
    );
    voiceBtn.addEventListener('click', () => {
      if (typeof window.__openTeenVoiceModal === 'function') {
        window.__openTeenVoiceModal();
      }
    });
    gridEl.appendChild(voiceBtn);
  }

  // Tarjeta integrada de Música (1 toque reproduce, 1 toque pausa; categoría elegida en Modo Familia)
  const musicEnabled = (state.settings.musicCategory || 'calma') !== 'off';
  const showMusicCard =
    musicEnabled && (activeCategory === 'all' || activeCategory === 'ocio');

  if (showMusicCard) {
    const musicBtn = document.createElement('button');
    musicBtn.type = 'button';
    musicBtn.className = `aac-card ${state.music.isPlaying ? 'is-music-playing' : ''}`;
    musicBtn.dataset.tone = 'cyan';
    musicBtn.dataset.boardId = 'sys:music';
    musicBtn.setAttribute('aria-pressed', String(state.music.isPlaying));
    musicBtn.setAttribute('aria-label', state.music.isPlaying ? 'Pausar música' : 'Escuchar música');

    const isStreamMusic = (state.settings.musicCategory || 'calma') === 'stream';
    const shortStreamLabel = cleanMediaLabel(state.settings.musicStreamName, '', 24);
    const musicTitle = state.music.isPlaying ? 'Pausar música' : 'Escuchar música';
    const musicSub = state.music.isPlaying
      ? 'Reproduciendo ahora'
      : isStreamMusic && shortStreamLabel
        ? shortStreamLabel
        : 'Calma y relajación';

    musicBtn.append(
      buildStitchBadge(state.music.isPlaying ? 'fa-pause' : 'fa-music'),
      buildStitchCardBody(musicTitle, musicSub)
    );
    musicBtn.addEventListener('click', () => {
      if (typeof window.__toggleMusicCard === 'function') {
        window.__toggleMusicCard();
      }
    });
    gridEl.appendChild(musicBtn);
  }

  // Tarjeta opcional de Radio en vivo (1 toque prende, 1 toque apaga)
  const radioEnabled = Boolean(state.settings.enableRadioCard && state.settings.radioUrl);
  const showRadioCard =
    radioEnabled && (activeCategory === 'all' || activeCategory === 'ocio');

  if (showRadioCard) {
    const radioBtn = document.createElement('button');
    radioBtn.type = 'button';
    radioBtn.className = `aac-card ${state.radio.isPlaying ? 'is-music-playing' : ''}`;
    radioBtn.dataset.tone = 'teal';
    radioBtn.dataset.boardId = 'sys:radio';
    radioBtn.setAttribute('aria-pressed', String(state.radio.isPlaying));
    const stationShort = cleanMediaLabel(state.settings.radioName, 'Radio en vivo', 24);
    radioBtn.setAttribute('aria-label', state.radio.isPlaying ? 'Apagar radio' : `Escuchar ${stationShort}`);

    radioBtn.append(
      buildStitchBadge(state.radio.isPlaying ? 'fa-stop' : 'fa-radio'),
      buildStitchCardBody(
        state.radio.isPlaying ? 'Apagar radio' : 'Radio Favorita',
        state.radio.isPlaying ? 'Sonando en vivo' : stationShort
      )
    );
    radioBtn.addEventListener('click', () => {
      if (typeof window.__toggleRadioCard === 'function') {
        window.__toggleRadioCard();
      }
    });
    gridEl.appendChild(radioBtn);
  }

  // Tarjeta opcional de Estado del Tiempo (Clima hablado)
  const weatherEnabled = Boolean(state.settings.enableWeatherCard);
  const showWeatherCard =
    weatherEnabled && (activeCategory === 'all' || activeCategory === 'necesidades');

  if (showWeatherCard) {
    const weatherBtn = document.createElement('button');
    weatherBtn.type = 'button';
    weatherBtn.className = 'aac-card';
    weatherBtn.dataset.tone = 'amber';
    weatherBtn.dataset.boardId = 'sys:weather';
    weatherBtn.setAttribute('aria-label', '¿Cómo está el tiempo?');

    const citySub = (state.settings.weatherCity || 'Clima de hoy').trim();
    weatherBtn.append(
      buildStitchBadge('fa-cloud-sun'),
      buildStitchCardBody('¿Cómo está el tiempo?', citySub)
    );
    weatherBtn.addEventListener('click', () => {
      if (typeof window.__openWeatherCard === 'function') {
        window.__openWeatherCard();
      }
    });
    gridEl.appendChild(weatherBtn);
  }

  // Tarjeta opcional de Día y Hora (funciona sin internet)
  const dateTimeEnabled = Boolean(state.settings.enableDateTimeCard);
  const showDateTimeCard =
    dateTimeEnabled && (activeCategory === 'all' || activeCategory === 'necesidades');

  if (showDateTimeCard) {
    const dtBtn = document.createElement('button');
    dtBtn.type = 'button';
    dtBtn.className = 'aac-card';
    dtBtn.dataset.tone = 'indigo';
    dtBtn.dataset.boardId = 'sys:datetime';
    dtBtn.setAttribute('aria-label', '¿Qué día y hora es?');

    const now = new Date();
    const dayLabel = now.toLocaleDateString('es-AR', { weekday: 'long' });
    const timeLabel = now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    const dtSub = `${dayLabel.charAt(0).toUpperCase()}${dayLabel.slice(1)} · ${timeLabel} hs`;

    dtBtn.append(
      buildStitchBadge('fa-clock'),
      buildStitchCardBody('¿Qué día y hora es?', dtSub)
    );
    dtBtn.addEventListener('click', () => {
      if (typeof window.__openDateTimeCard === 'function') {
        window.__openDateTimeCard();
      }
    });
    gridEl.appendChild(dtBtn);
  }

  // Tarjeta opcional de llamada directa a Persona de Contacto (ej: Alicia)
  const contactCallEnabled = Boolean(state.settings.enableContactCall && state.settings.contactCallPhone);
  const showContactCallCard =
    contactCallEnabled && (activeCategory === 'all' || activeCategory === 'familia');

  if (showContactCallCard) {
    const contactName = (state.settings.contactCallName || 'Contacto').trim();
    const isWa = state.settings.contactCallMode === 'whatsapp';
    const callBtn = document.createElement('button');
    callBtn.type = 'button';
    callBtn.className = 'aac-card';
    callBtn.dataset.tone = 'emerald';
    callBtn.dataset.boardId = 'sys:contact';
    callBtn.setAttribute('aria-label', `${isWa ? 'WhatsApp a' : 'Llamar a'} ${contactName}`);

    callBtn.append(
      buildStitchBadge('fa-phone'),
      buildStitchCardBody(`Llamar a ${contactName}`, isWa ? 'WhatsApp / Mensaje' : 'Llamada directa')
    );
    callBtn.addEventListener('click', () => {
      if (typeof window.__triggerDirectCall === 'function') {
        window.__triggerDirectCall({
          name: contactName,
          phone: state.settings.contactCallPhone,
          mode: state.settings.contactCallMode || 'tel'
        });
      }
    });
    gridEl.appendChild(callBtn);
  }

  // Tarjeta opcional de llamada directa a Obra Social / Salud (ej: PAMI)
  const healthCallEnabled = Boolean(state.settings.enableHealthCall && state.settings.healthCallPhone);
  const showHealthCallCard =
    healthCallEnabled && (activeCategory === 'all' || activeCategory === 'necesidades');

  if (showHealthCallCard) {
    const healthName = (state.settings.healthCallName || 'Obra Social').trim();
    const healthBtn = document.createElement('button');
    healthBtn.type = 'button';
    healthBtn.className = 'aac-card';
    healthBtn.dataset.tone = 'rose';
    healthBtn.dataset.boardId = 'sys:health';
    healthBtn.setAttribute('aria-label', `Llamar a ${healthName}`);

    healthBtn.append(
      buildStitchBadge('fa-kit-medical'),
      buildStitchCardBody(`Llamar a ${healthName}`, 'Asistencia de salud')
    );
    healthBtn.addEventListener('click', () => {
      if (typeof window.__triggerDirectCall === 'function') {
        window.__triggerDirectCall({
          name: healthName,
          phone: state.settings.healthCallPhone,
          mode: 'tel'
        });
      }
    });
    gridEl.appendChild(healthBtn);
  }

  // Tarjeta opcional de TV / Noticias en vivo (YouTube integrado sin salir de la app)
  const newsTvEnabled = Boolean(state.settings.enableNewsTvCard);
  const showNewsTvCard =
    newsTvEnabled && (activeCategory === 'all' || activeCategory === 'ocio');

  if (showNewsTvCard) {
    const ch =
      NEWS_TV_CHANNELS.find((c) => c.id === state.settings.newsTvChannelId) ||
      NEWS_TV_CHANNELS[0];
    const tvBtn = document.createElement('button');
    tvBtn.type = 'button';
    tvBtn.className = 'aac-card';
    tvBtn.dataset.tone = 'orange';
    tvBtn.dataset.boardId = 'sys:newstv';
    tvBtn.setAttribute('aria-label', `Ver noticias en vivo: ${ch.name}`);

    tvBtn.append(
      buildStitchBadge('fa-tv'),
      buildStitchCardBody(`Noticias · ${ch.shortName}`, 'TV en vivo')
    );
    tvBtn.addEventListener('click', () => {
      if (typeof window.__openNewsTvModal === 'function') {
        window.__openNewsTvModal();
      }
    });
    gridEl.appendChild(tvBtn);
  }

  // Tarjeta opcional de Escuchar Noticias (Resumen hablado de titulares)
  const newsAudioEnabled = Boolean(state.settings.enableNewsAudioCard);
  const showNewsAudioCard =
    newsAudioEnabled && (activeCategory === 'all' || activeCategory === 'ocio');

  if (showNewsAudioCard) {
    const topicObj =
      NEWS_AUDIO_TOPICS.find((t) => t.id === state.settings.newsAudioTopic) ||
      NEWS_AUDIO_TOPICS[0];
    const newsBtn = document.createElement('button');
    newsBtn.type = 'button';
    newsBtn.className = 'aac-card';
    newsBtn.dataset.tone = 'orange';
    newsBtn.dataset.boardId = 'sys:newsaudio';
    newsBtn.setAttribute('aria-label', `Escuchar noticias de ${topicObj.shortName}`);

    newsBtn.append(
      buildStitchBadge('fa-newspaper'),
      buildStitchCardBody('Escuchar Noticias', `Titulares · ${topicObj.shortName}`)
    );
    newsBtn.addEventListener('click', () => {
      if (typeof window.__openNewsAudioModal === 'function') {
        window.__openNewsAudioModal();
      }
    });
    gridEl.appendChild(newsBtn);
  }

  // Tarjeta opcional de Asistente de Voz (Híbrido: comandos locales gratis + IA opcional)
  const voiceAssistantEnabled = Boolean(state.settings.enableVoiceAssistant);
  const showVoiceAssistantCard =
    voiceAssistantEnabled && (activeCategory === 'all' || activeCategory === 'familia');

  if (showVoiceAssistantCard) {
    const vaBtn = document.createElement('button');
    vaBtn.type = 'button';
    vaBtn.className = 'aac-card';
    vaBtn.dataset.tone = 'cyan';
    vaBtn.dataset.boardId = 'sys:assistant';
    vaBtn.setAttribute('aria-label', 'Abrir Asistente de Voz');

    vaBtn.append(
      buildStitchBadge('fa-wand-magic-sparkles'),
      buildStitchCardBody('Asistente de Voz', 'Preguntá o pedí algo')
    );
    vaBtn.addEventListener('click', () => {
      if (typeof window.__openVoiceAssistantModal === 'function') {
        window.__openVoiceAssistantModal();
      }
    });
    gridEl.appendChild(vaBtn);
  }

  if (
    filtered.length === 0 &&
    !showVoiceMsgCard &&
    !showMusicCard &&
    !showRadioCard &&
    !showWeatherCard &&
    !showDateTimeCard &&
    !showContactCallCard &&
    !showHealthCallCard &&
    !showNewsTvCard &&
    !showNewsAudioCard &&
    !showVoiceAssistantCard
  ) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No hay tarjetas en esta categoría. Podés importar un pack en "Explorar".';
    gridEl.appendChild(empty);
    return;
  }

  filtered.forEach((card) => {
    const meta = resolveStitchCardMeta(card);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aac-card';
    btn.dataset.tone = meta.tone;
    btn.dataset.boardId = card.id;
    btn.dataset.boardHidden = card.hidden ? 'true' : 'false';
    btn.setAttribute('aria-label', card.text);

    if (card.audioData) {
      const badge = document.createElement('span');
      badge.className = 'aac-card__voice-badge';
      badge.textContent = '🎙️';
      badge.title = 'Incluye nota de voz';
      btn.appendChild(badge);
    }

    const isCustomPhoto =
      typeof card.imageData === 'string' &&
      card.imageData.length > 0 &&
      !(card.imageData.includes('/assets/cards/') && card.imageData.endsWith('.svg'));

    let visualEl;
    if (isCustomPhoto) {
      visualEl = document.createElement('div');
      visualEl.className = 'aac-card__visual aac-card__visual--photo';
      const img = document.createElement('img');
      img.src = card.imageData;
      img.alt = card.text;
      visualEl.appendChild(img);
    } else {
      visualEl = buildStitchBadge(meta.icon);
    }

    btn.append(visualEl, buildStitchCardBody(card.text, meta.sub));

    btn.addEventListener('click', async () => {
      if (isTapBlockedByCooldown()) return;
      document.querySelectorAll('.aac-card.is-speaking').forEach((el) => el.classList.remove('is-speaking'));
      btn.classList.add('is-speaking');

      if (state.settings.showPhraseBar) {
        state.phraseTokens.push(card.text);
        if (state.phraseTokens.length > 8) state.phraseTokens.shift();
        renderPhraseBar();
      }

      dispatchTeenRequest(card.text, card.category);
      logUsageEvent({ actionType: 'card', label: card.text, category: card.category });
      await speakCard(card, ttsOptions());
      btn.classList.remove('is-speaking');
    });

    gridEl.appendChild(btn);
  });

  // Filtro en vivo cuando se usa el botón chiquito 🔍 de búsqueda
  const rawSearch = (searchQuery || '').trim();
  if (rawSearch) {
    const norm = (s) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const terms = norm(rawSearch).split(/\s+/).filter(Boolean);
    let visibleCount = 0;

    gridEl.querySelectorAll('.aac-card').forEach((cardEl) => {
      const hay = norm(`${cardEl.getAttribute('aria-label') || ''} ${cardEl.textContent || ''}`);
      const matches = terms.every((t) => hay.includes(t));
      if (matches) {
        visibleCount += 1;
      } else {
        cardEl.remove();
      }
    });

    if (visibleCount === 0) {
      gridEl.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = `No se encontraron tarjetas con "${rawSearch}".`;
      gridEl.appendChild(empty);
      return;
    }
  }

  // Orden unificado + ocultado + controles del Modo Organizar
  const allRenderedEls = Array.from(gridEl.querySelectorAll('.aac-card'));
  let hiddenSysCount = 0;
  const hiddenAacCount = categoryCards.filter((c) => c.hidden).length;

  const activeEls = [];
  allRenderedEls.forEach((el) => {
    const id = el.dataset.boardId || '';
    const isHidden = id.startsWith('sys:')
      ? hiddenSystemSet.has(id)
      : el.dataset.boardHidden === 'true';

    if (id.startsWith('sys:') && isHidden) {
      hiddenSysCount += 1;
    }

    if (isHidden && !includeHidden) {
      el.remove();
      return;
    }

    el.dataset.boardHidden = isHidden ? 'true' : 'false';
    activeEls.push(el);
  });

  const totalHiddenInCat = hiddenSysCount + hiddenAacCount;
  cfg.onMeta?.({
    hiddenCount: totalHiddenInCat,
    hasMoveSource: Boolean(getMoveSource())
  });
  // Reordenar según boardCardOrder (tarjetas nuevas o sin ordenar quedan después en orden natural)
  const orderList = Array.isArray(state.settings.boardCardOrder) ? state.settings.boardCardOrder : [];
  if (orderList.length > 0 && activeEls.length > 1) {
    const rankMap = new Map(orderList.map((id, i) => [id, i]));
    const indexed = activeEls.map((el, idx) => ({
      el,
      idx,
      rank: rankMap.has(el.dataset.boardId) ? rankMap.get(el.dataset.boardId) : 100000 + idx
    }));
    indexed.sort((a, b) => a.rank - b.rank);
    activeEls.length = 0;
    indexed.forEach((item) => activeEls.push(item.el));
  }

  gridEl.innerHTML = '';
  if (activeEls.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent =
      totalHiddenInCat > 0
        ? 'Todas las tarjetas de esta categoría están ocultas. Activá "Ver ocultas" para verlas y restaurarlas.'
        : 'No hay tarjetas visibles en esta categoría.';
    gridEl.appendChild(empty);
    return;
  }

  const orderedVisibleIds = activeEls.map((el) => el.dataset.boardId).filter(Boolean);

  activeEls.forEach((cardEl, index) => {
    if (!organizeMode) {
      gridEl.appendChild(cardEl);
      return;
    }

    const boardId = cardEl.dataset.boardId || '';
    const isHidden = cardEl.dataset.boardHidden === 'true';

    // Bloquear clic normal de la tarjeta mientras se organiza y usar "Tocar para mover" / arrastre táctil
    cardEl.classList.add('is-organizing');
    if (isHidden) cardEl.classList.add('is-card-hidden');

    const slot = document.createElement('div');
    slot.className = `aac-card-slot ${isHidden ? 'is-card-hidden' : ''}`;
    slot.dataset.boardId = boardId;
    if (getMoveSource() === boardId) {
      slot.classList.add('is-move-source');
    } else if (getMoveSource()) {
      slot.classList.add('is-move-candidate');
    }

    let suppressNextClick = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let isTouchDragging = false;
    let holdDragTimer = null;
    let activeDropTargetId = null;

    const clearTouchDragState = () => {
      if (holdDragTimer) {
        clearTimeout(holdDragTimer);
        holdDragTimer = null;
      }
      slot.classList.remove('is-dragging');
      gridEl
        .querySelectorAll('.aac-card-slot.is-drop-target')
        .forEach((el) => el.classList.remove('is-drop-target'));
    };

    cardEl.addEventListener(
      'touchstart',
      (e) => {
        if (!organizeMode || e.touches.length !== 1) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        isTouchDragging = false;
        activeDropTargetId = null;

        if (getMoveSource() !== boardId) {
          holdDragTimer = setTimeout(() => {
            holdDragTimer = null;
            isTouchDragging = true;
            slot.classList.add('is-dragging', 'is-move-source');
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(15);
            }
          }, 220);
        }
      },
      { passive: true }
    );

    cardEl.addEventListener(
      'touchmove',
      (e) => {
        if (!organizeMode || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dist = Math.hypot(touch.clientX - touchStartX, touch.clientY - touchStartY);

        if (!isTouchDragging) {
          if (getMoveSource() === boardId && dist > 8) {
            isTouchDragging = true;
            slot.classList.add('is-dragging');
          } else {
            if (dist > 10 && holdDragTimer) {
              clearTimeout(holdDragTimer);
              holdDragTimer = null;
            }
            return;
          }
        }

        e.preventDefault();
        const hit = document.elementFromPoint(touch.clientX, touch.clientY);
        const targetSlot = hit?.closest?.('.aac-card-slot');
        gridEl
          .querySelectorAll('.aac-card-slot.is-drop-target')
          .forEach((el) => el.classList.remove('is-drop-target'));

        if (
          targetSlot &&
          gridEl.contains(targetSlot) &&
          targetSlot.dataset.boardId &&
          targetSlot.dataset.boardId !== boardId
        ) {
          targetSlot.classList.add('is-drop-target');
          activeDropTargetId = targetSlot.dataset.boardId;
        } else {
          activeDropTargetId = null;
        }
      },
      { passive: false }
    );

    const finishTouchDrag = (e, cancelled) => {
      if (holdDragTimer) {
        clearTimeout(holdDragTimer);
        holdDragTimer = null;
      }
      if (!isTouchDragging) return;
      const dropTarget = activeDropTargetId;
      const wasSelected = getMoveSource() === boardId;
      isTouchDragging = false;
      activeDropTargetId = null;
      suppressNextClick = true;
      setTimeout(() => {
        suppressNextClick = false;
      }, 350);
      clearTouchDragState();
      if (!wasSelected) slot.classList.remove('is-move-source');
      if (cancelled) return;
      if (e.cancelable) e.preventDefault();

      if (dropTarget && dropTarget !== boardId) {
        setMoveSource(null);
        reorderBoardItemTo(boardId, dropTarget, orderedVisibleIds);
      } else if (!wasSelected) {
        setMoveSource(boardId);
        cfg.rerender();
      }
    };

    cardEl.addEventListener('touchend', (e) => finishTouchDrag(e, false));
    cardEl.addEventListener('touchcancel', (e) => finishTouchDrag(e, true));

    cardEl.addEventListener(
      'click',
      (e) => {
        if (!organizeMode) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (suppressNextClick) return;
        const source = getMoveSource();
        if (!source) {
          setMoveSource(boardId);
          cfg.rerender();
        } else if (source === boardId) {
          setMoveSource(null);
          cfg.rerender();
        } else {
          setMoveSource(null);
          reorderBoardItemTo(source, boardId, orderedVisibleIds);
        }
      },
      true
    );

    // Drag & Drop nativo (solo Desktop con mouse; en táctil se usa "Tocar para mover")
    slot.draggable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    slot.addEventListener('dragstart', (e) => {
      if (e.target.closest && e.target.closest('.aac-card__org-btn')) {
        e.preventDefault();
        return;
      }
      slot.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', boardId);
    });
    slot.addEventListener('dragend', () => {
      slot.classList.remove('is-dragging');
      gridEl
        .querySelectorAll('.aac-card-slot.is-drop-target')
        .forEach((el) => el.classList.remove('is-drop-target'));
    });
    slot.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      slot.classList.add('is-drop-target');
    });
    slot.addEventListener('dragleave', (e) => {
      if (!slot.contains(e.relatedTarget)) slot.classList.remove('is-drop-target');
    });
    slot.addEventListener('drop', (e) => {
      e.preventDefault();
      slot.classList.remove('is-drop-target');
      const sourceId = e.dataTransfer.getData('text/plain');
      if (sourceId && sourceId !== boardId) {
        setMoveSource(null);
        reorderBoardItemTo(sourceId, boardId, orderedVisibleIds);
      }
    });

    const controls = document.createElement('div');
    controls.className = 'aac-card__org-controls';

    const btnPrev = document.createElement('button');
    btnPrev.type = 'button';
    btnPrev.className = 'aac-card__org-btn';
    btnPrev.disabled = index === 0;
    btnPrev.setAttribute('aria-label', 'Mover tarjeta antes');
    btnPrev.title = 'Mover antes';
    btnPrev.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>';
    btnPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      moveBoardItem(boardId, -1, orderedVisibleIds);
    });

    const btnHide = document.createElement('button');
    btnHide.type = 'button';
    btnHide.className = `aac-card__org-btn aac-card__org-btn--eye ${isHidden ? 'is-hidden-state' : ''}`;
    btnHide.setAttribute('aria-label', isHidden ? 'Mostrar tarjeta' : 'Ocultar tarjeta');
    btnHide.title = isHidden ? 'Volver a mostrar' : 'Ocultar tarjeta';
    btnHide.innerHTML = isHidden
      ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-eye" aria-hidden="true"></i>';
    btnHide.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleBoardItemHidden(boardId);
    });

    const btnNext = document.createElement('button');
    btnNext.type = 'button';
    btnNext.className = 'aac-card__org-btn';
    btnNext.disabled = index === activeEls.length - 1;
    btnNext.setAttribute('aria-label', 'Mover tarjeta después');
    btnNext.title = 'Mover después';
    btnNext.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
    btnNext.addEventListener('click', (e) => {
      e.stopPropagation();
      moveBoardItem(boardId, 1, orderedVisibleIds);
    });

    controls.append(btnPrev, btnHide, btnNext);
    slot.append(cardEl, controls);

    if (cfg.allowEdit) {
      slot.classList.add('aac-card-slot--editable');
      const footer = document.createElement('div');
      footer.className = 'aac-card__org-footer';

      if (boardId.startsWith('sys:')) {
        const btnCfg = document.createElement('button');
        btnCfg.type = 'button';
        btnCfg.className = 'aac-card__org-action';
        btnCfg.innerHTML = '<i class="fa-solid fa-gear" aria-hidden="true"></i> Configurar en Ajustes';
        btnCfg.addEventListener('click', (e) => {
          e.stopPropagation();
          document.querySelector('[data-fam-tab="settings"]')?.click();
          const targetSubTab =
            boardId === 'sys:voice'
              ? 'voice'
              : boardId === 'sys:contact' || boardId === 'sys:health' || boardId === 'sys:voice_assistant'
                ? 'safety'
                : 'assist';
          document.querySelector(`[data-settings-tab="${targetSubTab}"]`)?.click();
        });
        footer.appendChild(btnCfg);
      } else {
        const boardCard = state.cards.find((c) => c.id === boardId);
        if (boardCard) {
          const btnEdit = document.createElement('button');
          btnEdit.type = 'button';
          btnEdit.className = 'aac-card__org-action';
          btnEdit.innerHTML = '<i class="fa-solid fa-pen" aria-hidden="true"></i> Editar';
          btnEdit.addEventListener('click', (e) => {
            e.stopPropagation();
            startEditingCard(boardCard);
          });

          footer.append(btnEdit);

          if (!isPredefinedBoardCard(boardCard)) {
            const btnDel = document.createElement('button');
            btnDel.type = 'button';
            btnDel.className = 'aac-card__org-action aac-card__org-action--danger';
            btnDel.innerHTML = '<i class="fa-solid fa-trash-can" aria-hidden="true"></i> Borrar';
            btnDel.addEventListener('click', async (e) => {
              e.stopPropagation();
              const ok = await askConfirm({
                title: '¿Eliminar tarjeta?',
                message: `¿Seguro que querés eliminar definitivamente «${boardCard.text}»? Esta acción no se puede deshacer (si solo querés sacarla del Comunicador, usá el ojo para ocultarla).`,
                confirmText: 'Sí, eliminar',
                danger: true
              });
              if (!ok) return;
              state.cards = state.cards.filter((c) => c.id !== boardCard.id);
              renderAllViews();
              await removeCard(boardCard.id);
            });

            footer.append(btnDel);
          }
        }
      }
      slot.appendChild(footer);
    }

    if (isHidden) {
      const tag = document.createElement('span');
      tag.className = 'aac-card__hidden-tag';
      tag.textContent = 'Oculta';
      cardEl.appendChild(tag);
    }

    gridEl.appendChild(slot);
  });
}

function renderCardsGrid() {
  renderBoardInto({
    target: dom.cardsGrid,
    category: state.activeCategory,
    query: state.cardSearchQuery,
    organize: state.organizeMode,
    includeHidden: state.organizeMode && state.showHiddenInOrganize,
    allowEdit: false,
    getMoveSource: () => state.organizeMoveSourceId,
    setMoveSource: (v) => {
      state.organizeMoveSourceId = v;
    },
    rerender: renderCardsGrid,
    onMeta: ({ hiddenCount, hasMoveSource }) => {
      if (dom.commHiddenCountLabel) {
        dom.commHiddenCountLabel.textContent =
          hiddenCount > 0 ? `Ver ocultas (${hiddenCount})` : 'Ver ocultas';
      }
      if (dom.commOrganizeDesc) {
        dom.commOrganizeDesc.textContent = hasMoveSource
          ? '👉 Ahora tocá la tarjeta en cuyo lugar querés ponerla (o tocála de nuevo para cancelar).'
          : 'Tocá una tarjeta y después el lugar donde la querés. En PC también podés arrastrarla. El ojo la oculta o la muestra.';
      }
    }
  });
  // El Tablero de Familia muestra la misma grilla: se mantiene sincronizado en cada cambio
  renderFamilyBoard();
  refreshScanHighlight();
}

/* ==========================================================================
   BARRIDO AUTOMÁTICO + GESTO FACIAL (Operación sin manos del Comunicador)
   ========================================================================== */
const scanState = {
  timer: null,
  cooldownTimer: null,
  index: 0,
  paused: false,
  waitingGestureResume: false,
  lastSelectedLabel: '',
  gestureHolding: false,
  gestureCtrl: null,
  pointerCtrl: null,
  activeCameraModeKey: '',
  pendingCameraModeKey: '',
  pointerHoverEl: null,
  pointerHoverMs: 0,
  pointerCooldownUntil: 0,
  pointerCalibrated: false,
  seq: 0,
  observerBound: false
};

function getHandsFreeMode() {
  return state.settings.handsFreeMode === 'scan' ? 'scan' : 'pointer';
}

function getScannableCards() {
  if (!dom.cardsGrid) return [];
  return Array.from(dom.cardsGrid.querySelectorAll('.aac-card')).filter(
    (el) => !el.hidden && el.offsetParent !== null
  );
}

function clearScanHighlight() {
  dom.cardsGrid?.querySelectorAll('.aac-card.is-scan-active').forEach((el) => {
    el.classList.remove('is-scan-active');
  });
}

function setPointerRingProgress(pct) {
  const cleanPct = Math.max(0, Math.min(100, Number(pct) || 0));
  if (dom.commGazePointerRing) {
    const circumference = 138.23;
    dom.commGazePointerRing.style.strokeDashoffset = String(
      circumference * (1 - cleanPct / 100)
    );
  }
  if (dom.commScanGestureFill) {
    dom.commScanGestureFill.style.width = `${cleanPct}%`;
  }
}

function clearPointerTarget() {
  if (scanState.pointerHoverEl) {
    scanState.pointerHoverEl.classList.remove('is-gaze-target');
    scanState.pointerHoverEl = null;
  }
  scanState.pointerHoverMs = 0;
  if (dom.btnCommScanToggleFill) dom.btnCommScanToggleFill.style.width = '0%';
  if (dom.commScanRecalFill) dom.commScanRecalFill.style.width = '0%';
  setPointerRingProgress(0);
}

function canShowScanBar() {
  return Boolean(
    state.settings.enableAutoScan &&
      state.settings.role === 'communicator' &&
      state.commTab === 'voice' &&
      !state.organizeMode
  );
}

function isAnyModalOpen() {
  const modalEls = [
    dom.pushModal,
    dom.teenReplyModal,
    dom.teenRecordModal,
    dom.commInfoModal,
    dom.commNewsTvModal,
    dom.commNewsAudioModal,
    dom.commVoiceAssistantModal,
    dom.commPinModal
  ];
  return modalEls.some((el) => el && !el.hidden);
}

function shouldRunScanCamera() {
  if (!canShowScanBar() || isAnyModalOpen()) return false;
  // En modo Puntero la cámara queda encendida incluso en pausa para poder mirar "▶ Reanudar" sin manos
  if (getHandsFreeMode() === 'pointer') return true;
  return !scanState.paused;
}

function shouldScanAdvanceCards() {
  return Boolean(
    getHandsFreeMode() === 'scan' &&
      shouldRunScanCamera() &&
      !scanState.waitingGestureResume
  );
}

function refreshScanHighlight() {
  clearScanHighlight();
  if (!shouldScanAdvanceCards() && !(getHandsFreeMode() === 'scan' && scanState.waitingGestureResume && shouldRunScanCamera())) {
    return;
  }
  const cards = getScannableCards();
  if (cards.length === 0) return;
  if (scanState.index >= cards.length) scanState.index = 0;
  const current = cards[scanState.index];
  if (current) {
    current.classList.add('is-scan-active');
    current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function stopScanIntervalOnly() {
  if (scanState.timer) {
    clearInterval(scanState.timer);
    scanState.timer = null;
  }
  if (scanState.cooldownTimer) {
    clearTimeout(scanState.cooldownTimer);
    scanState.cooldownTimer = null;
  }
}

function stopScanTimersAndCamera() {
  scanState.seq += 1;
  stopScanIntervalOnly();
  scanState.gestureHolding = false;
  scanState.pointerCalibrated = false;
  if (scanState.gestureCtrl) {
    scanState.gestureCtrl.stop();
    scanState.gestureCtrl = null;
  }
  if (scanState.pointerCtrl) {
    scanState.pointerCtrl.stop();
    scanState.pointerCtrl = null;
  }
  scanState.activeCameraModeKey = '';
  scanState.pendingCameraModeKey = '';
  clearPointerTarget();
  if (dom.commGazePointer) dom.commGazePointer.hidden = true;
  clearScanHighlight();
}

function resumeAutoScan() {
  scanState.paused = false;
  scanState.waitingGestureResume = false;
  scanState.lastSelectedLabel = '';
  scanState.pointerCooldownUntil = performance.now() + 900;
  clearPointerTarget();
  syncAutoScanState();
}

function triggerCurrentScannedCard() {
  if (!shouldScanAdvanceCards()) return;
  const cards = getScannableCards();
  if (cards.length === 0) return;
  const target = cards[scanState.index % cards.length];
  if (!target) return;

  const label =
    target.querySelector('.aac-card__text')?.textContent?.trim() ||
    target.getAttribute('aria-label') ||
    'Tarjeta';
  const afterMode = state.settings.scanAfterSelect || 'gesture-resume';

  stopScanIntervalOnly();
  scanState.gestureHolding = false;
  scanState.lastSelectedLabel = label;

  if (afterMode === 'pause') {
    scanState.paused = true;
    scanState.waitingGestureResume = false;
    target.click();
    syncAutoScanState();
    return;
  }

  if (afterMode === 'gesture-resume') {
    scanState.paused = false;
    scanState.waitingGestureResume = true;
    target.click();
    syncAutoScanState();
    return;
  }

  // Modo continuo ('continue'): breve pausa tras elegir y sigue barriendo
  target.click();
  scanState.cooldownTimer = setTimeout(() => {
    scanState.cooldownTimer = null;
    if (shouldScanAdvanceCards() && !scanState.timer) {
      startScanInterval();
    }
  }, 1600);
}

function startScanInterval() {
  if (!shouldScanAdvanceCards()) {
    stopScanIntervalOnly();
    return;
  }
  const intervalMs = Math.max(1000, Math.min(8000, Number(state.settings.scanIntervalMs) || 3000));
  refreshScanHighlight();
  if (scanState.timer) return;
  scanState.timer = setInterval(() => {
    if (!shouldScanAdvanceCards()) return;
    // Si la persona ya empezó a abrir la boca/gesto, no saltar de tarjeta a mitad del gesto
    if (scanState.gestureHolding) return;
    const cards = getScannableCards();
    if (cards.length === 0) return;
    scanState.index = (scanState.index + 1) % cards.length;
    refreshScanHighlight();
  }, intervalMs);
}

function findPointerTarget(x, y, onlyBarControls) {
  const els = document.elementsFromPoint(x, y);
  for (const el of els) {
    const barBtn = el.closest?.('#btn-comm-scan-toggle, #btn-comm-scan-recal');
    if (barBtn && !barBtn.hidden && !barBtn.disabled) {
      return barBtn;
    }
    if (onlyBarControls) continue;

    const card = el.closest?.('#cards-grid .aac-card');
    if (card && !card.hidden) return card;

    const catPill = el.closest?.('#category-filters .category-pill');
    if (catPill && !dom.categoryFilters?.hidden) return catPill;

    const quickBtn = el.closest?.('#quick-bar-grid .quick-btn');
    if (quickBtn && !dom.quickBarGrid?.hidden) return quickBtn;

    const navBtn = el.closest?.('#comm-bottom-nav .nav-btn');
    if (navBtn && !dom.commBottomNav?.hidden) return navBtn;
  }
  return null;
}

function getPointerTargetLabel(el) {
  if (!el) return '';
  if (el === dom.btnCommScanToggle) {
    return dom.btnCommScanToggleLabel?.textContent?.trim() || 'Pausar / Reanudar';
  }
  if (el === dom.btnCommScanRecal) return 'Centrar puntero';
  return (
    el.querySelector?.('.aac-card__text')?.textContent?.trim() ||
    el.getAttribute?.('aria-label') ||
    el.textContent?.trim() ||
    'Opción'
  );
}

function handleGazePointerPoint({ nx, ny, dt }) {
  if (!shouldRunScanCamera() || getHandsFreeMode() !== 'pointer') return;

  const x = Math.round(nx * window.innerWidth);
  const y = Math.round(ny * window.innerHeight);

  if (dom.commGazePointer) {
    dom.commGazePointer.hidden = false;
    dom.commGazePointer.classList.toggle('is-paused', scanState.paused);
    dom.commGazePointer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  let scrollHint = '';
  if (!scanState.paused) {
    const headerBottom = dom.quickBar?.getBoundingClientRect().bottom || 120;
    const bottomSafe = state.settings.showCommBottomNav !== false ? 120 : 68;
    const bottomZoneStart = Math.max(headerBottom + 120, window.innerHeight - bottomSafe);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    if (y > headerBottom && y < headerBottom + 56 && window.scrollY > 4) {
      const intensity = 1 - (y - headerBottom) / 56;
      window.scrollBy(0, -Math.max(3, Math.round(dt * (0.18 + intensity * 0.24))));
      scrollHint = '⬆️ Subiendo pantalla...';
    } else if (y > bottomZoneStart && y < window.innerHeight - 20 && window.scrollY < maxScroll - 4) {
      const span = Math.max(24, window.innerHeight - 20 - bottomZoneStart);
      const intensity = Math.min(1, (y - bottomZoneStart) / span);
      window.scrollBy(0, Math.max(3, Math.round(dt * (0.18 + intensity * 0.24))));
      scrollHint = '⬇️ Bajando pantalla...';
    }
  }

  const now = performance.now();
  const inCooldown = now < scanState.pointerCooldownUntil;
  const target = inCooldown ? null : findPointerTarget(x, y, scanState.paused);

  if (!target) {
    if (scanState.pointerHoverEl) {
      scanState.pointerHoverMs = Math.max(0, scanState.pointerHoverMs - dt * 1.8);
      if (scanState.pointerHoverMs === 0) {
        clearPointerTarget();
      } else {
        setPointerRingProgress(0);
      }
    }
    if (dom.commScanStatus && scanState.pointerCalibrated) {
      if (scanState.paused) {
        dom.commScanStatus.textContent = scanState.lastSelectedLabel
          ? `✓ Elegido: "${scanState.lastSelectedLabel}" · Mirá ▶ Reanudar para seguir`
          : '⏸️ En pausa · Mirá ▶ Reanudar para volver a activar';
      } else {
        dom.commScanStatus.textContent =
          scrollHint || '🎯 Mirá una tarjeta para elegir (bordes arriba/abajo para desplazar)';
      }
    }
    return;
  }

  const isBarControl = target === dom.btnCommScanToggle || target === dom.btnCommScanRecal;
  const configuredDwell = Math.max(500, Math.min(2500, Number(state.settings.pointerDwellMs) || 1000));
  const targetDwell = isBarControl ? Math.min(1000, Math.max(700, configuredDwell)) : configuredDwell;

  if (scanState.pointerHoverEl !== target) {
    clearPointerTarget();
    scanState.pointerHoverEl = target;
    target.classList.add('is-gaze-target');
    scanState.pointerHoverMs = dt;
  } else {
    scanState.pointerHoverMs += dt;
  }

  const pct = Math.min(100, Math.round((scanState.pointerHoverMs / targetDwell) * 100));
  setPointerRingProgress(pct);
  if (dom.btnCommScanToggleFill) {
    dom.btnCommScanToggleFill.style.width = target === dom.btnCommScanToggle ? `${pct}%` : '0%';
  }
  if (dom.commScanRecalFill) {
    dom.commScanRecalFill.style.width = target === dom.btnCommScanRecal ? `${pct}%` : '0%';
  }

  if (dom.commScanStatus) {
    dom.commScanStatus.textContent = `🎯 Seleccionando: "${getPointerTargetLabel(target)}" (${pct}%)`;
  }

  if (scanState.pointerHoverMs >= targetDwell) {
    scanState.pointerCooldownUntil = now + 1400;
    const chosen = target;
    clearPointerTarget();

    if (chosen === dom.btnCommScanToggle) {
      if (scanState.paused) {
        resumeAutoScan();
      } else {
        scanState.paused = true;
        scanState.lastSelectedLabel = '';
        syncAutoScanState();
      }
      return;
    }

    if (chosen === dom.btnCommScanRecal) {
      scanState.pointerCalibrated = false;
      scanState.pointerCtrl?.recalibrate();
      return;
    }

    if (chosen.classList.contains('aac-card')) {
      const label = getPointerTargetLabel(chosen);
      const afterMode = state.settings.scanAfterSelect || 'gesture-resume';
      chosen.click();
      if (afterMode !== 'continue') {
        scanState.paused = true;
        scanState.waitingGestureResume = false;
        scanState.lastSelectedLabel = label;
        syncAutoScanState();
      }
      return;
    }

    // Categorías, barra rápida o pestañas
    chosen.click();
  }
}

async function startPointerCamera() {
  const modeKey = 'pointer';
  if (
    (scanState.pointerCtrl && scanState.activeCameraModeKey === modeKey) ||
    scanState.pendingCameraModeKey === modeKey
  ) {
    return;
  }

  if (scanState.gestureCtrl) {
    scanState.gestureCtrl.stop();
    scanState.gestureCtrl = null;
  }
  if (scanState.pointerCtrl) {
    scanState.pointerCtrl.stop();
    scanState.pointerCtrl = null;
  }
  scanState.activeCameraModeKey = '';

  const mySeq = ++scanState.seq;
  scanState.pendingCameraModeKey = modeKey;
  scanState.pointerCalibrated = false;

  try {
    const { createGazePointerController } = await import('./gazeControl.js');
    if (mySeq !== scanState.seq || !shouldRunScanCamera() || getHandsFreeMode() !== 'pointer') {
      if (scanState.pendingCameraModeKey === modeKey) scanState.pendingCameraModeKey = '';
      return;
    }

    scanState.pendingCameraModeKey = '';
    scanState.activeCameraModeKey = modeKey;

    scanState.pointerCtrl = createGazePointerController({
      videoEl: dom.commScanVideo,
      onStatus: (msg) => {
        if (mySeq === scanState.seq && dom.commScanStatus) {
          dom.commScanStatus.textContent = msg;
        }
      },
      onCalibrated: () => {
        if (mySeq !== scanState.seq) return;
        scanState.pointerCalibrated = true;
        if (dom.commScanStatus) {
          dom.commScanStatus.textContent = scanState.paused
            ? '⏸️ En pausa · Mirá ▶ Reanudar para volver a activar'
            : '🎯 Puntero listo · Mirá una tarjeta (bordes para desplazar)';
        }
      },
      onPoint: (pt) => {
        if (mySeq === scanState.seq) {
          handleGazePointerPoint(pt);
        }
      },
      onFaceLost: () => {
        if (mySeq !== scanState.seq) return;
        clearPointerTarget();
        if (dom.commGazePointer) dom.commGazePointer.hidden = true;
      },
      onError: (msg) => {
        if (mySeq !== scanState.seq) return;
        scanState.pointerCtrl = null;
        scanState.activeCameraModeKey = '';
        scanState.pendingCameraModeKey = '';
        scanState.pointerCalibrated = false;
        clearPointerTarget();
        if (dom.commGazePointer) dom.commGazePointer.hidden = true;
        if (dom.commScanStatus) dom.commScanStatus.textContent = msg;
      }
    });
  } catch {
    if (mySeq !== scanState.seq) return;
    scanState.pendingCameraModeKey = '';
    if (dom.commScanStatus) {
      dom.commScanStatus.textContent = 'No se pudo cargar el puntero ocular en este navegador.';
    }
  }
}

async function startScanGestureCamera() {
  const gesture = state.settings.scanGesture || 'mouth';
  const baseHoldMs = Math.max(250, Math.min(1500, Number(state.settings.scanHoldMs) || 500));
  const isResumeWait = Boolean(scanState.waitingGestureResume);
  const modeKey = `scan:${gesture}:${baseHoldMs}:${isResumeWait ? 'resume' : 'select'}`;

  if (
    (scanState.gestureCtrl && scanState.activeCameraModeKey === modeKey) ||
    scanState.pendingCameraModeKey === modeKey
  ) {
    return;
  }

  if (scanState.pointerCtrl) {
    scanState.pointerCtrl.stop();
    scanState.pointerCtrl = null;
  }
  if (scanState.gestureCtrl) {
    scanState.gestureCtrl.stop();
    scanState.gestureCtrl = null;
  }
  scanState.activeCameraModeKey = '';

  const mySeq = ++scanState.seq;
  scanState.pendingCameraModeKey = modeKey;

  try {
    const { createGestureTriggerController } = await import('./gazeControl.js');
    if (mySeq !== scanState.seq || !shouldRunScanCamera() || getHandsFreeMode() !== 'scan') {
      if (scanState.pendingCameraModeKey === modeKey) scanState.pendingCameraModeKey = '';
      return;
    }

    scanState.pendingCameraModeKey = '';
    scanState.activeCameraModeKey = modeKey;

    const resumeHoldMs = Math.max(800, baseHoldMs + 300);
    const resumeSec = (resumeHoldMs / 1000).toFixed(1);
    const resumeLabels = {
      mouth: `✓ Elegido · Abrí la boca (~${resumeSec}s) para reanudar`,
      blink: `✓ Elegido · Cerrá los ojos (~${resumeSec}s) para reanudar`,
      brows: `✓ Elegido · Levantá las cejas (~${resumeSec}s) para reanudar`
    };

    scanState.gestureCtrl = createGestureTriggerController({
      videoEl: dom.commScanVideo,
      gesture,
      holdMs: isResumeWait ? resumeHoldMs : baseHoldMs,
      idleLabel: isResumeWait ? resumeLabels[gesture] || resumeLabels.mouth : undefined,
      detectingLabel: isResumeWait ? '🔄 Manteniendo gesto para reanudar...' : undefined,
      onStatus: (msg) => {
        if (mySeq === scanState.seq && dom.commScanStatus) {
          dom.commScanStatus.textContent = msg;
        }
      },
      onProgress: (pct) => {
        const cleanPct = Math.max(0, Math.min(100, Number(pct) || 0));
        scanState.gestureHolding = !isResumeWait && cleanPct > 0;
        if (mySeq === scanState.seq && dom.commScanGestureFill) {
          dom.commScanGestureFill.style.width = `${cleanPct}%`;
        }
      },
      onTrigger: () => {
        if (mySeq !== scanState.seq) return;
        if (scanState.waitingGestureResume) {
          resumeAutoScan();
        } else {
          triggerCurrentScannedCard();
        }
      },
      onError: (msg) => {
        if (mySeq !== scanState.seq) return;
        scanState.gestureCtrl = null;
        scanState.activeCameraModeKey = '';
        scanState.pendingCameraModeKey = '';
        scanState.gestureHolding = false;
        if (dom.commScanStatus) dom.commScanStatus.textContent = msg;
      }
    });
  } catch {
    if (mySeq !== scanState.seq) return;
    scanState.pendingCameraModeKey = '';
    if (dom.commScanStatus) {
      dom.commScanStatus.textContent = 'Usá el botón "Elegir" o la tecla Espacio para seleccionar';
    }
  }
}

function bindScanModalObserversOnce() {
  if (scanState.observerBound) return;
  scanState.observerBound = true;

  const modalEls = [
    dom.pushModal,
    dom.teenReplyModal,
    dom.teenRecordModal,
    dom.commInfoModal,
    dom.commNewsTvModal,
    dom.commNewsAudioModal,
    dom.commVoiceAssistantModal,
    dom.commPinModal
  ].filter(Boolean);

  const observer = new MutationObserver(() => {
    syncAutoScanState();
  });
  modalEls.forEach((el) => {
    observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });
  });

  dom.btnCommScanSelect?.addEventListener('click', () => {
    triggerCurrentScannedCard();
  });

  dom.btnCommScanRecal?.addEventListener('click', () => {
    scanState.pointerCalibrated = false;
    scanState.pointerCtrl?.recalibrate();
  });

  dom.btnCommScanToggle?.addEventListener('click', () => {
    if (scanState.paused || scanState.waitingGestureResume) {
      resumeAutoScan();
    } else {
      scanState.paused = true;
      scanState.lastSelectedLabel = '';
      syncAutoScanState();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!canShowScanBar() || isAnyModalOpen()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;

    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (scanState.paused || scanState.waitingGestureResume) {
        resumeAutoScan();
      } else if (shouldScanAdvanceCards()) {
        triggerCurrentScannedCard();
      }
      return;
    }

    if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (scanState.paused || scanState.waitingGestureResume) {
        resumeAutoScan();
      } else {
        scanState.paused = true;
        scanState.lastSelectedLabel = '';
        syncAutoScanState();
      }
    }
  });
}

function syncAutoScanState() {
  bindScanModalObserversOnce();

  const showBar = canShowScanBar();
  const mode = getHandsFreeMode();
  const isPointer = mode === 'pointer';
  const isPausedLike = scanState.paused || scanState.waitingGestureResume;

  if (dom.commScanBar) {
    dom.commScanBar.hidden = !showBar;
    dom.commScanBar.classList.toggle('is-paused', showBar && isPausedLike);
  }
  if (dom.btnCommScanToggleLabel) {
    dom.btnCommScanToggleLabel.textContent = isPausedLike ? '▶ Reanudar' : '⏸ Pausar';
  }
  if (dom.btnCommScanToggle) {
    dom.btnCommScanToggle.classList.toggle('btn--emerald', isPausedLike);
    dom.btnCommScanToggle.classList.toggle('btn--ghost', !isPausedLike);
  }
  if (dom.btnCommScanSelect) {
    dom.btnCommScanSelect.hidden = isPointer;
    dom.btnCommScanSelect.disabled = isPausedLike;
  }
  if (dom.btnCommScanRecal) {
    dom.btnCommScanRecal.hidden = !isPointer;
  }

  if (!shouldRunScanCamera()) {
    stopScanTimersAndCamera();
    if (showBar && scanState.paused && dom.commScanStatus) {
      dom.commScanStatus.textContent = scanState.lastSelectedLabel
        ? `✓ Elegido: "${scanState.lastSelectedLabel}" · Tocá ▶ Reanudar o Espacio`
        : '⏸️ Barrido en pausa · Tocá ▶ Reanudar o Espacio';
    }
    return;
  }

  if (isPointer) {
    stopScanIntervalOnly();
    clearScanHighlight();
    if (dom.commGazePointer) {
      dom.commGazePointer.classList.toggle('is-paused', scanState.paused);
    }
    if (scanState.pointerCalibrated && dom.commScanStatus && scanState.paused) {
      dom.commScanStatus.textContent = scanState.lastSelectedLabel
        ? `✓ Elegido: "${scanState.lastSelectedLabel}" · Mirá ▶ Reanudar para seguir`
        : '⏸️ En pausa · Mirá ▶ Reanudar para volver a activar';
    }
    startPointerCamera();
    return;
  }

  // Modo Barrido automático + Gesto
  if (dom.commGazePointer) dom.commGazePointer.hidden = true;
  clearPointerTarget();

  if (scanState.waitingGestureResume) {
    stopScanIntervalOnly();
    refreshScanHighlight();
  } else {
    startScanInterval();
  }
  startScanGestureCamera();
}

function renderFamilyBoardCategories() {
  const host = dom.familyBoardCats;
  if (!host) return;
  host.innerHTML = '';
  const allCat = CATEGORIES.find((c) => c.id === 'all');
  [allCat, ...getOrderedCategories()].filter(Boolean).forEach((cat) => {
    const n =
      cat.id === 'all'
        ? state.cards.length
        : state.cards.filter((c) => c.category === cat.id).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `category-pill ${state.familyCategory === cat.id ? 'is-active' : ''}`;
    btn.textContent = `${cat.label} (${n})`;
    btn.addEventListener('click', () => {
      state.familyCategory = cat.id;
      state.familyMoveSourceId = null;
      renderFamilyBoard();
    });
    host.appendChild(btn);
  });
}

function renderFamilyBoard() {
  if (!dom.familyCardsGrid) return;
  renderFamilyBoardCategories();
  if (dom.btnFamilyShowHidden) {
    dom.btnFamilyShowHidden.classList.toggle('is-active', state.familyShowHidden);
    dom.btnFamilyShowHidden.setAttribute('aria-pressed', String(state.familyShowHidden));
  }
  renderBoardInto({
    target: dom.familyCardsGrid,
    category: state.familyCategory,
    query: (dom.manageCardsSearch?.value || '').trim(),
    organize: true,
    includeHidden: state.familyShowHidden,
    allowEdit: true,
    getMoveSource: () => state.familyMoveSourceId,
    setMoveSource: (v) => {
      state.familyMoveSourceId = v;
    },
    rerender: renderFamilyBoard,
    onMeta: ({ hiddenCount, hasMoveSource }) => {
      const hiddenAac = state.cards.filter((c) => c.hidden).length;
      const hiddenSys = Array.isArray(state.settings.hiddenSystemCards)
        ? state.settings.hiddenSystemCards.length
        : 0;
      if (dom.familyHiddenCountLabel) {
        dom.familyHiddenCountLabel.textContent =
          hiddenCount > 0 ? `Ver ocultas (${hiddenCount})` : 'Ver ocultas';
      }
      if (dom.familyBoardSummary) {
        const hiddenTotal = hiddenAac + hiddenSys;
        dom.familyBoardSummary.textContent = `${state.cards.length} tarjetas propias · ${hiddenTotal} ocultas`;
      }
      if (dom.familyBoardHelp) {
        dom.familyBoardHelp.textContent = hasMoveSource
          ? '👉 Ahora tocá o arrastrá hacia la tarjeta en cuyo lugar querés ponerla (o tocála de nuevo para cancelar).'
          : 'Tocá una tarjeta y después el lugar donde la querés (en PC o celular también podés arrastrarla). Con el ojo la ocultás o la mostrás, y con ✏️ la editás. Se ve igual que en el Comunicador y se sincroniza al instante.';
      }
    }
  });
}
let firstThenInterval = null;
let lastAnnouncedFirstThenStart = 0;

function renderFirstThenBanner() {
  if (firstThenInterval) {
    clearInterval(firstThenInterval);
    firstThenInterval = null;
  }
  if (!dom.commFirstThenBanner) return;

  const active = Boolean(
    state.settings.firstThenActive &&
    state.settings.firstThenFirst &&
    state.settings.firstThenThen
  );

  dom.commFirstThenBanner.hidden = !active;
  if (!active) {
    dom.commFirstThenBanner.classList.remove('is-finished');
    return;
  }

  if (dom.ftFirstText) dom.ftFirstText.textContent = state.settings.firstThenFirst;
  if (dom.ftThenText) dom.ftThenText.textContent = state.settings.firstThenThen;

  const mins = Number(state.settings.firstThenMinutes) || 0;
  const startedAt = Number(state.settings.firstThenStartedAt) || Date.now();
  const totalMs = mins * 60 * 1000;

  if (!dom.ftTimerWrap) return;
  if (totalMs <= 0) {
    dom.ftTimerWrap.hidden = true;
    dom.commFirstThenBanner.classList.remove('is-finished');
    return;
  }

  dom.ftTimerWrap.hidden = false;

  const updateTick = () => {
    const elapsed = Math.max(0, Date.now() - startedAt);
    const remainingMs = Math.max(0, totalMs - elapsed);
    const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
    const totalSecs = Math.ceil(remainingMs / 1000);
    const mm = String(Math.floor(totalSecs / 60)).padStart(2, '0');
    const ss = String(totalSecs % 60).padStart(2, '0');

    if (dom.ftTimerClock) dom.ftTimerClock.textContent = `${mm}:${ss}`;
    if (dom.ftTimerBar) {
      dom.ftTimerBar.style.width = `${remainingMs === 0 ? 100 : pct}%`;
      dom.ftTimerBar.classList.toggle('is-warning', remainingMs > 0 && pct <= 25);
      dom.ftTimerBar.classList.toggle('is-done', remainingMs === 0);
    }

    if (remainingMs === 0) {
      dom.commFirstThenBanner.classList.add('is-finished');
      if (dom.ftTimerLabel) {
        dom.ftTimerLabel.textContent = `🎉 ¡Tiempo cumplido! Ahora: ${state.settings.firstThenThen}`;
      }
      if (firstThenInterval) {
        clearInterval(firstThenInterval);
        firstThenInterval = null;
      }
      if (state.settings.role === 'communicator' && lastAnnouncedFirstThenStart !== startedAt) {
        lastAnnouncedFirstThenStart = startedAt;
        const cleanThen = (state.settings.firstThenThen || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
        speak(cleanThen ? `¡Tiempo cumplido! Ahora toca ${cleanThen}.` : '¡Tiempo cumplido!', ttsOptions());
      }
    } else {
      dom.commFirstThenBanner.classList.remove('is-finished');
      if (dom.ftTimerLabel) dom.ftTimerLabel.textContent = 'Tiempo restante';
    }
  };

  updateTick();
  firstThenInterval = setInterval(updateTick, 500);
}

/* ==========================================================================
   MODO COMUNICADOR: Pestaña 2 — Mensajes de Familia (solo lectura)
   ========================================================================== */
function renderCommMessagesList() {
  if (!dom.commMessagesList) return;

  const pendingCount = state.liveEvents.filter(
    (e) =>
      (e.type === 'parent_question' && e.status === 'pending') ||
      (e.type === 'teen_request' && e.status === 'replied')
  ).length;

  if (dom.commMsgBadge) {
    dom.commMsgBadge.hidden = pendingCount === 0;
    dom.commMsgBadge.textContent = String(pendingCount);
  }

  const relevant = state.liveEvents.filter(
    (e) =>
      e.type === 'parent_question' ||
      (e.type === 'teen_request' && (e.replyText || e.replyAudioData))
  );

  dom.commMessagesList.innerHTML = '';
  if (relevant.length === 0) {
    dom.commMessagesList.innerHTML =
      '<p class="muted-text">Todavía no hay mensajes ni preguntas de Familia.</p>';
    return;
  }

  relevant.forEach((ev) => {
    const item = document.createElement('div');
    item.className = 'manage-item';

    const time = new Date(ev.createdAt).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const left = document.createElement('div');
    left.className = 'manage-item__info';

    const thumb = document.createElement('div');
    thumb.className = 'manage-item__thumb';

    const textWrap = document.createElement('div');

    if (ev.type === 'parent_question') {
      const isChoice = ev.kind === 'choice' && ev.optionA && ev.optionB;
      const qLabel = isChoice
        ? `${ev.optionA.text} / ${ev.optionB.text}`
        : (ev.questionText || 'Pregunta de Familia');

      if (ev.imageData) {
        const img = document.createElement('img');
        img.src = ev.imageData;
        img.alt = qLabel;
        thumb.appendChild(img);
      } else {
        thumb.textContent = ev.icon || '❓';
      }

      const status =
        ev.status === 'pending'
          ? 'Sin responder'
          : `Respondiste: "${escapeHtml(ev.answerText || '')}" ✓`;

      textWrap.innerHTML = `
        <div class="manage-item__text">${escapeHtml(qLabel)}</div>
        <div class="manage-item__cat">${time} · ${status}</div>
      `;
      left.append(thumb, textWrap);
      item.appendChild(left);

      if (ev.status === 'pending') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn--accent btn--sm';
        btn.textContent = 'Responder';
        btn.addEventListener('click', () => {
          state.dismissedPushQuestionId = null;
          openPushQuestionModal(ev);
        });
        item.appendChild(btn);
      }
    } else {
      // Respuesta de Familia a un aviso del adolescente
      if (ev.replyImageData) {
        const img = document.createElement('img');
        img.src = ev.replyImageData;
        img.alt = ev.replyText || 'Respuesta';
        thumb.appendChild(img);
      } else {
        thumb.textContent = ev.replyAudioData ? '🎙️' : '✓';
      }

      textWrap.innerHTML = `
        <div class="manage-item__text">${escapeHtml(ev.replyText || 'Mensaje de voz de Familia')}</div>
        <div class="manage-item__cat">${time} · Sobre: "${escapeHtml(ev.label)}"</div>
      `;
      left.append(thumb, textWrap);
      item.appendChild(left);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'btn btn--emerald btn--sm';
      playBtn.textContent = '▶ Escuchar';
      playBtn.addEventListener('click', () => {
        if (ev.replyAudioData) {
          playAudioDataUrl(ev.replyAudioData);
        } else if (ev.replyText) {
          speak(ev.replyText, ttsOptions());
        }
      });
      item.appendChild(playBtn);
    }

    dom.commMessagesList.appendChild(item);
  });
}

/**
 * Carga una pregunta guardada (Sí/No o de 2 opciones) en el formulario "En Vivo".
 * El campo de pregunta es único y compartido por ambos modos.
 */
function applySavedQuestionToLive(qq) {
  const isChoiceQQ = Boolean(qq.optionA?.text && qq.optionB?.text);
  const qText = qq.title || qq.optionA?.text || '¿Todo bien?';
  const qIcon = qq.icon || qq.optionA?.icon || '❓';
  const qImg = qq.imageData || qq.optionA?.imageData || null;

  dom.liveQuestionInput.value = qText;
  dom.liveQuestionInput.dataset.icon = qIcon;
  dom.liveQuestionInput.dataset.image = qImg || '';

  if (isChoiceQQ) {
    dom.btnModeChoice.click();
    dom.liveChoiceA.value = qq.optionA.text;
    dom.liveChoiceB.value = qq.optionB.text;
    dom.liveChoiceA.dataset.iconA = qq.optionA.icon || '🅰️';
    dom.liveChoiceA.dataset.imgA = qq.optionA.imageData || '';
    dom.liveChoiceB.dataset.iconB = qq.optionB.icon || '🅱️';
    dom.liveChoiceB.dataset.imgB = qq.optionB.imageData || '';
  } else {
    dom.btnModeYesNo.click();
  }
}

function renderAskDailyChips() {
  if (!dom.liveDailyChips) return;
  dom.liveDailyChips.innerHTML = '';

  state.quickQuestions.forEach((qq) => {
    const qText = qq.title || qq.optionA?.text || '¿Todo bien?';
    const qIcon = qq.icon || qq.optionA?.icon || '❓';

    const liveChip = document.createElement('button');
    liveChip.type = 'button';
    liveChip.className = 'chip-btn';
    liveChip.textContent = qText.startsWith(qIcon) ? qText : `${qIcon} ${qText}`;
    liveChip.addEventListener('click', () => applySavedQuestionToLive(qq));
    dom.liveDailyChips.appendChild(liveChip);
  });
}

/**
 * Convierte una frase en primera persona ("Quiero...", "Necesito...")
 * a formato de pregunta en segunda persona ("¿Querés...?", "¿Necesitás...?").
 */
function toQuestionForm(text) {
  const clean = (text || '').trim();
  if (!clean) return '';
  if (clean.startsWith('¿') && clean.endsWith('?')) return clean;

  const rules = [
    [/^Quiero\s+/i, '¿Querés '],
    [/^Necesito\s+mis\s+/i, '¿Necesitás tus '],
    [/^Necesito\s+/i, '¿Necesitás '],
    [/^Tengo\s+/i, '¿Tenés '],
    [/^Prefiero\s+quedarme/i, '¿Preferís quedarte'],
    [/^Prefiero\s+/i, '¿Preferís '],
    [/^Estoy\s+/i, '¿Estás '],
    [/^Me siento\s+/i, '¿Te sentís '],
    [/^Me duele\s+/i, '¿Te duele '],
    [/^Hay\s+/i, '¿Hay '],
    [/^Mandar\s+/i, '¿Querés mandar ']
  ];

  for (const [regex, replacement] of rules) {
    if (regex.test(clean)) {
      const converted = clean.replace(regex, replacement).replace(/\bmi\b/gi, 'tu');
      return `${converted}?`;
    }
  }
  return `¿${clean}?`;
}

function populateAskCardSelectors() {
  const selectors = [dom.liveSelectA, dom.qqSelectA, dom.qqSelectB].filter(Boolean);
  if (selectors.length === 0) return;

  selectors.forEach((sel) => {
    const prev = sel.value;
    sel.innerHTML = '<option value="">Elegir pregunta...</option>';
    state.cards.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.icon || ''} ${toQuestionForm(c.text)}`.trim();
      sel.appendChild(opt);
    });
    if (prev && state.cards.some((c) => c.id === prev)) {
      sel.value = prev;
    }
  });
}

function renderAskVisual(el, opt) {
  el.innerHTML = '';
  if (opt.imageData) {
    const img = document.createElement('img');
    img.src = opt.imageData;
    img.alt = opt.text || '';
    el.appendChild(img);
  } else {
    el.textContent = opt.icon || '❓';
  }
}

/* ==========================================================================
   MODO COMUNICADOR: Pestaña 3 — Explorar / Plantillas
   ========================================================================== */
function renderTemplatesGrid() {
  dom.templatesGrid.innerHTML = '';
  TEMPLATE_PACKS.forEach((pack) => {
    const card = document.createElement('div');
    card.className = 'template-card';

    const top = document.createElement('div');
    top.className = 'template-card__top';

    const title = document.createElement('h3');
    title.className = 'template-card__title';
    title.textContent = pack.title;

    const badge = document.createElement('span');
    badge.className = 'role-card__badge';
    badge.textContent = pack.badge;

    top.append(title, badge);

    const desc = document.createElement('p');
    desc.className = 'muted-text';
    desc.textContent = pack.description;

    const preview = document.createElement('div');
    preview.className = 'template-card__preview';
    pack.cards.forEach((c) => {
      const pill = document.createElement('span');
      pill.className = 'template-preview-pill';
      pill.textContent = `${c.icon} ${c.text}`;
      preview.appendChild(pill);
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--accent';
    btn.textContent = `Importar ${pack.cards.length} tarjetas`;
    btn.addEventListener('click', async () => {
      const added = await importTemplatePack(pack.id);
      await refreshAllData();
      btn.textContent = added > 0 ? `✓ ${added} importadas` : '✓ Ya estaban en tu tablero';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = `Importar ${pack.cards.length} tarjetas`;
        btn.disabled = false;
      }, 2400);
    });

    card.append(top, desc, preview, btn);
    dom.templatesGrid.appendChild(card);
  });
}

/* ==========================================================================
   MODO FAMILIA / EQUIPO
   ========================================================================== */
function bindFamilyMode() {
  dom.btnSwitchToComm.addEventListener('click', () => {
    state.settings = saveSettings({ role: 'communicator' });
    applyRoleScreen('communicator');
  });

  dom.btnEnableNotifications.addEventListener('click', async () => {
    if (typeof Notification === 'undefined') {
      dom.btnEnableNotifications.textContent = 'No soportado';
      return;
    }
    const res = Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
    if (res === 'granted') {
      const token = await registerPushToken('family');
      if (token) state.pushTokenRegistered = true;
      dom.btnEnableNotifications.textContent = token
        ? '🔔 Push activo (Probar)'
        : (isPushConfigured() ? '🔔 Alertas locales (Probar)' : '🔔 Alertas activas (Probar)');
      playFamilyAlertChime();
      await showBrowserNotification(
        'Mi Espacio — Prueba de aviso',
        'Si ves este cartel y escuchaste el timbre, las notificaciones ya funcionan ✓'
      );
    } else {
      dom.btnEnableNotifications.textContent = '🔕 Permiso denegado';
    }
  });

  const comboNorm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  const setLiveMode = (mode) => {
    const isChoice = mode === 'choice';
    state.liveQuestionMode = isChoice ? 'choice' : 'yesno';
    dom.btnModeChoice.classList.toggle('is-active', isChoice);
    dom.btnModeYesNo.classList.toggle('is-active', !isChoice);
    dom.liveYesNoFields.hidden = false; // el campo de pregunta es único y siempre visible
    dom.liveChoiceFields.hidden = !isChoice;
    if (dom.liveQuestionLabel) {
      dom.liveQuestionLabel.textContent = isChoice
        ? 'Pregunta (opcional)'
        : 'Pregunta (se responde SÍ o NO)';
    }
    dom.liveQuestionInput.placeholder = isChoice
      ? 'Ej: ¿Qué querés merendar?'
      : 'Escribí una pregunta o elegí una guardada';
  };

  dom.btnModeYesNo.addEventListener('click', () => setLiveMode('yesno'));
  dom.btnModeChoice.addEventListener('click', () => setLiveMode('choice'));

  // Campo único con lista desplegable: preguntas guardadas + preguntas armadas desde las tarjetas
  const buildComboItems = (query) => {
    const q = comboNorm(query);
    const match = (text) => !q || comboNorm(text).includes(q);

    const saved = state.quickQuestions
      .map((qq) => ({
        qq,
        text: qq.title || qq.optionA?.text || 'Pregunta',
        icon: qq.icon || qq.optionA?.icon || '❓',
        isChoice: Boolean(qq.optionA?.text && qq.optionB?.text)
      }))
      .filter((it) => match(it.text));

    const fromCards = state.cards
      .map((card) => ({
        card,
        text: toQuestionForm(card.text),
        icon: card.icon || '❓'
      }))
      .filter((it) => match(it.text));

    return { saved, fromCards };
  };

  const closeLiveCombo = () => {
    if (!dom.liveComboList) return;
    dom.liveComboList.hidden = true;
    dom.liveQuestionInput.setAttribute('aria-expanded', 'false');
    dom.liveComboToggle?.setAttribute('aria-expanded', 'false');
  };

  const openLiveCombo = (query = '') => {
    if (!dom.liveComboList) return 0;
    const { saved, fromCards } = buildComboItems(query);
    dom.liveComboList.innerHTML = '';

    const addGroup = (title, items, onPick, badgeFor) => {
      if (items.length === 0) return;
      const head = document.createElement('div');
      head.className = 'combo__group-title';
      head.textContent = title;
      dom.liveComboList.appendChild(head);

      items.forEach((it) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'combo__item';
        btn.setAttribute('role', 'option');

        const ico = document.createElement('span');
        ico.className = 'combo__item-icon';
        ico.textContent = it.icon;

        const txt = document.createElement('span');
        txt.className = 'combo__item-text';
        txt.textContent = it.text;
        btn.append(ico, txt);

        const badge = badgeFor?.(it);
        if (badge) {
          const b = document.createElement('span');
          b.className = `combo__badge ${badge.cls}`;
          b.textContent = badge.label;
          btn.appendChild(b);
        }

        btn.addEventListener('click', () => {
          onPick(it);
          closeLiveCombo();
          dom.liveQuestionInput.focus();
        });
        dom.liveComboList.appendChild(btn);
      });
    };

    addGroup(
      'Preguntas guardadas',
      saved,
      (it) => applySavedQuestionToLive(it.qq),
      (it) =>
        it.isChoice
          ? { label: '2 opciones', cls: 'combo__badge--choice' }
          : { label: 'Sí / No', cls: 'combo__badge--yesno' }
    );

    addGroup('Desde tus tarjetas', fromCards, (it) => {
      dom.liveQuestionInput.value = it.text;
      dom.liveQuestionInput.dataset.icon = it.card.icon || '❓';
      dom.liveQuestionInput.dataset.image = it.card.imageData || '';
    });

    const total = saved.length + fromCards.length;
    if (total === 0) {
      const empty = document.createElement('div');
      empty.className = 'combo__empty';
      empty.textContent = 'No hay coincidencias. Podés enviar tu propia pregunta igual.';
      dom.liveComboList.appendChild(empty);
    }

    dom.liveComboList.hidden = false;
    dom.liveQuestionInput.setAttribute('aria-expanded', 'true');
    dom.liveComboToggle?.setAttribute('aria-expanded', 'true');
    return total;
  };

  dom.liveComboToggle?.addEventListener('click', () => {
    if (dom.liveComboList.hidden) {
      openLiveCombo('');
    } else {
      closeLiveCombo();
    }
  });

  dom.liveQuestionInput.addEventListener('input', () => {
    const typed = dom.liveQuestionInput.value;
    if (!typed.trim()) {
      closeLiveCombo();
      return;
    }
    const total = openLiveCombo(typed);
    if (total === 0) closeLiveCombo();
  });

  dom.liveQuestionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLiveCombo();
    } else if (e.key === 'ArrowDown' && dom.liveComboList.hidden) {
      e.preventDefault();
      openLiveCombo('');
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (dom.liveCombo && !dom.liveCombo.contains(e.target)) closeLiveCombo();
  });

  // ⭐ Guardar la pregunta actual (Sí/No o 2 opciones) en "Preguntas guardadas"
  // El aviso queda visible hasta que se vuelve a editar el campo de pregunta.
  const setLiveSaveStatus = (msg, color) => {
    if (!dom.liveSaveStatus) return;
    dom.liveSaveStatus.textContent = msg;
    dom.liveSaveStatus.style.color = color;
  };
  dom.liveQuestionInput.addEventListener('input', () => setLiveSaveStatus('', ''));

  dom.btnLiveSaveQuestion?.addEventListener('click', async () => {
    const title = dom.liveQuestionInput.value.trim();
    const icon = dom.liveQuestionInput.dataset.icon || '❓';

    if (state.liveQuestionMode === 'choice') {
      const a = dom.liveChoiceA.value.trim();
      const b = dom.liveChoiceB.value.trim();
      if (!a || !b) {
        setLiveSaveStatus('Completá la Opción A y la Opción B para guardarla.', 'var(--rose)');
        return;
      }
      const finalTitle = title || `${a} o ${b}`;
      const duplicate = state.quickQuestions.find(
        (q) =>
          q.optionA?.text &&
          q.optionB?.text &&
          comboNorm(q.title) === comboNorm(finalTitle) &&
          comboNorm(q.optionA.text) === comboNorm(a) &&
          comboNorm(q.optionB.text) === comboNorm(b)
      );
      if (duplicate) {
        setLiveSaveStatus('Esa pregunta ya está guardada.', 'var(--amber)');
        return;
      }
      await saveQuickQuestion({
        title: finalTitle,
        icon,
        optionA: {
          text: a,
          icon: dom.liveChoiceA.dataset.iconA || '🅰️',
          imageData: dom.liveChoiceA.dataset.imgA || null
        },
        optionB: {
          text: b,
          icon: dom.liveChoiceB.dataset.iconB || '🅱️',
          imageData: dom.liveChoiceB.dataset.imgB || null
        }
      });
    } else {
      if (!title) {
        setLiveSaveStatus('Escribí la pregunta antes de guardarla.', 'var(--rose)');
        return;
      }
      const duplicate = state.quickQuestions.find(
        (q) => !(q.optionA?.text && q.optionB?.text) && comboNorm(q.title) === comboNorm(title)
      );
      if (duplicate) {
        setLiveSaveStatus('Esa pregunta ya está guardada.', 'var(--amber)');
        return;
      }
      await saveQuickQuestion({
        title,
        icon,
        imageData: dom.liveQuestionInput.dataset.image || null,
        optionA: null,
        optionB: null
      });
    }

    await refreshAllData();
    setLiveSaveStatus('⭐ Guardada en "Preguntas del Día".', 'var(--emerald)');
  });

  dom.liveQuestionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    closeLiveCombo();

    if (state.liveQuestionMode === 'choice') {
      const a = dom.liveChoiceA.value.trim();
      const b = dom.liveChoiceB.value.trim();
      if (!a || !b) return;
      await sendParentQuestion({
        kind: 'choice',
        questionText: dom.liveQuestionInput.value.trim() || '¿Cuál preferís?',
        icon: dom.liveQuestionInput.dataset.icon || '❓',
        optionA: {
          text: a,
          icon: dom.liveChoiceA.dataset.iconA || '🅰️',
          imageData: dom.liveChoiceA.dataset.imgA || null
        },
        optionB: {
          text: b,
          icon: dom.liveChoiceB.dataset.iconB || '🅱️',
          imageData: dom.liveChoiceB.dataset.imgB || null
        }
      });
    } else {
      const qText = dom.liveQuestionInput.value.trim();
      if (!qText) return;
      await sendParentQuestion({
        kind: 'yesno',
        questionText: qText,
        icon: dom.liveQuestionInput.dataset.icon || '❓',
        imageData: dom.liveQuestionInput.dataset.image || null
      });
    }

    state.liveEvents = await getLiveEvents();
    renderLiveEvents();
  });

  dom.btnClearEvents.addEventListener('click', async () => {
    await clearLiveEvents();
    state.liveEvents = [];
    renderLiveEvents();
  });

  // Controles del modal de respuesta de Familia (grabación de audio + respuestas rápidas)
  if (!isAudioRecordingSupported()) {
    dom.btnFamRecord.disabled = true;
    dom.famRecordStatus.textContent = 'Micrófono no soportado en este navegador.';
  }

  const stopFamRecording = async () => {
    if (!state.familyReply.isRecording || !state.familyReply.recorder) return;
    clearTimeout(state.familyReply.autoStopTimer);
    stopFamOrbVisuals();
    if (state.familyReply.companionTranscriber) {
      state.familyReply.companionTranscriber.stop();
      state.familyReply.companionTranscriber = null;
    }
    const dataUrl = await state.familyReply.recorder.stop();
    state.familyReply.isRecording = false;
    state.familyReply.recorder = null;
    state.familyReply.audioData = dataUrl;
    dom.btnFamRecord.textContent = '🎙️ Regrabar audio';
    dom.btnFamRecord.classList.remove('btn--danger');
    dom.btnFamPlayAudio.hidden = false;
    dom.famRecordStatus.textContent = 'Nota de voz lista. Tocá "📤 Enviar" para mandársela.';
  };

  dom.btnFamRecord.addEventListener('click', async () => {
    stopAllAudio();
    // Si estaba dictando en vivo, detener dictado para evitar conflicto de micrófono
    if (state.familyReply.transcriber) {
      state.familyReply.transcriber.stop();
      state.familyReply.transcriber = null;
      stopFamOrbVisuals();
      dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
      dom.btnFamDictate.classList.remove('btn--danger');
    }

    if (!state.familyReply.isRecording) {
      try {
        const rec = await startVoiceRecording();
        state.familyReply.recorder = rec;
        state.familyReply.isRecording = true;
        dom.btnFamRecord.textContent = '⏹ Detener audio';
        dom.btnFamRecord.classList.add('btn--danger');
        dom.famRecordStatus.textContent = 'Grabando nota de voz... (máx. 15 seg)';
        if (rec.stream) {
          setFamOrbState({ live: true, pulsing: false });
          state.familyReply.meter = createVoiceLevelMeter(rec.stream, setFamOrbLevels);
        } else {
          setFamOrbState({ live: true, pulsing: true });
        }
        // Best-effort: transcripción en paralelo mientras graba la nota de voz
        try {
          state.familyReply.companionTranscriber = startLiveTranscript({
            lang: 'es-AR',
            onUpdate: (text) => {
              if (text) dom.famTranscriptInput.value = text;
            },
            onError: () => {},
            onEnd: () => {
              state.familyReply.companionTranscriber = null;
            }
          });
        } catch {}
        state.familyReply.autoStopTimer = setTimeout(stopFamRecording, 15000);
      } catch {
        stopFamOrbVisuals();
        dom.famRecordStatus.textContent = 'Permiso de micrófono denegado.';
      }
    } else {
      await stopFamRecording();
    }
  });

  // Botón principal de transcripción en vivo (sin conflicto con MediaRecorder, igual que ListeningLab)
  dom.btnFamDictate?.addEventListener('click', async () => {
    stopAllAudio();
    if (state.familyReply.isRecording) {
      await stopFamRecording();
    }

    if (state.familyReply.transcriber) {
      state.familyReply.transcriber.stop();
      state.familyReply.transcriber = null;
      stopFamOrbVisuals();
      dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
      dom.btnFamDictate.classList.remove('btn--danger');
      dom.famRecordStatus.textContent = dom.famTranscriptInput.value.trim()
        ? 'Transcripción detenida. Tocá "📤 Enviar".'
        : 'Transcripción detenida.';
      return;
    }

    dom.famTranscriptInput.value = '';
    dom.btnFamDictate.textContent = '⏹ Detener transcripción';
    dom.btnFamDictate.classList.add('btn--danger');
    dom.famRecordStatus.textContent = 'Iniciando micrófono... hablá ahora.';
    setFamOrbState({ live: true, pulsing: true });

    const tr = startLiveTranscript({
      lang: 'es-AR',
      onStart: () => {
        dom.famRecordStatus.textContent = '🎙️ Escuchando en vivo... hablá ahora.';
        setFamOrbState({ live: true, pulsing: true });
      },
      onUpdate: (text) => {
        dom.famTranscriptInput.value = text;
        dom.famTranscriptInput.scrollTop = dom.famTranscriptInput.scrollHeight;
      },
      onError: (errCode) => {
        state.familyReply.transcriber = null;
        stopFamOrbVisuals();
        dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
        dom.btnFamDictate.classList.remove('btn--danger');
        dom.famRecordStatus.textContent = `No se pudo transcribir (${errCode}). Podés escribir el texto directo.`;
      },
      onEnd: () => {
        state.familyReply.transcriber = null;
        stopFamOrbVisuals();
        dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
        dom.btnFamDictate.classList.remove('btn--danger');
        if (dom.famTranscriptInput.value.trim()) {
          dom.famRecordStatus.textContent = 'Listo. Tocá "📤 Enviar" para mandárselo.';
        } else {
          dom.famRecordStatus.textContent = 'No se detectó voz. Probá hablar más cerca o escribí tu respuesta.';
        }
      }
    });

    if (!tr) {
      stopFamOrbVisuals();
      dom.btnFamDictate.textContent = '🗣️ Hablar (transcribir en vivo)';
      dom.btnFamDictate.classList.remove('btn--danger');
      return;
    }
    state.familyReply.transcriber = tr;
  });

  dom.btnFamPlayTeenAudio?.addEventListener('click', async () => {
    const ev = state.liveEvents.find((e) => e.id === state.activeFamilyAlertId);
    if (!ev?.audioData) return;
    dom.btnFamPlayTeenAudio.textContent = '🔊 Reproduciendo mensaje...';
    setFamOrbState({ live: true, pulsing: false });
    await playAudioDataUrl(ev.audioData, {
      onLevels: setFamOrbLevels,
      onFallbackPulse: () => setFamOrbState({ live: true, pulsing: true })
    });
    if (!state.familyReply.isRecording && !state.familyReply.transcriber) {
      stopFamOrbVisuals();
    }
    dom.btnFamPlayTeenAudio.textContent = '▶ Escuchar mensaje hablado';
  });

  dom.btnFamPlayAudio.addEventListener('click', async () => {
    if (!state.familyReply.audioData) return;
    dom.btnFamPlayAudio.textContent = '🔊 Reproduciendo...';
    setFamOrbState({ live: true, pulsing: false });
    await playAudioDataUrl(state.familyReply.audioData, {
      onLevels: setFamOrbLevels,
      onFallbackPulse: () => setFamOrbState({ live: true, pulsing: true })
    });
    if (!state.familyReply.isRecording && !state.familyReply.transcriber) {
      stopFamOrbVisuals();
    }
    dom.btnFamPlayAudio.textContent = '▶ Escuchar';
  });

  dom.btnFamSendAudio.addEventListener('click', async () => {
    if (!state.activeFamilyAlertId) return;
    if (state.familyReply.transcriber) {
      state.familyReply.transcriber.stop();
      state.familyReply.transcriber = null;
    }
    if (state.familyReply.isRecording) {
      await stopFamRecording();
    }

    const transcript = dom.famTranscriptInput.value.trim();
    const audio = state.familyReply.audioData;
    if (!transcript && !audio) {
      dom.famRecordStatus.textContent = 'Hablá, escribí o grabá una respuesta antes de enviar.';
      return;
    }

    dom.famRecordStatus.textContent = 'Enviando respuesta...';
    await replyToTeenRequest(state.activeFamilyAlertId, {
      replyText: transcript || 'Mensaje de voz de Familia',
      replyAudioData: audio || null,
      replyImageData: audio ? './assets/cards/audio-familia.svg' : './assets/cards/entendido.svg'
    });
    resetFamilyReplyRecorder();
    dom.famAlertModal.hidden = true;
    state.activeFamilyAlertId = null;
  });

  dom.famQuickReplyBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.activeFamilyAlertId) return;
      await replyToTeenRequest(state.activeFamilyAlertId, {
        replyText: btn.dataset.quickReply,
        replyAudioData: null,
        replyImageData: btn.dataset.quickReplyImg || './assets/cards/entendido.svg'
      });
      resetFamilyReplyRecorder();
      dom.famAlertModal.hidden = true;
      state.activeFamilyAlertId = null;
    });
  });

  dom.btnFamJustSeen.addEventListener('click', async () => {
    if (state.activeFamilyAlertId) {
      await markEventSeen(state.activeFamilyAlertId);
    }
    resetFamilyReplyRecorder();
    dom.famAlertModal.hidden = true;
    state.activeFamilyAlertId = null;
  });

  dom.btnFamCloseModal.addEventListener('click', () => {
    state.dismissedFamilyAlertId = state.activeFamilyAlertId;
    resetFamilyReplyRecorder();
    dom.famAlertModal.hidden = true;
  });

  dom.btnCopyCode.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.settings.pairingCode);
      dom.btnCopyCode.textContent = '¡Copiado!';
      setTimeout(() => (dom.btnCopyCode.textContent = '📋 Copiar'), 1800);
    } catch {}
  });

  dom.btnShareWhatsapp?.addEventListener('click', () => {
    const code = state.settings.pairingCode || '';
    const formatted = code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code;
    const msg = `Hola! Acá tenés el código para vincular Mi Espacio: ${formatted} — Entrá desde https://gyunik.github.io/mi-espacio/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });

  dom.btnNewCode.addEventListener('click', () => {
    const code = generatePairingCode();
    state.settings = saveSettings({ pairingCode: code });
    startBoardSubscription();
    registerPushToken('family');
    applySettingsToUI();
  });

  dom.famTabBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.dataset.famTab;
      state.famTab = target;

      dom.famTabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.famTab === target));
      Object.entries(dom.famViews).forEach(([k, el]) => {
        const active = k === target;
        el.classList.toggle('is-active', active);
        el.hidden = !active;
      });

      if (target !== 'settings') {
        stopMusicPreview();
        stopRadioPreview();
      } else {
        applySettingsLayoutForProfile(state.settings.userProfile);
        if (typeof window.__ensureRadioDirectory === 'function') {
          window.__ensureRadioDirectory();
        }
      }
      if (target === 'history') {
        state.usageLogs = await getTodayUsageLogs();
        renderUsageLogs();
      }
      if (target === 'live') {
        state.liveEvents = await getLiveEvents();
        renderLiveEvents();
      }
    });
  });

  // Foto real
  dom.cardPhoto.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.82);
      state.form.imageData = dataUrl;
      dom.photoPreview.src = dataUrl;
      dom.photoPreviewWrap.hidden = false;
      dom.btnClearPhoto.hidden = false;
    } catch (err) {
      console.error(err);
    }
  });
  dom.btnClearPhoto.addEventListener('click', clearFormPhoto);

  // Buscador de pictogramas oficiales ARASAAC en español
  let arasaacDebounce = null;
  let arasaacReqId = 0;

  const runArasaacSearch = async (rawQuery) => {
    const q = (rawQuery ?? dom.arasaacSearchInput?.value ?? '').trim();
    if (q.length < 2) {
      if (dom.arasaacResults) {
        dom.arasaacResults.innerHTML = '';
        dom.arasaacResults.hidden = true;
      }
      if (dom.arasaacStatus) {
        dom.arasaacStatus.textContent = q.length === 1 ? 'Escribí al menos 2 letras...' : '';
      }
      return;
    }

    const reqId = ++arasaacReqId;
    if (dom.arasaacStatus) {
      dom.arasaacStatus.textContent = `Buscando pictogramas de "${q}" en ARASAAC...`;
    }

    try {
      const results = await searchArasaacPictograms(q);
      if (reqId !== arasaacReqId) return;

      if (!dom.arasaacResults) return;
      dom.arasaacResults.innerHTML = '';

      if (results.length === 0) {
        dom.arasaacResults.hidden = true;
        if (dom.arasaacStatus) {
          dom.arasaacStatus.textContent = `No se encontraron pictogramas para "${q}". Probá con una sola palabra (ej: "agua", "jugar", "parque").`;
        }
        return;
      }

      results.forEach((pic) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `arasaac-item ${state.form.imageData === pic.url ? 'is-selected' : ''}`;
        btn.title = pic.label;
        btn.setAttribute('aria-label', `Elegir pictograma ${pic.label}`);

        const img = document.createElement('img');
        img.src = pic.url;
        img.alt = pic.label;
        img.loading = 'lazy';

        const lbl = document.createElement('span');
        lbl.className = 'arasaac-item__label';
        lbl.textContent = pic.label;

        btn.append(img, lbl);
        btn.addEventListener('click', () => {
          state.form.imageData = pic.url;
          dom.cardPhoto.value = '';
          dom.photoPreview.src = pic.url;
          dom.photoPreviewWrap.hidden = false;
          dom.btnClearPhoto.hidden = false;
          // Si el campo texto está vacío, sugerir la palabra del pictograma capitalizada
          if (dom.cardText && !dom.cardText.value.trim() && pic.label) {
            dom.cardText.value = pic.label.charAt(0).toUpperCase() + pic.label.slice(1);
          }
          dom.arasaacResults.querySelectorAll('.arasaac-item').forEach((el) => {
            el.classList.toggle('is-selected', el === btn);
          });
          if (dom.arasaacStatus) {
            dom.arasaacStatus.textContent = `Pictograma ARASAAC seleccionado: "${pic.label}" ✓`;
          }
        });
        dom.arasaacResults.appendChild(btn);
      });

      dom.arasaacResults.hidden = false;
      if (dom.arasaacStatus) {
        dom.arasaacStatus.textContent = `${results.length} pictogramas encontrados. Tocá uno para usarlo en la tarjeta.`;
      }
    } catch {
      if (reqId !== arasaacReqId) return;
      if (dom.arasaacStatus) {
        dom.arasaacStatus.textContent = 'No se pudo conectar con ARASAAC ahora. Revisá tu conexión a internet.';
      }
    }
  };

  dom.btnArasaacSearch?.addEventListener('click', () => {
    const q = (dom.arasaacSearchInput?.value || '').trim() || (dom.cardText?.value || '').trim();
    if (dom.arasaacSearchInput && !dom.arasaacSearchInput.value.trim() && q) {
      dom.arasaacSearchInput.value = q;
    }
    runArasaacSearch(q);
  });

  dom.arasaacSearchInput?.addEventListener('input', () => {
    clearTimeout(arasaacDebounce);
    const val = dom.arasaacSearchInput.value;
    arasaacDebounce = setTimeout(() => runArasaacSearch(val), 380);
  });

  dom.arasaacSearchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(arasaacDebounce);
      runArasaacSearch(dom.arasaacSearchInput.value);
    }
  });

  // Grabación de nota de voz (MediaRecorder)
  if (!isAudioRecordingSupported()) {
    dom.btnRecordVoice.disabled = true;
    dom.recordStatus.textContent = 'Grabación de audio no disponible en este navegador.';
  }

  dom.btnRecordVoice.addEventListener('click', async () => {
    if (!state.form.isRecording) {
      try {
        state.form.recorderController = await startVoiceRecording();
        state.form.isRecording = true;
        dom.btnRecordVoice.textContent = '⏹ Detener grabación';
        dom.btnRecordVoice.classList.add('btn--danger');
        dom.recordStatus.textContent = 'Grabando nota de voz...';
      } catch (err) {
        dom.recordStatus.textContent = 'Permiso de micrófono denegado o no disponible.';
      }
    } else {
      const dataUrl = await state.form.recorderController.stop();
      state.form.isRecording = false;
      state.form.recorderController = null;
      state.form.audioData = dataUrl;
      dom.btnRecordVoice.textContent = '🎙️ Regrabar nota';
      dom.btnRecordVoice.classList.remove('btn--danger');
      dom.btnPlayRecorded.hidden = false;
      dom.btnClearRecorded.hidden = false;
      dom.recordStatus.textContent = 'Nota de voz lista para guardar.';
    }
  });

  dom.btnPlayRecorded.addEventListener('click', () => {
    if (state.form.audioData) playAudioDataUrl(state.form.audioData);
  });

  dom.btnClearRecorded.addEventListener('click', clearFormAudio);

  dom.btnTestVoice.addEventListener('click', () => {
    speak(dom.cardText.value.trim() || 'Hola, así suena mi voz', ttsOptions());
  });

  dom.btnCancelEdit.addEventListener('click', resetCardForm);

  dom.cardForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = dom.cardText.value.trim();
    if (!text) return;

    const existingCard = state.form.editingId
      ? state.cards.find((c) => c.id === state.form.editingId)
      : null;

    const saved = await saveCard({
      id: state.form.editingId || undefined,
      text,
      category: dom.cardCategory.value,
      icon: state.form.selectedIcon,
      imageData: state.form.imageData,
      audioData: state.form.audioData,
      hidden: Boolean(existingCard?.hidden),
      order: typeof existingCard?.order === 'number' ? existingCard.order : undefined,
      authorRole: existingCard?.authorRole || 'family'
    });

    const idx = state.cards.findIndex((c) => c.id === saved.id);
    if (idx !== -1) {
      state.cards[idx] = saved;
    } else {
      state.cards.push(saved);
    }

    resetCardForm();
    renderAllViews();
  });

  // Organizar tarjetas: Drag & Drop + Filtro + Mostrar/Ocultar todas
  dom.manageCardsSearch?.addEventListener('input', () => {
    renderManageCardsList();
  });

  // Editor de tarjeta en ventana: "Nueva tarjeta" y cierre
  dom.btnNewCard?.addEventListener('click', () => {
    resetCardForm();
    if (state.familyCategory !== 'all' && dom.cardCategory) {
      dom.cardCategory.value = state.familyCategory;
    }
    openCardEditor();
  });
  dom.btnCloseCardEditor?.addEventListener('click', resetCardForm);
  dom.btnFamilyShowHidden?.addEventListener('click', () => {
    state.familyShowHidden = !state.familyShowHidden;
    state.familyMoveSourceId = null;
    renderFamilyBoard();
  });
  dom.btnShowAllCards?.addEventListener('click', async () => {
    const ids = state.cards.filter((c) => c.hidden).map((c) => c.id);
    if (ids.length === 0) return;
    const ok = await askConfirm({
      title: '¿Hacer visibles todas las tarjetas?',
      message: `Se van a mostrar las ${ids.length} tarjetas ocultas en el Comunicador.`,
      confirmText: 'Sí, hacer visibles',
      danger: false
    });
    if (!ok) return;
    await setCardsHiddenBatch(ids, false);
  });

  dom.btnHideAllCards?.addEventListener('click', async () => {
    const ids = state.cards.filter((c) => !c.hidden).map((c) => c.id);
    if (ids.length === 0) return;
    const ok = await askConfirm({
      title: '¿Ocultar todas las tarjetas?',
      message: `Se van a ocultar las ${ids.length} tarjetas visibles del Comunicador. No se borran: quedan guardadas en la columna "Ocultas".`,
      confirmText: 'Sí, ocultar todas',
      danger: true
    });
    if (!ok) return;
    await setCardsHiddenBatch(ids, true);
  });

  // Preguntas rápidas del día (con selector de preguntas existentes, barras de íconos, editar/duplicar y anti-duplicados)
  const QQ_TITLE_ICONS = ['❓', '🍽️', '🥐', '🗣️', '🏠', '🎵', '📺', '🏞️', '🛁', '🛏️', '😊', '⏱️', '🎮', '❤️'];
  const QQ_OPTION_ICONS = [
    '🥪', '🥐', '🍎', '🍌', '🍪', '🥛', '🧃', '🍵', '🍝', '🍕', '🍦',
    '👩', '👨', '🚪', '📺', '🎵', '🎮', '🏞️', '🚿', '🛏️', '🎧', '⏸️'
  ];

  const syncQqIconStrip = (container, inputEl) => {
    if (!container || !inputEl) return;
    const val = (inputEl.value || '').trim();
    container.querySelectorAll('.qq-icon-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.emoji === val);
    });
  };

  const buildQqIconStrip = (container, inputEl, emojis, onPick) => {
    if (!container || !inputEl) return;
    container.innerHTML = '';
    emojis.forEach((emoji) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qq-icon-chip';
      btn.dataset.emoji = emoji;
      btn.textContent = emoji;
      btn.setAttribute('aria-label', `Elegir ícono ${emoji}`);
      btn.addEventListener('click', () => {
        inputEl.value = emoji;
        syncQqIconStrip(container, inputEl);
        onPick?.(emoji);
      });
      container.appendChild(btn);
    });
    inputEl.addEventListener('input', () => syncQqIconStrip(container, inputEl));
    syncQqIconStrip(container, inputEl);
  };

  buildQqIconStrip(dom.qqIconPicker, dom.qqIcon, QQ_TITLE_ICONS);
  buildQqIconStrip(dom.qqIconAPicker, dom.qqIconA, QQ_OPTION_ICONS, () => {
    state.qqForm.imageDataA = null;
  });
  buildQqIconStrip(dom.qqIconBPicker, dom.qqIconB, QQ_OPTION_ICONS, () => {
    state.qqForm.imageDataB = null;
  });

  const setQqKind = (kind) => {
    const isChoice = kind === 'choice';
    state.qqForm.kind = isChoice ? 'choice' : 'yesno';
    dom.btnQqKindYesNo?.classList.toggle('is-active', !isChoice);
    dom.btnQqKindChoice?.classList.toggle('is-active', isChoice);
    if (dom.qqOptionsGrid) dom.qqOptionsGrid.hidden = !isChoice;
    if (dom.qqTitleLabel) {
      dom.qqTitleLabel.textContent = isChoice
        ? 'Título corto de la pregunta'
        : 'La pregunta (se responde SÍ o NO)';
    }
    if (dom.qqTitle) {
      dom.qqTitle.maxLength = isChoice ? 45 : 70;
      dom.qqTitle.placeholder = isChoice
        ? 'Ej: Merienda de hoy / ¿Con quién querés hablar?'
        : 'Ej: ¿Querés salir a caminar?';
    }
  };

  dom.btnQqKindYesNo?.addEventListener('click', () => setQqKind('yesno'));
  dom.btnQqKindChoice?.addEventListener('click', () => setQqKind('choice'));

  const resetQuestionForm = () => {
    dom.questionForm?.reset();
    if (dom.qqId) dom.qqId.value = '';
    if (dom.qqIcon) dom.qqIcon.value = '❓';
    if (dom.qqIconA) dom.qqIconA.value = '🥪';
    if (dom.qqIconB) dom.qqIconB.value = '🍎';
    if (dom.qqSelectA) dom.qqSelectA.value = '';
    if (dom.qqSelectB) dom.qqSelectB.value = '';
    state.qqForm.imageData = null;
    state.qqForm.imageDataA = null;
    state.qqForm.imageDataB = null;
    setQqKind('yesno');
    if (dom.qqFormHeading) dom.qqFormHeading.textContent = 'Crear pregunta guardada';
    if (dom.btnQqSubmit) dom.btnQqSubmit.textContent = '💾 Guardar pregunta';
    if (dom.btnQqCancelEdit) dom.btnQqCancelEdit.hidden = true;
    syncQqIconStrip(dom.qqIconPicker, dom.qqIcon);
    syncQqIconStrip(dom.qqIconAPicker, dom.qqIconA);
    syncQqIconStrip(dom.qqIconBPicker, dom.qqIconB);
  };

  setQqKind('yesno');

  dom.qqFilterBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qq-filter]');
    if (!btn) return;
    state.qqFilter = btn.dataset.qqFilter;
    renderManageQuestionsList();
  });

  window.__loadQuickQuestionIntoForm = (qq, { duplicate = false } = {}) => {
    if (!qq) return;
    const isChoiceQQ = Boolean(qq.optionA?.text && qq.optionB?.text);
    setQqKind(isChoiceQQ ? 'choice' : 'yesno');
    if (dom.qqId) dom.qqId.value = duplicate ? '' : qq.id;
    if (dom.qqTitle) dom.qqTitle.value = qq.title || '';
    if (dom.qqIcon) dom.qqIcon.value = qq.icon || '❓';
    if (dom.qqOptA) dom.qqOptA.value = qq.optionA?.text || '';
    if (dom.qqIconA) dom.qqIconA.value = qq.optionA?.icon || '🥪';
    if (dom.qqOptB) dom.qqOptB.value = qq.optionB?.text || '';
    if (dom.qqIconB) dom.qqIconB.value = qq.optionB?.icon || '🍎';
    if (dom.qqSelectA) dom.qqSelectA.value = '';
    if (dom.qqSelectB) dom.qqSelectB.value = '';
    state.qqForm.imageData = isChoiceQQ ? null : qq.imageData || null;
    state.qqForm.imageDataA = qq.optionA?.imageData || null;
    state.qqForm.imageDataB = qq.optionB?.imageData || null;
    if (dom.qqFormHeading) {
      dom.qqFormHeading.textContent = duplicate
        ? 'Duplicando Pregunta (cambiá el título o una opción)'
        : 'Editando Pregunta Guardada';
    }
    if (dom.btnQqSubmit) {
      dom.btnQqSubmit.textContent = duplicate ? '💾 Guardar copia nueva' : '💾 Guardar cambios';
    }
    if (dom.btnQqCancelEdit) dom.btnQqCancelEdit.hidden = false;
    if (dom.qqFormStatus) {
      dom.qqFormStatus.textContent = duplicate
        ? 'Modificá el título o alguna de las opciones para guardar la nueva versión.'
        : 'Editando pregunta existente. Guardá los cambios al terminar.';
      dom.qqFormStatus.style.color = 'var(--text-secondary)';
    }
    syncQqIconStrip(dom.qqIconPicker, dom.qqIcon);
    syncQqIconStrip(dom.qqIconAPicker, dom.qqIconA);
    syncQqIconStrip(dom.qqIconBPicker, dom.qqIconB);
    dom.questionForm?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    dom.qqTitle?.focus();
  };

  dom.btnQqCancelEdit?.addEventListener('click', () => {
    resetQuestionForm();
    if (dom.qqFormStatus) dom.qqFormStatus.textContent = '';
  });

  dom.qqSelectA?.addEventListener('change', () => {
    const card = state.cards.find((c) => c.id === dom.qqSelectA.value);
    if (!card) return;
    dom.qqOptA.value = toQuestionForm(card.text);
    if (card.icon) dom.qqIconA.value = card.icon;
    state.qqForm.imageDataA = card.imageData || null;
    syncQqIconStrip(dom.qqIconAPicker, dom.qqIconA);
  });

  dom.qqSelectB?.addEventListener('change', () => {
    const card = state.cards.find((c) => c.id === dom.qqSelectB.value);
    if (!card) return;
    dom.qqOptB.value = toQuestionForm(card.text);
    if (card.icon) dom.qqIconB.value = card.icon;
    state.qqForm.imageDataB = card.imageData || null;
    syncQqIconStrip(dom.qqIconBPicker, dom.qqIconB);
  });

  const normQqText = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  dom.questionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editingId = (dom.qqId?.value || '').trim();
    const title = (dom.qqTitle?.value || '').trim();
    const icon = (dom.qqIcon?.value || '').trim() || '❓';
    const optAText = (dom.qqOptA?.value || '').trim();
    const optBText = (dom.qqOptB?.value || '').trim();

    const isChoiceKind = state.qqForm.kind === 'choice';

    if (!title || (isChoiceKind && (!optAText || !optBText))) {
      if (dom.qqFormStatus) {
        dom.qqFormStatus.textContent = isChoiceKind
          ? 'Completá el título, la Opción A y la Opción B.'
          : 'Escribí la pregunta para guardarla.';
        dom.qqFormStatus.style.color = 'var(--rose)';
      }
      return;
    }

    // Validación anti-duplicados (Sí/No: mismo texto; 2 opciones: título + A + B)
    const duplicate = state.quickQuestions.find((q) => {
      if (editingId && q.id === editingId) return false;
      const qIsChoice = Boolean(q.optionA?.text && q.optionB?.text);
      if (!isChoiceKind) {
        return !qIsChoice && normQqText(q.title) === normQqText(title);
      }
      return (
        qIsChoice &&
        normQqText(q.title) === normQqText(title) &&
        normQqText(q.optionA?.text) === normQqText(optAText) &&
        normQqText(q.optionB?.text) === normQqText(optBText)
      );
    });

    if (duplicate) {
      if (dom.qqFormStatus) {
        dom.qqFormStatus.textContent =
          '⚠️ Ya existe una pregunta guardada igual. Cambiá el texto, el título o alguna opción.';
        dom.qqFormStatus.style.color = 'var(--rose)';
      }
      return;
    }

    const existing = editingId ? state.quickQuestions.find((q) => q.id === editingId) : null;
    await saveQuickQuestion(
      isChoiceKind
        ? {
            id: editingId || undefined,
            createdAt: existing?.createdAt || undefined,
            title,
            icon,
            optionA: {
              text: optAText,
              icon: (dom.qqIconA?.value || '').trim() || '🅰️',
              imageData: state.qqForm.imageDataA || null
            },
            optionB: {
              text: optBText,
              icon: (dom.qqIconB?.value || '').trim() || '🅱️',
              imageData: state.qqForm.imageDataB || null
            }
          }
        : {
            id: editingId || undefined,
            createdAt: existing?.createdAt || undefined,
            title,
            icon,
            imageData: state.qqForm.imageData || null,
            optionA: null,
            optionB: null
          }
    );

    resetQuestionForm();
    if (dom.qqFormStatus) {
      dom.qqFormStatus.textContent = editingId
        ? '✓ Pregunta actualizada en la base de datos.'
        : '✓ Pregunta guardada y lista para enviar.';
      dom.qqFormStatus.style.color = 'var(--emerald)';
    }
    await refreshAllData();
  });

  // Historial
  dom.btnClearLogs.addEventListener('click', async () => {
    await clearUsageLogs();
    state.usageLogs = [];
    renderUsageLogs();
  });

  // Ajustes
  dom.settingVoice.addEventListener('change', () => {
    state.settings = saveSettings({ voiceURI: dom.settingVoice.value });
    speak('Hola, así suena esta voz.', ttsOptions());
  });

  dom.btnTestSettingVoice?.addEventListener('click', () => {
    speak('Hola, así suena mi voz en Mi Espacio.', ttsOptions());
  });

  const updateSpeedPresetUI = (rate) => {
    dom.speedPresetBtns?.forEach((btn) => {
      const target = parseFloat(btn.dataset.speedPreset);
      btn.classList.toggle('is-active', Math.abs(target - rate) < 0.03);
    });
  };

  dom.settingRate.addEventListener('input', () => {
    const rate = parseFloat(dom.settingRate.value);
    dom.rateValue.textContent = `${rate.toFixed(2)}x`;
    updateSpeedPresetUI(rate);
    state.settings = saveSettings({ speechRate: rate });
  });

  dom.speedPresetBtns?.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rate = parseFloat(btn.dataset.speedPreset);
      dom.settingRate.value = String(rate);
      dom.rateValue.textContent = `${rate.toFixed(2)}x`;
      updateSpeedPresetUI(rate);
      state.settings = saveSettings({ speechRate: rate });
      speak('Así suena esta velocidad.', ttsOptions());
    });
  });

  dom.settingLargeText?.addEventListener('change', async () => {
    const enabled = dom.settingLargeText.checked;
    state.settings = saveSettings({ largeTextMode: enabled });
    applySettingsToUI();
    await saveBoardPreference({ largeTextMode: enabled });
  });

  dom.btnDismissAutosave?.addEventListener('click', () => {
    if (dom.autosaveBanner) dom.autosaveBanner.hidden = true;
  });

  dom.settingPhraseBar.addEventListener('change', async () => {
    const showPhraseBar = dom.settingPhraseBar.checked;
    state.settings = saveSettings({ showPhraseBar });
    applySettingsToUI();
    renderPhraseBar();
    await saveBoardPreference({ showPhraseBar });
  });

  dom.settingQuickBar?.addEventListener('change', async () => {
    const showQuickBar = dom.settingQuickBar.checked;
    state.settings = saveSettings({ showQuickBar });
    applySettingsToUI();
    await saveBoardPreference({ showQuickBar });
  });

  dom.settingCategoryBar?.addEventListener('change', async () => {
    const showCategoryBar = dom.settingCategoryBar.checked;
    state.settings = saveSettings({ showCategoryBar });
    if (!showCategoryBar && state.activeCategory !== 'all') {
      state.activeCategory = 'all';
      renderCategories();
      renderCardsGrid();
    }
    applySettingsToUI();
    await saveBoardPreference({ showCategoryBar });
  });

  dom.settingCommBottomNav?.addEventListener('change', async () => {
    const showCommBottomNav = dom.settingCommBottomNav.checked;
    state.settings = saveSettings({ showCommBottomNav });
    applySettingsToUI();
    await saveBoardPreference({ showCommBottomNav });
  });

  dom.settingCommTheme?.addEventListener('change', async () => {
    const communicatorTheme = dom.settingCommTheme.value === 'light' ? 'light' : 'dark';
    state.settings = saveSettings({ communicatorTheme });
    applySettingsToUI();
    await saveBoardPreference({ communicatorTheme });
  });

  dom.settingTeenVoiceMsg?.addEventListener('change', async () => {
    const enabled = dom.settingTeenVoiceMsg.checked;
    state.settings = saveSettings({ allowTeenVoiceMessage: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ allowTeenVoiceMessage: enabled });
  });

  dom.settingTeenVoiceMode?.addEventListener('change', async () => {
    const mode = dom.settingTeenVoiceMode.value === 'transcript' ? 'transcript' : 'audio';
    state.settings = saveSettings({ teenVoiceMode: mode });
    applySettingsToUI();
    await saveBoardPreference({ teenVoiceMode: mode });
  });

  let musicGenreStationsCache = [];

  const loadGenreStationsIntoUI = async (genreId, { autoSelectFirst = false } = {}) => {
    if (!dom.settingMusicStation) return;
    dom.settingMusicStation.innerHTML = '<option value="">Cargando estaciones...</option>';
    dom.settingMusicStation.disabled = true;
    if (dom.musicStreamActive) {
      dom.musicStreamActive.textContent = 'Buscando estaciones en vivo...';
    }
    try {
      const stations = await loadMusicStationsByGenre(genreId);
      musicGenreStationsCache = stations;
      dom.settingMusicStation.innerHTML = '';
      if (stations.length === 0) {
        dom.settingMusicStation.innerHTML = '<option value="">Sin estaciones disponibles ahora</option>';
        if (dom.musicStreamActive) {
          dom.musicStreamActive.textContent = 'No se encontraron estaciones en este estilo. Probá otro.';
        }
        return;
      }

      stations.forEach((st, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        const place = st.country ? ` (${st.country})` : '';
        opt.textContent = `${st.name}${place}`;
        dom.settingMusicStation.appendChild(opt);
      });
      dom.settingMusicStation.disabled = false;

      // Mantener seleccionada la estación guardada si coincide, o elegir la primera automáticamente
      const savedIdx = stations.findIndex((st) => st.url === state.settings.musicStreamUrl);
      const chosenIdx = !autoSelectFirst && savedIdx >= 0 ? savedIdx : 0;
      dom.settingMusicStation.value = String(chosenIdx);

      const chosen = stations[chosenIdx];
      if (chosen && (autoSelectFirst || savedIdx < 0 || !state.settings.musicStreamUrl)) {
        const patch = {
          musicStreamGenre: genreId,
          musicStreamName: chosen.name,
          musicStreamUrl: chosen.url
        };
        state.settings = saveSettings(patch);
        renderCardsGrid();
        await saveBoardPreference(patch);
      }
      if (dom.musicStreamActive && chosen) {
        dom.musicStreamActive.textContent = `Activa: ${state.settings.musicStreamName || chosen.name} ✓`;
      }
      if (dom.btnTestMusic) {
        dom.btnTestMusic.disabled = !state.settings.musicStreamUrl;
      }
    } catch {
      dom.settingMusicStation.innerHTML = '<option value="">Sin conexión para cargar estaciones</option>';
      if (dom.musicStreamActive) {
        dom.musicStreamActive.textContent = 'Necesitás conexión a internet para cargar estaciones.';
      }
    }
  };

  window.__loadMusicGenreStations = loadGenreStationsIntoUI;

  const playMusicPreviewTrack = (index) => {
    const catKey = dom.settingMusicCategory?.value || state.settings.musicCategory || 'calma';
    if (catKey === 'off') {
      stopMusicPreview();
      if (dom.musicPreviewStatus) {
        dom.musicPreviewStatus.textContent = 'La tarjeta de música está oculta.';
      }
      return;
    }

    if (!state.music.previewAudio) {
      const audio = new Audio();
      audio.addEventListener('ended', () => {
        if (state.music.previewPlaying && (state.settings.musicCategory || 'calma') !== 'stream') {
          playMusicPreviewTrack(state.music.previewTrackIndex + 1);
        }
      });
      audio.addEventListener('error', () => {
        if (!audio.getAttribute('src')) return;
        const isStream = (dom.settingMusicCategory?.value || state.settings.musicCategory) === 'stream';
        stopMusicPreview();
        if (dom.musicPreviewStatus) {
          dom.musicPreviewStatus.textContent = isStream
            ? 'Esta estación no respondió ahora. Elegí otra de la lista y probá de nuevo.'
            : 'Todavía no hay archivos MP3 cargados en esta categoría.';
        }
      });
      state.music.previewAudio = audio;
    }

    state.music.previewAudio.volume = state.settings.musicVolume ?? 0.65;

    if (catKey === 'stream') {
      const streamUrl = (state.settings.musicStreamUrl || '').trim();
      const streamName = state.settings.musicStreamName || 'Estación musical';
      if (!streamUrl) {
        if (dom.musicPreviewStatus) {
          dom.musicPreviewStatus.textContent = 'Esperá a que cargue una estación musical.';
        }
        return;
      }
      if (dom.musicPreviewStatus) {
        dom.musicPreviewStatus.textContent = `Conectando con ${streamName}...`;
      }
      state.music.previewAudio.src = streamUrl;
      state.music.previewAudio
        .play()
        .then(() => {
          state.music.previewPlaying = true;
          if (dom.btnTestMusic) {
            dom.btnTestMusic.textContent = '⏹ Detener';
            dom.btnTestMusic.classList.add('btn--danger');
            dom.btnTestMusic.classList.remove('btn--accent');
          }
          if (dom.musicPreviewStatus) {
            dom.musicPreviewStatus.textContent = `Sonando en vivo: ${streamName}`;
          }
        })
        .catch(() => {
          stopMusicPreview();
          if (dom.musicPreviewStatus) {
            dom.musicPreviewStatus.textContent =
              'Esta estación no respondió ahora. Elegí otra de la lista y probá de nuevo.';
          }
        });
      return;
    }

    const cat = MUSIC_CATEGORIES[catKey] || MUSIC_CATEGORIES.calma;
    const total = cat.tracks.length;
    const safeIdx = ((index % total) + total) % total;
    state.music.previewTrackIndex = safeIdx;
    const track = cat.tracks[safeIdx];

    state.music.previewAudio.src = track.src;
    state.music.previewAudio
      .play()
      .then(() => {
        state.music.previewPlaying = true;
        if (dom.btnTestMusic) {
          dom.btnTestMusic.textContent = '⏹ Detener';
          dom.btnTestMusic.classList.add('btn--danger');
          dom.btnTestMusic.classList.remove('btn--accent');
        }
        if (dom.musicPreviewStatus) {
          dom.musicPreviewStatus.textContent = `Reproduciendo: ${track.title} (${safeIdx + 1}/${total})`;
        }
      })
      .catch(() => {
        stopMusicPreview();
        if (dom.musicPreviewStatus) {
          dom.musicPreviewStatus.textContent = 'Todavía no hay archivos MP3 cargados en esta categoría.';
        }
      });
  };

  dom.btnTestMusic?.addEventListener('click', () => {
    if (state.music.previewPlaying) {
      stopMusicPreview();
    } else {
      playMusicPreviewTrack(0);
    }
  });

  dom.settingMusicCategory?.addEventListener('change', async () => {
    const cat = dom.settingMusicCategory.value;
    const wasPreviewPlaying = state.music.previewPlaying;
    stopMusicPreview();
    state.settings = saveSettings({ musicCategory: cat });
    state.music.trackIndex = 0;
    if (state.music.audio && state.music.isPlaying) {
      state.music.audio.pause();
      state.music.audio.removeAttribute('src');
      state.music.audio.load();
      state.music.isPlaying = false;
    }
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ musicCategory: cat });
    if (cat === 'stream') {
      const genreId = dom.settingMusicGenre?.value || state.settings.musicStreamGenre || 'chillout';
      await loadGenreStationsIntoUI(genreId, { autoSelectFirst: !state.settings.musicStreamUrl });
    }
    if (wasPreviewPlaying && cat !== 'off') {
      playMusicPreviewTrack(0);
    }
  });

  dom.settingMusicGenre?.addEventListener('change', async () => {
    const genreId = dom.settingMusicGenre.value || 'chillout';
    const wasPreviewPlaying = state.music.previewPlaying;
    stopMusicPreview();
    state.settings = saveSettings({ musicStreamGenre: genreId });
    await loadGenreStationsIntoUI(genreId, { autoSelectFirst: true });
    if (wasPreviewPlaying) {
      playMusicPreviewTrack(0);
    }
  });

  dom.settingMusicStation?.addEventListener('change', async () => {
    const idx = Number(dom.settingMusicStation.value);
    const chosen = musicGenreStationsCache[idx];
    if (!chosen) return;
    const wasPreviewPlaying = state.music.previewPlaying;
    stopMusicPreview();
    const patch = {
      musicStreamGenre: dom.settingMusicGenre?.value || state.settings.musicStreamGenre || 'chillout',
      musicStreamName: chosen.name,
      musicStreamUrl: chosen.url
    };
    state.settings = saveSettings(patch);
    if (dom.musicStreamActive) {
      dom.musicStreamActive.textContent = `Activa: ${chosen.name} ✓`;
    }
    renderCardsGrid();
    await saveBoardPreference(patch);
    if (wasPreviewPlaying) {
      playMusicPreviewTrack(0);
    }
  });

  dom.settingMusicVolume?.addEventListener('input', () => {
    const vol = parseFloat(dom.settingMusicVolume.value);
    if (dom.musicVolumeValue) dom.musicVolumeValue.textContent = `${Math.round(vol * 100)}%`;
    state.settings = saveSettings({ musicVolume: vol });
    if (state.music.audio) state.music.audio.volume = vol;
    if (state.music.previewAudio) state.music.previewAudio.volume = vol;
    if (state.radio.audio) state.radio.audio.volume = vol;
    if (state.radio.previewAudio) state.radio.previewAudio.volume = vol;
  });

  dom.settingMusicVolume?.addEventListener('change', async () => {
    const vol = parseFloat(dom.settingMusicVolume.value);
    await saveBoardPreference({ musicVolume: vol });
  });

  // --- Ajustes de Personas Mayores y Bienestar (Radio, Clima, Día y Hora) ---
  dom.settingEnableRadio?.addEventListener('change', async () => {
    const enabled = dom.settingEnableRadio.checked;
    state.settings = saveSettings({ enableRadioCard: enabled });
    if (!enabled && state.radio.audio) {
      state.radio.audio.pause();
      state.radio.isPlaying = false;
    }
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableRadioCard: enabled });
  });

  const renderRadioOptions = (list, statusMsg) => {
    state.radio.searchResults = list;
    if (!dom.radioResultsSelect || !dom.radioResultsRow) return;

    if (list.length === 0) {
      dom.radioResultsRow.hidden = true;
      if (dom.radioSearchStatus) {
        dom.radioSearchStatus.textContent =
          statusMsg || 'Sin coincidencias en esa banda. Probá otra palabra o cambiá a "Todas".';
      }
      return;
    }

    dom.radioResultsSelect.innerHTML = '';
    list.slice(0, 40).forEach((st, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      const bandTag = st.band === 'AM' || st.band === 'FM' ? `[${st.band}] ` : '';
      opt.textContent = `${bandTag}${st.name}`;
      dom.radioResultsSelect.appendChild(opt);
    });
    dom.radioResultsRow.hidden = false;
    if (dom.radioSearchStatus) {
      dom.radioSearchStatus.textContent =
        statusMsg || `${list.length} radios disponibles. Elegí una y tocá "Usar esta".`;
    }
  };

  const applyLocalRadioFilter = () => {
    const q = dom.radioSearchInput?.value.trim() || '';
    const filtered = filterStationsLocal(state.radio.directory, {
      query: q,
      band: state.radio.band
    });
    const bandLabel = state.radio.band === 'all' ? 'AM/FM' : state.radio.band;
    renderRadioOptions(
      filtered,
      filtered.length > 0
        ? `${filtered.length} radios (${bandLabel}). Elegí una y tocá "Usar esta".`
        : `Sin coincidencias en ${bandLabel} para "${q}".`
    );
    return filtered;
  };

  let radioDirLoading = false;
  const ensureRadioDirectory = async () => {
    if (state.radio.directory.length > 0 || radioDirLoading) return;
    radioDirLoading = true;
    if (dom.radioSearchStatus) dom.radioSearchStatus.textContent = 'Cargando directorio de radios argentinas...';
    try {
      state.radio.directory = await loadArgentineStations();
      applyLocalRadioFilter();
    } catch {
      if (dom.radioSearchStatus) dom.radioSearchStatus.textContent = 'No se pudo cargar el directorio. Probá tocar "Buscar".';
    }
    radioDirLoading = false;
  };
  window.__ensureRadioDirectory = ensureRadioDirectory;

  const runRadioSearch = async (isAuto = false) => {
    const q = dom.radioSearchInput?.value.trim() || '';
    if (!q) {
      await ensureRadioDirectory();
      applyLocalRadioFilter();
      return;
    }
    if (!isAuto && dom.radioSearchStatus) {
      dom.radioSearchStatus.textContent = 'Buscando más estaciones...';
    }
    if (!isAuto && dom.btnSearchRadio) dom.btnSearchRadio.disabled = true;
    try {
      const results = await searchRadioStations(q);
      // Fusionar en el directorio local para futuras búsquedas instantáneas
      const seen = new Set(state.radio.directory.map((s) => s.url));
      results.forEach((st) => {
        if (!seen.has(st.url)) {
          seen.add(st.url);
          state.radio.directory.push(st);
        }
      });
      const filtered = applyLocalRadioFilter();
      if (filtered.length === 0 && results.length > 0 && state.radio.band !== 'all') {
        renderRadioOptions(
          results,
          `Encontramos ${results.length} opciones (en otra banda). Elegí una y tocá "Usar esta".`
        );
      }
    } catch {
      if (!isAuto && dom.radioSearchStatus) {
        dom.radioSearchStatus.textContent = 'No se pudo consultar el directorio de radios. Revisá tu conexión.';
      }
    }
    if (!isAuto && dom.btnSearchRadio) dom.btnSearchRadio.disabled = false;
  };

  dom.radioBandBtns?.forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.radio.band = btn.dataset.radioBand || 'all';
      dom.radioBandBtns.forEach((b) =>
        b.classList.toggle('is-active', b.dataset.radioBand === state.radio.band)
      );
      if (state.radio.directory.length === 0) {
        await ensureRadioDirectory();
      } else {
        applyLocalRadioFilter();
      }
    });
  });

  dom.radioSearchInput?.addEventListener('focus', () => {
    ensureRadioDirectory();
  });

  dom.radioSearchInput?.addEventListener('input', () => {
    clearTimeout(state.radio.searchDebounce);
    if (state.radio.directory.length === 0) {
      ensureRadioDirectory();
      return;
    }
    const localMatches = applyLocalRadioFilter();
    const q = dom.radioSearchInput.value.trim();
    // Si hay pocas coincidencias locales y escribió al menos 3 letras, ampliar en segundo plano
    if (localMatches.length < 4 && q.length >= 3) {
      state.radio.searchDebounce = setTimeout(() => {
        runRadioSearch(true);
      }, 350);
    }
  });

  dom.btnSearchRadio?.addEventListener('click', () => runRadioSearch(false));
  dom.radioSearchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runRadioSearch(false);
    }
  });

  dom.btnSaveRadio?.addEventListener('click', async () => {
    const idx = parseInt(dom.radioResultsSelect?.value || '0', 10);
    const chosen = state.radio.searchResults[idx];
    if (!chosen) return;
    stopRadioPreview();
    state.settings = saveSettings({
      radioName: chosen.name,
      radioUrl: chosen.url,
      enableRadioCard: true
    });
    applySettingsToUI();
    renderCardsGrid();
    if (dom.radioSearchStatus) dom.radioSearchStatus.textContent = `Guardada: ${chosen.name}. Tocá "▶ Probar radio" para verificar que suene bien.`;
    await saveBoardPreference({
      radioName: chosen.name,
      radioUrl: chosen.url,
      enableRadioCard: true
    });
  });

  dom.btnTestRadio?.addEventListener('click', () => {
    if (state.radio.previewPlaying) {
      stopRadioPreview();
      return;
    }
    const url = state.settings.radioUrl;
    if (!url) return;
    stopMusicPreview();
    if (!state.radio.previewAudio) {
      const audio = new Audio();
      audio.addEventListener('error', () => {
        if (!audio.getAttribute('src')) return;
        stopRadioPreview();
        if (dom.radioSearchStatus) {
          dom.radioSearchStatus.textContent = 'Esta transmisión no respondió. Probá elegir otra estación de la lista.';
        }
      });
      state.radio.previewAudio = audio;
    }
    state.radio.previewAudio.volume = state.settings.musicVolume ?? 0.65;
    state.radio.previewAudio.src = url;
    if (dom.radioSearchStatus) dom.radioSearchStatus.textContent = `Conectando con ${state.settings.radioName || 'la radio'}...`;
    state.radio.previewAudio
      .play()
      .then(() => {
        state.radio.previewPlaying = true;
        if (dom.btnTestRadio) {
          dom.btnTestRadio.textContent = '⏹ Detener radio';
          dom.btnTestRadio.classList.add('btn--danger');
          dom.btnTestRadio.classList.remove('btn--ghost');
        }
        if (dom.radioSearchStatus) {
          dom.radioSearchStatus.textContent = `En vivo: ${state.settings.radioName || 'Radio'}`;
        }
      })
      .catch(() => {
        stopRadioPreview();
        if (dom.radioSearchStatus) {
          dom.radioSearchStatus.textContent = 'Esta transmisión no respondió. Probá elegir otra estación de la lista.';
        }
      });
  });

  dom.settingEnableWeather?.addEventListener('change', async () => {
    const enabled = dom.settingEnableWeather.checked;
    state.settings = saveSettings({ enableWeatherCard: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableWeatherCard: enabled });
  });

  dom.settingWeatherGeolocation?.addEventListener('change', async () => {
    const enabled = dom.settingWeatherGeolocation.checked;
    state.settings = saveSettings({ weatherUseGeolocation: enabled });
    applySettingsToUI();
    await saveBoardPreference({ weatherUseGeolocation: enabled });
  });

  const renderCityOptions = (list, statusMsg) => {
    state.weather.searchResults = list;
    if (!dom.weatherCityResults || !dom.weatherResultsRow) return;
    if (list.length === 0) {
      dom.weatherResultsRow.hidden = true;
      if (dom.weatherSearchStatus && statusMsg) dom.weatherSearchStatus.textContent = statusMsg;
      return;
    }
    dom.weatherCityResults.innerHTML = '';
    list.forEach((c, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = c.label;
      dom.weatherCityResults.appendChild(opt);
    });
    dom.weatherResultsRow.hidden = false;
    if (dom.weatherSearchStatus) {
      dom.weatherSearchStatus.textContent = statusMsg || 'Elegí la ciudad correcta y tocá "Guardar".';
    }
  };

  const runCitySearch = async (isAuto = false) => {
    const q = dom.weatherCityInput?.value.trim() || '';
    const localMatches = filterCitiesLocal(q);
    if (q.length < 2) {
      renderCityOptions(
        localMatches,
        localMatches.length > 0
          ? `${localMatches.length} ciudades sugeridas. Seguí escribiendo o tocá "Guardar".`
          : 'Seguí escribiendo para buscar en todo el país...'
      );
      return;
    }

    if (!isAuto && dom.weatherSearchStatus) dom.weatherSearchStatus.textContent = 'Buscando ciudad...';
    if (!isAuto && dom.btnSearchCity) dom.btnSearchCity.disabled = true;
    try {
      const remote = await searchCities(q);
      // Fusionar coincidencias locales + Open-Meteo sin duplicar
      const merged = [...localMatches];
      const seen = new Set(merged.map((c) => c.label.toLowerCase()));
      remote.forEach((c) => {
        if (!seen.has(c.label.toLowerCase())) {
          seen.add(c.label.toLowerCase());
          merged.push(c);
        }
      });
      renderCityOptions(
        merged,
        merged.length > 0
          ? `${merged.length} coincidencias. Elegí la ciudad y tocá "Guardar".`
          : 'No encontramos esa ciudad. Probá escribiéndola sin abreviaturas.'
      );
    } catch {
      if (localMatches.length > 0) {
        renderCityOptions(localMatches);
      } else if (!isAuto && dom.weatherSearchStatus) {
        dom.weatherSearchStatus.textContent = 'No se pudo buscar la ciudad. Revisá tu conexión.';
      }
    }
    if (!isAuto && dom.btnSearchCity) dom.btnSearchCity.disabled = false;
  };

  dom.weatherCityInput?.addEventListener('focus', () => {
    const q = dom.weatherCityInput.value.trim();
    const localMatches = filterCitiesLocal(q);
    if (localMatches.length > 0) renderCityOptions(localMatches);
  });

  dom.weatherCityInput?.addEventListener('input', () => {
    clearTimeout(state.weather.searchDebounce);
    const q = dom.weatherCityInput.value.trim();
    const localMatches = filterCitiesLocal(q);
    renderCityOptions(
      localMatches,
      localMatches.length > 0
        ? `${localMatches.length} coincidencias. Elegí una y tocá "Guardar".`
        : 'Buscando localidades...'
    );
    if (q.length >= 2) {
      state.weather.searchDebounce = setTimeout(() => {
        runCitySearch(true);
      }, 320);
    }
  });

  dom.btnSearchCity?.addEventListener('click', () => runCitySearch(false));
  dom.weatherCityInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCitySearch(false);
    }
  });

  dom.btnSaveCity?.addEventListener('click', async () => {
    const idx = parseInt(dom.weatherCityResults?.value || '0', 10);
    const chosen = state.weather.searchResults[idx];
    if (!chosen) return;
    state.settings = saveSettings({
      weatherCity: chosen.name,
      weatherLat: chosen.lat,
      weatherLon: chosen.lon,
      enableWeatherCard: true
    });
    if (dom.weatherResultsRow) dom.weatherResultsRow.hidden = true;
    if (dom.weatherSearchStatus) dom.weatherSearchStatus.textContent = `Ciudad guardada: ${chosen.label}`;
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({
      weatherCity: chosen.name,
      weatherLat: chosen.lat,
      weatherLon: chosen.lon,
      enableWeatherCard: true
    });
  });

  dom.btnTestWeather?.addEventListener('click', async () => {
    const target =
      typeof window.__resolveActiveWeatherTarget === 'function'
        ? await window.__resolveActiveWeatherTarget()
        : {
            city: state.settings.weatherCity || 'Buenos Aires',
            lat: typeof state.settings.weatherLat === 'number' ? state.settings.weatherLat : -34.6037,
            lon: typeof state.settings.weatherLon === 'number' ? state.settings.weatherLon : -58.3816,
            fromGeolocation: false
          };
    if (dom.weatherSearchStatus) {
      dom.weatherSearchStatus.textContent = `Consultando clima en ${target.city}${target.fromGeolocation ? ' (GPS)' : ''}...`;
    }
    try {
      const summary = await fetchWeatherSummary({
        city: target.city,
        lat: target.lat,
        lon: target.lon
      });
      if (dom.weatherSearchStatus) dom.weatherSearchStatus.textContent = `${summary.icon} ${summary.headline} (${summary.details})`;
      speak(summary.speechText, ttsOptions());
    } catch {
      if (dom.weatherSearchStatus) dom.weatherSearchStatus.textContent = 'No se pudo consultar el clima en este momento.';
    }
  });

  dom.settingEnableDateTime?.addEventListener('change', async () => {
    const enabled = dom.settingEnableDateTime.checked;
    state.settings = saveSettings({ enableDateTimeCard: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableDateTimeCard: enabled });
  });

  // Teléfono de Persona de Contacto (ej: Alicia)
  dom.settingEnableContactCall?.addEventListener('change', async () => {
    const enabled = dom.settingEnableContactCall.checked;
    state.settings = saveSettings({ enableContactCall: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableContactCall: enabled });
  });

  dom.btnSaveContactCall?.addEventListener('click', async () => {
    const name = (dom.contactCallName?.value || '').trim() || 'Contacto';
    const phone = (dom.contactCallPhone?.value || '').trim();
    const mode = dom.contactCallMode?.value || 'tel';
    if (!phone) {
      if (dom.contactCallStatus) {
        dom.contactCallStatus.textContent = 'Ingresá un número de teléfono antes de guardar.';
      }
      return;
    }
    state.settings = saveSettings({
      contactCallName: name,
      contactCallPhone: phone,
      contactCallMode: mode,
      enableContactCall: true
    });
    applySettingsToUI();
    renderCardsGrid();
    if (dom.contactCallStatus) {
      dom.contactCallStatus.textContent = `Guardado: ${mode === 'whatsapp' ? 'WhatsApp' : 'Llamada'} a ${name} (${phone}) ✓`;
    }
    await saveBoardPreference({
      contactCallName: name,
      contactCallPhone: phone,
      contactCallMode: mode,
      enableContactCall: true
    });
  });

  // Teléfono de Obra Social / Salud (ej: PAMI) con autocompletado de emergencias + libre edición
  dom.settingEnableHealthCall?.addEventListener('change', async () => {
    const enabled = dom.settingEnableHealthCall.checked;
    state.settings = saveSettings({ enableHealthCall: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableHealthCall: enabled });
  });

  const renderHealthSuggestions = (q) => {
    if (!dom.healthSuggestionsRow || !dom.healthSuggestionsSelect) return;
    const matches = filterHealthPlans(q);
    state.healthSuggestions = matches;
    if (matches.length === 0) {
      dom.healthSuggestionsRow.hidden = true;
      if (dom.healthCallStatus && q) {
        dom.healthCallStatus.textContent = 'Obra social personalizada: escribí el teléfono y tocá "Guardar".';
      }
      return;
    }
    dom.healthSuggestionsSelect.innerHTML = '';
    matches.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${p.label} · ${p.phone}`;
      dom.healthSuggestionsSelect.appendChild(opt);
    });
    dom.healthSuggestionsRow.hidden = false;
  };

  const applySelectedHealthPlan = () => {
    const idx = parseInt(dom.healthSuggestionsSelect?.value || '0', 10);
    const chosen = state.healthSuggestions[idx];
    if (!chosen) return;
    if (dom.healthCallName) dom.healthCallName.value = chosen.name;
    if (dom.healthCallPhone) dom.healthCallPhone.value = chosen.phone;
    if (dom.healthSuggestionsRow) dom.healthSuggestionsRow.hidden = true;
    if (dom.healthCallStatus) {
      dom.healthCallStatus.textContent = `Sugerido: ${chosen.name} (${chosen.phone}). Podés editar el número si querés y tocar "Guardar".`;
    }
  };

  dom.healthCallName?.addEventListener('focus', () => {
    renderHealthSuggestions(dom.healthCallName.value.trim());
  });

  dom.healthCallName?.addEventListener('input', () => {
    renderHealthSuggestions(dom.healthCallName.value.trim());
  });

  dom.healthSuggestionsSelect?.addEventListener('change', applySelectedHealthPlan);
  dom.btnApplyHealthSuggestion?.addEventListener('click', applySelectedHealthPlan);

  dom.btnSaveHealthCall?.addEventListener('click', async () => {
    const name = (dom.healthCallName?.value || '').trim() || 'Obra Social';
    const phone = (dom.healthCallPhone?.value || '').trim();
    if (!phone) {
      if (dom.healthCallStatus) {
        dom.healthCallStatus.textContent = 'Ingresá el número de la obra social antes de guardar.';
      }
      return;
    }
    if (dom.healthSuggestionsRow) dom.healthSuggestionsRow.hidden = true;
    state.settings = saveSettings({
      healthCallName: name,
      healthCallPhone: phone,
      enableHealthCall: true
    });
    applySettingsToUI();
    renderCardsGrid();
    if (dom.healthCallStatus) {
      dom.healthCallStatus.textContent = `Guardado: Llamar a ${name} (${phone}) ✓`;
    }
    await saveBoardPreference({
      healthCallName: name,
      healthCallPhone: phone,
      enableHealthCall: true
    });
  });

  // TV / Noticias en vivo (YouTube integrado sin salir de la app)
  dom.settingEnableNewsTv?.addEventListener('change', async () => {
    const enabled = dom.settingEnableNewsTv.checked;
    state.settings = saveSettings({ enableNewsTvCard: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableNewsTvCard: enabled });
  });

  dom.settingNewsTvChannel?.addEventListener('change', async () => {
    const chId = dom.settingNewsTvChannel.value || 'tn';
    state.settings = saveSettings({ newsTvChannelId: chId });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ newsTvChannelId: chId });
  });

  dom.btnTestNewsTv?.addEventListener('click', () => {
    const chId = dom.settingNewsTvChannel?.value || state.settings.newsTvChannelId || 'tn';
    if (typeof window.__openNewsTvModal === 'function') {
      window.__openNewsTvModal(chId);
    }
  });

  // Sub-pestañas de Ajustes Generales
  dom.settingsSubtabs?.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.settingsTab;
      if (!tabId) return;
      dom.settingsSubtabs.forEach((b) => {
        const active = b.dataset.settingsTab === tabId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      Object.entries(dom.settingsSubpanels || {}).forEach(([key, panel]) => {
        if (panel) panel.hidden = key !== tabId;
      });
      updateSettingsAccordionBadges();
    });
  });

  // Restaurar recomendados del perfil activo (con confirmación previa)
  dom.btnRestoreProfileDefaults?.addEventListener('click', async () => {
    const activeProfile = state.settings.userProfile === 'senior' ? 'senior' : 'teen';
    const profileLabel = activeProfile === 'senior' ? 'Persona Mayor' : 'Adolescente / TEA';
    const ok = await askConfirm({
      title: '¿Restaurar ajustes recomendados para este perfil?',
      message: `Se volverán a aplicar los valores recomendados para "${profileLabel}" sin borrar tus tarjetas personalizadas.`,
      confirmText: 'Restaurar',
      danger: false
    });
    if (!ok) return;
    if (typeof window.__applyUserProfilePreset === 'function') {
      await window.__applyUserProfilePreset(activeProfile);
    }
  });

  // Sincronización inmediata de .module-card (.is-enabled) y badges de acordeones
  dom.famViews?.settings?.addEventListener('change', (e) => {
    const target = e.target;
    if (target instanceof HTMLInputElement && target.type === 'checkbox') {
      const card = target.closest('.module-card');
      if (card && card.querySelector('.stitch-feature-card__top input[type="checkbox"]') === target) {
        card.classList.toggle('is-enabled', target.checked);
        card.dataset.enabled = target.checked ? 'true' : 'false';
      }
    }
    updateSettingsAccordionBadges();
  });

  // Escuchar Noticias (Resumen hablado de titulares de Argentina)
  dom.settingEnableNewsAudio?.addEventListener('change', async () => {
    const enabled = dom.settingEnableNewsAudio.checked;
    state.settings = saveSettings({ enableNewsAudioCard: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableNewsAudioCard: enabled });
  });

  dom.settingNewsAudioCount?.addEventListener('change', async () => {
    const count = Math.max(3, Math.min(8, Number(dom.settingNewsAudioCount.value) || 5));
    state.settings = saveSettings({ newsAudioCount: count });
    applySettingsToUI();
    await saveBoardPreference({ newsAudioCount: count });
  });

  dom.btnTestNewsAudio?.addEventListener('click', () => {
    const count = Number(dom.settingNewsAudioCount?.value) || Number(state.settings.newsAudioCount) || 5;
    if (typeof window.__openNewsAudioModal === 'function') {
      window.__openNewsAudioModal('argentina', count);
    }
  });

  // Asistente de Voz (Híbrido: comandos locales + IA opcional + agenda autorizada)
  dom.settingEnableVoiceAssistant?.addEventListener('change', async () => {
    const enabled = dom.settingEnableVoiceAssistant.checked;
    state.settings = saveSettings({ enableVoiceAssistant: enabled });
    applySettingsToUI();
    renderCardsGrid();
    await saveBoardPreference({ enableVoiceAssistant: enabled });
  });

  dom.settingVoiceAssistantMode?.addEventListener('change', async () => {
    const mode = dom.settingVoiceAssistantMode.value === 'ai' ? 'ai' : 'local';
    state.settings = saveSettings({ voiceAssistantMode: mode });
    applySettingsToUI();
    await saveBoardPreference({ voiceAssistantMode: mode });
  });

  dom.settingVoiceAssistantLimit?.addEventListener('change', async () => {
    const limit = Math.max(1, Math.min(100, Number(dom.settingVoiceAssistantLimit.value) || 10));
    state.settings = saveSettings({ voiceAssistantDailyLimit: limit });
    applySettingsToUI();
    await saveBoardPreference({ voiceAssistantDailyLimit: limit });
  });

  dom.settingVoiceWakeWord?.addEventListener('change', async () => {
    const enabled = dom.settingVoiceWakeWord.checked;
    state.settings = saveSettings({ voiceWakeWordEnabled: enabled });
    applySettingsToUI();
    window.__syncWakeWordListener?.();
    await saveBoardPreference({ voiceWakeWordEnabled: enabled });
  });

  dom.settingVoiceWakeName?.addEventListener('change', async () => {
    const name = (dom.settingVoiceWakeName.value || '').trim().slice(0, 20) || 'René';
    dom.settingVoiceWakeName.value = name;
    state.settings = saveSettings({ voiceWakeWordName: name });
    applySettingsToUI();
    window.__syncWakeWordListener?.();
    await saveBoardPreference({ voiceWakeWordName: name });
  });

  dom.btnAddVaContact?.addEventListener('click', async () => {
    const name = (dom.vaContactName?.value || '').trim();
    const phone = (dom.vaContactPhone?.value || '').replace(/[^\d+*#]/g, '');
    const aliases = (dom.vaContactAliases?.value || '').trim();
    const mode = dom.vaContactMode?.value === 'whatsapp' ? 'whatsapp' : 'tel';

    if (!name || phone.length < 3) {
      if (dom.voiceAssistantStatus) {
        dom.voiceAssistantStatus.textContent = 'Ingresá un nombre y un teléfono válido para agregar el contacto.';
      }
      return;
    }

    const current = Array.isArray(state.settings.voiceContacts) ? [...state.settings.voiceContacts] : [];
    current.push({
      id: `vc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      phone,
      aliases,
      mode
    });

    state.settings = saveSettings({ voiceContacts: current });
    if (dom.vaContactName) dom.vaContactName.value = '';
    if (dom.vaContactPhone) dom.vaContactPhone.value = '';
    if (dom.vaContactAliases) dom.vaContactAliases.value = '';
    applySettingsToUI();
    await saveBoardPreference({ voiceContacts: current });
  });

  dom.btnTestVoiceAssistant?.addEventListener('click', () => {
    if (typeof window.__openVoiceAssistantModal === 'function') {
      window.__openVoiceAssistantModal();
    }
  });

  // Protección del Comunicador: PIN de salida (4 dígitos) + Anti-rebote táctil
  dom.btnSaveExitPin?.addEventListener('click', async () => {
    const pin = (dom.settingExitPin?.value || '').replace(/\D/g, '');
    if (pin.length !== 4) {
      if (dom.exitPinStatus) {
        dom.exitPinStatus.textContent = 'Ingresá exactamente 4 números para activar el PIN.';
      }
      return;
    }
    state.settings = saveSettings({ exitPin: pin });
    if (dom.settingExitPin) dom.settingExitPin.value = '';
    applySettingsToUI();
    if (dom.exitPinStatus) {
      dom.exitPinStatus.textContent = 'PIN de 4 dígitos activado ✓ (se pedirá al mantener ⇄ 2 seg).';
    }
    await saveBoardPreference({ exitPin: pin });
  });

  dom.btnClearExitPin?.addEventListener('click', async () => {
    state.settings = saveSettings({ exitPin: '' });
    if (dom.settingExitPin) dom.settingExitPin.value = '';
    applySettingsToUI();
    if (dom.exitPinStatus) {
      dom.exitPinStatus.textContent = 'PIN desactivado (salida libre manteniendo ⇄ 2 seg).';
    }
    await saveBoardPreference({ exitPin: '' });
  });

  dom.settingTapCooldown?.addEventListener('change', async () => {
    const ms = Number(dom.settingTapCooldown.value) || 0;
    state.settings = saveSettings({ tapCooldownMs: ms });
    applySettingsToUI();
    await saveBoardPreference({ tapCooldownMs: ms });
  });

  dom.settingEnableGazeAnswer?.addEventListener('change', async () => {
    const enabled = dom.settingEnableGazeAnswer.checked;
    state.settings = saveSettings({ enableGazeAnswer: enabled });
    applySettingsToUI();
    await saveBoardPreference({ enableGazeAnswer: enabled });
  });

  dom.settingGazeDwell?.addEventListener('change', async () => {
    const ms = Math.max(600, Math.min(3000, Number(dom.settingGazeDwell.value) || 1200));
    state.settings = saveSettings({ gazeDwellMs: ms });
    applySettingsToUI();
    await saveBoardPreference({ gazeDwellMs: ms });
  });

  dom.btnTestGaze?.addEventListener('click', () => {
    openPushQuestionModal(
      {
        id: '__gaze_demo__',
        kind: 'yesno',
        questionText: 'Prueba de Modo Mirada: ¿Querés tomar agua?',
        icon: '💧',
        imageData: './assets/cards/agua.svg'
      },
      { demo: true }
    );
  });

  dom.settingEnableAutoScan?.addEventListener('change', async () => {
    const enabled = dom.settingEnableAutoScan.checked;
    scanState.paused = false;
    scanState.waitingGestureResume = false;
    scanState.lastSelectedLabel = '';
    scanState.index = 0;
    state.settings = saveSettings({ enableAutoScan: enabled });
    applySettingsToUI();
    await saveBoardPreference({ enableAutoScan: enabled });
  });

  dom.settingHandsFreeMode?.addEventListener('change', async () => {
    const mode = dom.settingHandsFreeMode.value === 'scan' ? 'scan' : 'pointer';
    scanState.paused = false;
    scanState.waitingGestureResume = false;
    scanState.lastSelectedLabel = '';
    state.settings = saveSettings({ handsFreeMode: mode });
    applySettingsToUI();
    await saveBoardPreference({ handsFreeMode: mode });
  });

  dom.settingPointerDwell?.addEventListener('change', async () => {
    const ms = Math.max(500, Math.min(2500, Number(dom.settingPointerDwell.value) || 1000));
    state.settings = saveSettings({ pointerDwellMs: ms });
    applySettingsToUI();
    await saveBoardPreference({ pointerDwellMs: ms });
  });

  dom.settingScanGesture?.addEventListener('change', async () => {
    const gesture = dom.settingScanGesture.value || 'mouth';
    state.settings = saveSettings({ scanGesture: gesture });
    applySettingsToUI();
    await saveBoardPreference({ scanGesture: gesture });
  });

  dom.settingScanHold?.addEventListener('change', async () => {
    const holdMs = Math.max(250, Math.min(1500, Number(dom.settingScanHold.value) || 500));
    state.settings = saveSettings({ scanHoldMs: holdMs });
    applySettingsToUI();
    await saveBoardPreference({ scanHoldMs: holdMs });
  });

  dom.settingScanInterval?.addEventListener('change', async () => {
    const ms = Math.max(1000, Math.min(8000, Number(dom.settingScanInterval.value) || 3000));
    state.settings = saveSettings({ scanIntervalMs: ms });
    applySettingsToUI();
    await saveBoardPreference({ scanIntervalMs: ms });
  });

  dom.settingScanAfterSelect?.addEventListener('change', async () => {
    const mode = dom.settingScanAfterSelect.value || 'pause';
    scanState.waitingGestureResume = false;
    state.settings = saveSettings({ scanAfterSelect: mode });
    applySettingsToUI();
    await saveBoardPreference({ scanAfterSelect: mode });
  });

  dom.btnTestAutoScan?.addEventListener('click', () => {
    scanState.paused = false;
    scanState.waitingGestureResume = false;
    scanState.lastSelectedLabel = '';
    scanState.index = 0;
    state.commTab = 'voice';
    dom.commNavBtns?.forEach((b) => {
      const active = b.dataset.commTab === 'voice';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (dom.commViews) {
      Object.entries(dom.commViews).forEach(([key, el]) => {
        if (!el) return;
        const active = key === 'voice';
        el.classList.toggle('is-active', active);
        el.hidden = !active;
      });
    }
    if (dom.commVoiceToolbar) {
      dom.commVoiceToolbar.hidden = false;
    }
    state.settings = saveSettings({ enableAutoScan: true, role: 'communicator', lastRole: 'communicator' });
    applySettingsToUI();
    applyRoleScreen('communicator');
    saveBoardPreference({ enableAutoScan: true });
  });

  // Tablero Primero -> Después + Temporizador visual
  dom.ftPresetBtns?.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (dom.ftInputFirst) dom.ftInputFirst.value = btn.dataset.ftFirst || '';
      if (dom.ftInputThen) dom.ftInputThen.value = btn.dataset.ftThen || '';
    });
  });

  dom.btnStartFirstThen?.addEventListener('click', async () => {
    const first = (dom.ftInputFirst?.value || '').trim();
    const thenTxt = (dom.ftInputThen?.value || '').trim();
    const mins = Number(dom.ftInputMinutes?.value) || 0;
    if (!first || !thenTxt) {
      if (dom.ftFamilyStatus) {
        dom.ftFamilyStatus.textContent = 'Completá "Primero" y "Después" (o elegí uno de los atajos arriba).';
      }
      return;
    }
    const patch = {
      firstThenActive: true,
      firstThenFirst: first,
      firstThenThen: thenTxt,
      firstThenMinutes: mins,
      firstThenStartedAt: Date.now()
    };
    state.settings = saveSettings(patch);
    applySettingsToUI();
    await saveBoardPreference(patch);
  });

  dom.btnStopFirstThen?.addEventListener('click', async () => {
    const patch = { firstThenActive: false, firstThenStartedAt: 0 };
    state.settings = saveSettings(patch);
    applySettingsToUI();
    await saveBoardPreference(patch);
  });

  dom.btnFtSpeak?.addEventListener('click', () => {
    const f = (state.settings.firstThenFirst || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
    const t = (state.settings.firstThenThen || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
    if (!f && !t) return;
    speak(`Primero ${f}. Después ${t}.`, ttsOptions());
  });

  dom.btnFtDone?.addEventListener('click', async () => {
    const t = (state.settings.firstThenThen || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
    const patch = { firstThenActive: false, firstThenStartedAt: 0 };
    state.settings = saveSettings(patch);
    applySettingsToUI();
    await saveBoardPreference(patch);
    if (t) {
      speak(`¡Muy bien! Ahora toca ${t}.`, ttsOptions());
      dispatchTeenRequest(`¡Listo! Ahora: ${t}`, 'primero_despues');
    } else {
      speak('¡Muy bien! Listo.', ttsOptions());
    }
  });

  dom.btnJoinCode.addEventListener('click', () => {
    const code = dom.joinCodeInput.value.replace(/\D/g, '');
    if (code.length === 6) {
      state.settings = saveSettings({ pairingCode: code });
      dom.joinCodeInput.value = '';
      startBoardSubscription();
      registerPushToken(state.settings.role || 'family');
      applySettingsToUI();
    }
  });
}

function stopMusicPreview() {
  if (state.music.previewAudio) {
    state.music.previewAudio.pause();
    state.music.previewAudio.removeAttribute('src');
    state.music.previewAudio.load();
  }
  state.music.previewPlaying = false;
  if (dom.btnTestMusic) {
    dom.btnTestMusic.textContent = '▶ Probar';
    dom.btnTestMusic.classList.remove('btn--danger');
    dom.btnTestMusic.classList.add('btn--accent');
  }
  if (dom.musicPreviewStatus) {
    dom.musicPreviewStatus.textContent = '';
  }
}

function stopRadioPreview() {
  if (state.radio.previewAudio) {
    state.radio.previewAudio.pause();
    state.radio.previewAudio.removeAttribute('src');
    state.radio.previewAudio.load();
  }
  state.radio.previewPlaying = false;
  if (dom.btnTestRadio) {
    dom.btnTestRadio.textContent = '▶ Probar radio';
    dom.btnTestRadio.classList.remove('btn--danger');
    dom.btnTestRadio.classList.add('btn--ghost');
  }
}

function clearFormPhoto() {
  state.form.imageData = null;
  dom.cardPhoto.value = '';
  dom.photoPreview.src = '';
  dom.photoPreviewWrap.hidden = true;
  dom.arasaacResults?.querySelectorAll('.arasaac-item.is-selected').forEach((el) => {
    el.classList.remove('is-selected');
  });
  dom.btnClearPhoto.hidden = true;
}

function clearFormAudio() {
  state.form.audioData = null;
  dom.btnPlayRecorded.hidden = true;
  dom.btnClearRecorded.hidden = true;
  dom.btnRecordVoice.textContent = '🎙️ Grabar nota';
  dom.recordStatus.textContent = '';
}

function openCardEditor() {
  if (!dom.cardEditorModal) return;
  dom.cardEditorModal.hidden = false;
  dom.cardText?.focus();
}

function closeCardEditor() {
  if (dom.cardEditorModal) dom.cardEditorModal.hidden = true;
}

function resetCardForm() {
  state.form.editingId = null;
  state.form.selectedIcon = '💬';
  dom.formTitle.textContent = 'Nueva Tarjeta';
  dom.cardId.value = '';
  dom.cardText.value = '';
  dom.cardCategory.value = 'limites';
  dom.btnCancelEdit.hidden = true;
  clearFormPhoto();
  clearFormAudio();
  renderIconPicker();
  closeCardEditor();
}

function startEditingCard(card) {
  state.form.editingId = card.id;
  state.form.selectedIcon = card.icon || '💬';
  state.form.imageData = card.imageData || null;
  state.form.audioData = card.audioData || null;

  dom.formTitle.textContent = 'Editar Tarjeta';
  dom.cardText.value = card.text;
  dom.cardCategory.value = card.category;
  dom.btnCancelEdit.hidden = false;

  if (card.imageData) {
    dom.photoPreview.src = card.imageData;
    dom.photoPreviewWrap.hidden = false;
    dom.btnClearPhoto.hidden = false;
  } else {
    clearFormPhoto();
  }

  if (card.audioData) {
    dom.btnPlayRecorded.hidden = false;
    dom.btnClearRecorded.hidden = false;
    dom.recordStatus.textContent = 'Esta tarjeta tiene una nota de voz guardada.';
  } else {
    clearFormAudio();
  }

  renderIconPicker();
  openCardEditor();
}

function updateIconPreview(iconChar) {
  const found = CURATED_ICONS.find((item) => item.icon === iconChar) || CURATED_ICONS[0];
  if (dom.iconPreviewGlyph) dom.iconPreviewGlyph.textContent = found.icon;
  if (dom.iconPreviewTitle) dom.iconPreviewTitle.textContent = found.label;
  if (dom.iconPreviewDesc) dom.iconPreviewDesc.textContent = found.use;
}

function renderIconPicker() {
  dom.iconPicker.innerHTML = '';
  CURATED_ICONS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `icon-option ${state.form.selectedIcon === item.icon ? 'is-selected' : ''}`;
    btn.textContent = item.icon;
    btn.title = `${item.label}: ${item.use}`;
    btn.dataset.tooltip = `${item.label} — ${item.use}`;
    btn.setAttribute('aria-label', `${item.label}: ${item.use}`);
    btn.addEventListener('click', () => {
      state.form.selectedIcon = item.icon;
      renderIconPicker();
    });
    dom.iconPicker.appendChild(btn);
  });
  updateIconPreview(state.form.selectedIcon);
}

async function setCardHidden(cardId, isHidden) {
  await setCardsHiddenBatch([cardId], isHidden);
}

async function setCardsHiddenBatch(cardIds, isHidden) {
  const idSet = new Set(cardIds);
  const toUpdate = state.cards.filter((c) => idSet.has(c.id) && Boolean(c.hidden) !== Boolean(isHidden));
  if (toUpdate.length === 0) return;
  toUpdate.forEach((c) => {
    c.hidden = Boolean(isHidden);
    state.selectedVisibleIds.delete(c.id);
    state.selectedHiddenIds.delete(c.id);
  });
  renderManageCardsList();
  renderCardsGrid();
  await Promise.all(toUpdate.map((c) => saveCard({ ...c, hidden: Boolean(isHidden) })));
}

async function moveCategoryOrder(catId, delta) {
  const ordered = getOrderedCategories().map((c) => c.id);
  const idx = ordered.indexOf(catId);
  const targetIdx = idx + delta;
  if (idx === -1 || targetIdx < 0 || targetIdx >= ordered.length) return;
  const [moved] = ordered.splice(idx, 1);
  ordered.splice(targetIdx, 0, moved);
  state.settings = saveSettings({ categoryOrder: ordered });
  renderCategories();
  renderCardsGrid();
  renderManageCardsList();
  await saveBoardPreference({ categoryOrder: ordered });
}

async function persistVisibleOrder(orderedVisible) {
  const changed = [];
  orderedVisible.forEach((card, i) => {
    const nextOrder = (i + 1) * 100;
    if (card.order !== nextOrder) {
      card.order = nextOrder;
      changed.push(card);
    }
  });
  state.cards.sort((a, b) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
  renderManageCardsList();
  renderCardsGrid();
  if (changed.length > 0) {
    await Promise.all(changed.map((c) => saveCard({ ...c })));
  }
}

async function moveCardOrderInCategory(cardId, delta) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.hidden) return;
  const catCards = state.cards
    .filter((c) => !c.hidden && c.category === card.category)
    .sort((a, b) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
  const idx = catCards.findIndex((c) => c.id === cardId);
  const targetIdx = idx + delta;
  if (idx === -1 || targetIdx < 0 || targetIdx >= catCards.length) return;
  const [moved] = catCards.splice(idx, 1);
  catCards.splice(targetIdx, 0, moved);
  await persistVisibleOrder(catCards);
}

async function reorderCardBefore(draggedId, targetId) {
  if (!draggedId || !targetId || draggedId === targetId) return;
  const draggedCard = state.cards.find((c) => c.id === draggedId);
  const targetCard = state.cards.find((c) => c.id === targetId);
  if (!draggedCard || !targetCard) return;

  // Si venían seleccionadas varias tarjetas desde Ocultas, mover todas a Visibles en sus categorías
  if (draggedCard.hidden && state.selectedHiddenIds.has(draggedId) && state.selectedHiddenIds.size > 1) {
    await setCardsHiddenBatch([...state.selectedHiddenIds], false);
    return;
  }

  // Si la tarjeta arrastrada es de otra categoría, simplemente pasarla a Visibles (se ubica en su categoría)
  if (draggedCard.category !== targetCard.category) {
    await setCardHidden(draggedId, false);
    return;
  }

  draggedCard.hidden = false;
  state.selectedHiddenIds.delete(draggedId);

  const catCards = state.cards
    .filter((c) => !c.hidden && c.category === targetCard.category && c.id !== draggedId)
    .sort((a, b) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
  const targetIdx = catCards.findIndex((c) => c.id === targetId);
  if (targetIdx === -1) {
    catCards.push(draggedCard);
  } else {
    catCards.splice(targetIdx, 0, draggedCard);
  }
  await persistVisibleOrder(catCards);
}

function askConfirm({ title = '¿Estás seguro/a?', message = '', confirmText = 'Confirmar', danger = true } = {}) {
  if (!dom.appConfirmModal) {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    if (dom.appConfirmTitle) dom.appConfirmTitle.textContent = title;
    if (dom.appConfirmMessage) dom.appConfirmMessage.textContent = message;
    if (dom.btnAppConfirmOk) {
      dom.btnAppConfirmOk.textContent = confirmText;
      dom.btnAppConfirmOk.classList.toggle('btn--danger', Boolean(danger));
      dom.btnAppConfirmOk.classList.toggle('btn--emerald', !danger);
    }
    dom.appConfirmModal.hidden = false;

    const cleanup = (result) => {
      dom.appConfirmModal.hidden = true;
      dom.btnAppConfirmOk?.removeEventListener('click', onOk);
      dom.btnAppConfirmCancel?.removeEventListener('click', onCancel);
      dom.appConfirmModal?.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onBackdrop = (e) => {
      if (e.target === dom.appConfirmModal) cleanup(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') cleanup(false);
    };

    dom.btnAppConfirmOk?.addEventListener('click', onOk);
    dom.btnAppConfirmCancel?.addEventListener('click', onCancel);
    dom.appConfirmModal?.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

let draggedCatId = null;

async function reorderCategoriesByDrag(fromCatId, toCatId) {
  if (!fromCatId || !toCatId || fromCatId === toCatId) return;
  const ordered = getOrderedCategories().map((c) => c.id);
  const fromIdx = ordered.indexOf(fromCatId);
  const toIdx = ordered.indexOf(toCatId);
  if (fromIdx === -1 || toIdx === -1) return;
  const [moved] = ordered.splice(fromIdx, 1);
  ordered.splice(toIdx, 0, moved);
  state.settings = saveSettings({ categoryOrder: ordered });
  renderCategories();
  renderCardsGrid();
  renderManageCardsList();
  await saveBoardPreference({ categoryOrder: ordered });
}

function renderManageCardsList() {
  renderCategoryOrderBar();
  renderFamilyBoard();
}

function renderCategoryOrderBar() {
  const orderedCats = getOrderedCategories();

  // Renderizar badges horizontales arrastrables (mouse + táctil) para ordenar las categorías en el Comunicador
  if (dom.manageCatOrderBar) {
    dom.manageCatOrderBar.innerHTML = '';
    let touchDragFromId = null;
    let touchOverCatId = null;

    orderedCats.forEach((cat, idx) => {
      const badge = document.createElement('div');
      badge.className = 'cat-drag-badge';
      badge.draggable = true;
      badge.dataset.catId = cat.id;
      badge.title = 'Arrastrá horizontalmente para ordenar las categorías en el Comunicador';

      const grip = document.createElement('span');
      grip.className = 'cat-drag-badge__grip';
      grip.textContent = '⋮⋮';
      grip.setAttribute('aria-hidden', 'true');

      const num = document.createElement('span');
      num.className = 'cat-drag-badge__num';
      num.textContent = `${idx + 1}.`;

      const lbl = document.createElement('span');
      lbl.textContent = cat.label;

      badge.append(grip, num, lbl);

      // Arrastre horizontal con mouse (PC)
      badge.addEventListener('dragstart', (e) => {
        draggedCatId = cat.id;
        badge.classList.add('is-dragging');
        e.dataTransfer.setData('text/plain', cat.id);
        e.dataTransfer.effectAllowed = 'move';
      });
      badge.addEventListener('dragend', () => {
        draggedCatId = null;
        badge.classList.remove('is-dragging');
        dom.manageCatOrderBar.querySelectorAll('.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
      });
      badge.addEventListener('dragover', (e) => {
        if (!draggedCatId || draggedCatId === cat.id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        badge.classList.add('is-drag-over');
      });
      badge.addEventListener('dragleave', () => {
        badge.classList.remove('is-drag-over');
      });
      badge.addEventListener('drop', async (e) => {
        const fromId = draggedCatId || e.dataTransfer.getData('text/plain');
        if (!fromId || fromId === cat.id) return;
        e.preventDefault();
        badge.classList.remove('is-drag-over');
        draggedCatId = null;
        await reorderCategoriesByDrag(fromId, cat.id);
      });

      // Arrastre horizontal táctil (celular / tablet)
      badge.addEventListener('touchstart', () => {
        touchDragFromId = cat.id;
        touchOverCatId = null;
        badge.classList.add('is-dragging');
      }, { passive: true });

      badge.addEventListener('touchmove', (e) => {
        if (!touchDragFromId || !e.touches?.[0]) return;
        e.preventDefault();
        const t = e.touches[0];
        const targetEl = document.elementFromPoint(t.clientX, t.clientY)?.closest('.cat-drag-badge');
        const targetId = targetEl?.dataset?.catId || null;
        touchOverCatId = targetId && targetId !== touchDragFromId ? targetId : null;
        dom.manageCatOrderBar.querySelectorAll('.cat-drag-badge').forEach((el) => {
          el.classList.toggle('is-drag-over', el.dataset.catId === touchOverCatId);
        });
      }, { passive: false });

      const finishTouchDrag = async () => {
        if (!touchDragFromId) return;
        const fromId = touchDragFromId;
        const toId = touchOverCatId;
        touchDragFromId = null;
        touchOverCatId = null;
        dom.manageCatOrderBar.querySelectorAll('.cat-drag-badge').forEach((el) => {
          el.classList.remove('is-dragging', 'is-drag-over');
        });
        if (fromId && toId && fromId !== toId) {
          await reorderCategoriesByDrag(fromId, toId);
        }
      };

      badge.addEventListener('touchend', finishTouchDrag);
      badge.addEventListener('touchcancel', finishTouchDrag);

      dom.manageCatOrderBar.appendChild(badge);
    });
  }
}

let activePreviewQuickQuestion = null;

function openQuickQuestionPreviewModal(qq) {
  if (!dom.famQqPreviewModal || !qq) return;
  activePreviewQuickQuestion = qq;
  const isChoiceQQ = Boolean(qq.optionA?.text && qq.optionB?.text);
  const qText = qq.title || qq.optionA?.text || 'Pregunta';
  const qIcon = qq.icon || '❓';

  if (dom.qqPreviewVisual) {
    dom.qqPreviewVisual.innerHTML = '';
    if (!isChoiceQQ && qq.imageData) {
      const img = document.createElement('img');
      img.src = qq.imageData;
      img.alt = qText;
      dom.qqPreviewVisual.appendChild(img);
    } else {
      dom.qqPreviewVisual.textContent = qIcon;
    }
  }
  if (dom.qqPreviewTitle) dom.qqPreviewTitle.textContent = qText;

  if (isChoiceQQ) {
    dom.qqPreviewCardA?.classList.remove('push-answer-btn--yes');
    dom.qqPreviewCardB?.classList.remove('push-answer-btn--no');
    if (dom.qqPreviewAVisual) renderAskVisual(dom.qqPreviewAVisual, qq.optionA);
    if (dom.qqPreviewBVisual) renderAskVisual(dom.qqPreviewBVisual, qq.optionB);
    if (dom.qqPreviewAText) dom.qqPreviewAText.textContent = qq.optionA.text;
    if (dom.qqPreviewBText) dom.qqPreviewBText.textContent = qq.optionB.text;
  } else {
    dom.qqPreviewCardA?.classList.add('push-answer-btn--yes');
    dom.qqPreviewCardB?.classList.add('push-answer-btn--no');
    if (dom.qqPreviewAVisual) dom.qqPreviewAVisual.textContent = '✓';
    if (dom.qqPreviewBVisual) dom.qqPreviewBVisual.textContent = '✕';
    if (dom.qqPreviewAText) dom.qqPreviewAText.textContent = 'SÍ';
    if (dom.qqPreviewBText) dom.qqPreviewBText.textContent = 'NO';
  }

  dom.famQqPreviewModal.hidden = false;
}

function closeQuickQuestionPreviewModal() {
  stopAllAudio();
  activePreviewQuickQuestion = null;
  if (dom.famQqPreviewModal) dom.famQqPreviewModal.hidden = true;
}

function bindQuickQuestionPreviewModal() {
  if (!dom.famQqPreviewModal || dom.famQqPreviewModal.dataset.bound) return;
  dom.famQqPreviewModal.dataset.bound = '1';

  dom.btnQqPreviewClose?.addEventListener('click', closeQuickQuestionPreviewModal);
  dom.famQqPreviewModal.addEventListener('click', (e) => {
    if (e.target === dom.famQqPreviewModal) closeQuickQuestionPreviewModal();
  });
  dom.btnQqPreviewSpeak?.addEventListener('click', () => {
    if (!activePreviewQuickQuestion) return;
    speak(buildQuestionSpeechText(activePreviewQuickQuestion), ttsOptions());
  });
  dom.btnQqPreviewSend?.addEventListener('click', async () => {
    const qq = activePreviewQuickQuestion;
    if (!qq) return;
    const isChoiceQQ = Boolean(qq.optionA?.text && qq.optionB?.text);
    const qText = qq.title || qq.optionA?.text || 'Pregunta';
    const qIcon = qq.icon || '❓';
    if (isChoiceQQ) {
      await sendParentQuestion({
        kind: 'choice',
        questionText: qText,
        icon: qIcon,
        optionA: qq.optionA,
        optionB: qq.optionB
      });
    } else {
      await sendParentQuestion({
        kind: 'yesno',
        questionText: qText,
        icon: qIcon,
        imageData: qq.imageData || null
      });
    }
    state.liveEvents = await getLiveEvents();
    renderLiveEvents();
    closeQuickQuestionPreviewModal();
  });
}

function renderManageQuestionsList() {
  bindQuickQuestionPreviewModal();
  dom.manageQuestionsList.innerHTML = '';

  const isChoiceOf = (q) => Boolean(q.optionA?.text && q.optionB?.text);
  const counts = {
    all: state.quickQuestions.length,
    yesno: state.quickQuestions.filter((q) => !isChoiceOf(q)).length,
    choice: state.quickQuestions.filter((q) => isChoiceOf(q)).length
  };

  ['all', 'yesno', 'choice'].forEach((key) => {
    const el = document.getElementById(`qq-count-${key}`);
    if (el) el.textContent = `(${counts[key]})`;
  });
  dom.qqFilterBar?.querySelectorAll('[data-qq-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.qqFilter === state.qqFilter);
  });

  if (state.quickQuestions.length === 0) {
    dom.manageQuestionsList.innerHTML = '<p class="muted-text">No hay preguntas guardadas todavía.</p>';
    return;
  }

  const visibleQuestions = state.quickQuestions.filter((q) => {
    if (state.qqFilter === 'yesno') return !isChoiceOf(q);
    if (state.qqFilter === 'choice') return isChoiceOf(q);
    return true;
  });

  if (visibleQuestions.length === 0) {
    dom.manageQuestionsList.innerHTML =
      '<p class="muted-text">No hay preguntas de este tipo guardadas todavía.</p>';
    return;
  }

  visibleQuestions.forEach((qq) => {
    const item = document.createElement('div');
    item.className = 'manage-item';

    const isChoiceQQ = Boolean(qq.optionA?.text && qq.optionB?.text);
    const qText = qq.title || qq.optionA?.text || 'Pregunta';
    const qIcon = qq.icon || '❓';
    const displayTitle = qText.startsWith(qIcon) ? qText : `${qIcon} ${qText}`;

    const info = document.createElement('div');
    info.className = 'manage-item__info--clickable';
    info.title = 'Tocá para ver cómo la verá el Comunicador';
    info.innerHTML = isChoiceQQ
      ? `
        <div class="manage-item__text">${escapeHtml(displayTitle)}</div>
        <div class="manage-item__cat"><span class="qq-type-badge qq-type-badge--choice">2 opciones</span> ${escapeHtml(qq.optionA.icon || '')} ${escapeHtml(qq.optionA.text)}  vs  ${escapeHtml(qq.optionB.icon || '')} ${escapeHtml(qq.optionB.text)}</div>
      `
      : `
        <div class="manage-item__text">${escapeHtml(displayTitle)}</div>
        <div class="manage-item__cat"><span class="qq-type-badge qq-type-badge--yesno">Sí / No</span> Respuesta rápida: SÍ o NO</div>
      `;
    info.addEventListener('click', () => openQuickQuestionPreviewModal(qq));

    const actions = document.createElement('div');
    actions.className = 'manage-item__actions';

    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'btn btn--accent btn--sm';
    sendBtn.textContent = '📤 Enviar';
    sendBtn.addEventListener('click', async () => {
      if (isChoiceQQ) {
        await sendParentQuestion({
          kind: 'choice',
          questionText: qText,
          icon: qIcon,
          optionA: qq.optionA,
          optionB: qq.optionB
        });
      } else {
        await sendParentQuestion({
          kind: 'yesno',
          questionText: qText,
          icon: qIcon,
          imageData: qq.imageData || null
        });
      }
      state.liveEvents = await getLiveEvents();
      renderLiveEvents();
      sendBtn.textContent = '✓ Enviada';
      setTimeout(() => (sendBtn.textContent = '📤 Enviar'), 1800);
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn--ghost btn--sm';
    editBtn.textContent = '✏️ Editar';
    editBtn.addEventListener('click', () => {
      window.__loadQuickQuestionIntoForm?.(qq, { duplicate: false });
    });

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'btn btn--ghost btn--sm';
    dupBtn.textContent = '📋 Duplicar';
    dupBtn.addEventListener('click', () => {
      window.__loadQuickQuestionIntoForm?.(qq, { duplicate: true });
    });

    actions.append(sendBtn, editBtn, dupBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn--danger btn--sm';
    delBtn.textContent = 'Borrar';
    delBtn.addEventListener('click', async () => {
      const ok = await askConfirm({
        title: '¿Eliminar pregunta guardada?',
        message: `¿Seguro que querés eliminar «${qText}»? Esta acción no se puede deshacer.`,
        confirmText: 'Sí, eliminar',
        danger: true
      });
      if (!ok) return;
      await removeQuickQuestion(qq.id);
      await refreshAllData();
    });

    actions.append(delBtn);
    item.append(info, actions);
    dom.manageQuestionsList.appendChild(item);
  });
}

function renderLiveEvents() {
  const unreadCount = state.liveEvents.filter(
    (e) =>
      (e.type === 'teen_request' && e.status === 'sent') ||
      (e.type === 'parent_question' && e.status === 'answered')
  ).length;

  dom.liveBadge.hidden = unreadCount === 0;
  dom.liveBadge.textContent = String(unreadCount);

  dom.liveEventsList.innerHTML = '';
  if (state.liveEvents.length === 0) {
    dom.liveEventsList.innerHTML =
      '<p class="muted-text">Aún no hay avisos ni preguntas enviadas hoy.</p>';
    return;
  }

  state.liveEvents.forEach((ev) => {
    const item = document.createElement('div');
    item.className = 'manage-item';

    const time = new Date(ev.createdAt).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const left = document.createElement('div');
    if (ev.type === 'teen_request') {
      const statusTxt =
        ev.status === 'replied'
          ? `Respondido${ev.replyAudioData ? ' con audio 🎙️' : `: "${escapeHtml(ev.replyText)}"`} ✓`
          : ev.status === 'acknowledged'
            ? 'Escuchado por el adolescente ✓✓'
            : ev.status === 'seen'
              ? 'Visto ✓✓'
              : 'Nuevo aviso (sin responder)';
      left.innerHTML = `
        <div class="manage-item__text">📣 ${escapeHtml(ev.label)}</div>
        <div class="manage-item__cat">${time} · ${statusTxt}</div>
      `;
    } else {
      const qLabel =
        ev.kind === 'choice' && ev.optionA && ev.optionB
          ? `${ev.optionA.text} / ${ev.optionB.text}`
          : (ev.questionText || `${ev.optionA?.text || ''} / ${ev.optionB?.text || ''}`);
      const statusText =
        ev.status === 'answered'
          ? `Respondió: "${escapeHtml(ev.answerText)}" ✓`
          : ev.status === 'seen'
            ? 'Visto ✓✓'
            : 'Esperando respuesta...';
      left.innerHTML = `
        <div class="manage-item__text">❓ ${escapeHtml(qLabel)}</div>
        <div class="manage-item__cat">${time} · ${statusText}</div>
      `;
    }

    item.appendChild(left);

    if (ev.type === 'teen_request' && ev.status === 'sent') {
      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'manage-item__actions';

      if (ev.audioData) {
        const listenBtn = document.createElement('button');
        listenBtn.type = 'button';
        listenBtn.className = 'btn btn--emerald btn--sm';
        listenBtn.textContent = '▶ Escuchar';
        listenBtn.addEventListener('click', () => playAudioDataUrl(ev.audioData));
        actionsWrap.appendChild(listenBtn);
      }

      const replyBtn = document.createElement('button');
      replyBtn.type = 'button';
      replyBtn.className = 'btn btn--accent btn--sm';
      replyBtn.textContent = '🎙️ Responder';
      replyBtn.addEventListener('click', () => openFamilyAlertModal(ev));
      actionsWrap.appendChild(replyBtn);

      item.appendChild(actionsWrap);
    } else if (ev.type === 'teen_request' && ev.audioData) {
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.className = 'btn btn--ghost btn--sm';
      listenBtn.textContent = '▶ Audio';
      listenBtn.addEventListener('click', () => playAudioDataUrl(ev.audioData));
      item.appendChild(listenBtn);
    } else if (ev.status === 'answered') {
      const seenBtn = document.createElement('button');
      seenBtn.type = 'button';
      seenBtn.className = 'btn btn--emerald btn--sm';
      seenBtn.textContent = 'Visto ✓';
      seenBtn.addEventListener('click', async () => {
        await markEventSeen(ev.id);
        state.liveEvents = await getLiveEvents();
        renderLiveEvents();
      });
      item.appendChild(seenBtn);
    }

    dom.liveEventsList.appendChild(item);
  });
}

function renderUsageLogs() {
  dom.usageLogsList.innerHTML = '';
  if (state.usageLogs.length === 0) {
    dom.usageLogsList.innerHTML = '<p class="muted-text">Aún no hay registros de uso en el día de hoy.</p>';
    return;
  }

  state.usageLogs.forEach((log) => {
    const item = document.createElement('div');
    item.className = 'manage-item';

    const time = new Date(log.timestamp).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const left = document.createElement('div');
    left.innerHTML = `
      <div class="manage-item__text">${escapeHtml(log.label)}</div>
      <div class="manage-item__cat">${escapeHtml(log.category)}</div>
    `;

    const right = document.createElement('span');
    right.className = 'muted-text';
    right.textContent = time;

    item.append(left, right);
    dom.usageLogsList.appendChild(item);
  });
}

function populateVoiceSelect(voices) {
  const list = voices && voices.length ? voices : getSpanishVoices();
  dom.settingVoice.innerHTML = '<option value="">Automática (es-AR / Latino)</option>';
  list.forEach((v) => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    if (v.voiceURI === state.settings.voiceURI) opt.selected = true;
    dom.settingVoice.appendChild(opt);
  });
}

function updateSettingsAccordionBadges() {
  const settingsRoot = dom.famViews?.settings || document.getElementById('fam-view-settings');
  if (!settingsRoot) return;

  settingsRoot.querySelectorAll('details.settings-accordion').forEach((accordion) => {
    let activeCount = 0;

    // 1. Toggles de distribución de pantalla (.stitch-toggle-card)
    accordion.querySelectorAll('.stitch-toggle-card input[type="checkbox"]').forEach((cb) => {
      if (cb.checked) activeCount += 1;
    });

    // 2. Tarjetas de módulos opcionales con switch principal en cabecera
    accordion.querySelectorAll('.stitch-feature-card__top input[type="checkbox"]').forEach((cb) => {
      if (cb.checked) activeCount += 1;
    });

    // 3. Bloque de Música (activo si no está en "off")
    const musicBlock = accordion.querySelector('#settings-block-music');
    if (musicBlock) {
      const musicSelect = musicBlock.querySelector('#setting-music-category');
      if (musicSelect && musicSelect.value !== 'off') activeCount += 1;
    }

    // 4. Bloqueo con PIN / Toques accidentales (activo si hay PIN de 4 dígitos o espera > 0)
    if (accordion.querySelector('#card-pin-lock')) {
      const hasPin = Boolean(state.settings.exitPin && String(state.settings.exitPin).length === 4);
      const hasCooldown = Number(state.settings.tapCooldownMs) > 0;
      if (hasPin || hasCooldown) activeCount += 1;
    }

    // 5. Primero -> Después (activo si está encendido en el comunicador)
    if (accordion.querySelector('#card-first-then')) {
      const ftOn = Boolean(
        state.settings.firstThenActive &&
        state.settings.firstThenFirst &&
        state.settings.firstThenThen
      );
      if (ftOn) activeCount += 1;
    }

    const badge = accordion.querySelector(':scope > summary .accordion-badge');
    if (badge) {
      badge.textContent =
        activeCount > 0
          ? activeCount === 1
            ? '1 activo'
            : `${activeCount} activos`
          : '';
    }
  });
}

function applySettingsLayoutForProfile(profile) {
  const isSenior = profile === 'senior';
  if (dom.settingsActiveProfileLabel) {
    dom.settingsActiveProfileLabel.textContent = isSenior
      ? 'Persona Mayor'
      : 'Adolescente / TEA';
  }

  const syncChildrenOrder = (parent, nodes) => {
    if (!parent) return;
    const valid = nodes.filter(Boolean);
    const alreadyOrdered =
      parent.children.length === valid.length &&
      valid.every((n, idx) => parent.children[idx] === n);
    if (alreadyOrdered) return;
    valid.forEach((n) => parent.appendChild(n));
  };

  // Sub-pestaña 1: reordenar Velocidad vs Letra Gigante según perfil (sin recrear nodos)
  const voicePrimary = document.getElementById('settings-voice-primary');
  const cardVoiceSelect = document.getElementById('card-voice-select');
  const cardVoiceRate = document.getElementById('card-voice-rate');
  const cardLargeText = document.getElementById('card-large-text');
  const cardCommTheme = document.getElementById('card-comm-theme');
  if (voicePrimary && cardVoiceSelect && cardVoiceRate && cardLargeText && cardCommTheme) {
    const order = isSenior
      ? [cardVoiceSelect, cardLargeText, cardVoiceRate, cardCommTheme]
      : [cardVoiceSelect, cardVoiceRate, cardLargeText, cardCommTheme];
    syncChildrenOrder(voicePrimary, order);
  }

  // Sub-pestaña 2: Música arriba en TEA; Medios y Bienestar arriba en Persona Mayor
  const mediaPrimary = document.getElementById('settings-media-primary');
  const mediaExtraBody = document.getElementById('acc-media-extra-body');
  const blockMusic = document.getElementById('settings-block-music');
  const blockSeniorMedia = document.getElementById('settings-block-senior-media');
  if (mediaPrimary && mediaExtraBody && blockMusic && blockSeniorMedia) {
    if (isSenior) {
      syncChildrenOrder(mediaPrimary, [blockSeniorMedia]);
      syncChildrenOrder(mediaExtraBody, [blockMusic]);
    } else {
      syncChildrenOrder(mediaPrimary, [blockMusic]);
      syncChildrenOrder(mediaExtraBody, [blockSeniorMedia]);
    }
  }

  // Sub-pestaña 3: Contactos y Protección priorizados según perfil
  const safetyPrimary = document.getElementById('settings-safety-primary');
  const contactsExtraGrid = document.getElementById('acc-contacts-extra-grid');
  const cardContact = document.getElementById('card-contact-call');
  const cardHealth = document.getElementById('card-health-call');
  const cardVoiceAssistant = document.getElementById('card-voice-assistant');
  const cardPinLock = document.getElementById('card-pin-lock');
  const cardFirstThen = document.getElementById('card-first-then');
  if (
    safetyPrimary &&
    contactsExtraGrid &&
    cardContact &&
    cardHealth &&
    cardVoiceAssistant &&
    cardPinLock &&
    cardFirstThen
  ) {
    if (isSenior) {
      syncChildrenOrder(safetyPrimary, [cardContact, cardHealth, cardVoiceAssistant]);
      syncChildrenOrder(contactsExtraGrid, [cardPinLock, cardFirstThen]);
    } else {
      syncChildrenOrder(safetyPrimary, [cardContact, cardPinLock, cardFirstThen]);
      syncChildrenOrder(contactsExtraGrid, [cardHealth, cardVoiceAssistant]);
    }
  }

  updateSettingsAccordionBadges();
}

function applySettingsToUI() {
  const code = state.settings.pairingCode || '000000';
  const formattedCode = `${code.slice(0, 3)}-${code.slice(3)}`;
  dom.displayPairingCode.textContent = formattedCode;
  if (dom.syncStatusPill) {
    if (state.firebaseReady) {
      dom.syncStatusPill.hidden = true;
      dom.syncStatusPill.textContent = '';
    } else {
      dom.syncStatusPill.hidden = false;
      dom.syncStatusPill.textContent = isFirebaseConfigured()
        ? '● Sin conexión (modo local)'
        : '● Solo en este dispositivo';
    }
  }

  if (dom.commChannelPill) {
    dom.commChannelPill.textContent = state.firebaseReady
      ? `● Canal ${formattedCode}`
      : `○ Canal ${formattedCode} (local)`;
    dom.commChannelPill.classList.toggle('is-online', state.firebaseReady);
  }

  const notifyOn = Boolean(state.settings.notifyFamilyOnTap);
  dom.btnToggleRemoteNotify.classList.toggle('is-active', notifyOn);
  dom.btnToggleRemoteNotify.setAttribute('aria-pressed', String(notifyOn));
  dom.btnToggleRemoteNotify.textContent = notifyOn
    ? '📡 Avisar a Familia: Activado'
    : '📡 Avisar a Familia: Solo voz local';

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    dom.btnEnableNotifications.textContent = isPushConfigured()
      ? '🔔 Push activo (Probar)'
      : '🔔 Alertas activas (Probar)';
    if (dom.btnCommEnablePush) dom.btnCommEnablePush.hidden = true;
  } else if (dom.btnCommEnablePush && typeof Notification !== 'undefined') {
    dom.btnCommEnablePush.hidden = false;
  }

  dom.settingRate.value = String(state.settings.speechRate);
  dom.rateValue.textContent = `${Number(state.settings.speechRate).toFixed(2)}x`;
  dom.settingPhraseBar.checked = Boolean(state.settings.showPhraseBar);

  const showQuickBar =
    typeof state.settings.showQuickBar === 'boolean'
      ? state.settings.showQuickBar
      : state.settings.userProfile !== 'senior';
  if (dom.settingQuickBar) {
    dom.settingQuickBar.checked = showQuickBar;
  }
  if (dom.quickBarGrid) {
    dom.quickBarGrid.hidden = !showQuickBar;
  }
  if (dom.quickBarCompactBrand) {
    dom.quickBarCompactBrand.hidden = showQuickBar;
  }
  if (dom.quickBar) {
    dom.quickBar.classList.toggle('quick-bar--compact', !showQuickBar);
  }
  if (dom.commVoiceToolbar) {
    dom.commVoiceToolbar.hidden = state.commTab !== 'voice';
  }

  const showCategoryBar = state.settings.showCategoryBar !== false;
  if (dom.settingCategoryBar) {
    dom.settingCategoryBar.checked = showCategoryBar;
  }
  if (dom.categoryFilters) {
    dom.categoryFilters.hidden = !showCategoryBar;
  }
  if (!showCategoryBar && state.activeCategory !== 'all') {
    state.activeCategory = 'all';
    renderCardsGrid();
  }

  const showCommBottomNav = state.settings.showCommBottomNav !== false;
  if (dom.settingCommBottomNav) {
    dom.settingCommBottomNav.checked = showCommBottomNav;
  }
  if (dom.commBottomNav) {
    dom.commBottomNav.hidden = !showCommBottomNav;
  }
  if (dom.commShell) {
    dom.commShell.classList.toggle('is-no-bottom-nav', !showCommBottomNav);
  }
  if (!showCommBottomNav && state.commTab !== 'voice') {
    state.commTab = 'voice';
    dom.commNavBtns?.forEach((b) => {
      const active = b.dataset.commTab === 'voice';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (dom.commViews) {
      Object.entries(dom.commViews).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('is-active', key === 'voice');
        el.hidden = key !== 'voice';
      });
    }
    if (dom.commVoiceToolbar) dom.commVoiceToolbar.hidden = false;
  }

  const commTheme =
    state.settings.communicatorTheme === 'light' || state.settings.communicatorTheme === 'dark'
      ? state.settings.communicatorTheme
      : state.settings.userProfile === 'senior'
        ? 'light'
        : 'dark';
  if (dom.settingCommTheme) {
    dom.settingCommTheme.value = commTheme;
  }
  if (dom.commShell) {
    dom.commShell.dataset.theme = commTheme;
  }
  document.documentElement.dataset.commTheme = commTheme;
  document.body.dataset.commTheme = commTheme;
  if (dom.roleGate) {
    dom.roleGate.dataset.theme = commTheme;
  }
  if (dom.familyShell) {
    dom.familyShell.dataset.theme = commTheme;
  }
  if (dom.familyBoardSurface) {
    // El Tablero de Familia se ve con el mismo tema que el Comunicador (vista fiel)
    dom.familyBoardSurface.dataset.theme = commTheme;
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', commTheme === 'light' ? '#f8f6f1' : '#0B1220');
  if (dom.btnResumeFamily) {
    const showResume = state.settings.lastRole === 'family';
    dom.btnResumeFamily.hidden = !showResume;
    if (dom.landingResumeCode) {
      const digits = String(state.settings.pairingCode || '').replace(/\D/g, '');
      dom.landingResumeCode.textContent =
        digits.length === 6 ? `Código ${digits.slice(0, 3)}-${digits.slice(3)}` : 'Tu panel de familia';
    }
  }
  const themeToggles = [
    { btn: dom.btnLandingTheme, icon: dom.landingThemeIcon, label: dom.landingThemeLabel },
    { btn: dom.btnFamilyTheme, icon: dom.familyThemeIcon, label: dom.familyThemeLabel }
  ];
  const themeLabelText = commTheme === 'light' ? 'Claro' : 'Oscuro';
  const themeIconClass = `fa-solid ${commTheme === 'light' ? 'fa-sun' : 'fa-moon'}`;
  const themeAriaLabel =
    commTheme === 'light' ? 'Tema claro activo. Cambiar a oscuro' : 'Tema oscuro activo. Cambiar a claro';

  themeToggles.forEach(({ btn, icon, label }) => {
    if (icon) icon.className = themeIconClass;
    if (label) label.textContent = themeLabelText;
    if (btn) btn.setAttribute('aria-label', themeAriaLabel);
  });

  // Sincronizar selector de perfil en Landing y botón chiquito 🔍 en Comunicador
  const activeProfile = state.settings.userProfile === 'senior' ? 'senior' : 'teen';
  dom.landingProfileBtns?.forEach((btn) => {
    const isSelected = btn.dataset.profileChoice === activeProfile;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
    const badge = btn.querySelector('.landing-profile-card__badge');
    if (badge) badge.textContent = isSelected ? '✓ Seleccionado' : 'Seleccionar';
  });
  if (dom.landingProfileStatus) {
    dom.landingProfileStatus.textContent =
      activeProfile === 'senior'
        ? 'Perfil activo: 💛 Persona Mayor'
        : 'Perfil activo: 🧩 Adolescente / TEA';
  }

  // Adaptar bloque destacado e imagen de la portada según el perfil activo
  const isSeniorProfile = activeProfile === 'senior';
  if (dom.landingTeaserEyebrow) {
    dom.landingTeaserEyebrow.textContent = isSeniorProfile
      ? 'AUTONOMÍA Y COMPAÑÍA DIARIA'
      : 'COMUNICACIÓN BIDIRECCIONAL EN TIEMPO REAL';
  }
  if (dom.landingTeaserTitle) {
    dom.landingTeaserTitle.textContent = isSeniorProfile
      ? 'Autonomía y compañía todos los días'
      : 'Acompañamiento sin invadir';
  }
  if (dom.landingTeaserDesc) {
    dom.landingTeaserDesc.textContent = isSeniorProfile
      ? 'Tarjetas grandes y claras para escuchar las noticias del día, radio, clima, ver TV en vivo o avisar a la familia con un solo toque, sin menús complicados.'
      : 'Las preguntas enviadas por la familia aparecen con apoyo visual claro. El comunicador permite responder con voz sintetizada, avisos de calma o escuchar mensajes de voz grabados por mamá y papá.';
  }
  if (dom.landingTeaserTags) {
    dom.landingTeaserTags.innerHTML = isSeniorProfile
      ? `<span class="landing-tag"><span class="material-symbols-outlined" style="color: #fbbf24; font-size: 16px;">newspaper</span>Noticias y radio en 1 toque</span>
         <span class="landing-tag"><span class="material-symbols-outlined" style="color: #4edea3; font-size: 16px;">call</span>Contacto directo con familia</span>`
      : `<span class="landing-tag"><span class="material-symbols-outlined" style="color: #4edea3; font-size: 16px;">mic</span>Notas de voz reales</span>
         <span class="landing-tag"><span class="material-symbols-outlined" style="color: #38BDF8; font-size: 16px;">notifications_paused</span>Sin sobreestimulación</span>`;
  }
  if (dom.landingTeaserImg) {
    const teenImgUrl =
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAXmxPQrbUy9V8LiLTd-bQrhpkgNqTcSek8aLYnW_XMBf1c9G9baivfuY3Gr7J7IUYo2SG0GhKJoLCkh7xsXEyTs1uc0nNYjhaRMrZ7Q181sI_FNkqMR6BcDHRRbyUQepHznzo9R31COj4VeWxm9H_EGxnn_4K9ZBNhUIz384oP8LZbPlz_YT4t9IEEqFIjH72XaBbpAPixnTOIqpm4awnontStk7ePMwPagzFqOg';
    const nextSrc = isSeniorProfile ? './assets/landing-senior.jpg' : teenImgUrl;
    if (dom.landingTeaserImg.getAttribute('src') !== nextSrc) {
      dom.landingTeaserImg.style.display = '';
      dom.landingTeaserImg.setAttribute('src', nextSrc);
    }
    dom.landingTeaserImg.alt = isSeniorProfile
      ? 'Persona mayor usando Mi Espacio con botones grandes junto a un familiar'
      : 'Espacio predecible y seguro para comunicación aumentativa';
  }
  if (dom.landingTeaserCaption) {
    dom.landingTeaserCaption.textContent = isSeniorProfile
      ? 'Simple, cercano y accesible'
      : 'Espacio predecible y seguro';
  }
  if (dom.landingPillarPrivacyDesc) {
    dom.landingPillarPrivacyDesc.textContent = isSeniorProfile
      ? 'Interfaz simple y protegida, enfocada en la autonomía diaria y libre de distracciones técnicas.'
      : 'Modo adolescente protegido, enfocado puramente en su voz y libre de distracciones técnicas.';
  }
  if (dom.btnCommSearchToggle) {
    const showSearchBtn = activeProfile === 'senior' || !state.settings.showPhraseBar;
    dom.btnCommSearchToggle.hidden = !showSearchBtn;
    if (!showSearchBtn && dom.commCardSearchBar && !dom.commCardSearchBar.hidden) {
      state.cardSearchQuery = '';
      if (dom.commCardSearchInput) dom.commCardSearchInput.value = '';
      dom.commCardSearchBar.hidden = true;
      dom.btnCommSearchToggle.setAttribute('aria-expanded', 'false');
      dom.btnCommSearchToggle.classList.remove('is-active');
    }
  }

  const allowVoice = state.settings.allowTeenVoiceMessage !== false;
  if (dom.settingTeenVoiceMsg) dom.settingTeenVoiceMsg.checked = allowVoice;
  if (dom.settingTeenVoiceMode) {
    dom.settingTeenVoiceMode.value = state.settings.teenVoiceMode === 'transcript' ? 'transcript' : 'audio';
    dom.settingTeenVoiceMode.disabled = !allowVoice;
  }
  if (dom.btnTeenVoiceMsg) dom.btnTeenVoiceMsg.hidden = !allowVoice;

  const musicCat = state.settings.musicCategory || 'calma';
  if (dom.settingMusicCategory) dom.settingMusicCategory.value = musicCat;
  if (dom.musicStreamPicker) {
    dom.musicStreamPicker.hidden = musicCat !== 'stream';
  }
  if (dom.settingMusicGenre) {
    dom.settingMusicGenre.value = state.settings.musicStreamGenre || 'chillout';
  }
  if (dom.musicStreamActive) {
    dom.musicStreamActive.textContent = state.settings.musicStreamName
      ? `Activa: ${state.settings.musicStreamName} ✓`
      : '';
  }
  if (
    musicCat === 'stream' &&
    dom.settingMusicStation &&
    dom.settingMusicStation.options.length === 0 &&
    typeof window.__loadMusicGenreStations === 'function'
  ) {
    window.__loadMusicGenreStations(state.settings.musicStreamGenre || 'chillout', {
      autoSelectFirst: !state.settings.musicStreamUrl
    });
  }
  if (dom.btnTestMusic) {
    dom.btnTestMusic.disabled =
      musicCat === 'off' || (musicCat === 'stream' && !state.settings.musicStreamUrl);
  }

  const musicVol = typeof state.settings.musicVolume === 'number' ? state.settings.musicVolume : 0.65;
  if (dom.settingMusicVolume) dom.settingMusicVolume.value = String(musicVol);
  if (dom.musicVolumeValue) dom.musicVolumeValue.textContent = `${Math.round(musicVol * 100)}%`;

  // Ajustes de Personas Mayores y Bienestar
  if (dom.settingEnableRadio) dom.settingEnableRadio.checked = Boolean(state.settings.enableRadioCard);
  if (dom.radioActiveLabel) {
    dom.radioActiveLabel.textContent = state.settings.radioName
      ? `Radio activa: ${state.settings.radioName}`
      : 'Radio activa: ninguna seleccionada';
  }
  if (dom.btnTestRadio) dom.btnTestRadio.disabled = !state.settings.radioUrl;

  if (dom.settingEnableWeather) dom.settingEnableWeather.checked = Boolean(state.settings.enableWeatherCard);
  const useWeatherGeo = state.settings.weatherUseGeolocation !== false;
  if (dom.settingWeatherGeolocation) dom.settingWeatherGeolocation.checked = useWeatherGeo;
  if (dom.weatherActiveLabel) {
    const fallbackCity = state.settings.weatherCity || 'Buenos Aires';
    dom.weatherActiveLabel.textContent = useWeatherGeo
      ? `Ubicación automática (respaldo: ${fallbackCity})`
      : `Ciudad activa: ${fallbackCity}`;
  }

  if (dom.settingEnableDateTime) dom.settingEnableDateTime.checked = Boolean(state.settings.enableDateTimeCard);

  if (dom.settingEnableContactCall) {
    dom.settingEnableContactCall.checked = Boolean(state.settings.enableContactCall);
  }
  if (dom.contactCallName && document.activeElement !== dom.contactCallName) {
    dom.contactCallName.value = state.settings.contactCallName || '';
  }
  if (dom.contactCallPhone && document.activeElement !== dom.contactCallPhone) {
    dom.contactCallPhone.value = state.settings.contactCallPhone || '';
  }
  if (dom.contactCallMode) {
    dom.contactCallMode.value = state.settings.contactCallMode || 'tel';
  }
  if (dom.contactCallStatus && !dom.contactCallStatus.textContent && state.settings.contactCallPhone) {
    const modeLabel = state.settings.contactCallMode === 'whatsapp' ? 'WhatsApp' : 'Llamada';
    dom.contactCallStatus.textContent = `Activo: ${modeLabel} a ${state.settings.contactCallName || 'Contacto'} (${state.settings.contactCallPhone})`;
  }

  if (dom.settingEnableHealthCall) {
    dom.settingEnableHealthCall.checked = Boolean(state.settings.enableHealthCall);
  }
  if (dom.healthCallName && document.activeElement !== dom.healthCallName) {
    dom.healthCallName.value = state.settings.healthCallName || '';
  }
  if (dom.healthCallPhone && document.activeElement !== dom.healthCallPhone) {
    dom.healthCallPhone.value = state.settings.healthCallPhone || '';
  }

  if (dom.settingEnableNewsTv) {
    dom.settingEnableNewsTv.checked = Boolean(state.settings.enableNewsTvCard);
  }
  const activeNewsChId = state.settings.newsTvChannelId || 'tn';
  if (dom.settingNewsTvChannel) {
    dom.settingNewsTvChannel.value = activeNewsChId;
  }
  if (dom.newsTvStatus) {
    const activeCh = NEWS_TV_CHANNELS.find((c) => c.id === activeNewsChId) || NEWS_TV_CHANNELS[0];
    dom.newsTvStatus.textContent = state.settings.enableNewsTvCard
      ? `Canal inicial activo: ${activeCh.name} ✓`
      : 'Activá la casilla para mostrar la tarjeta de Noticias en el Comunicador.';
  }

  if (dom.settingEnableNewsAudio) {
    dom.settingEnableNewsAudio.checked = Boolean(state.settings.enableNewsAudioCard);
  }
  const activeNewsAudioCount = Number(state.settings.newsAudioCount) || 5;
  if (dom.settingNewsAudioCount) {
    dom.settingNewsAudioCount.value = String(activeNewsAudioCount);
  }
  if (dom.newsAudioStatus) {
    dom.newsAudioStatus.textContent = state.settings.enableNewsAudioCard
      ? `Activo: Argentina (${activeNewsAudioCount} titulares) ✓`
      : 'Activá la opción para mostrar "Escuchar Noticias" en el Comunicador.';
  }

  // Sincronizar UI de Asistente de Voz (Modo Familia)
  const vaEnabled = Boolean(state.settings.enableVoiceAssistant);
  const vaMode = state.settings.voiceAssistantMode === 'ai' ? 'ai' : 'local';
  const vaLimit = Math.max(1, Math.min(100, Number(state.settings.voiceAssistantDailyLimit) || 10));
  const vaUsage = getDailyAiUsage();

  if (dom.settingEnableVoiceAssistant) {
    dom.settingEnableVoiceAssistant.checked = vaEnabled;
  }
  if (dom.settingVoiceAssistantMode) {
    dom.settingVoiceAssistantMode.value = vaMode;
  }
  if (dom.voiceAssistantAiLimitRow) {
    dom.voiceAssistantAiLimitRow.hidden = vaMode !== 'ai';
  }
  if (dom.settingVoiceAssistantLimit) {
    dom.settingVoiceAssistantLimit.value = String(vaLimit);
  }
  if (dom.voiceAssistantAiUsage) {
    dom.voiceAssistantAiUsage.textContent = `Hoy: ${vaUsage.count} / ${vaLimit}`;
  }
  const wakeEnabled = Boolean(state.settings.voiceWakeWordEnabled);
  const wakeName = (state.settings.voiceWakeWordName || 'René').trim() || 'René';
  if (dom.settingVoiceWakeWord) {
    dom.settingVoiceWakeWord.checked = wakeEnabled;
  }
  if (dom.voiceWakeNameRow) {
    dom.voiceWakeNameRow.hidden = !wakeEnabled;
  }
  if (dom.settingVoiceWakeName && document.activeElement !== dom.settingVoiceWakeName) {
    dom.settingVoiceWakeName.value = wakeName;
  }
  window.__syncWakeWordListener?.();
  if (dom.vaContactsList) {
    const contacts = Array.isArray(state.settings.voiceContacts) ? state.settings.voiceContacts : [];
    dom.vaContactsList.innerHTML = '';
    if (contacts.length === 0) {
      const emptyNote = document.createElement('span');
      emptyNote.className = 'muted-text';
      emptyNote.style.fontSize = '0.76rem';
      emptyNote.textContent =
        'Sin contactos extra aún (si ya cargaste Persona de Contacto u Obra Social arriba, también se reconocen por voz).';
      dom.vaContactsList.appendChild(emptyNote);
    } else {
      contacts.forEach((c) => {
        const row = document.createElement('div');
        row.className = 'va-contact-item';

        const meta = document.createElement('div');
        meta.className = 'va-contact-item__meta';

        const title = document.createElement('span');
        title.className = 'va-contact-item__name';
        title.textContent = `${c.mode === 'whatsapp' ? '💬' : '📞'} ${c.name} (${c.phone})`;

        const sub = document.createElement('span');
        sub.className = 'va-contact-item__sub';
        sub.textContent = c.aliases ? `Alias: ${c.aliases}` : 'Sin alias adicionales';

        meta.append(title, sub);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn--ghost btn--sm';
        delBtn.textContent = '✕';
        delBtn.title = `Quitar a ${c.name}`;
        delBtn.addEventListener('click', async () => {
          const updated = (state.settings.voiceContacts || []).filter((item) => item.id !== c.id);
          state.settings = saveSettings({ voiceContacts: updated });
          applySettingsToUI();
          await saveBoardPreference({ voiceContacts: updated });
        });

        row.append(meta, delBtn);
        dom.vaContactsList.appendChild(row);
      });
    }
  }
  if (dom.voiceAssistantStatus) {
    const totalAuth = buildAuthorizedContacts(state.settings).length;
    dom.voiceAssistantStatus.textContent = vaEnabled
      ? `Activo (${vaMode === 'ai' ? 'Local + IA' : 'Solo local gratis'}) · ${totalAuth} contacto${totalAuth === 1 ? '' : 's'} autorizado${totalAuth === 1 ? '' : 's'} ✓`
      : 'Activá la casilla para mostrar la tarjeta "Asistente de Voz" en el Comunicador.';
  }

  const hasExitPin = String(state.settings.exitPin || '').replace(/\D/g, '').length === 4;
  if (dom.btnClearExitPin) dom.btnClearExitPin.hidden = !hasExitPin;
  if (dom.exitPinStatus && !dom.exitPinStatus.textContent) {
    dom.exitPinStatus.textContent = hasExitPin
      ? 'PIN activo ✓ (se pide al mantener ⇄ 2 seg en el Comunicador).'
      : 'Sin PIN activo (se sale manteniendo ⇄ 2 seg).';
  }
  if (dom.settingTapCooldown) {
    dom.settingTapCooldown.value = String(Number(state.settings.tapCooldownMs) || 0);
  }
  if (dom.settingEnableGazeAnswer) {
    dom.settingEnableGazeAnswer.checked = Boolean(state.settings.enableGazeAnswer);
  }
  if (dom.settingGazeDwell) {
    dom.settingGazeDwell.value = String(Number(state.settings.gazeDwellMs) || 1200);
  }
  if (dom.settingEnableAutoScan) {
    dom.settingEnableAutoScan.checked = Boolean(state.settings.enableAutoScan);
  }
  const handsFreeMode = getHandsFreeMode();
  if (dom.settingHandsFreeMode) {
    dom.settingHandsFreeMode.value = handsFreeMode;
  }
  if (dom.pointerDwellRow) {
    dom.pointerDwellRow.hidden = handsFreeMode !== 'pointer';
  }
  if (dom.scanModeRows) {
    dom.scanModeRows.hidden = handsFreeMode !== 'scan';
  }
  if (dom.settingPointerDwell) {
    const dwellMs = Math.max(500, Math.min(2500, Number(state.settings.pointerDwellMs) || 1000));
    const validDwell = Array.from(dom.settingPointerDwell.options).map((o) => Number(o.value));
    dom.settingPointerDwell.value = validDwell.includes(dwellMs)
      ? String(dwellMs)
      : String(validDwell.reduce((a, b) => (Math.abs(b - dwellMs) < Math.abs(a - dwellMs) ? b : a)));
  }
  if (dom.settingScanGesture) {
    dom.settingScanGesture.value = state.settings.scanGesture || 'mouth';
  }
  if (dom.settingScanHold) {
    const holdMs = Math.max(250, Math.min(1500, Number(state.settings.scanHoldMs) || 500));
    const validHold = Array.from(dom.settingScanHold.options).map((o) => Number(o.value));
    dom.settingScanHold.value = validHold.includes(holdMs)
      ? String(holdMs)
      : String(validHold.reduce((a, b) => (Math.abs(b - holdMs) < Math.abs(a - holdMs) ? b : a)));
  }
  if (dom.settingScanInterval) {
    const currentMs = Math.max(1000, Math.min(8000, Number(state.settings.scanIntervalMs) || 3000));
    // Si quedó un valor previo fuera de las opciones actuales (ej. 1800 o 1200), elegir el preset más cercano
    const validOptions = Array.from(dom.settingScanInterval.options).map((o) => Number(o.value));
    if (validOptions.includes(currentMs)) {
      dom.settingScanInterval.value = String(currentMs);
    } else if (validOptions.length > 0) {
      const nearest = validOptions.reduce((a, b) =>
        Math.abs(b - currentMs) < Math.abs(a - currentMs) ? b : a
      );
      dom.settingScanInterval.value = String(nearest);
    }
  }
  if (dom.settingScanAfterSelect) {
    dom.settingScanAfterSelect.value = state.settings.scanAfterSelect || 'gesture-resume';
  }
  syncAutoScanState();

  // Sincronizar UI de Primero -> Después + Temporizador visual
  const ftActive = Boolean(
    state.settings.firstThenActive &&
    state.settings.firstThenFirst &&
    state.settings.firstThenThen
  );
  if (dom.ftInputFirst && document.activeElement !== dom.ftInputFirst && state.settings.firstThenFirst) {
    dom.ftInputFirst.value = state.settings.firstThenFirst;
  }
  if (dom.ftInputThen && document.activeElement !== dom.ftInputThen && state.settings.firstThenThen) {
    dom.ftInputThen.value = state.settings.firstThenThen;
  }
  if (dom.ftInputMinutes && document.activeElement !== dom.ftInputMinutes && state.settings.firstThenActive) {
    dom.ftInputMinutes.value = String(Number(state.settings.firstThenMinutes) || 0);
  }
  if (dom.btnStopFirstThen) dom.btnStopFirstThen.hidden = !ftActive;
  if (dom.ftFamilyStatus) {
    if (ftActive) {
      const m = Number(state.settings.firstThenMinutes) || 0;
      dom.ftFamilyStatus.textContent = m > 0
        ? `Activo en Comunicador: ${state.settings.firstThenFirst} → ${state.settings.firstThenThen} (${m} min) ✓`
        : `Activo en Comunicador: ${state.settings.firstThenFirst} → ${state.settings.firstThenThen} ✓`;
    } else {
      dom.ftFamilyStatus.textContent = 'No hay ningún tablero Primero → Después activo en este momento.';
    }
  }
  renderFirstThenBanner();

  const largeText = Boolean(state.settings.largeTextMode);
  if (dom.settingLargeText) dom.settingLargeText.checked = largeText;
  if (dom.commShell) dom.commShell.classList.toggle('is-large-text', largeText);

  dom.speedPresetBtns?.forEach((btn) => {
    const target = parseFloat(btn.dataset.speedPreset);
    btn.classList.toggle('is-active', Math.abs(target - Number(state.settings.speechRate)) < 0.03);
  });

  document.querySelectorAll('#fam-view-settings .module-card, #fam-view-settings [data-feature-card]').forEach((card) => {
    const toggle = card.querySelector('.stitch-feature-card__top input[type="checkbox"]');
    if (toggle) {
      card.dataset.enabled = toggle.checked ? 'true' : 'false';
      card.classList.toggle('is-enabled', toggle.checked);
    }
  });

  applySettingsLayoutForProfile(state.settings.userProfile);
  renderPhraseBar();
}

function renderAllViews() {
  renderCategories();
  renderCardsGrid();
  populateAskCardSelectors();
  renderAskDailyChips();
  renderCommMessagesList();
  renderTemplatesGrid();
  renderIconPicker();
  renderManageCardsList();
  renderManageQuestionsList();
  renderUsageLogs();
  renderLiveEvents();
}

async function refreshAllData() {
  if (!state.firebaseReady) {
    state.cards = await getCards();
    state.quickQuestions = await getQuickQuestions();
  }
  renderAllViews();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
