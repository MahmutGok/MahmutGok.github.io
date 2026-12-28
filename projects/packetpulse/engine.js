(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shared constants & helpers
  // ---------------------------------------------------------------------------

  const DEFAULT_NODES = [
    { id: 'client',   label: 'Client',   ip: '198.51.100.14', role: 'Endpoint' },
    { id: 'firewall', label: 'Firewall', ip: '10.0.0.1',      role: 'Edge Filter' },
    { id: 'router',   label: 'Router',   ip: '10.0.2.1',      role: 'Core L3' },
    { id: 'server',   label: 'Server',   ip: '10.0.4.80',     role: 'HTTPS Origin' }
  ];

  const NODE_ORDER = ['client', 'firewall', 'router', 'server'];

  const NODE_INDEX = {
    client: 0,
    firewall: 1,
    router: 2,
    server: 3
  };

  const DEFAULT_FIREWALL_RULES = [
    {
      id: 'rule-1',
      enabled: true,
      action: 'DENY',
      proto: 'TCP',
      cidr: '203.0.113.0/24',
      port: 22,
      label: 'SSH Brute-Force Block',
      labelTr: 'SSH Kaba Kuvvet Engeli'
    },
    {
      id: 'rule-2',
      enabled: true,
      action: 'ALLOW',
      proto: 'TCP',
      cidr: '10.0.0.0/24',
      port: 22,
      label: 'Internal Admin SSH',
      labelTr: 'İç Ağ Yönetici SSH'
    },
    {
      id: 'rule-3',
      enabled: true,
      action: 'ALLOW',
      proto: 'TCP',
      cidr: '0.0.0.0/0',
      port: 443,
      label: 'Public HTTPS',
      labelTr: 'Herkese Açık HTTPS'
    },
    {
      id: 'rule-4',
      enabled: true,
      action: 'RATE_LIMIT',
      proto: 'UDP',
      cidr: '0.0.0.0/0',
      port: 53,
      label: 'External DNS Rate-Limit',
      labelTr: 'Dış DNS Hız Sınırı'
    },
    {
      id: 'rule-5',
      enabled: true,
      action: 'DENY',
      proto: 'TCP',
      cidr: '10.0.0.0/8',
      port: 445,
      label: 'Block Lateral SMB Scan',
      labelTr: 'Yanal SMB Taraması Engeli'
    },
    {
      id: 'rule-6',
      enabled: true,
      action: 'DENY',
      proto: 'ANY',
      cidr: '0.0.0.0/0',
      port: 'ANY',
      label: 'Zero-Trust Default Deny',
      labelTr: 'Sıfır Güven Varsayılan Ret'
    }
  ];

  const FIREWALL_PRESETS = [
    {
      id: 'sshBrute',
      label: 'SSH Brute-Force Probe',
      labelTr: 'SSH Kaba Kuvvet Yoklaması',
      srcIp: '203.0.113.42',
      dstIp: '10.0.4.80',
      proto: 'TCP',
      dstPort: 22
    },
    {
      id: 'httpsOk',
      label: 'Public HTTPS Request',
      labelTr: 'Herkese Açık HTTPS İsteği',
      srcIp: '198.51.100.14',
      dstIp: '10.0.4.80',
      proto: 'TCP',
      dstPort: 443
    },
    {
      id: 'smbLateral',
      label: 'Internal SMB Lateral Scan',
      labelTr: 'İç Ağ Yanal SMB Taraması',
      srcIp: '10.42.8.15',
      dstIp: '10.0.4.80',
      proto: 'TCP',
      dstPort: 445
    },
    {
      id: 'dnsBurst',
      label: 'External DNS Query Burst',
      labelTr: 'Dış DNS Sorgu Patlaması',
      srcIp: '198.51.100.77',
      dstIp: '10.0.0.53',
      proto: 'UDP',
      dstPort: 53
    }
  ];

  const DH_PRESETS = [
    { id: 'small', label: 'p = 23, g = 5 (Textbook)', p: 23, g: 5, maxSecret: 20 },
    { id: 'med', label: 'p = 7919, g = 7 (13-bit Prime)', p: 7919, g: 7, maxSecret: 500 },
    { id: 'large', label: 'p = 104729, g = 2 (17-bit Prime)', p: 104729, g: 2, maxSecret: 1000 }
  ];

  const MAX_LOG_ENTRIES = 40;
  const MAX_RECENT_DROPS = 12;
  const DROP_BURST_DURATION_SEC = 1.1;
  const PACKET_DROP_FADE_SEC = 0.55;
  const MAX_INFLIGHT_MALICIOUS = 28;
  const VALID_PROTOS = { TCP: true, UDP: true, ICMP: true, ANY: true };

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function formatSimTime(sec) {
    const safe = Math.max(0, sec);
    const mins = Math.floor(safe / 60);
    const rem = safe - mins * 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(Math.floor(rem)).padStart(2, '0');
    const tenths = Math.floor((rem - Math.floor(rem)) * 10);
    return mm + ':' + ss + '.' + tenths;
  }

  function formatBinaryInt(u32) {
    const n = u32 >>> 0;
    return [
      ((n >>> 24) & 255).toString(2).padStart(8, '0'),
      ((n >>> 16) & 255).toString(2).padStart(8, '0'),
      ((n >>> 8) & 255).toString(2).padStart(8, '0'),
      (n & 255).toString(2).padStart(8, '0')
    ].join('.');
  }

  // ---------------------------------------------------------------------------
  // 1. Network / TCP / TLS / SYN-Flood Simulator
  // ---------------------------------------------------------------------------

  function createNetworkSim(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const maxSynQueue = typeof opts.maxSynQueue === 'number' && opts.maxSynQueue > 0
      ? Math.floor(opts.maxSynQueue)
      : 16;

    const nodes = DEFAULT_NODES.map(function (n) {
      return { id: n.id, label: n.label, ip: n.ip, role: n.role };
    });

    let simTime = 0;
    let nextPacketId = 1;
    let nextFlowId = 1;
    let nextLogId = 1;
    let nextDropId = 1;
    let floodSpawnTimer = 0;
    let floodIpCounter = 11;
    let queueDrainTimer = 0;
    let lastFloodDropLogTime = -10;
    let lastServerDropLogTime = -10;

    let synQueue = 0;
    let synCookiesEnabled = Boolean(opts.synCookiesEnabled);
    let rateLimitEnabled = Boolean(opts.rateLimitEnabled);
    let floodActive = Boolean(opts.floodActive);

    // Smoothly tracked metrics for readable KPI transitions
    let avgRttSmooth = 24;
    let serverHealthSmooth = 100;

    let stats = {
      sent: 0,
      delivered: 0,
      dropped: 0,
      blockedByFw: 0,
      avgRttMs: 24,
      serverHealthPct: 100
    };

    // Active packet records: public fields live on `pub`, runtime fields on wrapper
    let activePackets = [];
    let recentDrops = [];
    let log = [];
    const legitQueuedFlows = new Set();

    function pushLog(entry) {
      log.unshift({
        id: nextLogId++,
        time: formatSimTime(simTime),
        flags: entry.flags,
        proto: entry.proto,
        src: entry.src,
        dst: entry.dst,
        seq: entry.seq,
        ack: entry.ack,
        status: entry.status,
        note: entry.note
      });
      if (log.length > MAX_LOG_ENTRIES) {
        log.length = MAX_LOG_ENTRIES;
      }
    }

    function recordDropBurst(nodeId, srcIp, flags) {
      recentDrops.push({
        id: nextDropId++,
        nodeId: nodeId,
        age: 0,
        duration: DROP_BURST_DURATION_SEC,
        srcIp: srcIp,
        flags: flags
      });
      if (recentDrops.length > MAX_RECENT_DROPS) {
        recentDrops.shift();
      }
    }

    function spawnPacket(spec) {
      const pub = {
        id: nextPacketId++,
        flowId: spec.flowId,
        proto: spec.proto,
        flags: spec.flags,
        srcIp: spec.srcIp,
        dstIp: spec.dstIp,
        dstPort: spec.dstPort,
        seq: spec.seq,
        ack: spec.ack,
        ttl: spec.ttl,
        fromNode: spec.fromNode,
        toNode: spec.toNode,
        progress: 0,
        malicious: Boolean(spec.malicious),
        status: 'in_flight'
      };

      activePackets.push({
        pub: pub,
        speed: spec.speed,
        direction: spec.direction, // 1 = toward server, -1 = toward client
        kind: spec.kind,           // 'tcp' | 'tls' | 'flood'
        stepIndex: spec.stepIndex, // 0..3
        flowMeta: spec.flowMeta || null,
        fadeLeft: PACKET_DROP_FADE_SEC
      });

      stats.sent += 1;
      return pub;
    }

    function markDropped(rec, nodeId, reason, countStat, throttleLog) {
      rec.pub.status = 'dropped';
      rec.pub.progress = 1;
      rec.fadeLeft = PACKET_DROP_FADE_SEC;
      if (countStat === 'fw') {
        stats.blockedByFw += 1;
      } else if (countStat === 'server') {
        stats.dropped += 1;
      }
      recordDropBurst(nodeId, rec.pub.srcIp, rec.pub.flags);

      if (!throttleLog) {
        pushLog({
          flags: rec.pub.flags,
          proto: rec.pub.proto,
          src: rec.pub.srcIp,
          dst: rec.pub.dstIp,
          seq: rec.pub.seq,
          ack: rec.pub.ack,
          status: 'dropped',
          note: reason
        });
      }
    }

    function nextSpoofedIp() {
      floodIpCounter = (floodIpCounter + 37) % 240;
      const host = floodIpCounter + 10;
      const useTestNet3 = (host % 2) === 0;
      return (useTestNet3 ? '203.0.113.' : '198.51.100.') + host;
    }

    function spawnFloodPacket() {
      let inFlightMalicious = 0;
      for (let i = 0; i < activePackets.length; i += 1) {
        if (activePackets[i].pub.malicious && activePackets[i].pub.status === 'in_flight') {
          inFlightMalicious += 1;
        }
      }
      if (inFlightMalicious >= MAX_INFLIGHT_MALICIOUS) {
        return;
      }

      const flowId = 'synflood-' + (nextFlowId++);
      const srcIp = nextSpoofedIp();
      const seq = 10000 + ((nextPacketId * 919) % 85000);
      spawnPacket({
        flowId: flowId,
        proto: 'TCP',
        flags: 'SYN',
        srcIp: srcIp,
        dstIp: '10.0.4.80',
        dstPort: 443,
        seq: seq,
        ack: 0,
        ttl: 64,
        fromNode: 'client',
        toNode: 'firewall',
        malicious: true,
        speed: 2.35,
        direction: 1,
        kind: 'flood',
        stepIndex: 0
      });
    }

    function triggerTcpHandshake() {
      const flowNum = nextFlowId++;
      const flowId = 'tcp-' + flowNum;
      const clientIsn = 10000 + ((flowNum * 1337) % 75000);
      const serverIsn = 50000 + ((flowNum * 2713) % 38000);

      const flowMeta = {
        clientIp: '198.51.100.14',
        serverIp: '10.0.4.80',
        dstPort: 443,
        clientIsn: clientIsn,
        serverIsn: serverIsn,
        startedAt: simTime
      };

      const pkt = spawnPacket({
        flowId: flowId,
        proto: 'TCP',
        flags: 'SYN',
        srcIp: flowMeta.clientIp,
        dstIp: flowMeta.serverIp,
        dstPort: flowMeta.dstPort,
        seq: clientIsn,
        ack: 0,
        ttl: 64,
        fromNode: 'client',
        toNode: 'firewall',
        malicious: false,
        speed: 1.8,
        direction: 1,
        kind: 'tcp',
        stepIndex: 0,
        flowMeta: flowMeta
      });

      pushLog({
        flags: 'SYN',
        proto: 'TCP',
        src: flowMeta.clientIp,
        dst: flowMeta.serverIp,
        seq: clientIsn,
        ack: 0,
        status: 'in_flight',
        note: 'TCP 3-way handshake initiated'
      });

      return pkt.flowId;
    }

    function triggerTlsHandshake() {
      const flowNum = nextFlowId++;
      const flowId = 'tls-' + flowNum;
      const clientSeq = 20000 + ((flowNum * 1499) % 60000);
      const serverSeq = 60000 + ((flowNum * 3109) % 30000);

      const flowMeta = {
        clientIp: '198.51.100.14',
        serverIp: '10.0.4.80',
        dstPort: 443,
        clientSeq: clientSeq,
        serverSeq: serverSeq,
        startedAt: simTime
      };

      const pkt = spawnPacket({
        flowId: flowId,
        proto: 'TLS',
        flags: 'ClientHello',
        srcIp: flowMeta.clientIp,
        dstIp: flowMeta.serverIp,
        dstPort: flowMeta.dstPort,
        seq: clientSeq,
        ack: 0,
        ttl: 64,
        fromNode: 'client',
        toNode: 'firewall',
        malicious: false,
        speed: 1.8,
        direction: 1,
        kind: 'tls',
        stepIndex: 0,
        flowMeta: flowMeta
      });

      pushLog({
        flags: 'ClientHello',
        proto: 'TLS',
        src: flowMeta.clientIp,
        dst: flowMeta.serverIp,
        seq: clientSeq,
        ack: 0,
        status: 'in_flight',
        note: 'TLS 1.3 handshake initiated (key_share + cipher suites)'
      });

      return pkt.flowId;
    }

    function setFlood(enabled) {
      const next = Boolean(enabled);
      if (next === floodActive) {
        return;
      }
      floodActive = next;
      if (floodActive) {
        floodSpawnTimer = 0; // Emit immediately on next step
        pushLog({
          flags: 'SYN',
          proto: 'TCP',
          src: '203.0.113.0/24',
          dst: '10.0.4.80',
          seq: 0,
          ack: 0,
          status: 'warning',
          note: 'Spoofed SYN flood started'
        });
      } else {
        pushLog({
          flags: 'INFO',
          proto: 'TCP',
          src: 'firewall',
          dst: '10.0.4.80',
          seq: 0,
          ack: 0,
          status: 'delivered',
          note: 'SYN flood stopped'
        });
      }
    }

    function setDefense(defenseOpts) {
      if (!defenseOpts || typeof defenseOpts !== 'object') {
        return;
      }
      if (typeof defenseOpts.synCookies === 'boolean' && defenseOpts.synCookies !== synCookiesEnabled) {
        synCookiesEnabled = defenseOpts.synCookies;
        pushLog({
          flags: 'DEF',
          proto: 'TCP',
          src: 'firewall',
          dst: '10.0.4.80',
          seq: 0,
          ack: 0,
          status: synCookiesEnabled ? 'delivered' : 'warning',
          note: synCookiesEnabled ? 'SYN Cookies enabled (stateless queue protection)' : 'SYN Cookies disabled'
        });
      }
      if (typeof defenseOpts.rateLimit === 'boolean' && defenseOpts.rateLimit !== rateLimitEnabled) {
        rateLimitEnabled = defenseOpts.rateLimit;
        pushLog({
          flags: 'DEF',
          proto: 'TCP',
          src: 'firewall',
          dst: '10.0.4.80',
          seq: 0,
          ack: 0,
          status: rateLimitEnabled ? 'delivered' : 'warning',
          note: rateLimitEnabled ? 'Firewall rate-limit enabled' : 'Firewall rate-limit disabled'
        });
      }
    }

    function handleNodeArrival(rec) {
      const p = rec.pub;
      const arrivedNode = p.toNode;
      const defenseActive = synCookiesEnabled || rateLimitEnabled;

      // Firewall inspection
      if (arrivedNode === 'firewall' && rec.direction === 1 && p.malicious && defenseActive) {
        const shouldThrottle = (simTime - lastFloodDropLogTime) < 0.7;
        if (!shouldThrottle) {
          lastFloodDropLogTime = simTime;
        }
        const reason = rateLimitEnabled && synCookiesEnabled
          ? 'Blocked by firewall (Rate-Limit + SYN Cookie)'
          : (rateLimitEnabled ? 'Blocked by firewall (Rate-Limit)' : 'Rejected by SYN Cookie validation');
        markDropped(rec, 'firewall', reason, 'fw', shouldThrottle);
        return false; // keep briefly for drop fade animation
      }

      // Advance along multi-hop path if not at destination endpoint
      const currentIdx = NODE_INDEX[arrivedNode];
      const nextIdx = currentIdx + rec.direction;
      if (nextIdx >= 0 && nextIdx < NODE_ORDER.length) {
        if (arrivedNode === 'router') {
          p.ttl = Math.max(1, p.ttl - 1);
        }
        p.fromNode = arrivedNode;
        p.toNode = NODE_ORDER[nextIdx];
        p.progress = 0;
        return false; // continue in flight
      }

      // Reached destination endpoint (server or client)
      if (arrivedNode === 'server') {
        if (p.malicious) {
          if (defenseActive) {
            markDropped(rec, 'server', 'Dropped by stateless SYN Cookie filter', 'fw', true);
            return false;
          }
          if (synQueue >= maxSynQueue) {
            const throttle = (simTime - lastServerDropLogTime) < 0.7;
            if (!throttle) {
              lastServerDropLogTime = simTime;
            }
            markDropped(rec, 'server', 'SYN queue full (16/16) — spoofed SYN dropped', 'server', throttle);
            return false;
          }
          synQueue += 1;
          const throttleHalfOpen = (simTime - lastServerDropLogTime) < 0.9;
          if (!throttleHalfOpen) {
            lastServerDropLogTime = simTime;
            pushLog({
              flags: 'SYN',
              proto: 'TCP',
              src: p.srcIp,
              dst: p.dstIp,
              seq: p.seq,
              ack: 0,
              status: 'warning',
              note: 'Half-open slot consumed (' + synQueue + '/' + maxSynQueue + ')'
            });
          }
          return true; // remove from wire; occupies server SYN queue
        }

        // Legitimate traffic reaching server
        const meta = rec.flowMeta;
        if (rec.kind === 'tcp') {
          if (rec.stepIndex === 0) {
            if (!synCookiesEnabled && synQueue >= maxSynQueue) {
              markDropped(rec, 'server', 'Server SYN queue full — legitimate SYN dropped!', 'server', false);
              return false;
            }
            if (!synCookiesEnabled) {
              legitQueuedFlows.add(p.flowId);
              synQueue = Math.min(maxSynQueue, synQueue + 1);
            }
            spawnPacket({
              flowId: p.flowId,
              proto: 'TCP',
              flags: 'SYN-ACK',
              srcIp: meta.serverIp,
              dstIp: meta.clientIp,
              dstPort: meta.dstPort,
              seq: meta.serverIsn,
              ack: meta.clientIsn + 1,
              ttl: 64,
              fromNode: 'server',
              toNode: 'router',
              malicious: false,
              speed: 1.8,
              direction: -1,
              kind: 'tcp',
              stepIndex: 1,
              flowMeta: meta
            });
            pushLog({
              flags: 'SYN-ACK',
              proto: 'TCP',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: meta.serverIsn,
              ack: meta.clientIsn + 1,
              status: 'in_flight',
              note: synCookiesEnabled ? 'Stateless SYN-ACK (SYN Cookie)' : 'Server replied SYN-ACK'
            });
            return true;
          }

          if (rec.stepIndex === 2) {
            if (legitQueuedFlows.has(p.flowId)) {
              legitQueuedFlows.delete(p.flowId);
              synQueue = Math.max(0, synQueue - 1);
            }
            spawnPacket({
              flowId: p.flowId,
              proto: 'HTTP',
              flags: 'HTTP 200',
              srcIp: meta.serverIp,
              dstIp: meta.clientIp,
              dstPort: meta.dstPort,
              seq: meta.serverIsn + 1,
              ack: meta.clientIsn + 1,
              ttl: 64,
              fromNode: 'server',
              toNode: 'router',
              malicious: false,
              speed: 1.8,
              direction: -1,
              kind: 'tcp',
              stepIndex: 3,
              flowMeta: meta
            });
            pushLog({
              flags: 'HTTP 200',
              proto: 'HTTP',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: meta.serverIsn + 1,
              ack: meta.clientIsn + 1,
              status: 'in_flight',
              note: 'TCP ESTABLISHED — sending HTTP 200 OK'
            });
            return true;
          }
        } else if (rec.kind === 'tls') {
          if (rec.stepIndex === 0) {
            if (!synCookiesEnabled && synQueue >= maxSynQueue) {
              markDropped(rec, 'server', 'Server handshake queue full — ClientHello dropped!', 'server', false);
              return false;
            }
            spawnPacket({
              flowId: p.flowId,
              proto: 'TLS',
              flags: 'ServerHello+Cert',
              srcIp: meta.serverIp,
              dstIp: meta.clientIp,
              dstPort: meta.dstPort,
              seq: meta.serverSeq,
              ack: meta.clientSeq + 512,
              ttl: 64,
              fromNode: 'server',
              toNode: 'router',
              malicious: false,
              speed: 1.8,
              direction: -1,
              kind: 'tls',
              stepIndex: 1,
              flowMeta: meta
            });
            pushLog({
              flags: 'ServerHello+Cert',
              proto: 'TLS',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: meta.serverSeq,
              ack: meta.clientSeq + 512,
              status: 'in_flight',
              note: 'TLS 1.3 ServerHello + X.509 Certificate sent'
            });
            return true;
          }

          if (rec.stepIndex === 2) {
            spawnPacket({
              flowId: p.flowId,
              proto: 'TLS',
              flags: 'AES-GCM Data',
              srcIp: meta.serverIp,
              dstIp: meta.clientIp,
              dstPort: meta.dstPort,
              seq: meta.serverSeq + 1400,
              ack: meta.clientSeq + 576,
              ttl: 64,
              fromNode: 'server',
              toNode: 'router',
              malicious: false,
              speed: 1.8,
              direction: -1,
              kind: 'tls',
              stepIndex: 3,
              flowMeta: meta
            });
            pushLog({
              flags: 'AES-GCM Data',
              proto: 'TLS',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: meta.serverSeq + 1400,
              ack: meta.clientSeq + 576,
              status: 'in_flight',
              note: 'TLS 1.3 channel active — streaming encrypted payload'
            });
            return true;
          }
        }
      }

      if (arrivedNode === 'client') {
        const meta = rec.flowMeta;
        if (rec.kind === 'tcp') {
          if (rec.stepIndex === 1) {
            spawnPacket({
              flowId: p.flowId,
              proto: 'TCP',
              flags: 'ACK',
              srcIp: meta.clientIp,
              dstIp: meta.serverIp,
              dstPort: meta.dstPort,
              seq: meta.clientIsn + 1,
              ack: meta.serverIsn + 1,
              ttl: 64,
              fromNode: 'client',
              toNode: 'firewall',
              malicious: false,
              speed: 1.8,
              direction: 1,
              kind: 'tcp',
              stepIndex: 2,
              flowMeta: meta
            });
            pushLog({
              flags: 'ACK',
              proto: 'TCP',
              src: meta.clientIp,
              dst: meta.serverIp,
              seq: meta.clientIsn + 1,
              ack: meta.serverIsn + 1,
              status: 'in_flight',
              note: 'Client acknowledged SYN-ACK'
            });
            return true;
          }

          if (rec.stepIndex === 3) {
            stats.delivered += 1;
            pushLog({
              flags: 'HTTP 200',
              proto: 'HTTP',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: p.seq,
              ack: p.ack,
              status: 'delivered',
              note: 'HTTP 200 OK delivered to client'
            });
            return true;
          }
        } else if (rec.kind === 'tls') {
          if (rec.stepIndex === 1) {
            spawnPacket({
              flowId: p.flowId,
              proto: 'TLS',
              flags: 'Finished',
              srcIp: meta.clientIp,
              dstIp: meta.serverIp,
              dstPort: meta.dstPort,
              seq: meta.clientSeq + 512,
              ack: meta.serverSeq + 1400,
              ttl: 64,
              fromNode: 'client',
              toNode: 'firewall',
              malicious: false,
              speed: 1.8,
              direction: 1,
              kind: 'tls',
              stepIndex: 2,
              flowMeta: meta
            });
            pushLog({
              flags: 'Finished',
              proto: 'TLS',
              src: meta.clientIp,
              dst: meta.serverIp,
              seq: meta.clientSeq + 512,
              ack: meta.serverSeq + 1400,
              status: 'in_flight',
              note: 'Client verified cert & sent Finished MAC'
            });
            return true;
          }

          if (rec.stepIndex === 3) {
            stats.delivered += 1;
            pushLog({
              flags: 'AES-GCM Data',
              proto: 'TLS',
              src: meta.serverIp,
              dst: meta.clientIp,
              seq: p.seq,
              ack: p.ack,
              status: 'delivered',
              note: 'Encrypted TLS 1.3 data delivered'
            });
            return true;
          }
        }
      }

      return true;
    }

    function step(dtSec) {
      const dt = Number.isFinite(dtSec) ? clamp(dtSec, 0, 0.1) : 0;
      simTime += dt;

      // Spawn spoofed SYN waves while flood is enabled
      if (floodActive) {
        floodSpawnTimer -= dt;
        if (floodSpawnTimer <= 0) {
          spawnFloodPacket();
          floodSpawnTimer = 0.18;
        }
      }

      // Advance in-flight packets and fade dropped markers
      const nextPackets = [];
      for (let i = 0; i < activePackets.length; i += 1) {
        const rec = activePackets[i];
        if (rec.pub.status === 'dropped') {
          rec.fadeLeft -= dt;
          if (rec.fadeLeft > 0) {
            nextPackets.push(rec);
          }
          continue;
        }

        rec.pub.progress += rec.speed * dt;
        if (rec.pub.progress >= 1) {
          rec.pub.progress = 1;
          const remove = handleNodeArrival(rec);
          if (!remove) {
            nextPackets.push(rec);
          }
        } else {
          nextPackets.push(rec);
        }
      }
      activePackets = nextPackets;

      // Age drop burst visual markers
      const nextDrops = [];
      for (let i = 0; i < recentDrops.length; i += 1) {
        const d = recentDrops[i];
        d.age += dt;
        if (d.age < d.duration) {
          nextDrops.push(d);
        }
      }
      recentDrops = nextDrops;

      // Drain SYN queue cleanly under defense, or slowly after flood stops
      const defenseActive = synCookiesEnabled || rateLimitEnabled;
      if (synQueue > 0) {
        if (defenseActive) {
          const drainInterval = (synCookiesEnabled && rateLimitEnabled) ? 0.12 : 0.18;
          queueDrainTimer += dt;
          while (queueDrainTimer >= drainInterval && synQueue > 0) {
            queueDrainTimer -= drainInterval;
            synQueue -= 1;
          }
        } else if (!floodActive) {
          queueDrainTimer += dt;
          if (queueDrainTimer >= 1.2) {
            queueDrainTimer -= 1.2;
            synQueue -= 1;
          }
        } else {
          queueDrainTimer = 0;
        }
      } else {
        queueDrainTimer = 0;
      }

      // Update smoothed latency and server health from queue pressure
      const queueRatio = clamp(synQueue / maxSynQueue, 0, 1);
      const targetRtt = 24 + queueRatio * queueRatio * 340 + queueRatio * 60;
      const targetHealth = 100 - queueRatio * 82;
      const alpha = dt > 0 ? clamp(dt * 6, 0, 1) : 0;
      avgRttSmooth += (targetRtt - avgRttSmooth) * alpha;
      serverHealthSmooth += (targetHealth - serverHealthSmooth) * alpha;

      stats.avgRttMs = Math.round(avgRttSmooth);
      stats.serverHealthPct = Math.round(clamp(serverHealthSmooth, 0, 100));
    }

    function reset() {
      simTime = 0;
      nextPacketId = 1;
      nextFlowId = 1;
      nextLogId = 1;
      nextDropId = 1;
      floodSpawnTimer = 0;
      floodIpCounter = 11;
      queueDrainTimer = 0;
      lastFloodDropLogTime = -10;
      lastServerDropLogTime = -10;
      synQueue = 0;
      synCookiesEnabled = false;
      rateLimitEnabled = false;
      floodActive = false;
      avgRttSmooth = 24;
      serverHealthSmooth = 100;
      stats = {
        sent: 0,
        delivered: 0,
        dropped: 0,
        blockedByFw: 0,
        avgRttMs: 24,
        serverHealthPct: 100
      };
      activePackets = [];
      recentDrops = [];
      log = [];
      legitQueuedFlows.clear();
    }

    function getSnapshot() {
      return {
        nodes: nodes.map(function (n) {
          return { id: n.id, label: n.label, ip: n.ip, role: n.role };
        }),
        packets: activePackets.map(function (rec) {
          const p = rec.pub;
          return {
            id: p.id,
            flowId: p.flowId,
            proto: p.proto,
            flags: p.flags,
            srcIp: p.srcIp,
            dstIp: p.dstIp,
            dstPort: p.dstPort,
            seq: p.seq,
            ack: p.ack,
            ttl: p.ttl,
            fromNode: p.fromNode,
            toNode: p.toNode,
            progress: p.progress,
            malicious: p.malicious,
            status: p.status
          };
        }),
        synQueue: synQueue,
        maxSynQueue: maxSynQueue,
        synCookiesEnabled: synCookiesEnabled,
        rateLimitEnabled: rateLimitEnabled,
        floodActive: floodActive,
        stats: {
          sent: stats.sent,
          delivered: stats.delivered,
          dropped: stats.dropped,
          blockedByFw: stats.blockedByFw,
          avgRttMs: stats.avgRttMs,
          serverHealthPct: stats.serverHealthPct
        },
        log: log.map(function (entry) {
          return {
            id: entry.id,
            time: entry.time,
            flags: entry.flags,
            proto: entry.proto,
            src: entry.src,
            dst: entry.dst,
            seq: entry.seq,
            ack: entry.ack,
            status: entry.status,
            note: entry.note
          };
        }),
        recentDrops: recentDrops.map(function (d) {
          return {
            id: d.id,
            nodeId: d.nodeId,
            age: d.age,
            duration: d.duration,
            srcIp: d.srcIp,
            flags: d.flags
          };
        })
      };
    }

    return {
      triggerTcpHandshake: triggerTcpHandshake,
      triggerTlsHandshake: triggerTlsHandshake,
      setFlood: setFlood,
      setDefense: setDefense,
      step: step,
      reset: reset,
      getSnapshot: getSnapshot
    };
  }

  // ---------------------------------------------------------------------------
  // 2. IPv4 / CIDR & Firewall Engine
  // ---------------------------------------------------------------------------

  function ipv4ToInt(ipStr) {
    if (typeof ipStr !== 'string') {
      return null;
    }
    const parts = ipStr.trim().split('.');
    if (parts.length !== 4) {
      return null;
    }
    let result = 0;
    for (let i = 0; i < 4; i += 1) {
      const part = parts[i];
      if (!/^(0|[1-9]\d{0,2})$/.test(part)) {
        return null;
      }
      const octet = Number(part);
      if (octet < 0 || octet > 255) {
        return null;
      }
      result = ((result << 8) | octet) >>> 0;
    }
    return result >>> 0;
  }

  function intToIpv4(u32) {
    const n = u32 >>> 0;
    return [
      (n >>> 24) & 255,
      (n >>> 16) & 255,
      (n >>> 8) & 255,
      n & 255
    ].join('.');
  }

  function formatBinaryIp(ipStr) {
    const n = ipv4ToInt(ipStr);
    if (n === null) {
      return '';
    }
    return formatBinaryInt(n);
  }

  function parseCidr(cidrStr) {
    if (typeof cidrStr !== 'string') {
      return {
        valid: false,
        networkInt: null,
        maskInt: null,
        prefix: null,
        maskStr: '',
        networkStr: '',
        broadcastStr: '',
        hostCount: 0,
        error: 'CIDR must be a string'
      };
    }
    const parts = cidrStr.trim().split('/');
    if (parts.length !== 2) {
      return {
        valid: false,
        networkInt: null,
        maskInt: null,
        prefix: null,
        maskStr: '',
        networkStr: '',
        broadcastStr: '',
        hostCount: 0,
        error: 'CIDR must use address/prefix format'
      };
    }

    const ipInt = ipv4ToInt(parts[0]);
    if (ipInt === null) {
      return {
        valid: false,
        networkInt: null,
        maskInt: null,
        prefix: null,
        maskStr: '',
        networkStr: '',
        broadcastStr: '',
        hostCount: 0,
        error: 'Invalid IPv4 address in CIDR'
      };
    }

    const prefixStr = parts[1];
    if (!/^(0|[1-9]\d?)$/.test(prefixStr)) {
      return {
        valid: false,
        networkInt: null,
        maskInt: null,
        prefix: null,
        maskStr: '',
        networkStr: '',
        broadcastStr: '',
        hostCount: 0,
        error: 'Prefix length must be an integer between 0 and 32'
      };
    }
    const prefix = Number(prefixStr);
    if (prefix < 0 || prefix > 32) {
      return {
        valid: false,
        networkInt: null,
        maskInt: null,
        prefix: null,
        maskStr: '',
        networkStr: '',
        broadcastStr: '',
        hostCount: 0,
        error: 'Prefix length must be between 0 and 32'
      };
    }

    // Avoid JS << 32 wraparound bug when prefix === 0
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | ((~maskInt) >>> 0)) >>> 0;
    const totalAddrs = Math.pow(2, 32 - prefix);
    const hostCount = prefix === 32 ? 1 : (prefix === 31 ? 2 : Math.max(0, totalAddrs - 2));

    return {
      valid: true,
      networkInt: networkInt,
      maskInt: maskInt,
      prefix: prefix,
      maskStr: intToIpv4(maskInt),
      networkStr: intToIpv4(networkInt),
      broadcastStr: intToIpv4(broadcastInt),
      hostCount: hostCount
    };
  }

  function ipInCidr(ipStr, cidrStr) {
    const ipInt = ipv4ToInt(ipStr);
    if (ipInt === null) {
      return {
        match: false,
        ipBin: '',
        maskBin: '',
        netBin: '',
        maskedIpBin: '',
        error: 'Invalid IPv4 address'
      };
    }

    const cidr = parseCidr(cidrStr);
    if (!cidr.valid) {
      return {
        match: false,
        ipBin: formatBinaryInt(ipInt),
        maskBin: '',
        netBin: '',
        maskedIpBin: '',
        error: cidr.error || 'Invalid CIDR block'
      };
    }

    const maskedIpInt = (ipInt & cidr.maskInt) >>> 0;
    return {
      match: maskedIpInt === cidr.networkInt,
      ipBin: formatBinaryInt(ipInt),
      maskBin: formatBinaryInt(cidr.maskInt),
      netBin: formatBinaryInt(cidr.networkInt),
      maskedIpBin: formatBinaryInt(maskedIpInt)
    };
  }

  function evaluateFirewall(rules, packet) {
    if (!packet || typeof packet !== 'object') {
      return {
        action: 'DENY',
        matchedRuleId: null,
        matchedRuleIndex: -1,
        valid: false,
        error: 'Packet object is required',
        steps: []
      };
    }

    if (ipv4ToInt(packet.srcIp) === null) {
      return {
        action: 'DENY',
        matchedRuleId: null,
        matchedRuleIndex: -1,
        valid: false,
        error: 'Invalid source IPv4 address',
        steps: []
      };
    }

    if (packet.dstIp !== undefined && packet.dstIp !== null && String(packet.dstIp).trim() !== '') {
      if (ipv4ToInt(String(packet.dstIp)) === null) {
        return {
          action: 'DENY',
          matchedRuleId: null,
          matchedRuleIndex: -1,
          valid: false,
          error: 'Invalid destination IPv4 address',
          steps: []
        };
      }
    }

    const proto = String(packet.proto || '').toUpperCase().trim();
    if (!VALID_PROTOS[proto]) {
      return {
        action: 'DENY',
        matchedRuleId: null,
        matchedRuleIndex: -1,
        valid: false,
        error: 'Invalid protocol (use TCP, UDP, ICMP, or ANY)',
        steps: []
      };
    }

    let portValue = null;
    if (packet.dstPort === 'ANY' || packet.dstPort === '' || packet.dstPort === null || packet.dstPort === undefined) {
      portValue = 'ANY';
    } else {
      const parsedPort = Number(packet.dstPort);
      if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
        return {
          action: 'DENY',
          matchedRuleId: null,
          matchedRuleIndex: -1,
          valid: false,
          error: 'Destination port must be 0..65535 or ANY',
          steps: []
        };
      }
      portValue = parsedPort;
    }

    const ruleList = Array.isArray(rules) ? rules : [];
    const steps = [];
    let matchedAction = 'DENY';
    let matchedRuleId = null;
    let matchedRuleIndex = -1;

    for (let i = 0; i < ruleList.length; i += 1) {
      const rule = ruleList[i];
      if (!rule || rule.enabled === false) {
        steps.push({
          ruleId: rule ? rule.id : null,
          index: i,
          label: rule ? rule.label : '',
          action: rule ? rule.action : 'DENY',
          enabled: false,
          protoMatch: false,
          cidrMatch: false,
          portMatch: false,
          matched: false,
          cidrDetail: null
        });
        continue;
      }

      const ruleProto = String(rule.proto || 'ANY').toUpperCase();
      const protoMatch = ruleProto === 'ANY' || proto === 'ANY' || ruleProto === proto;

      const cidrDetail = ipInCidr(packet.srcIp, rule.cidr);
      const cidrMatch = Boolean(cidrDetail.match);

      const rulePort = rule.port === 'ANY' || rule.port === null || rule.port === undefined
        ? 'ANY'
        : Number(rule.port);
      const portMatch = rulePort === 'ANY' || portValue === 'ANY' || rulePort === portValue;

      const matched = protoMatch && cidrMatch && portMatch;

      steps.push({
        ruleId: rule.id,
        index: i,
        label: rule.label,
        action: rule.action,
        enabled: true,
        protoMatch: protoMatch,
        cidrMatch: cidrMatch,
        portMatch: portMatch,
        matched: matched,
        cidrDetail: cidrDetail
      });

      if (matched) {
        matchedAction = rule.action;
        matchedRuleId = rule.id;
        matchedRuleIndex = i;
        break;
      }
    }

    return {
      action: matchedAction,
      matchedRuleId: matchedRuleId,
      matchedRuleIndex: matchedRuleIndex,
      valid: true,
      steps: steps
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Crypto & Hash Engine (FIPS 180-4 SHA-256 + BigInt Diffie-Hellman)
  // ---------------------------------------------------------------------------

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function stringToUtf8Bytes(str) {
    const input = String(str === null || str === undefined ? '' : str);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(input);
    }
    const bytes = [];
    for (let i = 0; i < input.length; i += 1) {
      let code = input.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
        const low = input.charCodeAt(i + 1);
        i += 1;
        code = 0x10000 + (((code & 0x3ff) << 10) | (low & 0x3ff));
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      } else {
        bytes.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    return new Uint8Array(bytes);
  }

  function utf8BytesToString(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    }
    let out = '';
    for (let i = 0; i < bytes.length; i += 1) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256Hex(str) {
    const msg = stringToUtf8Bytes(str);
    const msgLen = msg.length;
    const bitLen = msgLen * 8;
    const bitLenHigh = Math.floor(bitLen / 0x100000000) >>> 0;
    const bitLenLow = bitLen >>> 0;

    // Pad message to 64-byte blocks with 0x80 + zero bytes + 64-bit length
    const paddedLen = Math.ceil((msgLen + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(msg, 0);
    padded[msgLen] = 0x80;

    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, bitLenHigh, false);
    view.setUint32(paddedLen - 4, bitLenLow, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i += 1) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i += 1) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0;
      let b = h1;
      let c = h2;
      let d = h3;
      let e = h4;
      let f = h5;
      let g = h6;
      let h = h7;

      for (let i = 0; i < 64; i += 1) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ ((~e) & g)) >>> 0;
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(function (word) {
        return word.toString(16).padStart(8, '0');
      })
      .join('');
  }

  function hexToBits256(hexStr) {
    const clean = String(hexStr || '').toLowerCase().replace(/[^0-9a-f]/g, '').padStart(64, '0').slice(0, 64);
    const bits = new Array(256);
    for (let i = 0; i < 64; i += 1) {
      const nibble = parseInt(clean[i], 16);
      const base = i * 4;
      bits[base]     = (nibble >> 3) & 1;
      bits[base + 1] = (nibble >> 2) & 1;
      bits[base + 2] = (nibble >> 1) & 1;
      bits[base + 3] = nibble & 1;
    }
    return bits;
  }

  function compareHashes(hexA, hexB) {
    const bitsA = hexToBits256(hexA);
    const bitsB = hexToBits256(hexB);
    const diffMask = new Array(256);
    let hammingDistance = 0;

    for (let i = 0; i < 256; i += 1) {
      const diff = bitsA[i] ^ bitsB[i];
      diffMask[i] = diff;
      hammingDistance += diff;
    }

    return {
      bitsA: bitsA,
      bitsB: bitsB,
      diffMask: diffMask,
      hammingDistance: hammingDistance,
      avalanchePct: Number(((hammingDistance / 256) * 100).toFixed(2))
    };
  }

  function flipOneBitInText(str) {
    const input = String(str === null || str === undefined ? '' : str);
    if (input.length === 0) {
      return 'a';
    }

    const bytes = stringToUtf8Bytes(input);

    // Prefer flipping LSB of the last ASCII byte while staying printable
    for (let i = bytes.length - 1; i >= 0; i -= 1) {
      if (bytes[i] < 0x80) {
        const flipped = bytes[i] ^ 0x01;
        if (flipped >= 0x21 && flipped <= 0x7e) {
          const copy = new Uint8Array(bytes);
          copy[i] = flipped;
          return utf8BytesToString(copy);
        }
      }
    }

    // Next accept any ASCII byte flipped by 1 bit
    for (let i = bytes.length - 1; i >= 0; i -= 1) {
      if (bytes[i] < 0x80) {
        const copy = new Uint8Array(bytes);
        copy[i] = bytes[i] ^ 0x01;
        return utf8BytesToString(copy);
      }
    }

    // Multi-byte UTF-8 fallback: flip a single bit keeping valid UTF-8
    for (let i = bytes.length - 1; i >= 0; i -= 1) {
      for (let bit = 0; bit < 6; bit += 1) {
        const copy = new Uint8Array(bytes);
        copy[i] = bytes[i] ^ (1 << bit);
        try {
          const candidate = utf8BytesToString(copy);
          const reencoded = stringToUtf8Bytes(candidate);
          if (reencoded.length === bytes.length) {
            let diffBits = 0;
            for (let j = 0; j < bytes.length; j += 1) {
              let x = bytes[j] ^ reencoded[j];
              while (x) {
                diffBits += x & 1;
                x >>= 1;
              }
            }
            if (diffBits === 1) {
              return candidate;
            }
          }
        } catch (_err) {
          // Invalid UTF-8 sequence; try next bit
        }
      }
    }

    return input + '!';
  }

  function toBigInt(val) {
    if (typeof val === 'bigint') {
      return val;
    }
    return BigInt(String(val));
  }

  function formatBigIntOut(val) {
    const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
    return val <= maxSafe && val >= -maxSafe ? Number(val) : val.toString();
  }

  function modPow(base, exp, mod) {
    let b = toBigInt(base);
    let e = toBigInt(exp);
    const m = toBigInt(mod);

    if (m <= 0n) {
      throw new RangeError('Modulus must be greater than zero');
    }
    if (e < 0n) {
      throw new RangeError('Exponent must be non-negative');
    }
    if (m === 1n) {
      return 0;
    }

    let result = 1n;
    b = ((b % m) + m) % m;

    while (e > 0n) {
      if ((e & 1n) === 1n) {
        result = (result * b) % m;
      }
      e >>= 1n;
      b = (b * b) % m;
    }

    return formatBigIntOut(result);
  }

  function computeDiffieHellman(p, g, aliceSecret, bobSecret) {
    const pBig = toBigInt(p);
    const gBig = toBigInt(g);
    const aBig = toBigInt(aliceSecret);
    const bBig = toBigInt(bobSecret);

    const alicePublic = modPow(gBig, aBig, pBig);
    const bobPublic = modPow(gBig, bBig, pBig);
    const aliceShared = modPow(bobPublic, aBig, pBig);
    const bobShared = modPow(alicePublic, bBig, pBig);

    const pOut = formatBigIntOut(pBig);
    const gOut = formatBigIntOut(gBig);

    return {
      p: pOut,
      g: gOut,
      aliceSecret: formatBigIntOut(aBig),
      bobSecret: formatBigIntOut(bBig),
      alicePublic: alicePublic,
      bobPublic: bobPublic,
      aliceShared: aliceShared,
      bobShared: bobShared,
      match: String(aliceShared) === String(bobShared),
      eveSees: {
        p: pOut,
        g: gOut,
        A: alicePublic,
        B: bobPublic
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  root.PacketEngine = {
    createNetworkSim: createNetworkSim,
    ipv4ToInt: ipv4ToInt,
    intToIpv4: intToIpv4,
    formatBinaryIp: formatBinaryIp,
    parseCidr: parseCidr,
    ipInCidr: ipInCidr,
    DEFAULT_FIREWALL_RULES: DEFAULT_FIREWALL_RULES,
    FIREWALL_PRESETS: FIREWALL_PRESETS,
    evaluateFirewall: evaluateFirewall,
    sha256Hex: sha256Hex,
    compareHashes: compareHashes,
    flipOneBitInText: flipOneBitInText,
    modPow: modPow,
    DH_PRESETS: DH_PRESETS,
    computeDiffieHellman: computeDiffieHellman
  };
})(typeof window !== 'undefined' ? window : globalThis);
