/**
 * Lightweight, in-memory simulated MQTT pub/sub broker for G02 junction agents.
 *
 * Clearly marked as SIMULATED MQTT — no external WebSocket/Mosquitto broker is
 * connected. Publishes ONLY actual runtime simulation data read from
 * `trafficDensityDetector` and `getSignalSnapshot`. Tracks real subscriber
 * delivery receipts, agent heartbeats, and disconnect/failure states.
 */

const JUNCTION_NAMES = {
  'J-01': 'Central Plaza',
  'J-02': 'Tech Park Ave',
  'J-03': 'Harbor Junction',
};

const AGENT_LABELS = {
  'J-01': 'Junction 1 (J-01)',
  'J-02': 'Junction 2 (J-02)',
  'J-03': 'Junction 3 (J-03)',
};

const AGENT_IDS = ['J-01', 'J-02', 'J-03'];
const MAX_MESSAGES = 60;
const HEARTBEAT_TIMEOUT_MS = 6000;

function mapRoadCondition(count, densityLevel) {
  if (count === 0) return 'Empty';
  if (densityLevel === 'Low') return 'Low';
  if (densityLevel === 'Medium') return 'Moderate';
  return 'Heavy';
}

function formatSignalColor(sig) {
  if (!sig) return 'Unknown';
  const colorLabel = (c) => (c === 'amber' ? 'YELLOW' : c.toUpperCase());
  return `E–W ${colorLabel(sig.ew)} / N–S ${colorLabel(sig.ns)}`;
}

function formatTimestamp(ms) {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function detectReferencedNeighbor(junctionId, reason) {
  if (!reason) return null;
  if (/because J1\b/i.test(reason)) return 'J-01';
  if (/because J2\b/i.test(reason)) return 'J-02';
  if (/because J3\b/i.test(reason)) return 'J-03';
  if (junctionId === 'J-01' && /downstream|congested/i.test(reason)) return 'J-02';
  if (junctionId === 'J-03' && /downstream|congested/i.test(reason)) return 'J-02';
  return null;
}

/**
 * Creates an isolated in-memory simulated MQTT broker with all 3 junction
 * agents subscribed to each other's state topics.
 */
export function createSimulatedMqttBroker() {
  let nextMsgId = 1;
  let brokerConnected = true;
  let brokerMode = 'auto'; // 'auto' | 'manual'
  let lastError = null;
  let lastPublishSimTime = -1;
  const lastDecisionKey = {};
  const lastHeartbeatMs = Object.fromEntries(AGENT_IDS.map((id) => [id, null]));
  const latestInbox = Object.fromEntries(AGENT_IDS.map((id) => [id, {}]));
  const manualInbox = Object.fromEntries(AGENT_IDS.map((id) => [id, []]));
  const subscribers = new Map(); // topic -> [{ agentId, handler }]
  const messages = [];

  function subscribe(topic, agentId, handler) {
    if (!subscribers.has(topic)) {
      subscribers.set(topic, []);
    }
    subscribers.get(topic).push({ agentId, handler });
  }

  function pushMessage(entry) {
    messages.push(entry);
    // In Automatic mode cap scrollback; in Manual mode keep all manual logs visible
    // until switching modes or explicitly clearing the panel.
    if (brokerMode === 'auto' && messages.length > MAX_MESSAGES) {
      messages.splice(0, messages.length - MAX_MESSAGES);
    }
  }

  function publish(topic, senderId, payload, nowMs, kind = 'data', extra = {}) {
    const subs = subscribers.get(topic) ?? [];
    const receivers = subs.filter((s) => s.agentId !== senderId);

    if (!brokerConnected) {
      lastError = `Simulated MQTT broker disconnected while publishing ${topic}`;
      pushMessage({
        id: nextMsgId++,
        kind,
        timestamp: formatTimestamp(nowMs),
        topic,
        senderId,
        senderLabel: AGENT_LABELS[senderId] ?? senderId,
        receivers: receivers.map((r) => ({
          id: r.agentId,
          label: AGENT_LABELS[r.agentId] ?? r.agentId,
          status: 'FAILED',
        })),
        payload,
        ...extra,
        status: 'FAILED',
      });
      return false;
    }

    lastHeartbeatMs[senderId] = nowMs;
    const deliveryResults = [];
    let anyFailed = false;

    for (const sub of receivers) {
      try {
        sub.handler(senderId, payload, nowMs);
        deliveryResults.push({
          id: sub.agentId,
          label: AGENT_LABELS[sub.agentId] ?? sub.agentId,
          status: 'RECEIVED',
        });
      } catch (err) {
        anyFailed = true;
        lastError = `${AGENT_LABELS[sub.agentId] ?? sub.agentId} failed to process message from ${AGENT_LABELS[senderId] ?? senderId}`;
        deliveryResults.push({
          id: sub.agentId,
          label: AGENT_LABELS[sub.agentId] ?? sub.agentId,
          status: 'FAILED',
          error: err?.message ?? 'Handler error',
        });
      }
    }

    if (!anyFailed) {
      lastError = null;
    }

    pushMessage({
      id: nextMsgId++,
      kind,
      timestamp: formatTimestamp(nowMs),
      topic,
      senderId,
      senderLabel: AGENT_LABELS[senderId] ?? senderId,
      receivers: deliveryResults,
      payload,
      ...extra,
      status: anyFailed ? 'PARTIAL_FAILURE' : 'RECEIVED',
    });

    return !anyFailed;
  }

  // Subscribe all 3 junction agents to every peer's state & manual-signal topics
  for (const receiverId of AGENT_IDS) {
    for (const senderId of AGENT_IDS) {
      if (receiverId === senderId) continue;
      subscribe(`g02/junction/${senderId}/state`, receiverId, (fromId, payload, nowMs) => {
        latestInbox[receiverId][fromId] = {
          ...payload,
          receivedAtMs: nowMs,
        };
      });
      // Passive read-only notification: receiving a manual update NEVER changes receiver signals
      subscribe(
        `g02/junction/${senderId}/manual-signal`,
        receiverId,
        (fromId, payload, nowMs) => {
          manualInbox[receiverId].push({
            fromId,
            ...payload,
            receivedAtMs: nowMs,
          });
          if (manualInbox[receiverId].length > 20) {
            manualInbox[receiverId].shift();
          }
        },
      );
    }
  }

  /**
   * Switches broker between 'auto' and 'manual' modes.
   * Immediately clears the previous session's messages and resets sync state
   * so pending automatic messages never leak into Manual mode and Automatic
   * resumes with fresh runtime traffic data.
   */
  function setMode(nextMode) {
    const validMode = nextMode === 'manual' ? 'manual' : 'auto';
    if (validMode === brokerMode) return;
    brokerMode = validMode;
    messages.length = 0;
    lastPublishSimTime = -1;
    for (const id of AGENT_IDS) {
      lastDecisionKey[id] = '';
      lastHeartbeatMs[id] = null;
      latestInbox[id] = {};
    }
  }

  /**
   * Clears visible conversation entries without changing mode or connection state.
   */
  function clearMessages() {
    messages.length = 0;
  }

  /**
   * Publishes a manual signal change from one junction to the other two agents
   * through the existing simulated MQTT broker. Receiving agents store the
   * notification passively without altering any of their own signals.
   */
  function publishManualSignalUpdate({
    senderId,
    directionKey,
    color,
    changeKind = 'signal',
  }) {
    if (!senderId || !AGENT_IDS.includes(senderId)) return false;
    const nowMs = Date.now();
    const colorLabel = color === 'amber' ? 'YELLOW' : String(color).toUpperCase();
    const payload = {
      junctionId: senderId,
      junctionName: JUNCTION_NAMES[senderId] ?? senderId,
      directionKey,
      newColor: colorLabel,
      changeKind,
    };

    return publish(
      `g02/junction/${senderId}/manual-signal`,
      senderId,
      payload,
      nowMs,
      'manual',
      {
        directionKey,
        newColor: colorLabel,
        changeKind,
      },
    );
  }

  /**
   * Feeds actual runtime detection & signal state through the broker.
   * Strictly disabled in Manual mode so automatic publishing and automatic
   * signal decisions never appear while Manual mode is active.
   */
  function ingestRuntimeSnapshot(detection, signalStates, isRunning) {
    if (brokerMode === 'manual') return;
    if (!detection?.byJunction || !signalStates) return;
    if (Object.values(signalStates).some((sig) => sig?.controlMode === 'manual')) return;

    const nowMs = Date.now();
    const simTime = detection.timestamp ?? 0;
    const periodicDue =
      isRunning && (lastPublishSimTime < 0 || simTime - lastPublishSimTime >= 1.5);

    if (periodicDue) {
      lastPublishSimTime = simTime;

      for (const jId of AGENT_IDS) {
        const jDet = detection.byJunction[jId];
        const jSig = signalStates[jId];
        if (!jDet || !jSig) continue;

        const totalCount = jDet.totalVehicles ?? 0;
        const totalQueue = jDet.totalQueue ?? 0;
        const avgWait = Number(
          (((jDet.ewAvgWaitSec ?? 0) + (jDet.nsAvgWaitSec ?? 0)) / 2).toFixed(1),
        );
        const maxWait = Number(
          Math.max(jDet.ewMaxWaitSec ?? 0, jDet.nsMaxWaitSec ?? 0).toFixed(1),
        );

        const payload = {
          junctionId: jId,
          junctionName: JUNCTION_NAMES[jId] ?? jId,
          vehicleCount: totalCount,
          queueLength: totalQueue,
          roadCondition: mapRoadCondition(totalCount, jDet.densityLevel),
          signalColor: formatSignalColor(jSig),
          avgWaitSec: avgWait,
          maxWaitSec: maxWait,
          phaseLabel: jSig.phaseLabel ?? '',
          controlMode: jSig.controlMode ?? 'auto',
        };

        publish(`g02/junction/${jId}/state`, jId, payload, nowMs);
      }
    }

    // Record real automatic signal decisions immediately on phase/reason change
    for (const jId of AGENT_IDS) {
      const jSig = signalStates[jId];
      if (!jSig) continue;
      if (jSig.controlMode === 'manual') continue; // only log automatic agent decisions

      const reason = jSig.decisionReason ?? '';
      const key = `${jSig.phaseKey}|${jSig.duration}|${reason}`;
      if (lastDecisionKey[jId] === key) continue;
      lastDecisionKey[jId] = key;

      const refNeighborId = detectReferencedNeighbor(jId, reason);
      const refData = refNeighborId ? latestInbox[jId]?.[refNeighborId] : null;
      const usedLabel = refNeighborId
        ? `${AGENT_LABELS[refNeighborId]}${refData ? ` (${refData.roadCondition}, ${refData.vehicleCount} veh, ${refData.queueLength} queued)` : ''}`
        : `${AGENT_LABELS[jId]} local sensor data`;

      pushMessage({
        id: nextMsgId++,
        kind: 'decision',
        timestamp: formatTimestamp(nowMs),
        topic: `g02/junction/${jId}/decision`,
        agentId: jId,
        agentLabel: AGENT_LABELS[jId] ?? jId,
        usedInfoFrom: usedLabel,
        decision: `${jSig.phaseLabel} (${Number(jSig.duration ?? 0).toFixed(1)}s)`,
        reason,
        status: brokerConnected ? 'APPLIED' : 'FAILED',
      });
    }
  }

  function getHealth() {
    if (!brokerConnected) {
      return {
        healthy: false,
        issueLabel: 'Simulated MQTT Broker Disconnected',
        detail: lastError ?? 'Broker connection lost.',
      };
    }

    if (lastError) {
      return {
        healthy: false,
        issueLabel: 'Agent Delivery Failure',
        detail: lastError,
      };
    }

    if (brokerMode === 'auto') {
      const nowMs = Date.now();
      for (const jId of AGENT_IDS) {
        const last = lastHeartbeatMs[jId];
        if (last !== null && nowMs - last > HEARTBEAT_TIMEOUT_MS) {
          return {
            healthy: false,
            issueLabel: `${AGENT_LABELS[jId]} Not Responding`,
            detail: `No heartbeat received for over ${Math.round(HEARTBEAT_TIMEOUT_MS / 1000)}s.`,
          };
        }
      }
    }

    return {
      healthy: true,
      issueLabel: null,
      detail: null,
    };
  }

  function reset() {
    messages.length = 0;
    lastPublishSimTime = -1;
    lastError = null;
    for (const id of AGENT_IDS) {
      lastDecisionKey[id] = '';
      lastHeartbeatMs[id] = null;
      latestInbox[id] = {};
      manualInbox[id] = [];
    }
  }

  function getSnapshot() {
    return {
      isSimulated: true,
      brokerMode,
      brokerConnected,
      health: getHealth(),
      messages: [...messages],
    };
  }

  return {
    ingestRuntimeSnapshot,
    publishManualSignalUpdate,
    setMode,
    clearMessages,
    getHealth,
    getSnapshot,
    reset,
    // Helper hooks so real broker disconnection tests can verify the caution banner
    setBrokerConnected(connected) {
      brokerConnected = Boolean(connected);
      if (brokerConnected) lastError = null;
    },
  };
}
