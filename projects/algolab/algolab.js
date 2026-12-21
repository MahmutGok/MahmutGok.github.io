/* ==========================================================================
   AlgoLab — Interactive Pathfinding & Sorting Engine
   Pure ES6+ Vanilla JavaScript (zero dependencies, works via file:// & HTTP)

   Key Engineering Concepts Illustrated:
   - Priority Queue / Min-Heap (Öncelik Kuyruğu / Min-Yığın) for A* & Dijkstra
   - FIFO Queue (İlk Giren İlk Çıkar Kuyruk) for BFS
   - LIFO Stack (Son Giren İlk Çıkar Yığın) for DFS & Iterative Maze Carving
   - Manhattan Heuristic (Manhattan Sezgisel Fonksiyonu) for admissible A*
   - Lomuto Partitioning (Bölümleme) & Pivot (Pivot Eleman) for Quick Sort
   - Divide & Conquer Merging (Böl ve Yönet / Birleştirme) for Merge Sort
   - Playback State Machine (Durum Makinesi): idle -> running <-> paused -> finished
   - Frame-Queue + requestAnimationFrame accumulator loop (Kare kuyruğu & animasyon döngüsü)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Bilingual Copy & Algorithm Metadata (EN / TR)
     ------------------------------------------------------------------------ */
  const I18N = {
    en: {
      subtitle: 'Pathfinding & Sorting Studio',
      tabPathfinding: 'Pathfinding Lab',
      tabSorting: 'Sorting Studio',
      lblAlgorithm: 'Algorithm',
      lblBrush: 'Brush',
      lblPatterns: 'Patterns',
      lblPreset: 'Preset',
      lblSpeed: 'Speed',
      lblSize: 'Size',
      lblFrame: 'Frame',
      brushWall: 'Wall',
      brushWeight: 'Weight 5',
      btnMaze: 'Maze',
      btnRandomWalls: 'Random',
      btnWeights: 'Weights',
      btnClearPath: 'Clear Path',
      btnClearWalls: 'Clear Walls',
      btnRun: 'Run',
      btnPause: 'Pause',
      btnResume: 'Resume',
      btnStep: 'Step +1',
      btnReset: 'Reset',
      presetRandom: 'Random',
      presetNearly: 'Nearly Sorted',
      presetReversed: 'Reversed',
      pfVisited: 'Visited Nodes',
      pfLength: 'Path Length',
      pfCost: 'Path Cost',
      pfHint: 'Click or drag to draw walls. Re-click to erase. Drag Start (cyan) or Target (coral) to reposition.',
      legStart: 'Start',
      legTarget: 'Target',
      legWall: 'Wall',
      legWeight: 'Weight (5)',
      legFrontier: 'Frontier',
      legVisited: 'Visited',
      legPath: 'Shortest Path',
      sortComparisons: 'Comparisons',
      sortWrites: 'Swaps / Writes',
      sortItems: 'Array Length',
      sortHint: 'Reset restores the same input snapshot so you can compare different algorithms on identical data.',
      legDefault: 'Unsorted',
      legCompare: 'Comparing',
      legSwap: 'Swapping / Write',
      legPivot: 'Pivot',
      legSorted: 'Sorted',
      cardComplexity: 'Complexity & Properties',
      cardMentor: 'Mentor Note',
      specTime: 'Time',
      specBest: 'Best Time',
      specAvg: 'Average Time',
      specWorst: 'Worst Time',
      specSpace: 'Space',
      specDS: 'Data Structure',
      specWeighted: 'Weighted Costs',
      specOptimal: 'Optimal Path',
      specStability: 'Stability',
      audioOn: 'Audio: On',
      audioOff: 'Audio: Off',
      statusIdle: 'Ready',
      statusRunning: 'Running',
      statusPaused: 'Paused',
      statusFinished: 'Completed',
      statusNotFound: 'No path found'
    },
    tr: {
      subtitle: 'Yol Bulma ve Sıralama Stüdyosu',
      tabPathfinding: 'Yol Bulma',
      tabSorting: 'Sıralama',
      lblAlgorithm: 'Algoritma',
      lblBrush: 'Fırça',
      lblPatterns: 'Desenler',
      lblPreset: 'Ön Ayar',
      lblSpeed: 'Hız',
      lblSize: 'Boyut',
      lblFrame: 'Kare',
      brushWall: 'Duvar',
      brushWeight: 'Ağırlık 5',
      btnMaze: 'Labirent',
      btnRandomWalls: 'Rastgele',
      btnWeights: 'Ağırlıklar',
      btnClearPath: 'Yolu Temizle',
      btnClearWalls: 'Duvarları Sil',
      btnRun: 'Başlat',
      btnPause: 'Duraklat',
      btnResume: 'Devam Et',
      btnStep: 'Adım +1',
      btnReset: 'Sıfırla',
      presetRandom: 'Rastgele',
      presetNearly: 'Neredeyse Sıralı',
      presetReversed: 'Ters Sıralı',
      pfVisited: 'Ziyaret Edilen',
      pfLength: 'Yol Uzunluğu',
      pfCost: 'Yol Maliyeti',
      pfHint: 'Çizmek için tıkla veya sürükle; silmek için tekrar tıkla. Başlangıç (camgöbeği) veya Hedefi (mercan) sürükle.',
      legStart: 'Başlangıç',
      legTarget: 'Hedef',
      legWall: 'Duvar',
      legWeight: 'Ağırlık (5)',
      legFrontier: 'Sınır (Frontier)',
      legVisited: 'Ziyaret Edilen',
      legPath: 'En Kısa Yol',
      sortComparisons: 'Karşılaştırma',
      sortWrites: 'Takas / Yazma',
      sortItems: 'Dizi Uzunluğu',
      sortHint: 'Sıfırla aynı başlangıç dizisini geri yükler; farklı algoritmaları aynı veri üzerinde kıyaslayabilirsin.',
      legDefault: 'Sırasız',
      legCompare: 'Karşılaştırma',
      legSwap: 'Takas / Yazma',
      legPivot: 'Pivot',
      legSorted: 'Sıralı',
      cardComplexity: 'Karmaşıklık ve Özellikler',
      cardMentor: 'Mentor Notu',
      specTime: 'Zaman',
      specBest: 'En İyi Zaman',
      specAvg: 'Ortalama Zaman',
      specWorst: 'En Kötü Zaman',
      specSpace: 'Bellek',
      specDS: 'Veri Yapısı',
      specWeighted: 'Ağırlıklı Maliyet',
      specOptimal: 'Optimal Yol',
      specStability: 'Kararlılık',
      audioOn: 'Ses: Açık',
      audioOff: 'Ses: Kapalı',
      statusIdle: 'Hazır',
      statusRunning: 'Çalışıyor',
      statusPaused: 'Duraklatıldı',
      statusFinished: 'Tamamlandı',
      statusNotFound: 'Yol bulunamadı'
    }
  };

  const PF_INFO = {
    astar: {
      tag: 'A* · Manhattan',
      time: 'O((V + E) log V)',
      space: 'O(V)',
      ds: { en: 'Priority Queue (Min-Heap)', tr: 'Öncelik Kuyruğu (Min-Heap)' },
      weighted: { en: 'Yes (cost = 1 or 5)', tr: 'Evet (maliyet = 1 veya 5)' },
      optimal: { en: 'Yes (admissible h)', tr: 'Evet (kabul edilebilir h)' },
      mentor: {
        en: 'A* scores every candidate cell with f(n) = g(n) + h(n), where g(n) is the exact cost paid so far and h(n) is the Manhattan distance to the target. Because h never overestimates the real cost on a 4-direction grid, A* reaches the optimal weighted path while exploring far fewer cells than Dijkstra.',
        tr: 'A* her aday hücreyi f(n) = g(n) + h(n) formülüyle puanlar: g(n) şimdiye kadar ödenen gerçek maliyet, h(n) ise hedefe olan Manhattan uzaklığıdır. 4 yönlü ızgarada h gerçek maliyeti asla aşmadığı için (admissible / kabul edilebilir) A* en kısa ağırlıklı yolu Dijkstra’dan çok daha az hücre gezerek bulur.'
      },
      terms: {
        en: 'Terms: heuristic / sezgisel · priority queue / öncelik kuyruğu · admissible / kabul edilebilir · frontier / sınır kümesi',
        tr: 'Terimler: heuristic / sezgisel · priority queue / öncelik kuyruğu · admissible / kabul edilebilir · frontier / sınır kümesi'
      }
    },
    dijkstra: {
      tag: 'Dijkstra · Uniform Cost',
      time: 'O((V + E) log V)',
      space: 'O(V)',
      ds: { en: 'Priority Queue (Min-Heap)', tr: 'Öncelik Kuyruğu (Min-Heap)' },
      weighted: { en: 'Yes (cost = 1 or 5)', tr: 'Evet (maliyet = 1 veya 5)' },
      optimal: { en: 'Yes (non-negative weights)', tr: 'Evet (negatif olmayan ağırlık)' },
      mentor: {
        en: 'Dijkstra expands whichever unvisited cell has the lowest accumulated cost g(n) from the start. Without a heuristic to pull it toward the target, it sweeps outward like a contour wave—slower than A*, yet guaranteed to find the minimum-cost route across weighted terrain.',
        tr: 'Dijkstra başlangıçtan itibaren en düşük toplam maliyete g(n) sahip hücreyi seçerek ilerler. Hedefe yönelten bir sezgisel (heuristic) kullanmadığı için eş-maliyet dalgası gibi dışa yayılır; A*’dan fazla hücre gezer ama ağırlıklı zeminde en ucuz rotayı kesin olarak bulur.'
      },
      terms: {
        en: 'Terms: priority queue / öncelik kuyruğu · edge relaxation / kenar gevşetme · shortest path / en kısa yol',
        tr: 'Terimler: priority queue / öncelik kuyruğu · edge relaxation / kenar gevşetme · shortest path / en kısa yol'
      }
    },
    bfs: {
      tag: 'BFS · Unweighted',
      time: 'O(V + E)',
      space: 'O(V)',
      ds: { en: 'Queue (FIFO)', tr: 'Kuyruk (FIFO)' },
      weighted: { en: 'No (ignores weight 5)', tr: 'Hayır (ağırlık 5 yok sayılır)' },
      optimal: { en: 'Steps only (unweighted)', tr: 'Yalnızca adım sayısı (ağırlıksız)' },
      mentor: {
        en: 'Breadth-First Search explores the grid layer by layer using a FIFO queue. Every step is treated equally, so BFS minimizes the number of steps—not total weight cost. Try painting a Weight 5 patch and compare BFS Path Cost against Dijkstra or A*.',
        tr: 'Genişlik Öncelikli Arama (BFS), FIFO kuyruk (queue) kullanarak ızgarayı katman katman tarar. Her adımı eşit maliyetli saydığı için ağırlık maliyetini değil, adım sayısını en aza indirir. Ağırlık 5 boyayıp BFS Path Cost değerini Dijkstra ve A* ile karşılaştır!'
      },
      terms: {
        en: 'Terms: queue / kuyruk · FIFO / ilk giren ilk çıkar · breadth-first / genişlik öncelikli',
        tr: 'Terimler: queue / kuyruk · FIFO / ilk giren ilk çıkar · breadth-first / genişlik öncelikli'
      }
    },
    dfs: {
      tag: 'DFS · Unweighted',
      time: 'O(V + E)',
      space: 'O(V)',
      ds: { en: 'Stack (LIFO)', tr: 'Yığın (LIFO)' },
      weighted: { en: 'No', tr: 'Hayır' },
      optimal: { en: 'No', tr: 'Hayır' },
      mentor: {
        en: 'Depth-First Search dives as far as possible down one branch using a LIFO stack before backtracking at dead ends. It uses the same stack idea as maze generation, so it finds *a* path quickly in open corridors—but rarely the shortest path.',
        tr: 'Derinlik Öncelikli Arama (DFS), LIFO yığın (stack) kullanarak bir koridor boyunca gidebildiği kadar derine iner ve çıkmazda geri döner (backtracking). Labirent üretimiyle aynı mantığı kullanır; bir yol bulabilir ama çoğu zaman en kısa yolu garanti etmez.'
      },
      terms: {
        en: 'Terms: stack / yığın · LIFO / son giren ilk çıkar · backtracking / geri izleme',
        tr: 'Terimler: stack / yığın · LIFO / son giren ilk çıkar · backtracking / geri izleme'
      }
    }
  };

  const SORT_INFO = {
    quick: {
      tag: 'Quick Sort · Lomuto',
      best: 'O(n log n)',
      avg: 'O(n log n)',
      worst: 'O(n²)',
      space: 'O(log n)',
      stable: { en: 'Unstable', tr: 'Kararsız' },
      mentor: {
        en: 'Quick Sort picks a pivot element (the rightmost bar here) and partitions the slice so smaller values move left and larger values move right, then recursively sorts both sides. Try the Reversed preset to see how a naive last-element pivot triggers worst-case O(n²) work.',
        tr: 'Quick Sort bir pivot eleman seçer (burada en sağdaki çubuk) ve diziyi bölümleyerek (partitioning) küçükleri sola, büyükleri sağa taşır; ardından iki parçayı ayrı ayrı sıralar. Ters Sıralı (Reversed) ön ayarında son eleman pivotunun O(n²) en kötü duruma nasıl düştüğünü gözlemle.'
      },
      terms: {
        en: 'Terms: partitioning / bölümleme · pivot / pivot eleman · divide and conquer / böl ve yönet · in-place / yerinde',
        tr: 'Terimler: partitioning / bölümleme · pivot / pivot eleman · divide and conquer / böl ve yönet · in-place / yerinde'
      }
    },
    merge: {
      tag: 'Merge Sort · Top-Down',
      best: 'O(n log n)',
      avg: 'O(n log n)',
      worst: 'O(n log n)',
      space: 'O(n)',
      stable: { en: 'Stable', tr: 'Kararlı' },
      mentor: {
        en: 'Merge Sort splits the array in half recursively until every slice has 1 element, then merges pairs of sorted slices back in order. Its extra O(n) buffer buys rock-solid O(n log n) performance even on Reversed input.',
        tr: 'Merge Sort diziyi her parça 1 eleman kalana dek ikiye böler ve sıralı parçaları düzenli şekilde birleştirir (merge). Ekstra O(n) bellek (buffer) kullanır, ancak Ters Sıralı veride bile istikrarlı O(n log n) hız sunar.'
      },
      terms: {
        en: 'Terms: merging / birleştirme · divide and conquer / böl ve yönet · stability / kararlılık · auxiliary array / yardımcı dizi',
        tr: 'Terimler: merging / birleştirme · divide and conquer / böl ve yönet · stability / kararlılık · auxiliary array / yardımcı dizi'
      }
    },
    insertion: {
      tag: 'Insertion Sort',
      best: 'O(n)',
      avg: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      stable: { en: 'Stable', tr: 'Kararlı' },
      mentor: {
        en: 'Insertion Sort builds a sorted prefix on the left one element at a time, shifting larger elements right until the key fits. Try the Nearly Sorted preset—when few elements are out of place, Insertion Sort finishes near O(n).',
        tr: 'Insertion Sort solda giderek büyüyen sıralı bir ön ek oluşturur ve her yeni anahtar elemanı (key) uygun yerine kaydırarak yerleştirir. Neredeyse Sıralı (Nearly Sorted) ön ayarında neredeyse O(n) hızında tamamlandığını gör.'
      },
      terms: {
        en: 'Terms: sorted prefix / sıralı ön ek · shifting / kaydırma · adaptive / uyarlanabilir · in-place / yerinde',
        tr: 'Terimler: sorted prefix / sıralı ön ek · shifting / kaydırma · adaptive / uyarlanabilir · in-place / yerinde'
      }
    },
    selection: {
      tag: 'Selection Sort',
      best: 'O(n²)',
      avg: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      stable: { en: 'Unstable', tr: 'Kararsız' },
      mentor: {
        en: 'Selection Sort scans the entire unsorted suffix to find the minimum element and performs just one swap per pass. Total comparisons never shrink—even on Nearly Sorted arrays—but writes stay at most O(n).',
        tr: 'Selection Sort her turda sırasız bölümün tamamını tarayarak en küçük elemanı bulur ve yalnızca tek bir takas (swap) yapar. Karşılaştırma sayısı sıralı dizide bile O(n²) kalır, fakat yazma/takas sayısı en fazla O(n) olur.'
      },
      terms: {
        en: 'Terms: minimum scan / minimum tarama · swap / takas · in-place / yerinde',
        tr: 'Terimler: minimum scan / minimum tarama · swap / takas · in-place / yerinde'
      }
    },
    bubble: {
      tag: 'Bubble Sort · Early Exit',
      best: 'O(n)',
      avg: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      stable: { en: 'Stable', tr: 'Kararlı' },
      mentor: {
        en: 'Bubble Sort repeatedly compares adjacent pairs and swaps them if they are out of order, pushing the largest unsorted value to the right edge each pass. With an early-exit flag, it stops immediately if a full pass completes with zero swaps.',
        tr: 'Bubble Sort komşu eleman çiftlerini karşılaştırıp sırası bozuksa takas eder; her turda en büyük sırasız değer sağ uca taşınır. Erken çıkış (early-exit) bayrağı sayesinde hiç takas yapılmayan bir turda hemen durur.'
      },
      terms: {
        en: 'Terms: adjacent swap / komşu takası · early exit / erken çıkış · pass / tur',
        tr: 'Terimler: adjacent swap / komşu takası · early exit / erken çıkış · pass / tur'
      }
    }
  };

  /* ------------------------------------------------------------------------
     2. Shared App State & Safe LocalStorage Helpers
     ------------------------------------------------------------------------ */
  let currentLang = 'en';
  let currentMode = 'pathfinding';

  try {
    const savedLang = window.localStorage.getItem('algolab_lang');
    if (savedLang === 'en' || savedLang === 'tr') {
      currentLang = savedLang;
    }
  } catch (_) {
    // Ignore storage errors under strict file:// policies
  }

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
  }

  /* ------------------------------------------------------------------------
     3. Min-Heap Priority Queue (Öncelik Kuyruğu / Min-Yığın)
        O(log n) push & pop for A* and Dijkstra
     ------------------------------------------------------------------------ */
  class MinHeap {
    constructor(compareFn) {
      this.data = [];
      this.compare = compareFn;
    }

    get size() {
      return this.data.length;
    }

    push(item) {
      this.data.push(item);
      this._siftUp(this.data.length - 1);
    }

    pop() {
      if (this.data.length === 0) return null;
      const top = this.data[0];
      const last = this.data.pop();
      if (this.data.length > 0) {
        this.data[0] = last;
        this._siftDown(0);
      }
      return top;
    }

    _siftUp(index) {
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (this.compare(this.data[index], this.data[parent]) < 0) {
          const tmp = this.data[index];
          this.data[index] = this.data[parent];
          this.data[parent] = tmp;
          index = parent;
        } else {
          break;
        }
      }
    }

    _siftDown(index) {
      const n = this.data.length;
      while (true) {
        const left = (index << 1) + 1;
        const right = left + 1;
        let smallest = index;

        if (left < n && this.compare(this.data[left], this.data[smallest]) < 0) {
          smallest = left;
        }
        if (right < n && this.compare(this.data[right], this.data[smallest]) < 0) {
          smallest = right;
        }
        if (smallest !== index) {
          const tmp = this.data[index];
          this.data[index] = this.data[smallest];
          this.data[smallest] = tmp;
          index = smallest;
        } else {
          break;
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     4. Optional Web Audio API Synthesizer (Safe against autoplay blocks)
     ------------------------------------------------------------------------ */
  const SoundEngine = {
    enabled: false,
    ctx: null,
    lastToneAt: 0,

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext();
      }
      return this.enabled;
    },

    ensureContext() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          this.enabled = false;
          return null;
        }
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch (_) {
        this.enabled = false;
        return null;
      }
    },

    playTone(value, minVal, maxVal, kind) {
      if (!this.enabled) return;
      const nowMs = performance.now();
      // Gentle throttle prevents harsh buzzing at maximum playback speed
      if (nowMs - this.lastToneAt < 28) return;
      this.lastToneAt = nowMs;

      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      try {
        const ratio = Math.max(0, Math.min(1, (value - minVal) / Math.max(1, maxVal - minVal)));
        const freq = 190 + ratio * 520;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;

        osc.type = kind === 'swap' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const peak = kind === 'sorted' ? 0.045 : 0.032;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
      } catch (_) {
        // Silently ignore audio errors
      }
    }
  };

  /* ------------------------------------------------------------------------
     5. Reusable Frame-Queue Playback Controller (Durum Makinesi)
        Uses requestAnimationFrame + time accumulator for jitter-free control
     ------------------------------------------------------------------------ */
  function createPlaybackController(opts) {
    let state = 'idle'; // 'idle' | 'running' | 'paused' | 'finished' | 'not-found'
    let frames = [];
    let cursor = 0;
    let rafId = null;
    let lastTimestamp = 0;
    let accumulator = 0;

    function getIntervalMs() {
      const speed = Number(opts.getSpeed());
      // Map slider 1..100 nonlinearly so slow end is great for learning
      // and high end finishes large grids/arrays crisply
      const normalized = (speed - 1) / 99;
      return opts.maxDelayMs * Math.pow(opts.minDelayMs / opts.maxDelayMs, normalized);
    }

    function getBatchSize() {
      const speed = Number(opts.getSpeed());
      if (speed >= 95) return opts.maxBatch;
      if (speed >= 85) return Math.max(2, Math.round(opts.maxBatch * 0.5));
      return 1;
    }

    function setState(nextState) {
      state = nextState;
      opts.onStateChange(state, cursor, frames.length);
    }

    function cancelLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = 0;
      accumulator = 0;
    }

    function applyNextFrame(fromStep) {
      if (cursor >= frames.length) {
        cancelLoop();
        const finalFrame = frames[frames.length - 1];
        setState(finalFrame && finalFrame.found === false ? 'not-found' : 'finished');
        return false;
      }

      const frame = frames[cursor];
      cursor += 1;
      opts.onFrame(frame, cursor, frames.length, fromStep);

      if (cursor >= frames.length) {
        cancelLoop();
        setState(frame && frame.found === false ? 'not-found' : 'finished');
        return false;
      }
      return true;
    }

    function tick(timestamp) {
      if (state !== 'running') return;

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }
      const delta = Math.min(80, timestamp - lastTimestamp);
      lastTimestamp = timestamp;
      accumulator += delta;

      const interval = getIntervalMs();
      const batch = getBatchSize();

      if (accumulator >= interval) {
        const steps = Math.min(batch, Math.max(1, Math.floor(accumulator / interval)));
        accumulator = accumulator % interval;
        for (let i = 0; i < steps; i += 1) {
          if (!applyNextFrame(false)) return;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    return {
      getState: () => state,
      getProgress: () => ({ cursor, total: frames.length }),

      load(newFrames) {
        cancelLoop();
        frames = newFrames;
        cursor = 0;
      },

      start(newFrames) {
        cancelLoop();
        if (newFrames) {
          frames = newFrames;
          cursor = 0;
        }
        if (frames.length === 0) {
          setState('finished');
          return;
        }
        setState('running');
        rafId = requestAnimationFrame(tick);
      },

      pause() {
        if (state !== 'running') return;
        cancelLoop();
        setState('paused');
      },

      resume() {
        if (state !== 'paused') return;
        setState('running');
        rafId = requestAnimationFrame(tick);
      },

      step(buildFramesFn) {
        if (state === 'running') {
          this.pause();
        }
        if (state === 'idle' || state === 'finished' || state === 'not-found') {
          const built = buildFramesFn();
          this.load(built);
          setState('paused');
        }
        applyNextFrame(true);
      },

      reset() {
        cancelLoop();
        frames = [];
        cursor = 0;
        setState('idle');
      }
    };
  }

  /* ------------------------------------------------------------------------
     6. MODE 1 — 2D Grid Pathfinding Lab
     ------------------------------------------------------------------------ */
  const pf = {
    rows: 19,
    cols: 41,
    tier: 'desktop',
    algo: 'astar',
    brush: 'wall',
    grid: [], // 0 = empty, 1 = wall, 2 = weight(5)
    cells: [], // flat array of DOM elements
    start: { r: 9, c: 7 },
    target: { r: 9, c: 33 },
    metrics: { visited: 0, length: 0, cost: 0 },
    pointer: {
      active: false,
      mode: null, // 'draw' | 'erase' | 'drag-start' | 'drag-target'
      brushValue: 1,
      lastKey: null
    },
    els: {}
  };

  function getGridTier() {
    const w = window.innerWidth;
    if (w >= 920) return { name: 'desktop', rows: 19, cols: 41 };
    if (w >= 560) return { name: 'tablet', rows: 17, cols: 27 };
    return { name: 'mobile', rows: 15, cols: 17 };
  }

  function cellIndex(r, c) {
    return r * pf.cols + c;
  }

  function inBounds(r, c) {
    return r >= 0 && r < pf.rows && c >= 0 && c < pf.cols;
  }

  function isStart(r, c) {
    return r === pf.start.r && c === pf.start.c;
  }

  function isTarget(r, c) {
    return r === pf.target.r && c === pf.target.c;
  }

  function cellCost(r, c) {
    return pf.grid[r][c] === 2 ? 5 : 1;
  }

  function buildPathfindingGrid(tierInfo) {
    pf.tier = tierInfo.name;
    pf.rows = tierInfo.rows;
    pf.cols = tierInfo.cols;

    pf.grid = Array.from({ length: pf.rows }, () => new Array(pf.cols).fill(0));
    pf.start = { r: Math.floor(pf.rows / 2), c: Math.max(1, Math.floor(pf.cols * 0.18)) };
    pf.target = { r: Math.floor(pf.rows / 2), c: Math.min(pf.cols - 2, Math.floor(pf.cols * 0.82)) };

    // Keep start/target on odd coordinates for clean recursive-backtracking mazes
    if (pf.start.r % 2 === 0) pf.start.r = Math.max(1, pf.start.r - 1);
    if (pf.start.c % 2 === 0) pf.start.c = Math.max(1, pf.start.c - 1);
    if (pf.target.r % 2 === 0) pf.target.r = Math.max(1, pf.target.r - 1);
    if (pf.target.c % 2 === 0) pf.target.c = Math.min(pf.cols - 2, pf.target.c - 1);

    pf.els.grid.style.setProperty('--pf-cols', String(pf.cols));
    pf.els.grid.style.setProperty('--pf-rows', String(pf.rows));
    pf.els.dims.textContent = `${pf.rows} × ${pf.cols}`;

    const frag = document.createDocumentFragment();
    pf.cells = new Array(pf.rows * pf.cols);

    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        const el = document.createElement('div');
        el.className = 'pf-cell';
        el.dataset.r = String(r);
        el.dataset.c = String(c);
        el.setAttribute('role', 'gridcell');
        pf.cells[cellIndex(r, c)] = el;
        frag.appendChild(el);
      }
    }

    pf.els.grid.innerHTML = '';
    pf.els.grid.appendChild(frag);
    paintDefaultDemoObstacle();
    syncAllCellsDOM();
    resetPfMetrics();
  }

  /* Places a small educational obstacle wall + weight patch on first load
     so users immediately see the difference between BFS, A*, and Dijkstra */
  function paintDefaultDemoObstacle() {
    const midC = Math.floor(pf.cols / 2);
    const topR = Math.max(2, Math.floor(pf.rows * 0.22));
    const botR = Math.min(pf.rows - 3, Math.floor(pf.rows * 0.78));

    for (let r = topR; r <= botR; r += 1) {
      if (r === topR + 1 || r === botR) continue;
      if (!isStart(r, midC) && !isTarget(r, midC)) {
        pf.grid[r][midC] = 1;
      }
    }

    // Small weight-5 patch near the upper gap to illustrate weighted routing
    for (let r = topR; r <= topR + 2; r += 1) {
      for (let c = midC - 2; c <= midC + 2; c += 1) {
        if (inBounds(r, c) && pf.grid[r][c] === 0 && !isStart(r, c) && !isTarget(r, c)) {
          pf.grid[r][c] = 2;
        }
      }
    }
  }

  function syncCellDOM(r, c) {
    const el = pf.cells[cellIndex(r, c)];
    if (!el) return;
    el.classList.remove('wall', 'weight', 'start', 'target', 'frontier', 'visited', 'path');

    if (isStart(r, c)) {
      el.classList.add('start');
    } else if (isTarget(r, c)) {
      el.classList.add('target');
    } else if (pf.grid[r][c] === 1) {
      el.classList.add('wall');
    } else if (pf.grid[r][c] === 2) {
      el.classList.add('weight');
    }
  }

  function syncAllCellsDOM() {
    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        syncCellDOM(r, c);
      }
    }
  }

  function clearPathClasses() {
    for (let i = 0; i < pf.cells.length; i += 1) {
      pf.cells[i].classList.remove('frontier', 'visited', 'path');
    }
    resetPfMetrics();
  }

  function resetPfMetrics() {
    pf.metrics = { visited: 0, length: 0, cost: 0 };
    pf.els.mVisited.textContent = '0';
    pf.els.mLength.textContent = '0';
    pf.els.mCost.textContent = '0';
    pf.els.mFrame.textContent = '0 / 0';
  }

  function clearAllWalls() {
    pfController.reset();
    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        pf.grid[r][c] = 0;
      }
    }
    syncAllCellsDOM();
    resetPfMetrics();
  }

  /* Iterative Recursive Backtracking Maze Generator (Özyinelemeli Geri İzleme)
     Uses an explicit LIFO stack so deep grids never risk call-stack overflow. */
  function generateMaze() {
    pfController.reset();
    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        pf.grid[r][c] = 1;
      }
    }

    const startR = pf.start.r % 2 === 1 ? pf.start.r : 1;
    const startC = pf.start.c % 2 === 1 ? pf.start.c : 1;
    const visited = Array.from({ length: pf.rows }, () => new Array(pf.cols).fill(false));
    const stack = [{ r: startR, c: startC }];
    visited[startR][startC] = true;
    pf.grid[startR][startC] = 0;

    const dirs = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2]
    ];

    while (stack.length > 0) {
      const curr = stack[stack.length - 1];
      const neighbors = [];

      for (const [dr, dc] of dirs) {
        const nr = curr.r + dr;
        const nc = curr.c + dc;
        if (nr > 0 && nr < pf.rows - 1 && nc > 0 && nc < pf.cols - 1 && !visited[nr][nc]) {
          neighbors.push({ nr, nc, mr: curr.r + dr / 2, mc: curr.c + dc / 2 });
        }
      }

      if (neighbors.length === 0) {
        stack.pop();
        continue;
      }

      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      visited[pick.nr][pick.nc] = true;
      pf.grid[pick.mr][pick.mc] = 0;
      pf.grid[pick.nr][pick.nc] = 0;
      stack.push({ r: pick.nr, c: pick.nc });
    }

    // Guarantee Start & Target cells and one adjacent tile remain clear
    pf.grid[pf.start.r][pf.start.c] = 0;
    pf.grid[pf.target.r][pf.target.c] = 0;
    openNeighbor(pf.start.r, pf.start.c);
    openNeighbor(pf.target.r, pf.target.c);

    // Add a few extra loops for richer pathfinding comparisons
    const extraOpenings = Math.max(4, Math.floor((pf.rows * pf.cols) / 90));
    for (let i = 0; i < extraOpenings; i += 1) {
      const rr = 1 + Math.floor(Math.random() * (pf.rows - 2));
      const cc = 1 + Math.floor(Math.random() * (pf.cols - 2));
      pf.grid[rr][cc] = 0;
    }

    syncAllCellsDOM();
    resetPfMetrics();
  }

  function openNeighbor(r, c) {
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && pf.grid[nr][nc] === 0) return;
    }
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        pf.grid[nr][nc] = 0;
        return;
      }
    }
  }

  function generateRandomObstacles() {
    pfController.reset();
    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        if (isStart(r, c) || isTarget(r, c)) {
          pf.grid[r][c] = 0;
          continue;
        }
        const nearEndpoint =
          Math.abs(r - pf.start.r) + Math.abs(c - pf.start.c) <= 1 ||
          Math.abs(r - pf.target.r) + Math.abs(c - pf.target.c) <= 1;
        pf.grid[r][c] = !nearEndpoint && Math.random() < 0.28 ? 1 : 0;
      }
    }
    syncAllCellsDOM();
    resetPfMetrics();
  }

  function generateWeightedTerrain() {
    pfController.reset();
    const numPatches = Math.max(2, Math.floor(pf.cols / 10));
    for (let r = 0; r < pf.rows; r += 1) {
      for (let c = 0; c < pf.cols; c += 1) {
        if (pf.grid[r][c] === 2) pf.grid[r][c] = 0;
      }
    }

    for (let p = 0; p < numPatches; p += 1) {
      const cr = 1 + Math.floor(Math.random() * (pf.rows - 2));
      const cc = 2 + Math.floor(Math.random() * (pf.cols - 4));
      const radius = 2 + Math.floor(Math.random() * 2);

      for (let r = cr - radius; r <= cr + radius; r += 1) {
        for (let c = cc - radius; c <= cc + radius; c += 1) {
          if (!inBounds(r, c) || isStart(r, c) || isTarget(r, c)) continue;
          if (pf.grid[r][c] === 1) continue;
          const dist = Math.hypot(r - cr, c - cc);
          if (dist <= radius + (Math.random() * 0.6 - 0.3)) {
            pf.grid[r][c] = 2;
          }
        }
      }
    }

    syncAllCellsDOM();
    resetPfMetrics();
  }

  /* 4-directional neighbor traversal (Up, Right, Down, Left) */
  const DIRS = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1]
  ];

  function reconstructPath(parentMap, startKey, targetKey) {
    const path = [];
    let current = targetKey;
    while (current !== undefined && current !== null) {
      const r = Math.floor(current / pf.cols);
      const c = current % pf.cols;
      path.push({ r, c });
      if (current === startKey) break;
      current = parentMap.get(current);
    }
    path.reverse();
    return path;
  }

  /* Computes the deterministic frame trace for the selected pathfinding algorithm */
  function computePathfindingFrames() {
    const frames = [];
    const total = pf.rows * pf.cols;
    const startKey = cellIndex(pf.start.r, pf.start.c);
    const targetKey = cellIndex(pf.target.r, pf.target.c);
    const parent = new Map();
    const visited = new Uint8Array(total);
    let visitedCount = 0;
    let found = false;

    if (pf.algo === 'bfs') {
      // BFS uses a FIFO Queue (İlk Giren İlk Çıkar Kuyruk)
      const queue = [startKey];
      const enqueued = new Uint8Array(total);
      enqueued[startKey] = 1;
      let head = 0;

      while (head < queue.length) {
        const key = queue[head];
        head += 1;
        const r = Math.floor(key / pf.cols);
        const c = key % pf.cols;

        if (visited[key]) continue;
        visited[key] = 1;
        visitedCount += 1;
        frames.push({ type: 'visit', r, c, visitedCount });

        if (key === targetKey) {
          found = true;
          break;
        }

        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc) || pf.grid[nr][nc] === 1) continue;
          const nKey = cellIndex(nr, nc);
          if (!enqueued[nKey]) {
            enqueued[nKey] = 1;
            parent.set(nKey, key);
            queue.push(nKey);
            frames.push({ type: 'frontier', r: nr, c: nc });
          }
        }
      }
    } else if (pf.algo === 'dfs') {
      // DFS uses a LIFO Stack (Son Giren İlk Çıkar Yığın)
      const stack = [startKey];

      while (stack.length > 0) {
        const key = stack.pop();
        if (visited[key]) continue;
        const r = Math.floor(key / pf.cols);
        const c = key % pf.cols;
        visited[key] = 1;
        visitedCount += 1;
        frames.push({ type: 'visit', r, c, visitedCount });

        if (key === targetKey) {
          found = true;
          break;
        }

        // Push in reverse so preferred order visually starts Up -> Right -> Down -> Left
        for (let i = DIRS.length - 1; i >= 0; i -= 1) {
          const nr = r + DIRS[i][0];
          const nc = c + DIRS[i][1];
          if (!inBounds(nr, nc) || pf.grid[nr][nc] === 1) continue;
          const nKey = cellIndex(nr, nc);
          if (!visited[nKey]) {
            if (!parent.has(nKey)) {
              parent.set(nKey, key);
            }
            stack.push(nKey);
            frames.push({ type: 'frontier', r: nr, c: nc });
          }
        }
      }
    } else {
      // A* and Dijkstra share the Min-Heap Priority Queue pattern.
      // Dijkstra sets heuristic h = 0; A* adds admissible Manhattan distance.
      const useHeuristic = pf.algo === 'astar';
      const gScore = new Float64Array(total).fill(Infinity);
      gScore[startKey] = 0;
      let seq = 0;

      const heuristic = (r, c) =>
        useHeuristic ? Math.abs(r - pf.target.r) + Math.abs(c - pf.target.c) : 0;

      const openHeap = new MinHeap((a, b) => {
        if (a.f !== b.f) return a.f - b.f;
        if (a.h !== b.h) return a.h - b.h;
        return a.seq - b.seq;
      });

      const startH = heuristic(pf.start.r, pf.start.c);
      openHeap.push({ key: startKey, f: startH, h: startH, seq: seq++ });

      while (openHeap.size > 0) {
        const node = openHeap.pop();
        if (visited[node.key]) continue;

        const r = Math.floor(node.key / pf.cols);
        const c = node.key % pf.cols;
        visited[node.key] = 1;
        visitedCount += 1;
        frames.push({ type: 'visit', r, c, visitedCount });

        if (node.key === targetKey) {
          found = true;
          break;
        }

        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc) || pf.grid[nr][nc] === 1) continue;
          const nKey = cellIndex(nr, nc);
          if (visited[nKey]) continue;

          // Edge relaxation (kenar gevşetme)
          const tentativeG = gScore[node.key] + cellCost(nr, nc);
          if (tentativeG < gScore[nKey]) {
            gScore[nKey] = tentativeG;
            parent.set(nKey, node.key);
            const h = heuristic(nr, nc);
            openHeap.push({ key: nKey, f: tentativeG + h, h, seq: seq++ });
            frames.push({ type: 'frontier', r: nr, c: nc });
          }
        }
      }
    }

    if (found) {
      const path = reconstructPath(parent, startKey, targetKey);
      let runningCost = 0;
      for (let i = 0; i < path.length; i += 1) {
        const { r, c } = path[i];
        if (i > 0) {
          runningCost += cellCost(r, c);
        }
        frames.push({
          type: 'path',
          r,
          c,
          pathLen: i,
          pathCost: runningCost,
          found: true
        });
      }
    } else {
      frames.push({ type: 'done', found: false, visitedCount });
    }

    return frames;
  }

  const pfController = createPlaybackController({
    getSpeed: () => pf.els.speed.value,
    minDelayMs: 6,
    maxDelayMs: 140,
    maxBatch: 8,
    onStateChange(state, cursor, total) {
      updateStatusPill(pf.els.status, pf.els.statusText, state);
      pf.els.mFrame.textContent = `${cursor} / ${total}`;

      if (state === 'running') {
        pf.els.pause.disabled = false;
        pf.els.pause.textContent = t('btnPause');
      } else if (state === 'paused') {
        pf.els.pause.disabled = false;
        pf.els.pause.textContent = t('btnResume');
      } else {
        pf.els.pause.disabled = true;
        pf.els.pause.textContent = t('btnPause');
      }
    },
    onFrame(frame, cursor, total) {
      pf.els.mFrame.textContent = `${cursor} / ${total}`;
      if (frame.type === 'frontier') {
        const el = pf.cells[cellIndex(frame.r, frame.c)];
        if (el && !el.classList.contains('start') && !el.classList.contains('target') && !el.classList.contains('visited')) {
          el.classList.add('frontier');
        }
      } else if (frame.type === 'visit') {
        const el = pf.cells[cellIndex(frame.r, frame.c)];
        if (el && !el.classList.contains('start') && !el.classList.contains('target')) {
          el.classList.remove('frontier');
          el.classList.add('visited');
        }
        pf.metrics.visited = frame.visitedCount;
        pf.els.mVisited.textContent = String(frame.visitedCount);
      } else if (frame.type === 'path') {
        const el = pf.cells[cellIndex(frame.r, frame.c)];
        if (el && !el.classList.contains('start') && !el.classList.contains('target')) {
          el.classList.remove('frontier');
          el.classList.add('path');
        }
        pf.metrics.length = frame.pathLen;
        pf.metrics.cost = frame.pathCost;
        pf.els.mLength.textContent = String(frame.pathLen);
        pf.els.mCost.textContent = String(frame.pathCost);
      }
    }
  });

  function applyBrushAtCell(r, c) {
    if (!inBounds(r, c) || isStart(r, c) || isTarget(r, c)) return;
    const key = cellIndex(r, c);
    if (pf.pointer.lastKey === key) return;
    pf.pointer.lastKey = key;

    if (pf.pointer.mode === 'draw') {
      pf.grid[r][c] = pf.pointer.brushValue;
    } else if (pf.pointer.mode === 'erase') {
      if (pf.grid[r][c] === pf.pointer.brushValue) {
        pf.grid[r][c] = 0;
      }
    }
    syncCellDOM(r, c);
  }

  function cellFromPointEvent(evt) {
    const el = document.elementFromPoint(evt.clientX, evt.clientY);
    if (!el || !el.classList.contains('pf-cell')) return null;
    return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
  }

  function handleGridPointerDown(evt) {
    const cell = cellFromPointEvent(evt);
    if (!cell) return;
    evt.preventDefault();

    // Stop any running visualization cleanly before editing the board
    if (pfController.getState() !== 'idle') {
      pfController.reset();
      clearPathClasses();
    }

    pf.pointer.active = true;
    pf.pointer.lastKey = null;

    if (isStart(cell.r, cell.c)) {
      pf.pointer.mode = 'drag-start';
    } else if (isTarget(cell.r, cell.c)) {
      pf.pointer.mode = 'drag-target';
    } else {
      const val = pf.brush === 'weight' ? 2 : 1;
      pf.pointer.brushValue = val;
      pf.pointer.mode = pf.grid[cell.r][cell.c] === val ? 'erase' : 'draw';
      applyBrushAtCell(cell.r, cell.c);
    }

    if (pf.els.grid.setPointerCapture) {
      try {
        pf.els.grid.setPointerCapture(evt.pointerId);
      } catch (_) {}
    }
  }

  function handleGridPointerMove(evt) {
    if (!pf.pointer.active) return;
    const cell = cellFromPointEvent(evt);
    if (!cell) return;

    if (pf.pointer.mode === 'drag-start') {
      if (isTarget(cell.r, cell.c) || isStart(cell.r, cell.c)) return;
      const prev = { ...pf.start };
      pf.start = { r: cell.r, c: cell.c };
      pf.grid[cell.r][cell.c] = 0;
      syncCellDOM(prev.r, prev.c);
      syncCellDOM(cell.r, cell.c);
    } else if (pf.pointer.mode === 'drag-target') {
      if (isStart(cell.r, cell.c) || isTarget(cell.r, cell.c)) return;
      const prev = { ...pf.target };
      pf.target = { r: cell.r, c: cell.c };
      pf.grid[cell.r][cell.c] = 0;
      syncCellDOM(prev.r, prev.c);
      syncCellDOM(cell.r, cell.c);
    } else {
      applyBrushAtCell(cell.r, cell.c);
    }
  }

  function handleGridPointerUp() {
    pf.pointer.active = false;
    pf.pointer.mode = null;
    pf.pointer.lastKey = null;
  }

  function renderPfInfo() {
    const info = PF_INFO[pf.algo];
    pf.els.algoTag.textContent = info.tag;
    pf.els.compTime.textContent = info.time;
    pf.els.compSpace.textContent = info.space;
    pf.els.compDs.textContent = info.ds[currentLang];
    pf.els.compWeighted.textContent = info.weighted[currentLang];
    pf.els.compOptimal.textContent = info.optimal[currentLang];
    pf.els.mentorText.textContent = info.mentor[currentLang];
    pf.els.mentorTerms.textContent = info.terms[currentLang];
    pf.els.langBadge.textContent = currentLang.toUpperCase();
  }

  /* ------------------------------------------------------------------------
     7. MODE 2 — Array Sorting Studio
     ------------------------------------------------------------------------ */
  const sorter = {
    algo: 'quick',
    preset: 'random',
    size: 36,
    baseArray: [],     // Exact snapshot for Reset comparisons
    displayArray: [],  // Live array being animated
    barEls: [],
    comparisons: 0,
    writes: 0,
    els: {}
  };

  function generatePresetArray(size, preset) {
    const arr = [];
    for (let i = 0; i < size; i += 1) {
      // Spread values cleanly from 8 to 99 so every bar stays clearly visible
      const val = Math.round(8 + ((i + 1) / size) * 91);
      arr.push(val);
    }

    if (preset === 'random') {
      // Fisher-Yates shuffle (tarafsız karıştırma)
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    } else if (preset === 'reversed') {
      arr.reverse();
    } else if (preset === 'nearly') {
      // Introduce a small number of local swaps so adaptive sorts shine
      const swaps = Math.max(2, Math.floor(size * 0.14));
      for (let s = 0; s < swaps; s += 1) {
        const i = Math.floor(Math.random() * size);
        const offset = Math.max(-2, Math.min(2, Math.floor(Math.random() * 5) - 2));
        const j = Math.max(0, Math.min(size - 1, i + offset));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    }

    return arr;
  }

  function renderBarsDOM() {
    const frag = document.createDocumentFragment();
    sorter.barEls = new Array(sorter.displayArray.length);
    const showLabels = sorter.displayArray.length <= 24;

    for (let i = 0; i < sorter.displayArray.length; i += 1) {
      const val = sorter.displayArray[i];
      const bar = document.createElement('div');
      bar.className = 'sort-bar';
      bar.style.height = `${val}%`;
      bar.title = String(val);

      if (showLabels) {
        const lbl = document.createElement('span');
        lbl.className = 'bar-label';
        lbl.textContent = String(val);
        bar.appendChild(lbl);
      }

      sorter.barEls[i] = bar;
      frag.appendChild(bar);
    }

    sorter.els.bars.innerHTML = '';
    sorter.els.bars.appendChild(frag);
  }

  function updateBar(index, value) {
    const bar = sorter.barEls[index];
    if (!bar) return;
    bar.style.height = `${value}%`;
    bar.title = String(value);
    const lbl = bar.querySelector('.bar-label');
    if (lbl) lbl.textContent = String(value);
  }

  function clearActiveBarStates(keepSorted) {
    for (let i = 0; i < sorter.barEls.length; i += 1) {
      const cls = sorter.barEls[i].classList;
      cls.remove('compare', 'swap', 'pivot');
      if (!keepSorted) cls.remove('sorted');
    }
  }

  function resetSortMetrics() {
    sorter.comparisons = 0;
    sorter.writes = 0;
    sorter.els.mComp.textContent = '0';
    sorter.els.mWrites.textContent = '0';
    sorter.els.mSize.textContent = String(sorter.size);
    sorter.els.mFrame.textContent = '0 / 0';
  }

  function createNewSortData() {
    sortController.reset();
    sorter.baseArray = generatePresetArray(sorter.size, sorter.preset);
    sorter.displayArray = sorter.baseArray.slice();
    sorter.els.presetBadge.textContent = sorter.preset.toUpperCase();
    renderBarsDOM();
    resetSortMetrics();
  }

  function restoreSortSnapshot() {
    sortController.reset();
    sorter.displayArray = sorter.baseArray.slice();
    renderBarsDOM();
    resetSortMetrics();
  }

  /* Deterministic frame recording for all 5 sorting algorithms.
     Note: each swap counts as 1 swap; each shift/merge write counts as 1 write. */
  function computeSortingFrames() {
    const a = sorter.baseArray.slice();
    const n = a.length;
    const frames = [];
    let comparisons = 0;
    let writes = 0;

    function pushCompare(i, j, pivotIdx = -1) {
      comparisons += 1;
      frames.push({
        type: 'compare',
        indices: [i, j],
        pivot: pivotIdx,
        values: [a[i], a[j]],
        comparisons,
        writes
      });
    }

    function pushSwap(i, j, pivotIdx = -1) {
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
      writes += 1;
      frames.push({
        type: 'swap',
        i,
        j,
        vi: a[i],
        vj: a[j],
        pivot: pivotIdx,
        comparisons,
        writes
      });
    }

    function pushWrite(index, value) {
      a[index] = value;
      writes += 1;
      frames.push({
        type: 'write',
        i: index,
        v: value,
        comparisons,
        writes
      });
    }

    function pushSorted(index) {
      frames.push({ type: 'sorted', i: index, v: a[index], comparisons, writes });
    }

    if (sorter.algo === 'bubble') {
      // Bubble Sort with early-exit flag
      for (let end = n - 1; end > 0; end -= 1) {
        let swapped = false;
        for (let i = 0; i < end; i += 1) {
          pushCompare(i, i + 1);
          if (a[i] > a[i + 1]) {
            pushSwap(i, i + 1);
            swapped = true;
          }
        }
        pushSorted(end);
        if (!swapped) {
          for (let k = end - 1; k >= 0; k -= 1) pushSorted(k);
          break;
        }
      }
      pushSorted(0);
    } else if (sorter.algo === 'selection') {
      // Selection Sort — scan suffix for minimum, swap once per pass
      for (let i = 0; i < n - 1; i += 1) {
        let minIdx = i;
        for (let j = i + 1; j < n; j += 1) {
          pushCompare(minIdx, j);
          if (a[j] < a[minIdx]) {
            minIdx = j;
          }
        }
        if (minIdx !== i) {
          pushSwap(i, minIdx);
        }
        pushSorted(i);
      }
      pushSorted(n - 1);
    } else if (sorter.algo === 'insertion') {
      // Insertion Sort — shift larger elements right inside sorted prefix
      pushSorted(0);
      for (let i = 1; i < n; i += 1) {
        const key = a[i];
        let j = i - 1;
        while (j >= 0) {
          pushCompare(j, j + 1);
          if (a[j] > key) {
            pushWrite(j + 1, a[j]);
            j -= 1;
          } else {
            break;
          }
        }
        pushWrite(j + 1, key);
        pushSorted(i);
      }
    } else if (sorter.algo === 'merge') {
      // Top-down Merge Sort (Divide & Conquer / Böl ve Yönet)
      function merge(left, mid, right) {
        const leftPart = a.slice(left, mid + 1);
        const rightPart = a.slice(mid + 1, right + 1);
        let i = 0;
        let j = 0;
        let k = left;

        while (i < leftPart.length && j < rightPart.length) {
          pushCompare(left + i, mid + 1 + j);
          if (leftPart[i] <= rightPart[j]) {
            pushWrite(k, leftPart[i]);
            i += 1;
          } else {
            pushWrite(k, rightPart[j]);
            j += 1;
          }
          k += 1;
        }
        while (i < leftPart.length) {
          pushWrite(k, leftPart[i]);
          i += 1;
          k += 1;
        }
        while (j < rightPart.length) {
          pushWrite(k, rightPart[j]);
          j += 1;
          k += 1;
        }
      }

      function mergeSort(left, right) {
        if (left >= right) return;
        const mid = (left + right) >> 1;
        mergeSort(left, mid);
        mergeSort(mid + 1, right);
        merge(left, mid, right);
      }

      mergeSort(0, n - 1);
      for (let i = 0; i < n; i += 1) pushSorted(i);
    } else if (sorter.algo === 'quick') {
      // Quick Sort — Lomuto Partition Scheme (Bölümleme)
      function partition(low, high) {
        const pivotVal = a[high];
        let i = low - 1;
        frames.push({ type: 'pivot', i: high, comparisons, writes });

        for (let j = low; j < high; j += 1) {
          pushCompare(j, high, high);
          if (a[j] < pivotVal) {
            i += 1;
            if (i !== j) {
              pushSwap(i, j, high);
            }
          }
        }
        if (i + 1 !== high) {
          pushSwap(i + 1, high, -1);
        }
        pushSorted(i + 1);
        return i + 1;
      }

      function quickSort(low, high) {
        if (low > high) return;
        if (low === high) {
          pushSorted(low);
          return;
        }
        const p = partition(low, high);
        quickSort(low, p - 1);
        quickSort(p + 1, high);
      }

      quickSort(0, n - 1);
    }

    frames.push({ type: 'done', found: true, comparisons, writes });
    return frames;
  }

  const sortController = createPlaybackController({
    getSpeed: () => sorter.els.speed.value,
    minDelayMs: 6,
    maxDelayMs: 260,
    maxBatch: 5,
    onStateChange(state, cursor, total) {
      updateStatusPill(sorter.els.status, sorter.els.statusText, state);
      sorter.els.mFrame.textContent = `${cursor} / ${total}`;

      if (state === 'running') {
        sorter.els.pause.disabled = false;
        sorter.els.pause.textContent = t('btnPause');
      } else if (state === 'paused') {
        sorter.els.pause.disabled = false;
        sorter.els.pause.textContent = t('btnResume');
      } else {
        sorter.els.pause.disabled = true;
        sorter.els.pause.textContent = t('btnPause');
      }

      if (state === 'finished') {
        clearActiveBarStates(true);
        for (let i = 0; i < sorter.barEls.length; i += 1) {
          sorter.barEls[i].classList.add('sorted');
        }
      }
    },
    onFrame(frame, cursor, total) {
      sorter.els.mFrame.textContent = `${cursor} / ${total}`;
      sorter.els.mComp.textContent = String(frame.comparisons);
      sorter.els.mWrites.textContent = String(frame.writes);
      sorter.comparisons = frame.comparisons;
      sorter.writes = frame.writes;

      clearActiveBarStates(true);

      if (frame.pivot !== undefined && frame.pivot >= 0 && sorter.barEls[frame.pivot]) {
        sorter.barEls[frame.pivot].classList.add('pivot');
      }

      if (frame.type === 'pivot') {
        if (sorter.barEls[frame.i]) sorter.barEls[frame.i].classList.add('pivot');
      } else if (frame.type === 'compare') {
        const [i, j] = frame.indices;
        if (sorter.barEls[i]) sorter.barEls[i].classList.add('compare');
        if (sorter.barEls[j]) sorter.barEls[j].classList.add('compare');
        SoundEngine.playTone(frame.values[0], 8, 99, 'compare');
      } else if (frame.type === 'swap') {
        sorter.displayArray[frame.i] = frame.vi;
        sorter.displayArray[frame.j] = frame.vj;
        updateBar(frame.i, frame.vi);
        updateBar(frame.j, frame.vj);
        if (sorter.barEls[frame.i]) sorter.barEls[frame.i].classList.add('swap');
        if (sorter.barEls[frame.j]) sorter.barEls[frame.j].classList.add('swap');
        SoundEngine.playTone(frame.vi, 8, 99, 'swap');
      } else if (frame.type === 'write') {
        sorter.displayArray[frame.i] = frame.v;
        updateBar(frame.i, frame.v);
        if (sorter.barEls[frame.i]) sorter.barEls[frame.i].classList.add('swap');
        SoundEngine.playTone(frame.v, 8, 99, 'swap');
      } else if (frame.type === 'sorted') {
        if (sorter.barEls[frame.i]) sorter.barEls[frame.i].classList.add('sorted');
        SoundEngine.playTone(frame.v, 8, 99, 'sorted');
      }
    }
  });

  function renderSortInfo() {
    const info = SORT_INFO[sorter.algo];
    sorter.els.algoTag.textContent = info.tag;
    sorter.els.compBest.textContent = info.best;
    sorter.els.compAvg.textContent = info.avg;
    sorter.els.compWorst.textContent = info.worst;
    sorter.els.compSpace.textContent = info.space;
    sorter.els.compStable.textContent = info.stable[currentLang];
    sorter.els.mentorText.textContent = info.mentor[currentLang];
    sorter.els.mentorTerms.textContent = info.terms[currentLang];
    sorter.els.langBadge.textContent = currentLang.toUpperCase();
  }

  /* ------------------------------------------------------------------------
     8. Shared UI Helpers (Status Pills, Language Toggle, Tabs)
     ------------------------------------------------------------------------ */
  function updateStatusPill(pillEl, textEl, state) {
    pillEl.dataset.state = state;
    const map = {
      idle: 'statusIdle',
      running: 'statusRunning',
      paused: 'statusPaused',
      finished: 'statusFinished',
      'not-found': 'statusNotFound'
    };
    textEl.textContent = t(map[state] || 'statusIdle');
  }

  function applyLanguage() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-lang-opt]').forEach((opt) => {
      opt.classList.toggle('active', opt.dataset.langOpt === currentLang);
    });

    sorter.els.soundLabel.textContent = SoundEngine.enabled ? t('audioOn') : t('audioOff');

    // Preserve dynamic Pause/Resume label & status text
    updateStatusPill(pf.els.status, pf.els.statusText, pfController.getState());
    updateStatusPill(sorter.els.status, sorter.els.statusText, sortController.getState());
    pf.els.pause.textContent = pfController.getState() === 'paused' ? t('btnResume') : t('btnPause');
    sorter.els.pause.textContent = sortController.getState() === 'paused' ? t('btnResume') : t('btnPause');

    renderPfInfo();
    renderSortInfo();
  }

  function switchMode(mode) {
    currentMode = mode;
    const isPf = mode === 'pathfinding';

    document.getElementById('tab-pathfinding').classList.toggle('active', isPf);
    document.getElementById('tab-pathfinding').setAttribute('aria-selected', String(isPf));
    document.getElementById('tab-sorting').classList.toggle('active', !isPf);
    document.getElementById('tab-sorting').setAttribute('aria-selected', String(!isPf));

    document.getElementById('panel-pathfinding').hidden = !isPf;
    document.getElementById('panel-sorting').hidden = isPf;

    // Pause inactive tab loop so CPU/audio stay clean
    if (isPf && sortController.getState() === 'running') {
      sortController.pause();
    } else if (!isPf && pfController.getState() === 'running') {
      pfController.pause();
    }
  }

  /* ------------------------------------------------------------------------
     9. Initialization & Event Binding
     ------------------------------------------------------------------------ */
  function cacheElements() {
    pf.els = {
      grid: document.getElementById('pf-grid'),
      dims: document.getElementById('pf-dims'),
      run: document.getElementById('pf-run'),
      pause: document.getElementById('pf-pause'),
      step: document.getElementById('pf-step'),
      speed: document.getElementById('pf-speed'),
      speedVal: document.getElementById('pf-speed-val'),
      status: document.getElementById('pf-status'),
      statusText: document.getElementById('pf-status-text'),
      mVisited: document.getElementById('pf-metric-visited'),
      mLength: document.getElementById('pf-metric-length'),
      mCost: document.getElementById('pf-metric-cost'),
      mFrame: document.getElementById('pf-metric-frame'),
      algoTag: document.getElementById('pf-algo-tag'),
      compTime: document.getElementById('pf-comp-time'),
      compSpace: document.getElementById('pf-comp-space'),
      compDs: document.getElementById('pf-comp-ds'),
      compWeighted: document.getElementById('pf-comp-weighted'),
      compOptimal: document.getElementById('pf-comp-optimal'),
      mentorText: document.getElementById('pf-mentor-text'),
      mentorTerms: document.getElementById('pf-mentor-terms'),
      langBadge: document.getElementById('pf-lang-badge')
    };

    sorter.els = {
      bars: document.getElementById('sort-bars'),
      presetBadge: document.getElementById('sort-preset-badge'),
      run: document.getElementById('sort-run'),
      pause: document.getElementById('sort-pause'),
      step: document.getElementById('sort-step'),
      reset: document.getElementById('sort-reset'),
      size: document.getElementById('sort-size'),
      sizeVal: document.getElementById('sort-size-val'),
      speed: document.getElementById('sort-speed'),
      speedVal: document.getElementById('sort-speed-val'),
      sound: document.getElementById('sort-sound'),
      soundLabel: document.getElementById('sort-sound-label'),
      status: document.getElementById('sort-status'),
      statusText: document.getElementById('sort-status-text'),
      mComp: document.getElementById('sort-metric-comp'),
      mWrites: document.getElementById('sort-metric-writes'),
      mSize: document.getElementById('sort-metric-size'),
      mFrame: document.getElementById('sort-metric-frame'),
      algoTag: document.getElementById('sort-algo-tag'),
      compBest: document.getElementById('sort-comp-best'),
      compAvg: document.getElementById('sort-comp-avg'),
      compWorst: document.getElementById('sort-comp-worst'),
      compSpace: document.getElementById('sort-comp-space'),
      compStable: document.getElementById('sort-comp-stable'),
      mentorText: document.getElementById('sort-mentor-text'),
      mentorTerms: document.getElementById('sort-mentor-terms'),
      langBadge: document.getElementById('sort-lang-badge')
    };
  }

  function bindEvents() {
    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    // Language toggle
    document.getElementById('lang-toggle').addEventListener('click', () => {
      currentLang = currentLang === 'en' ? 'tr' : 'en';
      try {
        window.localStorage.setItem('algolab_lang', currentLang);
      } catch (_) {}
      applyLanguage();
    });

    // Pathfinding algorithm selector
    document.querySelectorAll('#pf-algo-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#pf-algo-group .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-checked', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-checked', 'true');
        pf.algo = btn.dataset.algo;
        pfController.reset();
        clearPathClasses();
        renderPfInfo();
      });
    });

    // Pathfinding brush selector
    document.querySelectorAll('#pf-brush-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#pf-brush-group .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-checked', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-checked', 'true');
        pf.brush = btn.dataset.brush;
      });
    });

    // Pathfinding pattern generators
    document.getElementById('pf-gen-maze').addEventListener('click', generateMaze);
    document.getElementById('pf-gen-random').addEventListener('click', generateRandomObstacles);
    document.getElementById('pf-gen-weights').addEventListener('click', generateWeightedTerrain);
    document.getElementById('pf-clear-path').addEventListener('click', () => {
      pfController.reset();
      clearPathClasses();
    });
    document.getElementById('pf-clear-walls').addEventListener('click', clearAllWalls);

    // Pathfinding playback controls
    pf.els.run.addEventListener('click', () => {
      clearPathClasses();
      const frames = computePathfindingFrames();
      pfController.start(frames);
    });

    pf.els.pause.addEventListener('click', () => {
      if (pfController.getState() === 'running') {
        pfController.pause();
      } else if (pfController.getState() === 'paused') {
        pfController.resume();
      }
    });

    pf.els.step.addEventListener('click', () => {
      if (pfController.getState() === 'idle' || pfController.getState() === 'finished' || pfController.getState() === 'not-found') {
        clearPathClasses();
      }
      pfController.step(computePathfindingFrames);
    });

    pf.els.speed.addEventListener('input', () => {
      pf.els.speedVal.textContent = `${pf.els.speed.value}%`;
    });

    // Pathfinding grid pointer events (works on mouse + touch!)
    pf.els.grid.addEventListener('pointerdown', handleGridPointerDown);
    pf.els.grid.addEventListener('pointermove', handleGridPointerMove);
    window.addEventListener('pointerup', handleGridPointerUp);
    window.addEventListener('pointercancel', handleGridPointerUp);

    // Sorting algorithm selector
    document.querySelectorAll('#sort-algo-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#sort-algo-group .seg-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-checked', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-checked', 'true');
        sorter.algo = btn.dataset.sort;
        restoreSortSnapshot();
        renderSortInfo();
      });
    });

    // Sorting presets
    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        sorter.preset = btn.dataset.preset;
        createNewSortData();
      });
    });

    // Sorting sliders
    sorter.els.size.addEventListener('input', () => {
      sorter.size = Number(sorter.els.size.value);
      sorter.els.sizeVal.textContent = String(sorter.size);
      createNewSortData();
    });

    sorter.els.speed.addEventListener('input', () => {
      sorter.els.speedVal.textContent = `${sorter.els.speed.value}%`;
    });

    // Sorting playback controls
    sorter.els.run.addEventListener('click', () => {
      sorter.displayArray = sorter.baseArray.slice();
      renderBarsDOM();
      resetSortMetrics();
      const frames = computeSortingFrames();
      sortController.start(frames);
    });

    sorter.els.pause.addEventListener('click', () => {
      if (sortController.getState() === 'running') {
        sortController.pause();
      } else if (sortController.getState() === 'paused') {
        sortController.resume();
      }
    });

    sorter.els.step.addEventListener('click', () => {
      if (sortController.getState() === 'idle' || sortController.getState() === 'finished') {
        sorter.displayArray = sorter.baseArray.slice();
        renderBarsDOM();
        resetSortMetrics();
      }
      sortController.step(computeSortingFrames);
    });

    sorter.els.reset.addEventListener('click', restoreSortSnapshot);

    // Web Audio API toggle
    sorter.els.sound.addEventListener('click', () => {
      const enabled = SoundEngine.toggle();
      sorter.els.sound.classList.toggle('active', enabled);
      sorter.els.sound.setAttribute('aria-pressed', String(enabled));
      sorter.els.soundLabel.textContent = enabled ? t('audioOn') : t('audioOff');
    });

    // Rebuild pathfinding grid only when crossing a responsive tier breakpoint
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const nextTier = getGridTier();
        if (nextTier.name !== pf.tier) {
          pfController.reset();
          buildPathfindingGrid(nextTier);
        }
      }, 150);
    });
  }

  function init() {
    cacheElements();
    bindEvents();

    // Slightly smaller default sorting array on narrow mobile so bars stay readable
    if (window.innerWidth < 520) {
      sorter.size = 24;
      sorter.els.size.value = '24';
      sorter.els.sizeVal.textContent = '24';
    }

    buildPathfindingGrid(getGridTier());
    createNewSortData();
    applyLanguage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
