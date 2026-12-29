/* ==========================================================================
   PacketPulse — UI Controller (zero dependencies)
   Binds DOM controls, EN/TR i18n, ARIA tabs, reduced-motion handling, and
   the mentor drawer to window.PacketEngine and window.PacketVisuals.
   ========================================================================== */

(function () {
  "use strict";

  const Engine = window.PacketEngine;
  const Visuals = window.PacketVisuals;
  if (!Engine || !Visuals) return;

  const LANG_KEY = "mg-lang";
  const motionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: null };

  // ==========================================================================
  // Bilingual Copy (EN / TR) — crisp, plain, concrete
  // ==========================================================================
  const I18N = {
    en: {
      backHub: "Portfolio Hub",
      honestBadge: "AI-Assisted Systems Prototype · Educational Simulation",
      brandSub: "TCP/TLS Handshakes · Firewall & CIDR · SHA-256 & Diffie-Hellman",
      drawerBtn: "How It Works & CS Notes",
      tabPackets: "Live Packet & DDoS Lab",
      tabFirewall: "Firewall & CIDR Sandbox",
      tabCrypto: "Crypto & Hash Lab",

      kpiSent: "Sent",
      kpiDelivered: "Delivered",
      kpiDropped: "Dropped",
      kpiBlocked: "Blocked by FW",
      kpiRtt: "Avg RTT",
      kpiHealth: "Server Health",

      btnTcp: "TCP 3-Way Handshake",
      btnTls: "TLS 1.3 Handshake",
      btnFlood: "SYN Flood",
      btnDefense: "SYN Cookies + Rate-Limit",
      btnPlay: "Play",
      btnPause: "Pause",
      btnReset: "Reset",

      statusRunning: "Running",
      statusPaused: "Paused",
      statusAttack: "Under Attack",
      statusShield: "Mitigating",

      topoTitle: "Client → Firewall → Router → Server Topology",
      legSpoof: "Flood / Drop",
      topoHint:
        "Trigger a TCP or TLS handshake to trace seq/ack frames across the wire. Toggle SYN Flood without defense to saturate the server queue, then enable SYN Cookies + Rate-Limit to watch the firewall drop spoofed SYNs.",
      wireTitle: "Packet Wire Inspector",
      wireEmpty: "No frames logged yet. Trigger a TCP or TLS handshake above.",
      colTime: "Time",
      colProto: "Proto",
      colFlags: "Flags",
      colSrc: "Source",
      colDst: "Destination",
      colSeqAck: "Seq / Ack",
      colStatus: "Status",
      colNote: "Note",

      fwTestTitle: "Test Packet Evaluator",
      fwFirstMatch: "First enabled match wins",
      lblSrcIp: "Source IP",
      lblProto: "Proto",
      lblDstPort: "Dest Port",
      btnEvaluate: "Evaluate Packet",
      fwResultTitle: "Step-by-Step Match Result",
      cidrTitle: "32-Bit Binary CIDR Mask Breakdown",
      cidrHint:
        "Click any step on the left or any rule row below to inspect its bitwise AND mask. Network bits are cyan; host bits stay muted. A rule matches when (IP & Mask) equals Network.",
      fwRulesTitle: "Ordered Firewall Rules",
      btnResetRules: "Reset Defaults",
      colEnabled: "On",
      colAction: "Action",
      colCidr: "Source CIDR",
      colPort: "Port",
      colLabel: "Description",
      colOrder: "Controls",
      addRuleHead: "Add Custom Rule (inserted before default deny)",
      btnAddRule: "Add Rule",
      fwInvalidIp: "Enter a valid IPv4 address (four octets from 0 to 255).",
      fwInvalidPort: "Enter a port between 0 and 65535 (or leave blank for ANY).",
      fwInvalidCidr: "Enter a valid IPv4 CIDR block such as 192.0.2.0/24 or 0.0.0.0/0.",
      fwInvalidRulePort: "Port must be ANY or a number from 0 to 65535.",
      fwMatchedBy: "Matched rule",
      fwFallbackDeny: "No enabled rule matched. Default DENY applied.",
      fwRuleDisabled: "disabled",

      cidrIp: "IP",
      cidrMask: "Mask",
      cidrAnd: "IP & Mask",
      cidrNet: "Network",
      cidrMatch: "MATCH",
      cidrNoMatch: "NO MATCH",
      cidrPrefix: "Prefix",
      cidrHosts: "Addresses",

      shaTitle: "SHA-256 Avalanche Lab",
      shaSub: "FIPS 180-4 digest computed synchronously in plain JS",
      btnFlipBit: "Flip 1 Bit",
      lblInputA: "Input A",
      lblInputB: "Input B",
      kpiHamming: "Hamming Distance",
      kpiAvalanche: "Avalanche Effect",
      kpiIdeal: "Ideal Target",

      dhTitle: "Diffie-Hellman Key Exchange",
      dhSub: "Public wire intercept vs. private modular exponentiation",
      lblDhPreset: "Prime Group Preset",
      lblAliceSecret: "Alice private (<span class=\"pp-sym\">a</span>)",
      lblBobSecret: "Bob private (<span class=\"pp-sym\">b</span>)",
      eqAlicePub: "Alice Public",
      eqBobPub: "Bob Public",
      eqShared: "Shared Secret (K)",
      dhMatch: "K MATCH",
      dhMismatch: "MISMATCH",

      drawerTitle: "How It Works & CS Notes",
      drawerKicker: "CS & SECURITY NOTES · EN",
      guideTab1: "01 · Packets",
      guideTab2: "02 · Firewall",
      guideTab3: "03 · Crypto",

      footerNote:
        "PacketPulse · Built by Mahmut Gök with AI assistance · Educational browser simulation only (synthetic packet flows, no real network scans or production cryptography)."
    },
    tr: {
      backHub: "Portföy Hub",
      honestBadge: "AI Destekli Sistem Prototipi · Eğitim Simülasyonu",
      brandSub: "TCP/TLS El Sıkışmaları · Güvenlik Duvarı & CIDR · SHA-256 & Diffie-Hellman",
      drawerBtn: "Nasıl Çalışır & CS Notları",
      tabPackets: "Canlı Paket & DDoS Lab",
      tabFirewall: "Güvenlik Duvarı & CIDR",
      tabCrypto: "Kripto & Hash Lab",

      kpiSent: "Gönderilen",
      kpiDelivered: "Ulaşan",
      kpiDropped: "Düşürülen",
      kpiBlocked: "FW Engelledi",
      kpiRtt: "Ort. RTT",
      kpiHealth: "Sunucu Sağlığı",

      btnTcp: "TCP 3 Yönlü El Sıkışma",
      btnTls: "TLS 1.3 El Sıkışma",
      btnFlood: "SYN Flood",
      btnDefense: "SYN Cookies + Hız Sınırı",
      btnPlay: "Başlat",
      btnPause: "Duraklat",
      btnReset: "Sıfırla",

      statusRunning: "Çalışıyor",
      statusPaused: "Duraklatıldı",
      statusAttack: "Saldırı Altında",
      statusShield: "Koruma Aktif",

      topoTitle: "İstemci → Güvenlik Duvarı → Yönlendirici → Sunucu Topolojisi",
      legSpoof: "Flood / Düşen",
      topoHint:
        "seq/ack çerçevelerini izlemek için bir TCP veya TLS el sıkışması başlat. Savunma kapalıyken SYN Flood açıp kuyruğu doldur, ardından SYN Cookies + Hız Sınırı ile sahte paketlerin düşürülmesini izle.",
      wireTitle: "Paket Akış İnceleyici (Wire Inspector)",
      wireEmpty: "Henüz kayıt yok. Yukarıdan bir TCP veya TLS el sıkışması başlat.",
      colTime: "Zaman",
      colProto: "Protokol",
      colFlags: "Bayrak",
      colSrc: "Kaynak",
      colDst: "Hedef",
      colSeqAck: "Seq / Ack",
      colStatus: "Durum",
      colNote: "Not",

      fwTestTitle: "Test Paketi Değerlendirici",
      fwFirstMatch: "İlk eşleşen etkin kural kazanır",
      lblSrcIp: "Kaynak IP",
      lblProto: "Protokol",
      lblDstPort: "Hedef Port",
      btnEvaluate: "Paketi Değerlendir",
      fwResultTitle: "Adım Adım Eşleşme Sonucu",
      cidrTitle: "32-Bit İkili CIDR Maske Ayrımı",
      cidrHint:
        "Bit düzeyinde AND maskesini incelemek için soldaki bir adıma veya aşağıdaki kural satırına tıkla. Ağ bitleri cyan, host bitleri soluktur. (IP & Mask) değeri Network ile eşitse kural eşleşir.",
      fwRulesTitle: "Sıralı Güvenlik Duvarı Kuralları",
      btnResetRules: "Varsayılanları Yükle",
      colEnabled: "Açık",
      colAction: "Eylem",
      colCidr: "Kaynak CIDR",
      colPort: "Port",
      colLabel: "Açıklama",
      colOrder: "Kontrol",
      addRuleHead: "Özel Kural Ekle (varsayılan reddin önüne eklenir)",
      btnAddRule: "Kural Ekle",
      fwInvalidIp: "Geçerli bir IPv4 adresi gir (0 ile 255 arası dört oktet).",
      fwInvalidPort: "0 ile 65535 arası bir port gir (ANY için boş bırak).",
      fwInvalidCidr: "Geçerli bir IPv4 CIDR bloğu gir (örnek: 192.0.2.0/24 veya 0.0.0.0/0).",
      fwInvalidRulePort: "Port alanı ANY veya 0 ile 65535 arası bir sayı olmalı.",
      fwMatchedBy: "Eşleşen kural",
      fwFallbackDeny: "Hiçbir etkin kural eşleşmedi. Varsayılan DENY uygulandı.",
      fwRuleDisabled: "pasif",

      cidrIp: "IP",
      cidrMask: "Maske",
      cidrAnd: "IP & Maske",
      cidrNet: "Ağ",
      cidrMatch: "EŞLEŞTİ",
      cidrNoMatch: "EŞLEŞMEDİ",
      cidrPrefix: "Önek",
      cidrHosts: "Adres",

      shaTitle: "SHA-256 Çığ Etkisi (Avalanche) Labı",
      shaSub: "Saf JS ile senkron hesaplanan FIPS 180-4 özeti",
      btnFlipBit: "1 Bit Çevir",
      lblInputA: "Girdi A",
      lblInputB: "Girdi B",
      kpiHamming: "Hamming Mesafesi",
      kpiAvalanche: "Çığ Etkisi",
      kpiIdeal: "Hedef Oran",

      dhTitle: "Diffie-Hellman Anahtar Değişimi",
      dhSub: "Açık hat dinlemesi ve gizli modüler üs alma",
      lblDhPreset: "Asal Grup Seçimi",
      lblAliceSecret: "Alice gizli (<span class=\"pp-sym\">a</span>)",
      lblBobSecret: "Bob gizli (<span class=\"pp-sym\">b</span>)",
      eqAlicePub: "Alice Açık",
      eqBobPub: "Bob Açık",
      eqShared: "Ortak Anahtar (K)",
      dhMatch: "K EŞLEŞTİ",
      dhMismatch: "UYUMSUZ",

      drawerTitle: "Nasıl Çalışır & CS Notları",
      drawerKicker: "CS & GÜVENLİK NOTLARI · TR",
      guideTab1: "01 · Paketler",
      guideTab2: "02 · Firewall",
      guideTab3: "03 · Kripto",

      footerNote:
        "PacketPulse · Mahmut Gök tarafından AI desteğiyle geliştirildi · Yalnızca eğitim amaçlı tarayıcı simülasyonudur (sentetik paket akışı, gerçek ağ taraması veya üretim kriptografisi değildir)."
    }
  };

  // Bilingual CS & Security Mentor Drawer content (3 concise Q&As per tab)
  const GUIDES = {
    packets: {
      en: {
        title: "Packets, Handshakes & SYN Floods",
        summary:
          "Every connection over TCP tracks sequence numbers (seq) and acknowledgments (ack) so dropped or reordered frames can be recovered before application data flows.",
        terms: ["SYN Queue", "RTT (Round-Trip Time)", "TLS 1.3 1-RTT", "SYN Cookies"],
        qa: [
          {
            q: "Why does TCP use a 3-way handshake?",
            a: "A single message only proves one direction works. SYN shares the client's initial sequence number, SYN-ACK confirms receipt and shares the server's number, and ACK proves the client received the server's reply. Both sides now agree on sequence offsets before sending HTTP data."
          },
          {
            q: "How does a SYN flood work, and why do SYN cookies stop it?",
            a: "An attacker sends thousands of SYN frames with spoofed source IPs and never answers SYN-ACK. Each half-open connection reserves a slot in the server's finite SYN queue, blocking real users. SYN cookies encode connection parameters inside the SYN-ACK sequence number using a secret hash, so the server allocates zero queue state until the client proves it is real with a valid ACK."
          },
          {
            q: "Why is TLS 1.3 faster than older TLS versions?",
            a: "TLS 1.2 needed two round-trips to agree on cipher suites and exchange keys. TLS 1.3 sends the client's key share directly inside ClientHello, completing key agreement and authentication in 1-RTT (one round-trip) before sending AES-GCM encrypted data."
          }
        ]
      },
      tr: {
        title: "Paketler, El Sıkışma ve SYN Flood",
        summary:
          "TCP üzerindeki her bağlantı, uygulama verisi akmadan önce kaybolan veya sırası bozulan paketleri tespit etmek için sıra (seq) ve onay (ack) numaralarını takip eder.",
        terms: ["SYN Kuyruğu", "RTT (Gidiş-Dönüş Süresi)", "TLS 1.3 1-RTT", "SYN Cookies"],
        qa: [
          {
            q: "TCP neden 3 yönlü el sıkışma (3-way handshake) kullanır?",
            a: "Tek bir paket yalnızca tek yönün çalıştığını kanıtlar. SYN istemcinin başlangıç sıra numarasını bildirir, SYN-ACK alımı onaylayıp sunucunun numarasını gönderir ve ACK istemcinin yanıtı aldığını doğrular. HTTP verisi başlamadan önce iki taraf da numaralarda anlaşır."
          },
          {
            q: "SYN flood nasıl çalışır ve SYN cookies bunu nasıl durdurur?",
            a: "Saldırgan sahte kaynak IP adresleriyle binlerce SYN gönderir ama SYN-ACK yanıtına asla dönmez. Her yarı-açık bağlantı sunucunun sınırlı SYN kuyruğunda yer tutar ve gerçek kullanıcıları engeller. SYN cookies, bağlantı bilgisini gizli bir hash ile SYN-ACK sıra numarasına kodlar; geçerli ACK gelmeden bellekte yer ayrılmaz."
          },
          {
            q: "TLS 1.3 eski sürüm TLS'e göre neden daha hızlıdır?",
            a: "TLS 1.2 şifre takımı seçimi ve anahtar değişimi için iki gidiş-dönüş (2-RTT) harcardı. TLS 1.3, istemcinin anahtar payını doğrudan ClientHello içinde gönderir; anahtar anlaşması ve kimlik doğrulaması 1-RTT içinde bitip AES-GCM şifreli veri başlar."
          }
        ]
      }
    },
    firewall: {
      en: {
        title: "CIDR Bitmasking & Stateless Rule Order",
        summary:
          "Firewalls turn human-readable IPv4 addresses into 32-bit integers and apply bitwise AND masks from top to bottom. The first enabled matching rule decides the packet's fate.",
        terms: ["CIDR /24 & /0", "Bitwise AND", "First-Match Wins", "Default Deny"],
        qa: [
          {
            q: "What do /24 and /0 mean in CIDR notation?",
            a: "The prefix length tells how many leading bits form the network ID. A /24 mask sets the first 24 bits to 1 (255.255.255.0), matching 256 addresses. A /0 mask sets all 32 bits to 0 (0.0.0.0), so (IP & 0) is always 0 and every valid IPv4 address matches."
          },
          {
            q: "Why does rule order matter in a firewall?",
            a: "Firewalls evaluate rules top-to-bottom and stop on the first match. Putting a broad ALLOW 0.0.0.0/0 rule above a specific DENY rule for an abusive subnet makes the DENY unreachable. Specific blocks belong near the top; catch-all rules belong at the bottom."
          },
          {
            q: "Why end a ruleset with a zero-trust default deny?",
            a: "Default deny (DENY ANY 0.0.0.0/0 ANY) ensures that any unknown port, protocol, or forgotten service is blocked unless an explicit allow rule permits it. That cuts the attack surface when new services appear accidentally."
          }
        ]
      },
      tr: {
        title: "CIDR Bit Maskeleme ve Kural Sırası",
        summary:
          "Güvenlik duvarları IPv4 adreslerini 32-bit tam sayıya çevirir ve yukarıdan aşağıya bit düzeyinde AND maskesi uygular. Eşleşen ilk etkin kural paketin kararını belirler.",
        terms: ["CIDR /24 ve /0", "Bit Düzeyi AND", "İlk Eşleşme Kazanır", "Varsayılan Ret"],
        qa: [
          {
            q: "CIDR gösteriminde /24 ve /0 ne anlama gelir?",
            a: "Önek uzunluğu, baştan kaç bitin ağ kimliğini oluşturduğunu belirtir. /24 maskesi ilk 24 biti 1 yapar (255.255.255.0) ve 256 adresi kapsar. /0 maskesi tüm 32 biti 0 yapar (0.0.0.0); (IP & 0) daima 0 çıktığı için tüm geçerli IPv4 adresleri eşleşir."
          },
          {
            q: "Güvenlik duvarında kural sırası neden kritiktir?",
            a: "Kurallar yukarıdan aşağıya okunur ve ilk eşleşmede durulur. Geniş bir ALLOW 0.0.0.0/0 kuralını belirli bir DENY kuralının üstüne koyarsan alttaki engelleme hiç çalışmaz. Özel engeller üste, genel kurallar alta yazılır."
          },
          {
            q: "Kural listesi neden sıfır güven varsayılan ret ile biter?",
            a: "Varsayılan ret (DENY ANY 0.0.0.0/0 ANY), açıkça izin verilmeyen her port ve protokolü otomatik olarak engeller. Yanlışlıkla açılan bir servis dış dünyaya sızmaz."
          }
        ]
      }
    },
    crypto: {
      en: {
        title: "Hash Avalanche & Diffie-Hellman",
        summary:
          "Modern security splits integrity (hashing) from key agreement (public-key math). One small change must scramble a hash, while public parameters must not expose private secrets.",
        terms: ["FIPS 180-4 SHA-256", "Hamming Distance", "Modular Exponentiation", "Discrete Log"],
        qa: [
          {
            q: "What is the SHA-256 avalanche effect?",
            a: "Flipping a single input bit should flip roughly half (about 128 of 256) of the output digest bits unpredictably. Without that property, attackers could spot near-identical inputs or steer digests toward collisions."
          },
          {
            q: "Why can't Eve recover K even though she sees p, g, A, and B?",
            a: "Eve watches the public wire and captures A = g^a mod p and B = g^b mod p, but never sees private exponents a or b. Alice computes B^a mod p and Bob computes A^b mod p. Both equal g^(ab) mod p, yet combining A and B directly does not reveal g^(ab)."
          },
          {
            q: "Why is the discrete logarithm problem hard?",
            a: "Computing g^a mod p forward is fast with repeated squaring. Going backward (finding a from g, p, and g^a mod p) has no fast general algorithm when p is a large safe prime (2048+ bits). The small primes in this lab make the math readable, not secure for production."
          }
        ]
      },
      tr: {
        title: "Hash Çığ Etkisi ve Diffie-Hellman",
        summary:
          "Modern güvenlik, bütünlüğü (hash) anahtar anlaşmasından (açık anahtarlı matematik) ayırır. Girdideki tek bir değişiklik özeti tamamen dağıtmalı, açık veriler gizli anahtarı sızdırmamalıdır.",
        terms: ["FIPS 180-4 SHA-256", "Hamming Mesafesi", "Modüler Üs Alma", "Ayrık Logaritma"],
        qa: [
          {
            q: "SHA-256 çığ etkisi (avalanche effect) nedir?",
            a: "Girdideki tek bir biti çevirmek, 256 çıkış bitinin yaklaşık yarısını (~128 bit) tahmin edilemez biçimde değiştirmelidir. Bu özellik olmasaydı saldırganlar benzer girdileri ayırt edebilir veya çakışma arayışını hızlandırabilirdi."
          },
          {
            q: "Eve, p, g, A ve B değerlerini gördüğü halde K'yı neden bulamaz?",
            a: "Eve açık hattı dinleyip A = g^a mod p ve B = g^b mod p değerlerini yakalar ama gizli üsler a ve b'yi göremez. Alice B^a mod p, Bob A^b mod p hesaplar. İkisi de g^(ab) mod p bulur; ancak A ve B'yi çarpmak g^(ab) değerini vermez."
          },
          {
            q: "Ayrık logaritma problemi (discrete log) neden zordur?",
            a: "g^a mod p işlemini ileri doğru hesaplamak hızlıdır. Tersi yönde (g, p ve g^a mod p biliniyorken a'yı bulmak), p çok büyük bir asal sayı (2048+ bit) olduğunda hızlı bir genel algoritmaya sahip değildir. Bu labdaki küçük asallar matematiği göstermek içindir, üretim için güvenli değildir."
          }
        ]
      }
    }
  };

  // ==========================================================================
  // Application State
  // ==========================================================================
  let lang = readStoredLang();
  let reducedMotion = !!motionQuery.matches;
  let activeTab = "packets";
  let guideTopic = "packets";
  let lastFocusBeforeDrawer = null;

  // Tab 01 simulation state
  const sim = Engine.createNetworkSim();
  let playing = !reducedMotion;
  let floodActive = false;
  let defenseActive = false;
  let rafId = null;
  let lastTs = 0;
  let lastDomSyncTs = 0;

  // Tab 02 firewall state
  let fwRules = cloneRules(Engine.DEFAULT_FIREWALL_RULES || []);
  let activePresetId = "sshBrute";
  let lastEvalResult = null;
  let lastEvalPacket = null;
  let inspectedRuleIndex = 0;
  let customRuleCounter = 100;

  // Tab 03 crypto state
  const dhPresets = Array.isArray(Engine.DH_PRESETS) && Engine.DH_PRESETS.length
    ? Engine.DH_PRESETS
    : [{ id: "small", label: "p = 23, g = 5", p: 23, g: 5, maxSecret: 20 }];
  let currentDhPreset = dhPresets[0];
  let currentShaCompare = null;
  let currentDhState = null;

  // ==========================================================================
  // DOM References
  // ==========================================================================
  const $ = (id) => document.getElementById(id);

  const tabBtns = Array.from(document.querySelectorAll(".pp-tab"));
  const panels = {
    packets: $("panel-packets"),
    firewall: $("panel-firewall"),
    crypto: $("panel-crypto")
  };

  const langToggle = $("lang-toggle");
  const drawerToggle = $("drawer-toggle");
  const drawerBackdrop = $("drawer-backdrop");
  const drawer = $("mentor-drawer");
  const drawerClose = $("drawer-close");
  const drawerKicker = $("drawer-kicker");
  const drawerContent = $("drawer-content");
  const drawerTabs = Array.from(document.querySelectorAll(".pp-dtab"));

  // Tab 01 elements
  const topoCanvas = $("pp-topology-canvas");
  const topoQueueMeta = $("topo-queue-meta");
  const kpiSent = $("pkt-kpi-sent");
  const kpiDelivered = $("pkt-kpi-delivered");
  const kpiDropped = $("pkt-kpi-dropped");
  const kpiBlocked = $("pkt-kpi-blocked");
  const kpiRtt = $("pkt-kpi-rtt");
  const kpiHealth = $("pkt-kpi-health");
  const kpiHealthCard = $("pkt-kpi-health-card");
  const btnTcp = $("btn-tcp");
  const btnTls = $("btn-tls");
  const btnFlood = $("btn-flood");
  const btnDefense = $("btn-defense");
  const btnPlay = $("btn-play");
  const btnPlayLabel = $("btn-play-label");
  const btnReset = $("btn-reset");
  const netStatus = $("net-status");
  const netStatusText = $("net-status-text");
  const wireBody = $("wire-body");
  const wireCount = $("wire-count");

  // Tab 02 elements
  const fwTestForm = $("fw-test-form");
  const fwSrcIp = $("fw-src-ip");
  const fwProto = $("fw-proto");
  const fwDstPort = $("fw-dst-port");
  const fwPresetsEl = $("fw-presets");
  const fwTestError = $("fw-test-error");
  const fwVerdictBadge = $("fw-verdict-badge");
  const fwVerdictSummary = $("fw-verdict-summary");
  const fwStepsList = $("fw-steps-list");
  const cidrInspectedLabel = $("cidr-inspected-label");
  const cidrMetaStrip = $("cidr-meta-strip");
  const cidrBreakdown = $("cidr-breakdown");
  const fwRulesCount = $("fw-rules-count");
  const fwRulesBody = $("fw-rules-body");
  const fwResetRules = $("fw-reset-rules");
  const fwAddForm = $("fw-add-form");
  const ruleAction = $("rule-action");
  const ruleProto = $("rule-proto");
  const ruleCidr = $("rule-cidr");
  const rulePort = $("rule-port");
  const ruleLabel = $("rule-label");
  const fwAddError = $("fw-add-error");

  // Tab 03 elements
  const shaInputA = $("sha-input-a");
  const shaInputB = $("sha-input-b");
  const btnFlipBit = $("btn-flip-bit");
  const shaHamming = $("sha-hamming");
  const shaAvalanche = $("sha-avalanche");
  const shaDigestA = $("sha-digest-a");
  const shaDigestB = $("sha-digest-b");
  const avalancheCanvas = $("pp-avalanche-canvas");
  const dhPresetSelect = $("dh-preset");
  const dhAlice = $("dh-alice");
  const dhBob = $("dh-bob");
  const dhAliceVal = $("dh-alice-val");
  const dhBobVal = $("dh-bob-val");
  const dhMatchPill = $("dh-match-pill");
  const dhCanvas = $("pp-dh-canvas");
  const dhEqA = $("dh-eq-a");
  const dhEqB = $("dh-eq-b");
  const dhEqK = $("dh-eq-k");

  // ==========================================================================
  // Helpers
  // ==========================================================================
  function readStoredLang() {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === "tr" || saved === "en") return saved;
    } catch (_) {
      // Ignore storage failures in restricted contexts
    }
    return "en";
  }

  function storeLang(nextLang) {
    try {
      window.localStorage.setItem(LANG_KEY, nextLang);
    } catch (_) {
      // Ignore storage failures
    }
  }

  function t(key) {
    const dict = I18N[lang] || I18N.en;
    return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : I18N.en[key] || key;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cloneRules(rules) {
    return rules.map((r) => ({
      id: r.id,
      enabled: r.enabled !== false,
      action: r.action,
      proto: r.proto,
      cidr: r.cidr,
      port: r.port,
      label: r.label,
      labelTr: r.labelTr || r.label,
      custom: !!r.custom
    }));
  }

  function ruleDisplayLabel(rule) {
    if (!rule) return "";
    return lang === "tr" && rule.labelTr ? rule.labelTr : rule.label;
  }

  function syncCanvasSize(canvas) {
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = Math.max(260, Math.floor(parent.clientWidth));
    const h = Math.max(180, Math.floor(parent.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(w * dpr);
    const targetH = Math.floor(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
    }
  }

  function renderVisualOpts() {
    return { lang, reducedMotion };
  }

  // ==========================================================================
  // Language Sync (localStorage["mg-lang"] + mg:lang-change)
  // ==========================================================================
  function applyLanguage(nextLang, shouldBroadcast) {
    lang = nextLang === "tr" ? "tr" : "en";
    document.documentElement.lang = lang;
    storeLang(lang);

    const opts = langToggle.querySelectorAll("[data-lang-opt]");
    opts.forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-lang-opt") === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val.indexOf("<span") !== -1) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });

    drawerKicker.textContent = t("drawerKicker");
    btnPlayLabel.textContent = playing ? t("btnPause") : t("btnPlay");

    renderFwPresets();
    renderFwRulesTable();
    if (lastEvalPacket) {
      evaluateCurrentPacket(false);
    }
    renderDhPresets();
    updateCryptoDisplays();
    renderDrawerContent();
    syncNetworkDom(sim.getSnapshot());
    drawActiveCanvases();

    if (shouldBroadcast) {
      window.dispatchEvent(new CustomEvent("mg:lang-change", { detail: { lang } }));
    }
  }

  langToggle.addEventListener("click", () => {
    applyLanguage(lang === "en" ? "tr" : "en", true);
  });

  window.addEventListener("mg:lang-change", (ev) => {
    const next = ev && ev.detail && ev.detail.lang;
    if ((next === "en" || next === "tr") && next !== lang) {
      applyLanguage(next, false);
    }
  });

  // ==========================================================================
  // ARIA Tab Bar with Keyboard Navigation
  // ==========================================================================
  function activateTab(tabId, focusTab) {
    if (!panels[tabId]) return;
    activeTab = tabId;

    tabBtns.forEach((btn) => {
      const isCurrent = btn.getAttribute("data-tab") === tabId;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
      btn.setAttribute("tabindex", isCurrent ? "0" : "-1");
      if (isCurrent && focusTab) btn.focus();
    });

    Object.keys(panels).forEach((key) => {
      panels[key].hidden = key !== tabId;
    });

    guideTopic = tabId;
    syncDrawerTabHighlight();

    // Force crisp redraw once panel becomes visible and has measured layout size
    window.requestAnimationFrame(() => {
      drawActiveCanvases();
    });
  }

  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      activateTab(btn.getAttribute("data-tab"), false);
    });

    btn.addEventListener("keydown", (ev) => {
      let nextIdx = -1;
      if (ev.key === "ArrowRight") nextIdx = (idx + 1) % tabBtns.length;
      else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
      else if (ev.key === "Home") nextIdx = 0;
      else if (ev.key === "End") nextIdx = tabBtns.length - 1;

      if (nextIdx !== -1) {
        ev.preventDefault();
        activateTab(tabBtns[nextIdx].getAttribute("data-tab"), true);
      }
    });
  });

  // ==========================================================================
  // Tab 01: Live Packet & DDoS Lab
  // ==========================================================================
  function flagBadgeClass(flags, status) {
    const f = String(flags || "").toUpperCase();
    if (status === "dropped") return "pp-badge-dropped";
    if (f.indexOf("TLS") !== -1 || f.indexOf("HELLO") !== -1 || f.indexOf("FINISHED") !== -1 || f.indexOf("AES") !== -1) {
      return "pp-badge-tls";
    }
    if (f.indexOf("ACK") !== -1 || f.indexOf("HTTP") !== -1) {
      return "pp-badge-delivered";
    }
    return "pp-badge-syn";
  }

  function statusBadgeClass(status) {
    const s = String(status || "").toLowerCase();
    if (s === "dropped" || s === "blocked") return "pp-badge-dropped";
    if (s === "warning") return "pp-badge-rate";
    if (s === "delivered" || s === "ok") return "pp-badge-delivered";
    return "pp-badge-transit";
  }

  function syncNetworkDom(snapshot) {
    if (!snapshot) return;
    const stats = snapshot.stats || {};
    const sent = stats.sent || 0;
    const delivered = stats.delivered || 0;
    const dropped = stats.dropped || 0;
    const blocked = stats.blockedByFw || 0;
    const rtt = Math.round(stats.avgRttMs != null ? stats.avgRttMs : 24);
    const health = Math.max(0, Math.min(100, Math.round(stats.serverHealthPct != null ? stats.serverHealthPct : 100)));

    kpiSent.textContent = String(sent);
    kpiDelivered.textContent = String(delivered);
    kpiDropped.textContent = String(dropped);
    kpiBlocked.textContent = String(blocked);
    kpiRtt.textContent = rtt + " ms";
    kpiHealth.textContent = health + "%";

    const healthLevel = health < 50 ? "crit" : health < 80 ? "warn" : "ok";
    kpiHealthCard.setAttribute("data-level", healthLevel);
    kpiHealth.className = "pp-kpi-val mono " + (health < 50 ? "is-crimson" : health < 80 ? "is-amber" : "is-emerald");

    const synQ = snapshot.synQueue != null ? snapshot.synQueue : 0;
    const maxSynQ = snapshot.maxSynQueue != null ? snapshot.maxSynQueue : 16;
    topoQueueMeta.textContent = "SYN Queue: " + synQ + " / " + maxSynQ;

    // Status pill
    if (!playing) {
      netStatus.setAttribute("data-state", "paused");
      netStatusText.textContent = t("statusPaused");
    } else if (floodActive && defenseActive) {
      netStatus.setAttribute("data-state", "shield");
      netStatusText.textContent = t("statusShield");
    } else if (floodActive) {
      netStatus.setAttribute("data-state", "attack");
      netStatusText.textContent = t("statusAttack");
    } else {
      netStatus.setAttribute("data-state", "running");
      netStatusText.textContent = t("statusRunning");
    }

    // Recent 15 frames in Packet Wire Inspector
    const allLog = Array.isArray(snapshot.log) ? snapshot.log : [];
    const recent = allLog.slice(0, 15);
    wireCount.textContent = recent.length + " / 15 frames";

    if (!recent.length) {
      wireBody.innerHTML = "<tr class=\"pp-empty-row\"><td colspan=\"9\">" + escapeHtml(t("wireEmpty")) + "</td></tr>";
      return;
    }

    const rowsHtml = recent.map((entry) => {
      const fClass = flagBadgeClass(entry.flags, entry.status);
      const sClass = statusBadgeClass(entry.status);
      const seqAck = (entry.seq != null ? entry.seq : "—") + " / " + (entry.ack != null ? entry.ack : "—");
      return (
        "<tr>" +
        "<td class=\"is-muted\">" + escapeHtml(entry.id != null ? entry.id : "·") + "</td>" +
        "<td class=\"is-muted\">" + escapeHtml(entry.time || "—") + "</td>" +
        "<td>" + escapeHtml(entry.proto || "TCP") + "</td>" +
        "<td><span class=\"pp-badge " + fClass + "\">" + escapeHtml(entry.flags || "SYN") + "</span></td>" +
        "<td>" + escapeHtml(entry.src || "—") + "</td>" +
        "<td>" + escapeHtml(entry.dst || "—") + "</td>" +
        "<td>" + escapeHtml(seqAck) + "</td>" +
        "<td><span class=\"pp-badge " + sClass + "\">" + escapeHtml(String(entry.status || "ok").toUpperCase()) + "</span></td>" +
        "<td class=\"is-muted\">" + escapeHtml(entry.note || "") + "</td>" +
        "</tr>"
      );
    }).join("");

    wireBody.innerHTML = rowsHtml;
  }

  function drawTopology() {
    if (!topoCanvas) return;
    syncCanvasSize(topoCanvas);
    Visuals.drawTopologyCanvas(topoCanvas, sim.getSnapshot(), renderVisualOpts());
  }

  function stepOnceAndRender(dt) {
    sim.step(dt);
    const snap = sim.getSnapshot();
    syncNetworkDom(snap);
    if (activeTab === "packets") {
      syncCanvasSize(topoCanvas);
      Visuals.drawTopologyCanvas(topoCanvas, snap, renderVisualOpts());
    }
  }

  function loop(ts) {
    if (!playing) {
      rafId = null;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.08, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;

    sim.step(dt);
    const snap = sim.getSnapshot();

    if (activeTab === "packets") {
      syncCanvasSize(topoCanvas);
      Visuals.drawTopologyCanvas(topoCanvas, snap, renderVisualOpts());
    }

    if (ts - lastDomSyncTs > 140) {
      lastDomSyncTs = ts;
      syncNetworkDom(snap);
    }

    rafId = window.requestAnimationFrame(loop);
  }

  function startLoop() {
    if (playing && rafId === null) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  btnTcp.addEventListener("click", () => {
    sim.triggerTcpHandshake();
    if (reducedMotion && !playing) {
      stepOnceAndRender(0.05);
    } else {
      syncNetworkDom(sim.getSnapshot());
      drawTopology();
    }
  });

  btnTls.addEventListener("click", () => {
    sim.triggerTlsHandshake();
    if (reducedMotion && !playing) {
      stepOnceAndRender(0.05);
    } else {
      syncNetworkDom(sim.getSnapshot());
      drawTopology();
    }
  });

  btnFlood.addEventListener("click", () => {
    floodActive = !floodActive;
    btnFlood.setAttribute("aria-pressed", floodActive ? "true" : "false");
    sim.setFlood(floodActive);
    if (reducedMotion && !playing) {
      stepOnceAndRender(0.08);
    } else {
      syncNetworkDom(sim.getSnapshot());
      drawTopology();
    }
  });

  btnDefense.addEventListener("click", () => {
    defenseActive = !defenseActive;
    btnDefense.setAttribute("aria-pressed", defenseActive ? "true" : "false");
    sim.setDefense({ synCookies: defenseActive, rateLimit: defenseActive });
    if (reducedMotion && !playing) {
      stepOnceAndRender(0.08);
    } else {
      syncNetworkDom(sim.getSnapshot());
      drawTopology();
    }
  });

  btnPlay.addEventListener("click", () => {
    playing = !playing;
    btnPlay.setAttribute("aria-pressed", playing ? "true" : "false");
    btnPlayLabel.textContent = playing ? t("btnPause") : t("btnPlay");
    if (playing) {
      startLoop();
    } else {
      stopLoop();
    }
    syncNetworkDom(sim.getSnapshot());
  });

  btnReset.addEventListener("click", () => {
    floodActive = false;
    defenseActive = false;
    btnFlood.setAttribute("aria-pressed", "false");
    btnDefense.setAttribute("aria-pressed", "false");
    sim.reset();
    sim.setFlood(false);
    sim.setDefense({ synCookies: false, rateLimit: false });
    syncNetworkDom(sim.getSnapshot());
    drawTopology();
  });

  // ==========================================================================
  // Tab 02: Firewall & CIDR Sandbox
  // ==========================================================================
  function actionBadgeClass(action) {
    if (action === "ALLOW") return "pp-badge-allow";
    if (action === "RATE_LIMIT") return "pp-badge-rate";
    return "pp-badge-deny";
  }

  function renderFwPresets() {
    const presets = Array.isArray(Engine.FIREWALL_PRESETS) ? Engine.FIREWALL_PRESETS : [];
    fwPresetsEl.innerHTML = presets.map((p) => {
      const lbl = lang === "tr" && p.labelTr ? p.labelTr : p.label;
      const activeCls = p.id === activePresetId ? " is-active" : "";
      return (
        "<button type=\"button\" class=\"pp-preset-btn" + activeCls + "\" data-preset-id=\"" + escapeHtml(p.id) + "\">" +
        "<span class=\"mono is-muted\">" + escapeHtml(p.proto) + ":" + escapeHtml(p.dstPort) + "</span>" +
        "<span>" + escapeHtml(lbl) + "</span>" +
        "</button>"
      );
    }).join("");

    fwPresetsEl.querySelectorAll("[data-preset-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-preset-id");
        const preset = presets.find((x) => x.id === pid);
        if (!preset) return;
        activePresetId = pid;
        fwSrcIp.value = preset.srcIp;
        fwProto.value = preset.proto;
        fwDstPort.value = preset.dstPort === "ANY" ? "" : String(preset.dstPort);
        renderFwPresets();
        evaluateCurrentPacket(true);
      });
    });
  }

  function renderBinaryRow(label, binStr, prefix, compareBin, mode) {
    const clean = String(binStr || "").replace(/[^01.]/g, "");
    const octets = clean.split(".");
    const cmpOctets = compareBin ? String(compareBin).replace(/[^01.]/g, "").split(".") : null;

    let bitIndex = 0;
    const octHtml = octets.map((oct, oi) => {
      const cmpOct = cmpOctets && cmpOctets[oi] ? cmpOctets[oi] : "";
      let chars = "";
      for (let bi = 0; bi < oct.length; bi++) {
        const ch = oct[bi];
        const inPrefix = bitIndex < prefix;
        let cls = inPrefix ? "is-net" : "is-host";
        if (mode === "and" && inPrefix && cmpOct) {
          cls = ch === cmpOct[bi] ? "is-match-ok" : "is-diff";
        }
        chars += "<span class=\"pp-bit " + cls + "\">" + ch + "</span>";
        bitIndex++;
      }
      return "<span class=\"pp-octet\">" + chars + "</span>";
    }).join("<span class=\"is-muted\">.</span>");

    return (
      "<div class=\"pp-cidr-row\">" +
      "<span class=\"pp-cidr-row-label\">" + escapeHtml(label) + "</span>" +
      "<div class=\"pp-cidr-bits\">" + octHtml + "</div>" +
      "</div>"
    );
  }

  function renderCidrBreakdown(ruleIndex) {
    const rule = fwRules[ruleIndex] || fwRules[0];
    if (!rule || !lastEvalPacket) {
      cidrBreakdown.innerHTML = "";
      cidrMetaStrip.innerHTML = "";
      return;
    }

    const parsed = Engine.parseCidr(rule.cidr);
    const detail = Engine.ipInCidr(lastEvalPacket.srcIp, rule.cidr);
    const prefix = parsed && parsed.valid ? parsed.prefix : 0;

    cidrInspectedLabel.textContent = "Rule #" + (ruleIndex + 1) + " · " + rule.cidr;

    const matchBadge = detail.match
      ? "<span class=\"pp-badge pp-badge-allow\">" + escapeHtml(t("cidrMatch")) + "</span>"
      : "<span class=\"pp-badge pp-badge-deny\">" + escapeHtml(t("cidrNoMatch")) + "</span>";

    cidrMetaStrip.innerHTML =
      "<span>" + escapeHtml(t("lblSrcIp")) + ": <strong>" + escapeHtml(lastEvalPacket.srcIp) + "</strong></span>" +
      "<span>" + escapeHtml(t("cidrPrefix")) + ": <strong>/" + escapeHtml(prefix) + "</strong> (" + escapeHtml(parsed.maskStr || "—") + ")</span>" +
      "<span>" + escapeHtml(t("cidrHosts")) + ": <strong>" + escapeHtml(parsed.hostCount != null ? parsed.hostCount.toLocaleString() : "—") + "</strong></span>" +
      matchBadge;

    if (!detail.ipBin || !detail.maskBin || !detail.maskedIpBin || !detail.netBin) {
      cidrBreakdown.innerHTML = "<div class=\"is-crimson\">" + escapeHtml(detail.error || t("fwInvalidCidr")) + "</div>";
      return;
    }

    cidrBreakdown.innerHTML =
      renderBinaryRow(t("cidrIp"), detail.ipBin, prefix, null, "ip") +
      renderBinaryRow(t("cidrMask"), detail.maskBin, prefix, null, "mask") +
      "<div class=\"pp-cidr-divider\"></div>" +
      renderBinaryRow(t("cidrAnd"), detail.maskedIpBin, prefix, detail.netBin, "and") +
      renderBinaryRow(t("cidrNet"), detail.netBin, prefix, null, "net");
  }

  function renderFwEvaluation() {
    if (!lastEvalResult) return;

    const action = lastEvalResult.action || "DENY";
    fwVerdictBadge.textContent = action;
    fwVerdictBadge.setAttribute("data-action", action);

    if (lastEvalResult.matchedRuleIndex != null && lastEvalResult.matchedRuleIndex >= 0) {
      const mRule = fwRules[lastEvalResult.matchedRuleIndex];
      fwVerdictSummary.innerHTML =
        escapeHtml(t("fwMatchedBy")) + " <strong class=\"mono is-bright\">#" +
        (lastEvalResult.matchedRuleIndex + 1) + "</strong>: " +
        "<span class=\"pp-badge " + actionBadgeClass(action) + "\">" + escapeHtml(action) + "</span> " +
        escapeHtml(ruleDisplayLabel(mRule));
    } else {
      fwVerdictSummary.textContent = t("fwFallbackDeny");
    }

    const steps = Array.isArray(lastEvalResult.steps) ? lastEvalResult.steps : [];
    fwStepsList.innerHTML = steps.map((step) => {
      const rIdx = step.index != null ? step.index : 0;
      const rule = fwRules[rIdx];
      const label = rule ? ruleDisplayLabel(rule) : (step.label || "");
      const disabled = rule && !rule.enabled;
      const cls =
        "pp-step-item" +
        (step.matched ? " is-match" : "") +
        (rIdx === inspectedRuleIndex ? " is-selected" : "");

      const chkProto = "<span class=\"pp-chk " + (step.protoMatch ? "is-ok" : "is-miss") + "\">P:" + (step.protoMatch ? "✓" : "×") + "</span>";
      const chkCidr = "<span class=\"pp-chk " + (step.cidrMatch ? "is-ok" : "is-miss") + "\">IP:" + (step.cidrMatch ? "✓" : "×") + "</span>";
      const chkPort = "<span class=\"pp-chk " + (step.portMatch ? "is-ok" : "is-miss") + "\">PT:" + (step.portMatch ? "✓" : "×") + "</span>";

      return (
        "<li>" +
        "<button type=\"button\" class=\"" + cls + "\" data-step-idx=\"" + rIdx + "\">" +
        "<span class=\"pp-step-left\">" +
        "<span class=\"pp-step-idx mono\">#" + (rIdx + 1) + "</span>" +
        "<span class=\"pp-badge " + actionBadgeClass(step.action) + "\">" + escapeHtml(step.action) + "</span>" +
        "<span>" + escapeHtml(label) + (disabled ? " (" + escapeHtml(t("fwRuleDisabled")) + ")" : "") + "</span>" +
        "</span>" +
        "<span class=\"pp-step-checks mono\">" + (disabled ? "<span class=\"pp-chk\">OFF</span>" : chkProto + chkCidr + chkPort) + "</span>" +
        "</button>" +
        "</li>"
      );
    }).join("");

    fwStepsList.querySelectorAll("[data-step-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        inspectedRuleIndex = Number(btn.getAttribute("data-step-idx")) || 0;
        renderFwEvaluation();
        renderCidrBreakdown(inspectedRuleIndex);
        renderFwRulesTable();
      });
    });

    renderCidrBreakdown(inspectedRuleIndex);
  }

  function evaluateCurrentPacket(selectMatchedRule) {
    const srcIp = fwSrcIp.value.trim();
    const proto = fwProto.value;
    const rawPort = fwDstPort.value.trim();

    if (Engine.ipv4ToInt(srcIp) === null) {
      fwTestError.textContent = t("fwInvalidIp");
      fwTestError.hidden = false;
      return;
    }

    let dstPort = "ANY";
    if (rawPort !== "") {
      const pNum = Number(rawPort);
      if (!Number.isInteger(pNum) || pNum < 0 || pNum > 65535) {
        fwTestError.textContent = t("fwInvalidPort");
        fwTestError.hidden = false;
        return;
      }
      dstPort = pNum;
    }

    fwTestError.hidden = true;
    lastEvalPacket = { srcIp, dstIp: "10.0.4.80", proto, dstPort };
    lastEvalResult = Engine.evaluateFirewall(fwRules, lastEvalPacket);

    if (selectMatchedRule) {
      inspectedRuleIndex = lastEvalResult.matchedRuleIndex != null && lastEvalResult.matchedRuleIndex >= 0
        ? lastEvalResult.matchedRuleIndex
        : 0;
    } else if (inspectedRuleIndex >= fwRules.length) {
      inspectedRuleIndex = Math.max(0, fwRules.length - 1);
    }

    renderFwEvaluation();
    renderFwRulesTable();
  }

  function renderFwRulesTable() {
    fwRulesCount.textContent = fwRules.length + (lang === "tr" ? " kural" : " rules");
    const matchedIdx = lastEvalResult && lastEvalResult.matchedRuleIndex != null
      ? lastEvalResult.matchedRuleIndex
      : -1;

    fwRulesBody.innerHTML = fwRules.map((rule, idx) => {
      const rowCls = [
        idx === matchedIdx ? "is-matched-row" : "",
        !rule.enabled ? "is-disabled-row" : "",
        idx === inspectedRuleIndex ? "is-inspected-row" : ""
      ].filter(Boolean).join(" ");

      const delDisabled = !rule.custom;
      return (
        "<tr class=\"" + rowCls + "\" data-rule-row=\"" + idx + "\">" +
        "<td class=\"mono is-muted\">" + (idx + 1) + "</td>" +
        "<td><input type=\"checkbox\" class=\"pp-toggle-check\" data-rule-toggle=\"" + idx + "\"" + (rule.enabled ? " checked" : "") + " aria-label=\"Toggle rule " + (idx + 1) + "\"></td>" +
        "<td><span class=\"pp-badge " + actionBadgeClass(rule.action) + "\">" + escapeHtml(rule.action) + "</span></td>" +
        "<td class=\"mono\">" + escapeHtml(rule.proto) + "</td>" +
        "<td class=\"mono\">" + escapeHtml(rule.cidr) + "</td>" +
        "<td class=\"mono\">" + escapeHtml(rule.port) + "</td>" +
        "<td>" + escapeHtml(ruleDisplayLabel(rule)) + "</td>" +
        "<td class=\"ta-right\">" +
          "<div class=\"pp-row-actions\">" +
            "<button type=\"button\" class=\"pp-mini-btn\" data-rule-up=\"" + idx + "\"" + (idx === 0 ? " disabled" : "") + " aria-label=\"Move rule up\">↑</button>" +
            "<button type=\"button\" class=\"pp-mini-btn\" data-rule-down=\"" + idx + "\"" + (idx === fwRules.length - 1 ? " disabled" : "") + " aria-label=\"Move rule down\">↓</button>" +
            "<button type=\"button\" class=\"pp-mini-btn is-del\" data-rule-del=\"" + idx + "\"" + (delDisabled ? " disabled" : "") + " aria-label=\"Delete custom rule\">×</button>" +
          "</div>" +
        "</td>" +
        "</tr>"
      );
    }).join("");

    // Row click inspects binary CIDR
    fwRulesBody.querySelectorAll("[data-rule-row]").forEach((tr) => {
      tr.addEventListener("click", (ev) => {
        if (ev.target.closest("button") || ev.target.closest("input")) return;
        inspectedRuleIndex = Number(tr.getAttribute("data-rule-row")) || 0;
        renderFwEvaluation();
        renderCidrBreakdown(inspectedRuleIndex);
        renderFwRulesTable();
      });
    });

    fwRulesBody.querySelectorAll("[data-rule-toggle]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const idx = Number(chk.getAttribute("data-rule-toggle"));
        if (fwRules[idx]) {
          fwRules[idx].enabled = chk.checked;
          evaluateCurrentPacket(true);
        }
      });
    });

    fwRulesBody.querySelectorAll("[data-rule-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-rule-up"));
        if (idx > 0) {
          const tmp = fwRules[idx - 1];
          fwRules[idx - 1] = fwRules[idx];
          fwRules[idx] = tmp;
          evaluateCurrentPacket(true);
        }
      });
    });

    fwRulesBody.querySelectorAll("[data-rule-down]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-rule-down"));
        if (idx < fwRules.length - 1) {
          const tmp = fwRules[idx + 1];
          fwRules[idx + 1] = fwRules[idx];
          fwRules[idx] = tmp;
          evaluateCurrentPacket(true);
        }
      });
    });

    fwRulesBody.querySelectorAll("[data-rule-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-rule-del"));
        if (fwRules[idx] && fwRules[idx].custom) {
          fwRules.splice(idx, 1);
          evaluateCurrentPacket(true);
        }
      });
    });
  }

  fwTestForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    activePresetId = "";
    renderFwPresets();
    evaluateCurrentPacket(true);
  });

  fwResetRules.addEventListener("click", () => {
    fwRules = cloneRules(Engine.DEFAULT_FIREWALL_RULES || []);
    evaluateCurrentPacket(true);
  });

  fwAddForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const action = ruleAction.value;
    const proto = ruleProto.value;
    const cidr = ruleCidr.value.trim();
    const rawPort = rulePort.value.trim() || "ANY";
    const label = ruleLabel.value.trim() || ("Custom " + action + " " + cidr);

    const parsed = Engine.parseCidr(cidr);
    if (!parsed || !parsed.valid) {
      fwAddError.textContent = t("fwInvalidCidr");
      fwAddError.hidden = false;
      return;
    }

    let port = "ANY";
    if (rawPort.toUpperCase() !== "ANY") {
      const pNum = Number(rawPort);
      if (!Number.isInteger(pNum) || pNum < 0 || pNum > 65535) {
        fwAddError.textContent = t("fwInvalidRulePort");
        fwAddError.hidden = false;
        return;
      }
      port = pNum;
    }

    fwAddError.hidden = true;
    const newRule = {
      id: "custom-" + (++customRuleCounter),
      enabled: true,
      action,
      proto,
      cidr,
      port,
      label,
      labelTr: label,
      custom: true
    };

    // Insert before the last default-deny rule when present
    const insertIdx = fwRules.length > 0 ? fwRules.length - 1 : 0;
    fwRules.splice(insertIdx, 0, newRule);
    ruleCidr.value = "";
    rulePort.value = "";
    ruleLabel.value = "";
    inspectedRuleIndex = insertIdx;
    evaluateCurrentPacket(false);
  });

  // ==========================================================================
  // Tab 03: Crypto & Hash Lab
  // ==========================================================================
  function renderDhPresets() {
    dhPresetSelect.innerHTML = dhPresets.map((p) => (
      "<option value=\"" + escapeHtml(p.id) + "\"" + (p.id === currentDhPreset.id ? " selected" : "") + ">" +
      escapeHtml(p.label) +
      "</option>"
    )).join("");
  }

  function applyDhPresetBounds() {
    const maxS = Math.max(4, Number(currentDhPreset.maxSecret) || 20);
    dhAlice.max = String(maxS);
    dhBob.max = String(maxS);

    let aVal = Number(dhAlice.value) || 6;
    let bVal = Number(dhBob.value) || 15;
    if (aVal > maxS) aVal = Math.max(2, Math.floor(maxS * 0.35));
    if (bVal > maxS) bVal = Math.max(2, Math.floor(maxS * 0.7));
    dhAlice.value = String(aVal);
    dhBob.value = String(bVal);
  }

  function renderHighlightedHex(hexA, hexB, which) {
    const out = [];
    const len = Math.max(hexA.length, hexB.length);
    for (let i = 0; i < len; i++) {
      const ca = hexA[i] || "";
      const cb = hexB[i] || "";
      const ch = which === "a" ? ca : cb;
      const diff = ca !== cb;
      const cls = diff ? (which === "a" ? "pp-nib is-diff-a" : "pp-nib is-diff-b") : "pp-nib is-same";
      out.push("<span class=\"" + cls + "\">" + escapeHtml(ch) + "</span>");
    }
    return out.join("");
  }

  function updateCryptoDisplays() {
    // 1. SHA-256 Avalanche Lab
    const hexA = Engine.sha256Hex(shaInputA.value);
    const hexB = Engine.sha256Hex(shaInputB.value);
    currentShaCompare = Engine.compareHashes(hexA, hexB);

    shaHamming.textContent = currentShaCompare.hammingDistance + " / 256";
    shaAvalanche.textContent = Number(currentShaCompare.avalanchePct).toFixed(1) + "%";
    shaDigestA.innerHTML = renderHighlightedHex(hexA, hexB, "a");
    shaDigestB.innerHTML = renderHighlightedHex(hexA, hexB, "b");

    // 2. Diffie-Hellman
    const aSecret = Number(dhAlice.value) || 2;
    const bSecret = Number(dhBob.value) || 2;
    dhAliceVal.textContent = String(aSecret);
    dhBobVal.textContent = String(bSecret);

    currentDhState = Engine.computeDiffieHellman(
      currentDhPreset.p,
      currentDhPreset.g,
      aSecret,
      bSecret
    );

    dhMatchPill.textContent = currentDhState.match ? t("dhMatch") : t("dhMismatch");
    dhMatchPill.classList.toggle("is-mismatch", !currentDhState.match);

    dhEqA.textContent = "A = " + currentDhState.g + "^" + currentDhState.aliceSecret + " mod " + currentDhState.p + " = " + currentDhState.alicePublic;
    dhEqB.textContent = "B = " + currentDhState.g + "^" + currentDhState.bobSecret + " mod " + currentDhState.p + " = " + currentDhState.bobPublic;
    dhEqK.textContent =
      "K = " + currentDhState.bobPublic + "^" + currentDhState.aliceSecret + " mod " + currentDhState.p +
      " = " + currentDhState.alicePublic + "^" + currentDhState.bobSecret + " mod " + currentDhState.p +
      " = " + currentDhState.aliceShared;

    if (activeTab === "crypto") {
      drawCryptoCanvases();
    }
  }

  function drawCryptoCanvases() {
    if (avalancheCanvas && currentShaCompare) {
      syncCanvasSize(avalancheCanvas);
      Visuals.drawAvalancheMatrix(avalancheCanvas, currentShaCompare, renderVisualOpts());
    }
    if (dhCanvas && currentDhState) {
      syncCanvasSize(dhCanvas);
      Visuals.drawDiffieHellmanCanvas(dhCanvas, currentDhState, renderVisualOpts());
    }
  }

  shaInputA.addEventListener("input", updateCryptoDisplays);
  shaInputB.addEventListener("input", updateCryptoDisplays);

  btnFlipBit.addEventListener("click", () => {
    const flipped = Engine.flipOneBitInText(shaInputA.value);
    shaInputB.value = flipped;
    updateCryptoDisplays();
  });

  dhPresetSelect.addEventListener("change", () => {
    const found = dhPresets.find((p) => p.id === dhPresetSelect.value);
    if (found) {
      currentDhPreset = found;
      applyDhPresetBounds();
      updateCryptoDisplays();
    }
  });

  dhAlice.addEventListener("input", updateCryptoDisplays);
  dhBob.addEventListener("input", updateCryptoDisplays);

  // ==========================================================================
  // Slide-out Mentor Drawer
  // ==========================================================================
  function syncDrawerTabHighlight() {
    drawerTabs.forEach((btn) => {
      const isCurrent = btn.getAttribute("data-guide") === guideTopic;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
    });
  }

  function renderDrawerContent() {
    const topicObj = GUIDES[guideTopic] || GUIDES.packets;
    const data = topicObj[lang] || topicObj.en;
    const qaLabel = lang === "tr" ? "Kısa CS & Güvenlik Soru-Cevap" : "Quick CS & Security Q&A";

    const termsHtml = data.terms.map((term) => (
      "<span class=\"pp-term-pill mono\">" + escapeHtml(term) + "</span>"
    )).join("");

    const qaHtml = data.qa.map((item) => (
      "<details class=\"pp-qa-item\">" +
      "<summary>" + escapeHtml(item.q) + "</summary>" +
      "<p class=\"pp-qa-answer\">" + escapeHtml(item.a) + "</p>" +
      "</details>"
    )).join("");

    drawerContent.innerHTML =
      "<h3 class=\"pp-guide-heading\">" + escapeHtml(data.title) + "</h3>" +
      "<p class=\"pp-guide-text\">" + escapeHtml(data.summary) + "</p>" +
      "<div class=\"pp-terms-list\">" + termsHtml + "</div>" +
      "<h4 class=\"pp-qa-heading\">" + escapeHtml(qaLabel) + "</h4>" +
      qaHtml;

    drawerContent.querySelectorAll(".pp-qa-item").forEach((el) => {
      el.addEventListener("toggle", () => {
        if (el.open) {
          el.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "nearest"
          });
        }
      });
    });
  }

  function openDrawer() {
    lastFocusBeforeDrawer = document.activeElement;
    guideTopic = activeTab;
    syncDrawerTabHighlight();
    renderDrawerContent();
    document.body.classList.add("pp-drawer-open");
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    drawerToggle.setAttribute("aria-expanded", "true");
    drawerClose.focus();
  }

  function closeDrawer() {
    document.body.classList.remove("pp-drawer-open");
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    drawerToggle.setAttribute("aria-expanded", "false");
    if (
      lastFocusBeforeDrawer &&
      document.contains(lastFocusBeforeDrawer) &&
      typeof lastFocusBeforeDrawer.focus === "function"
    ) {
      lastFocusBeforeDrawer.focus();
    } else {
      drawerToggle.focus();
    }
    lastFocusBeforeDrawer = null;
  }

  drawerToggle.addEventListener("click", () => {
    if (drawer.hidden) openDrawer();
    else closeDrawer();
  });

  drawerClose.addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !drawer.hidden) {
      ev.preventDefault();
      closeDrawer();
    }
  });

  drawerTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      guideTopic = btn.getAttribute("data-guide") || "packets";
      syncDrawerTabHighlight();
      renderDrawerContent();
      drawerContent.scrollTop = 0;
    });
  });

  // ==========================================================================
  // Canvas Redraw & Reduced Motion Listeners
  // ==========================================================================
  function drawActiveCanvases() {
    if (activeTab === "packets") drawTopology();
    else if (activeTab === "crypto") drawCryptoCanvases();
  }

  window.addEventListener("resize", () => {
    drawActiveCanvases();
  });

  if (motionQuery && typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", (ev) => {
      reducedMotion = !!ev.matches;
      if (reducedMotion && playing) {
        playing = false;
        btnPlay.setAttribute("aria-pressed", "false");
        btnPlayLabel.textContent = t("btnPlay");
        stopLoop();
        syncNetworkDom(sim.getSnapshot());
      }
      drawActiveCanvases();
    });
  }

  // ==========================================================================
  // Boot
  // ==========================================================================
  btnPlay.setAttribute("aria-pressed", playing ? "true" : "false");
  sim.triggerTcpHandshake();
  if (reducedMotion) {
    // Advance one frame so the topology shows active packets without auto-looping
    sim.step(0.08);
    sim.step(0.08);
  }

  renderDhPresets();
  applyDhPresetBounds();
  // Keep initial Input B differing by 1 bit from Input A
  shaInputB.value = Engine.flipOneBitInText(shaInputA.value);

  applyLanguage(lang, false);
  evaluateCurrentPacket(true);

  if (playing) {
    startLoop();
  }
})();
