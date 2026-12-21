/* ==========================================================================
   DOMCrawler — Interactive IK Web-Walker Lab Controller (lab.js)
   Zero-dependency Vanilla ES6+. Connects UI controls, bilingual EN/TR notes,
   4 live DOM terrain presets, telemetry polling, and the index feed to
   window.DOMCrawler (Inverse Kinematics / Ters Kinematik engine).
   ========================================================================== */

(function () {
  "use strict";

  const MAX_FEED_ITEMS = 12;
  const TELEMETRY_INTERVAL_MS = 80; // ~12.5 Hz smooth DOM updates without layout thrash

  // --- Bilingual Dictionary (EN / TR paired technical terminology) ---
  const I18N = {
    en: {
      navHub: "Portfolio Hub",
      subtitle: "Procedural Inverse Kinematics Web-Walker",
      statusLive: "LIVE",
      statusPaused: "PAUSED",
      metricFootholds: "Footholds Indexed",
      metricSteps: "Steps Taken",
      metricLinks: "Links Crawled",
      metricSwinging: "Swinging Legs",
      metricActiveWord: "Active Word",
      metricAngles: "Leg 0–1 θ₁ / θ₂",
      presetManifesto: "Manifesto & Links",
      presetCode: "Java / Python Code",
      presetArchipelago: "Word Islands",
      presetCustom: "Custom Text",
      toggleXray: "IK X-Ray",
      toggleXraySub: "Joint bones, θ₁/θ₂ angles & support polygon",
      toggleSilk: "Silk Strands",
      toggleSilkSub: "Catenary trail between recent footholds",
      toggleGlitch: "Word Glitch / Impact",
      toggleGlitchSub: "Chromatic footfall flash on stepped DOM rects",
      toggleSound: "Servo Audio",
      toggleSoundSub: "Synthesized Web Audio micro-clicks",
      btnPause: "Pause",
      btnResume: "Resume",
      btnPauseSimulation: "Pause Simulation",
      btnResumeSimulation: "Resume Simulation",
      btnControls: "Controls",
      customLabel:
        "Write or paste any text below — the crawler re-indexes every word into 2D Spatial Hash footholds in real time.",
      btnApplyTerrain: "Apply Terrain",
      btnLoadSample: "Sample",
      gaitStripTitle: "Gait Phase Monitor",
      legPlanted: "Planted",
      legSwinging: "Swing Arc",
      secBehavior: "Behavior Mode",
      modeCursor: "Follow Cursor",
      modeWaypoint: "Click Waypoints",
      modeRoam: "Auto-Roam",
      modeLinks: "Link Hunter",
      btnClearWaypoints: "Clear Waypoints",
      btnReindex: "Re-Index DOM",
      secMorphology: "Morphology & Gait",
      lblLegCount: "Leg Count",
      lblGait: "Gait Cycle",
      gaitTripod: "Tripod",
      gaitRipple: "Ripple",
      gaitWave: "Wave",
      lblSpeed: "Walk Speed",
      lblStepHeight: "Step Arc Height",
      lblLimbScale: "Limb Span",
      lblElevation: "Body Elevation",
      secVisuals: "Visual & Debug Layers",
      secFeed: "Crawler Index Feed",
      feedWaiting: "Awaiting first footfall on DOM terrain…",
      hintCursor:
        "Follow Cursor active — move your pointer across the terrain stage to guide the IK crawler.",
      hintWaypoint:
        "Click Waypoints active — click empty terrain to drop target beacons. Links remain clickable.",
      hintRoam:
        "Auto-Roam active — switch to Follow Cursor or Click Waypoints to steer the crawler across real DOM words.",
      hintLinks:
        "Link Hunter active — crawler prioritizes interactive <a> and <button> targets inside the terrain.",
      mentorEyebrow: "UNDER THE HOOD · MENTOR NOTES",
      mentorTitle: "How a Procedural IK Spider Walks on Real DOM Words",
      mentorLead:
        "Zero pre-baked animations. Every footstep is solved each frame from live browser layout geometry using trigonometry and spatial indexing.",
      cardIkTitle: "2-Bone Inverse Kinematics & Law of Cosines",
      cardIkBody:
        '<strong>Inverse Kinematics (Ters Kinematik)</strong> works backward from where a foot should land to calculate joint rotations. Given upper leg length <code>L₁</code>, lower leg length <code>L₂</code>, and clamped 3D distance <code>d</code> from hip socket to foot target, the <strong>Law of Cosines (Kosinüs Teoremi)</strong> yields both bend angles analytically in O(1) time.',
      cardIkTip:
        'Tip: Toggle <strong>IK X-Ray</strong> to see live <code>θ₁ / θ₂</code> degrees drawn directly at each knee joint, plus the clamping preventing <code>NaN</code> from <code>Math.acos</code>.',
      cardGridTitle: "Zero-Mutation DOM & Spatial Hash Grid",
      cardGridBody:
        'Instead of wrapping every word in extra <code>&lt;span&gt;</code> tags, the engine scans text nodes via <code>TreeWalker</code> and measures exact bounding boxes with a reusable <code>Range.getBoundingClientRect()</code>. Every foothold is stored in <strong>document coordinates</strong> inside a <strong>Spatial Hash Grid (Uzamsal Özet Izgarası)</strong> of 120×120 px cells.',
      cardGridTip:
        "Why document coordinates? Because when you scroll down, planted feet stay mathematically locked to the exact words underneath them.",
      cardGaitTitle: "Gait Cycle & Parabolic Lift Arc",
      cardGaitBody:
        'A <strong>Gait Cycle (Yürüyüş Döngüsü)</strong> coordinates which legs are allowed to lift so the body stays balanced inside its <em>support polygon (destek poligonu)</em>. When a planted foot drifts too far from its velocity-predicted rest spot, it enters a swing phase with a smooth parabolic arc in <code>+z</code>.',
      cardGaitTip:
        "Try switching between <strong>4</strong> and <strong>10 legs</strong> while on the <em>Word Islands</em> preset to compare how step cadence and maximum reach respond.",
      footerNote:
        "Built with zero external libraries — Vanilla HTML5, CSS3, ES6+ Canvas & Web Audio API. Part of Mahmut Gök's Computer Engineering portfolio."
    },
    tr: {
      navHub: "Portfolyo Hub",
      subtitle: "Prosedürel Ters Kinematik Web Gezgini",
      statusLive: "CANLI",
      statusPaused: "DURAKLATILDI",
      metricFootholds: "İndekslenen Basamak",
      metricSteps: "Atılan Adım",
      metricLinks: "Gezilen Link",
      metricSwinging: "Kalkan Bacak",
      metricActiveWord: "Aktif Kelime",
      metricAngles: "Bacak 0–1 θ₁ / θ₂",
      presetManifesto: "Manifesto ve Linkler",
      presetCode: "Java / Python Kodu",
      presetArchipelago: "Kelime Adaları",
      presetCustom: "Özel Metin",
      toggleXray: "IK X-Ray",
      toggleXraySub: "Kemik iskeleti, θ₁/θ₂ açıları ve destek poligonu",
      toggleSilk: "İpek İpler",
      toggleSilkSub: "Son basamaklar arasında asılı eğri izleri",
      toggleGlitch: "Kelime Glitch / Darbe",
      toggleGlitchSub: "Basılan DOM kutularında kromatik parlama",
      toggleSound: "Servo Sesi",
      toggleSoundSub: "Web Audio ile üretilen mekanik adım sesleri",
      btnPause: "Duraklat",
      btnResume: "Devam Et",
      btnPauseSimulation: "Simülasyonu Duraklat",
      btnResumeSimulation: "Simülasyona Devam Et",
      btnControls: "Kontroller",
      customLabel:
        "Aşağıya istediğin metni yaz veya yapıştır — gezgin her kelimeyi gerçek zamanlı olarak 2B Uzamsal Özet Izgarasına (Spatial Hash Grid) ekler.",
      btnApplyTerrain: "Araziyi Uygula",
      btnLoadSample: "Örnek",
      gaitStripTitle: "Yürüyüş Fazı İzleyici (Gait Phase)",
      legPlanted: "Yerde",
      legSwinging: "Havada",
      secBehavior: "Davranış Modu",
      modeCursor: "İmleci Takip Et",
      modeWaypoint: "Nokta Bırak",
      modeRoam: "Otomatik Gez",
      modeLinks: "Link Avcısı",
      btnClearWaypoints: "Noktaları Temizle",
      btnReindex: "DOM'u Yeniden Tara",
      secMorphology: "Morfologi ve Yürüyüş",
      lblLegCount: "Bacak Sayısı",
      lblGait: "Yürüyüş Döngüsü",
      gaitTripod: "Üçlü",
      gaitRipple: "Dalga-Çift",
      gaitWave: "Sıralı",
      lblSpeed: "Yürüyüş Hızı",
      lblStepHeight: "Adım Yüksekliği",
      lblLimbScale: "Bacak Açıklığı",
      lblElevation: "Gövde Yüksekliği",
      secVisuals: "Görsel ve Hata Ayıklama",
      secFeed: "Gezgin İndeks Akışı",
      feedWaiting: "DOM arazisinde ilk adım bekleniyor…",
      hintCursor:
        "İmleci Takip Et aktif — IK gezgini yönlendirmek için fareyi arazi üzerinde hareket ettir.",
      hintWaypoint:
        "Nokta Bırak aktif — hedef işareti koymak için boş alana tıkla. Linkler tıklanabilir kalır.",
      hintRoam:
        "Otomatik Gez aktif — gezgini kendin yönlendirmek için İmleci Takip Et veya Nokta Bırak moduna geç.",
      hintLinks:
        "Link Avcısı aktif — gezgin arazi içindeki <a> ve <button> hedeflerine öncelik verir.",
      mentorEyebrow: "KAPUTUN ALTINDA · MENTOR NOTLARI",
      mentorTitle: "Prosedürel IK Örümceği Gerçek DOM Kelimelerinde Nasıl Yürür?",
      mentorLead:
        "Önceden hazırlanmış animasyon yok. Her adım, tarayıcının canlı yerleşim geometrisinden trigonometri ve uzamsal indeksleme ile kare kare çözülür.",
      cardIkTitle: "2-Kemikli Ters Kinematik ve Kosinüs Teoremi",
      cardIkBody:
        '<strong>Ters Kinematik (Inverse Kinematics)</strong>, ayağın basacağı hedef noktadan geriye doğru çalışarak eklem açılarını hesaplar. Üst bacak <code>L₁</code>, alt bacak <code>L₂</code> ve kırpılmış 3B mesafe <code>d</code> verildiğinde, <strong>Kosinüs Teoremi (Law of Cosines)</strong> iki açıyı O(1) sürede analitik olarak çözer.',
      cardIkTip:
        'İpucu: Her diz ekleminde canlı <code>θ₁ / θ₂</code> derecelerini ve <code>Math.acos</code> kaynaklı <code>NaN</code> hatasını önleyen sınırlamayı görmek için <strong>IK X-Ray</strong> aç.',
      cardGridTitle: "DOM Mutasyonsuz Tarama ve Uzamsal Özet Izgarası",
      cardGridBody:
        'Her kelimeyi ekstra <code>&lt;span&gt;</code> içine sarmak yerine motor, <code>TreeWalker</code> ve yeniden kullanılan <code>Range.getBoundingClientRect()</code> ile kutuları ölçer. Tüm basamaklar <strong>doküman koordinatlarında</strong> 120×120 px hücreli <strong>Uzamsal Özet Izgarasında (Spatial Hash Grid)</strong> tutulur.',
      cardGridTip:
        "Neden doküman koordinatı? Sayfayı aşağı kaydırdığında yere basan ayaklar altındaki kelimelere matematiksel olarak kilitli kalır.",
      cardGaitTitle: "Yürüyüş Döngüsü ve Parabolik Adım Yayı",
      cardGaitBody:
        '<strong>Yürüyüş Döngüsü (Gait Cycle)</strong>, gövde <em>destek poligonu (support polygon)</em> içinde dengede kalsın diye hangi bacakların kalkacağını koordine eder. Sabit bir ayak ideal yerinden uzaklaştığında <code>+z</code> ekseninde parabolik yay çizerek yeni kelimeye geçer.',
      cardGaitTip:
        "<em>Kelime Adaları</em> modunda <strong>4</strong> ile <strong>10 bacak</strong> arasında geçiş yaparak adım ritmini ve uzanma mesafesini karşılaştır.",
      footerNote:
        "Sıfır harici kütüphane ile geliştirildi — Vanilla HTML5, CSS3, ES6+ Canvas ve Web Audio API. Mahmut Gök Bilgisayar Mühendisliği portfolyosunun bir parçasıdır."
    }
  };

  // --- Sample custom paragraphs for the "Sample" button ---
  const CUSTOM_SAMPLES = [
    "Spatial hashing maps 2D world coordinates into integer buckets so nearest-neighbor queries stay fast as DOM word counts grow. Every step snaps directly onto real browser text rects with zero DOM mutation.",
    "Algorithmic thinking connects math and software: atan2 resolves direction safely across all four quadrants, Law of Cosines solves triangular limb lengths, and gait phase scheduling keeps the chassis balanced.",
    "Try typing short wide words or a long poem! Leg joints dynamically arch upward in +Z space and project onto the canvas using perspective foreshortening."
  ];
  let sampleIdx = 0;

  // --- Terrain Preset Markup Builders (pure static templates) ---
  const PRESETS = {
    manifesto: {
      tag: "PRESET 01",
      html: `
        <article class="terrain-manifesto">
          <span class="manifesto-kicker">LITERAL WEB CRAWLER · ZERO DOM MUTATION</span>
          <h2>Every word on this page is physical terrain.</h2>
          <p>
            Unlike traditional web animations trapped inside isolated boxes, this creature reads live
            browser typography through <strong>TreeWalker</strong> and <strong>Range.getBoundingClientRect()</strong>.
            Each heading, paragraph token, concept chip, and interactive hyperlink becomes a real foothold
            stored in document coordinates inside a 120×120px Spatial Hash Grid.
          </p>

          <div class="manifesto-columns">
            <div class="manifesto-block">
              <h3>Inverse Kinematics (Ters Kinematik)</h3>
              <p>
                Two-bone limbs solve hip and knee bend angles every animation frame using the Law of Cosines,
                clamped safely so joints stretch cleanly without ever producing NaN values.
              </p>
            </div>
            <div class="manifesto-block">
              <h3>Adaptive Gait Cycles (Yürüyüş Döngüsü)</h3>
              <p>
                Tripod, Ripple, and Wave schedulers control lift timing so the spider always balances across
                planted footholds while predicting velocity-lead targets ahead of motion.
              </p>
            </div>
          </div>

          <div class="manifesto-links" aria-label="Interactive link targets">
            <a class="terrain-link terrain-link-rose" href="../algolab/index.html">Open AlgoLab Studio →</a>
            <a class="terrain-link" href="../../index.html">Portfolio Hub</a>
            <a class="terrain-link" href="https://study-sprint-tan.vercel.app" target="_blank" rel="noopener noreferrer">StudySprint App</a>
            <a class="terrain-link" href="https://github.com/MahmutGok" target="_blank" rel="noopener noreferrer">GitHub Profile</a>
            <a class="terrain-link" href="https://huggingface.co/GokMahm0t" target="_blank" rel="noopener noreferrer">Hugging Face</a>
          </div>

          <div class="tag-row" aria-label="Core engineering topics">
            <span>Law of Cosines</span>
            <span>Spatial Hash Grid</span>
            <span>TreeWalker API</span>
            <span>2.5D Projection</span>
            <span>Support Polygon</span>
            <span>Catenary Silk</span>
            <span>Web Audio Synth</span>
            <span>Zero Dependencies</span>
          </div>
        </article>
      `
    },
    code: {
      tag: "PRESET 02",
      html: `
        <div class="terrain-code">
          <div class="code-card">
            <div class="code-card-head">
              <span>ik_solver.py</span>
              <span class="code-lang-pill pill-py">PYTHON</span>
            </div>
            <pre><code><span class="tk-cm"># 2-Bone Analytical IK — O(1) per leg</span>
<span class="tk-kw">def</span> <span class="tk-fn">solve_two_bone_ik</span>(r, z, L1, L2):
    dist = <span class="tk-fn">hypot</span>(r, z)
    max_reach = <span class="tk-num">0.995</span> * (L1 + L2)
    min_reach = <span class="tk-fn">abs</span>(L1 - L2) + <span class="tk-num">0.01</span>
    d = <span class="tk-fn">max</span>(min_reach, <span class="tk-fn">min</span>(max_reach, dist))

    <span class="tk-cm"># Law of Cosines / Kosinüs Teoremi</span>
    cos_t2 = (d*d - L1*L1 - L2*L2) / (<span class="tk-num">2</span> * L1 * L2)
    theta2 = <span class="tk-fn">acos</span>(<span class="tk-fn">clamp</span>(cos_t2, -<span class="tk-num">1.0</span>, <span class="tk-num">1.0</span>))

    base = <span class="tk-fn">atan2</span>(z, r)
    offset = <span class="tk-fn">atan2</span>(L2 * <span class="tk-fn">sin</span>(theta2), L1 + L2 * <span class="tk-fn">cos</span>(theta2))
    <span class="tk-kw">return</span> base + offset, -theta2</code></pre>
          </div>

          <div class="code-card">
            <div class="code-card-head">
              <span>SpatialHashGrid.java</span>
              <span class="code-lang-pill pill-java">JAVA</span>
            </div>
            <pre><code><span class="tk-cm">// Amortized O(1) neighborhood lookup</span>
<span class="tk-kw">public class</span> <span class="tk-ty">SpatialHashGrid</span> {
    <span class="tk-kw">private final int</span> cellSize = <span class="tk-num">120</span>;
    <span class="tk-kw">private final</span> <span class="tk-ty">Map</span>&lt;<span class="tk-ty">String</span>, <span class="tk-ty">List</span>&lt;<span class="tk-ty">Foothold</span>&gt;&gt; grid;

    <span class="tk-kw">public void</span> <span class="tk-fn">insert</span>(<span class="tk-ty">Foothold</span> f) {
        <span class="tk-ty">String</span> key = keyOf(f.docX, f.docY);
        grid.<span class="tk-fn">computeIfAbsent</span>(key, k -&gt; <span class="tk-kw">new</span> <span class="tk-ty">ArrayList</span>&lt;&gt;())
            .<span class="tk-fn">add</span>(f);
    }

    <span class="tk-kw">private</span> <span class="tk-ty">String</span> <span class="tk-fn">keyOf</span>(<span class="tk-kw">double</span> x, <span class="tk-kw">double</span> y) {
        <span class="tk-kw">return</span> (<span class="tk-kw">int</span>)Math.<span class="tk-fn">floor</span>(x/cellSize) + <span class="tk-str">","</span>
             + (<span class="tk-kw">int</span>)Math.<span class="tk-fn">floor</span>(y/cellSize);
    }
}</code></pre>
          </div>

          <div class="code-footer-bar">
            <span>Tip: Enable <strong>Link Hunter</strong> or <strong>IK X-Ray</strong> to watch the spider inspect code tokens and method names.</span>
            <a class="terrain-link" href="../algolab/index.html">Compare with AlgoLab Big-O →</a>
          </div>
        </div>
      `
    },
    archipelago: {
      tag: "PRESET 03",
      html: `
        <div class="terrain-archipelago">
          <div class="island island-a">
            <p class="island-title">NORTHWEST REEF</p>
            <p class="island-word">VECTOR</p>
          </div>
          <div class="island island-b island-rose">
            <p class="island-title">NORTHEAST NODE</p>
            <p class="island-word">KINEMATICS</p>
          </div>
          <div class="island island-c">
            <p class="island-title">CENTRAL BRIDGE</p>
            <p class="island-word"><a href="../../index.html">HUB ARCHIPELAGO</a></p>
          </div>
          <div class="island island-d island-rose">
            <p class="island-title">WEST STEP</p>
            <p class="island-word">COSINE</p>
          </div>
          <div class="island island-e">
            <p class="island-title">EAST STEP</p>
            <p class="island-word">MATRIX</p>
          </div>
          <div class="island island-f">
            <p class="island-title">SOUTH ATOLL</p>
            <p class="island-word"><a href="../algolab/index.html">ALGOLAB PORTAL</a></p>
          </div>
          <div class="island island-g island-rose">
            <p class="island-title">OUTPOST</p>
            <p class="island-word">GAIT PHASE</p>
          </div>
        </div>
      `
    }
  };

  // --- DOM References ---
  const els = {
    canvas: document.getElementById("crawler-canvas"),
    terrain: document.getElementById("crawler-terrain"),
    langToggle: document.getElementById("lang-toggle"),
    engineStatus: document.getElementById("engine-status"),
    engineStatusText: document.getElementById("engine-status-text"),
    statFootholds: document.getElementById("stat-footholds"),
    statSteps: document.getElementById("stat-steps"),
    statLinks: document.getElementById("stat-links"),
    statSwinging: document.getElementById("stat-swinging"),
    statActiveWord: document.getElementById("stat-active-word"),
    statAngles: document.getElementById("stat-angles"),
    presetBtns: Array.from(document.querySelectorAll(".preset-btn")),
    modeBtns: Array.from(document.querySelectorAll(".mode-btn")),
    legBtns: Array.from(document.querySelectorAll("[data-legs]")),
    gaitBtns: Array.from(document.querySelectorAll("[data-gait]")),
    modeHint: document.getElementById("mode-hint"),
    presetTag: document.getElementById("stage-preset-tag"),
    gaitTag: document.getElementById("stage-gait-tag"),
    customEditor: document.getElementById("custom-editor"),
    customInput: document.getElementById("custom-terrain-input"),
    applyCustomBtn: document.getElementById("apply-custom-btn"),
    sampleCustomBtn: document.getElementById("sample-custom-btn"),
    quickXray: document.getElementById("quick-xray"),
    quickPause: document.getElementById("quick-pause"),
    controlsToggle: document.getElementById("controls-toggle"),
    workspace: document.querySelector(".lab-workspace"),
    sliderSpeed: document.getElementById("slider-speed"),
    valSpeed: document.getElementById("val-speed"),
    sliderStepHeight: document.getElementById("slider-step-height"),
    valStepHeight: document.getElementById("val-step-height"),
    sliderLimbScale: document.getElementById("slider-limb-scale"),
    valLimbScale: document.getElementById("val-limb-scale"),
    sliderElevation: document.getElementById("slider-elevation"),
    valElevation: document.getElementById("val-elevation"),
    toggleXray: document.getElementById("toggle-xray"),
    toggleSilk: document.getElementById("toggle-silk"),
    toggleGlitch: document.getElementById("toggle-glitch"),
    toggleSound: document.getElementById("toggle-sound"),
    btnPause: document.getElementById("btn-pause"),
    btnClearWaypoints: document.getElementById("btn-clear-waypoints"),
    btnReindex: document.getElementById("btn-reindex"),
    indexFeed: document.getElementById("index-feed"),
    feedCount: document.getElementById("feed-count"),
    gaitBars: document.getElementById("gait-bars")
  };

  // --- Lab State ---
  const state = {
    lang: "en",
    preset: "manifesto",
    mode: "roam",
    legCount: 8,
    gait: "tripod",
    paused: false,
    controller: null,
    feedEntries: [],
    lastTelemetryAt: 0,
    customDebounceTimer: null,
    rafId: null
  };

  // Escape HTML safely for user-supplied custom terrain text
  function escapeHtml(raw) {
    return String(raw)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // --- Bilingual UI Update ---
  function applyLanguage(lang) {
    state.lang = lang;
    const dict = I18N[lang] || I18N.en;
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (dict[key] === undefined) return;
      // Allow inline <strong>/<code>/<em> inside mentor cards
      if (dict[key].indexOf("<") !== -1) {
        node.innerHTML = dict[key];
      } else {
        node.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-lang-opt]").forEach((opt) => {
      opt.classList.toggle("is-active", opt.getAttribute("data-lang-opt") === lang);
    });

    updateModeHint();
    syncPauseButtons();
  }

  function updateModeHint() {
    const dict = I18N[state.lang] || I18N.en;
    const keyMap = {
      cursor: "hintCursor",
      waypoint: "hintWaypoint",
      roam: "hintRoam",
      links: "hintLinks"
    };
    if (els.modeHint) {
      els.modeHint.textContent = dict[keyMap[state.mode]] || dict.hintRoam;
    }
  }

  function updateStageMeta() {
    const presetTag =
      state.preset === "custom" ? "PRESET 04" : PRESETS[state.preset]?.tag || "PRESET 01";
    if (els.presetTag) els.presetTag.textContent = presetTag;
    if (els.gaitTag) {
      els.gaitTag.textContent = `${state.legCount} LEG / ${state.gait.toUpperCase()}`;
    }
  }

  function syncPauseButtons() {
    const dict = I18N[state.lang] || I18N.en;
    if (els.engineStatus) {
      els.engineStatus.classList.toggle("is-paused", state.paused);
    }
    if (els.engineStatusText) {
      els.engineStatusText.textContent = state.paused ? dict.statusPaused : dict.statusLive;
    }
    if (els.quickPause) {
      els.quickPause.textContent = state.paused ? dict.btnResume : dict.btnPause;
      els.quickPause.setAttribute("aria-pressed", String(state.paused));
      els.quickPause.classList.toggle("is-active", state.paused);
    }
    if (els.btnPause) {
      els.btnPause.textContent = state.paused ? dict.btnResumeSimulation : dict.btnPauseSimulation;
      els.btnPause.classList.toggle("is-paused", state.paused);
    }
  }

  // --- Terrain Rendering ---
  function renderCustomTerrain(text) {
    const safeText = (text || "").trim() || CUSTOM_SAMPLES[0];
    els.terrain.innerHTML = `
      <article class="terrain-custom">
        <h2 class="custom-heading">Custom DOM Terrain</h2>
        <p class="custom-body">${escapeHtml(safeText)}</p>
        <div class="custom-chip-row">
          <a class="terrain-link" href="../algolab/index.html">AlgoLab Target</a>
          <a class="terrain-link terrain-link-rose" href="../../index.html">Portfolio Hub</a>
          <span class="tag-pill">Live Indexed</span>
        </div>
      </article>
    `;
  }

  function setPreset(presetKey) {
    state.preset = presetKey;
    els.terrain.setAttribute("data-preset", presetKey);

    els.presetBtns.forEach((btn) => {
      const active = btn.getAttribute("data-preset") === presetKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (presetKey === "custom") {
      els.customEditor.hidden = false;
      renderCustomTerrain(els.customInput.value);
    } else {
      els.customEditor.hidden = true;
      els.terrain.innerHTML = PRESETS[presetKey]?.html || PRESETS.manifesto.html;
    }

    updateStageMeta();

    // Clear stale waypoints & re-index new DOM word rects after layout settles
    if (state.controller) {
      state.controller.clearWaypoints();
      requestAnimationFrame(() => {
        if (!state.controller) return;
        state.controller.reindex();
        const rect = els.terrain.getBoundingClientRect();
        const centerDocX = rect.left + window.scrollX + rect.width * 0.5;
        const centerDocY = rect.top + window.scrollY + Math.min(rect.height * 0.4, 220);
        if (state.mode === "cursor" || state.mode === "waypoint") {
          state.controller.setTarget(centerDocX, centerDocY);
        }
      });
    }
  }

  // --- Index Feed (capped at MAX_FEED_ITEMS = 12) ---
  function pushFeedEntry(stepIndex, foothold) {
    if (!foothold || !foothold.text) return;
    const label = String(foothold.text).trim();
    if (!label) return;

    // Avoid spamming identical consecutive word entries
    if (state.feedEntries.length > 0 && state.feedEntries[0].text === label) {
      return;
    }

    const kind = ["word", "link", "heading", "pill"].includes(foothold.kind)
      ? foothold.kind
      : "word";

    state.feedEntries.unshift({
      step: stepIndex,
      text: label.length > 26 ? `${label.slice(0, 25)}…` : label,
      kind,
      href: foothold.href || ""
    });

    if (state.feedEntries.length > MAX_FEED_ITEMS) {
      state.feedEntries.length = MAX_FEED_ITEMS;
    }

    renderFeed();
  }

  function renderFeed() {
    if (!els.indexFeed) return;
    if (els.feedCount) {
      els.feedCount.textContent = `${state.feedEntries.length} / ${MAX_FEED_ITEMS}`;
    }

    if (state.feedEntries.length === 0) {
      const dict = I18N[state.lang] || I18N.en;
      els.indexFeed.innerHTML = `<li class="feed-empty">${escapeHtml(dict.feedWaiting)}</li>`;
      return;
    }

    els.indexFeed.innerHTML = state.feedEntries
      .map((entry) => {
        const titleAttr = entry.href ? ` title="${escapeHtml(entry.href)}"` : "";
        return `
          <li class="feed-item"${titleAttr}>
            <span class="feed-kind kind-${entry.kind}">${entry.kind}</span>
            <span class="feed-word">${escapeHtml(entry.text)}</span>
            <span class="feed-step">#${entry.step}</span>
          </li>
        `;
      })
      .join("");
  }

  // --- Gait Phase Visualizer Cells ---
  function rebuildGaitBars(legCount) {
    if (!els.gaitBars) return;
    const cells = [];
    for (let i = 0; i < legCount; i += 1) {
      const side = i % 2 === 0 ? "L" : "R";
      cells.push(`
        <div class="gait-cell" data-leg-cell="${i}">
          <div class="gait-cell-top">
            <span>${side}${Math.floor(i / 2)}</span>
            <span data-leg-deg="${i}">—°</span>
          </div>
          <div class="gait-track">
            <div class="gait-fill" data-leg-fill="${i}"></div>
          </div>
        </div>
      `);
    }
    els.gaitBars.innerHTML = cells.join("");
  }

  // --- Telemetry Polling Loop ---
  function formatAngle(value) {
    if (typeof value !== "number" || Number.isNaN(value)) return "—";
    return `${Math.round(value)}°`;
  }

  function updateTelemetryUI(timestamp) {
    if (state.controller && timestamp - state.lastTelemetryAt >= TELEMETRY_INTERVAL_MS) {
      state.lastTelemetryAt = timestamp;
      const t = state.controller.getTelemetry();
      if (t) {
        els.statFootholds.textContent = String(t.footholdCount ?? 0);
        els.statSteps.textContent = String(t.stepCount ?? 0);
        els.statLinks.textContent = String(t.visitedLinksCount ?? 0);
        els.statSwinging.textContent = `${t.swingingCount ?? 0} / ${t.legCount ?? state.legCount}`;
        els.statActiveWord.textContent = t.activeWord || t.activeLink || "—";

        const legs = Array.isArray(t.legs) ? t.legs : [];
        if (legs.length >= 2) {
          els.statAngles.textContent =
            `L0 ${formatAngle(legs[0].theta1Deg)}/${formatAngle(legs[0].theta2Deg)} | ` +
            `L1 ${formatAngle(legs[1].theta1Deg)}/${formatAngle(legs[1].theta2Deg)}`;
        } else if (legs.length === 1) {
          els.statAngles.textContent =
            `L0 ${formatAngle(legs[0].theta1Deg)}/${formatAngle(legs[0].theta2Deg)}`;
        }

        // Rebuild gait bar DOM if leg count changed
        if (els.gaitBars && els.gaitBars.children.length !== legs.length) {
          rebuildGaitBars(legs.length);
        }

        for (let i = 0; i < legs.length; i += 1) {
          const leg = legs[i];
          const cell = els.gaitBars?.querySelector(`[data-leg-cell="${i}"]`);
          const degEl = els.gaitBars?.querySelector(`[data-leg-deg="${i}"]`);
          const fillEl = els.gaitBars?.querySelector(`[data-leg-fill="${i}"]`);
          if (!cell) continue;
          cell.classList.toggle("is-swing", Boolean(leg.isStepping));
          if (degEl) degEl.textContent = formatAngle(leg.theta2Deg);
          if (fillEl) {
            const pct = leg.isStepping
              ? Math.max(12, Math.min(100, Math.round((leg.progress || 0) * 100)))
              : 100;
            fillEl.style.width = `${pct}%`;
          }
        }
      }
    }

    state.rafId = requestAnimationFrame(updateTelemetryUI);
  }

  // --- Safe Engine Config Update Helper ---
  function updateCrawlerConfig(partial) {
    if (!state.controller) return;
    state.controller.setConfig(partial);
  }

  // --- Sync X-Ray Quick Pill & Checkbox ---
  function setXray(enabled) {
    const val = Boolean(enabled);
    if (els.toggleXray) els.toggleXray.checked = val;
    if (els.quickXray) {
      els.quickXray.classList.toggle("is-active", val);
      els.quickXray.setAttribute("aria-pressed", String(val));
    }
    updateCrawlerConfig({ xray: val });
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeBtns.forEach((btn) => {
      const active = btn.getAttribute("data-mode") === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    updateModeHint();
    updateCrawlerConfig({ mode });
  }

  function togglePause() {
    if (!state.controller) return;
    state.paused = !state.paused;
    if (state.paused) {
      state.controller.stop();
    } else {
      state.controller.start();
    }
    syncPauseButtons();
  }

  // --- Wire UI Event Listeners ---
  function bindEvents() {
    // Language toggle
    els.langToggle?.addEventListener("click", () => {
      applyLanguage(state.lang === "en" ? "tr" : "en");
    });

    // Terrain preset tabs
    els.presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setPreset(btn.getAttribute("data-preset"));
      });
    });

    // Custom text terrain apply & live debounce
    els.applyCustomBtn?.addEventListener("click", () => {
      renderCustomTerrain(els.customInput.value);
      state.controller?.reindex();
    });

    els.sampleCustomBtn?.addEventListener("click", () => {
      els.customInput.value = CUSTOM_SAMPLES[sampleIdx % CUSTOM_SAMPLES.length];
      sampleIdx += 1;
      renderCustomTerrain(els.customInput.value);
      state.controller?.reindex();
    });

    els.customInput?.addEventListener("input", () => {
      if (state.preset !== "custom") return;
      clearTimeout(state.customDebounceTimer);
      state.customDebounceTimer = setTimeout(() => {
        renderCustomTerrain(els.customInput.value);
        state.controller?.reindex();
      }, 280);
    });

    // Behavior modes
    els.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setMode(btn.getAttribute("data-mode"));
      });
    });

    // Leg count selector
    els.legBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const count = Number(btn.getAttribute("data-legs"));
        state.legCount = count;
        els.legBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-checked", String(active));
        });
        rebuildGaitBars(count);
        updateStageMeta();
        updateCrawlerConfig({ legCount: count });
      });
    });

    // Gait cycle selector
    els.gaitBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const gait = btn.getAttribute("data-gait");
        state.gait = gait;
        els.gaitBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-checked", String(active));
        });
        updateStageMeta();
        updateCrawlerConfig({ gait });
      });
    });

    // Sliders
    els.sliderSpeed?.addEventListener("input", () => {
      const v = Number(els.sliderSpeed.value);
      els.valSpeed.textContent = `${v.toFixed(2)}×`;
      updateCrawlerConfig({ speed: v });
    });

    els.sliderStepHeight?.addEventListener("input", () => {
      const v = Number(els.sliderStepHeight.value);
      els.valStepHeight.textContent = `${v}px`;
      updateCrawlerConfig({ stepHeight: v });
    });

    els.sliderLimbScale?.addEventListener("input", () => {
      const v = Number(els.sliderLimbScale.value);
      els.valLimbScale.textContent = `${v.toFixed(2)}×`;
      updateCrawlerConfig({ limbScale: v });
    });

    els.sliderElevation?.addEventListener("input", () => {
      const v = Number(els.sliderElevation.value);
      els.valElevation.textContent = `${v}px`;
      updateCrawlerConfig({ bodyElevation: v });
    });

    // Toggles
    els.toggleXray?.addEventListener("change", () => setXray(els.toggleXray.checked));
    els.quickXray?.addEventListener("click", () => setXray(!els.toggleXray.checked));

    els.toggleSilk?.addEventListener("change", () => {
      updateCrawlerConfig({ silk: els.toggleSilk.checked });
    });

    els.toggleGlitch?.addEventListener("change", () => {
      updateCrawlerConfig({ glitch: els.toggleGlitch.checked });
    });

    els.toggleSound?.addEventListener("change", () => {
      updateCrawlerConfig({ sound: els.toggleSound.checked });
    });

    // Pause / Resume buttons
    els.btnPause?.addEventListener("click", togglePause);
    els.quickPause?.addEventListener("click", togglePause);

    // Clear waypoints & re-index
    els.btnClearWaypoints?.addEventListener("click", () => {
      state.controller?.clearWaypoints();
    });

    els.btnReindex?.addEventListener("click", () => {
      state.controller?.reindex();
    });

    // Collapsible control deck toggle
    els.controlsToggle?.addEventListener("click", () => {
      const collapsed = els.workspace.classList.toggle("controls-collapsed");
      els.controlsToggle.setAttribute("aria-expanded", String(!collapsed));
      // Terrain width changed — re-index word rects cleanly
      setTimeout(() => state.controller?.reindex(), 60);
    });

    // Stage pointer interactions (links/buttons stay clickable; waypoints drop on empty terrain)
    // Note: in "cursor" mode the engine itself listens to window pointermove and converts
    // clientX/Y to document coordinates, so no extra pointer listener is needed here.
    els.terrain.addEventListener("click", (ev) => {
      if (state.mode !== "waypoint" || !state.controller) return;
      if (ev.target.closest("a, button, input, textarea")) return;
      state.controller.addWaypoint(ev.clientX + window.scrollX, ev.clientY + window.scrollY);
    });
  }

  // --- Bootstrap DOMCrawler Engine ---
  function initCrawler() {
    if (!window.DOMCrawler || typeof window.DOMCrawler.create !== "function") {
      // Wait briefly in case shared/dom-crawler.js finishes loading just after
      let retries = 0;
      const timer = setInterval(() => {
        retries += 1;
        if (window.DOMCrawler && typeof window.DOMCrawler.create === "function") {
          clearInterval(timer);
          initCrawler();
        } else if (retries > 40) {
          clearInterval(timer);
          console.error("[DOMCrawler Lab] window.DOMCrawler failed to load.");
        }
      }, 50);
      return;
    }

    state.controller = window.DOMCrawler.create({
      canvas: els.canvas,
      terrainRoot: els.terrain,
      overlayMode: false,
      legCount: state.legCount,
      gait: state.gait,
      speed: Number(els.sliderSpeed.value),
      stepHeight: Number(els.sliderStepHeight.value),
      limbScale: Number(els.sliderLimbScale.value),
      bodyElevation: Number(els.sliderElevation.value),
      mode: state.mode,
      xray: els.toggleXray.checked,
      silk: els.toggleSilk.checked,
      glitch: els.toggleGlitch.checked,
      sound: els.toggleSound.checked,
      onStep: ({ foothold, telemetry }) => {
        const stepIdx = telemetry?.stepCount ?? 0;
        pushFeedEntry(stepIdx, foothold);
      }
    });

    state.controller.start();
    // Ensure initial DOM foothold indexing catches post-font layout cleanly
    requestAnimationFrame(() => state.controller?.reindex());

    if (!state.rafId) {
      state.rafId = requestAnimationFrame(updateTelemetryUI);
    }
  }

  // --- Initialization ---
  function boot() {
    setPreset("manifesto");
    rebuildGaitBars(state.legCount);
    bindEvents();
    applyLanguage("en");
    syncPauseButtons();
    updateStageMeta();
    initCrawler();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  // Clean up on page unload
  window.addEventListener("beforeunload", () => {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.controller?.destroy();
  });
})();
