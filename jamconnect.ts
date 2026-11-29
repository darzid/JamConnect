/**
 * JamConnect — WebRTC Signaling Session + Token Auth + Real-Time Acid303 Jam Engine
 * Uses PeerJS signaling server (with custom signaling server option) so QR codes and
 * invite links only carry a compact Session ID + Auth Key Token.
 */

// ==========================================
// AMBIENT EXTERNAL LIBRARY TYPES
// ==========================================

export interface PeerIceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface PeerOptions {
  host?: string;
  port?: number;
  path?: string;
  secure?: boolean;
  key?: string;
  debug?: number;
  config?: RTCConfiguration;
  [key: string]: unknown;
}

export interface PeerError extends Error {
  type?: string;
}

export interface PeerDataConnection {
  peer: string;
  open: boolean;
  metadata?: {
    authToken?: string;
    name?: string;
    appName?: string;
    [key: string]: unknown;
  };
  on(event: 'open' | 'close', cb: () => void): void;
  on(event: 'data', cb: (data: unknown) => void): void;
  on(event: 'error', cb: (err: PeerError) => void): void;
  send(data: unknown): void;
  close(): void;
}

export interface PeerInstance {
  destroyed: boolean;
  on(event: 'open', cb: (id: string) => void): void;
  on(event: 'connection', cb: (conn: PeerDataConnection) => void): void;
  on(event: 'disconnected', cb: () => void): void;
  on(event: 'error', cb: (err: PeerError) => void): void;
  connect(
    id: string,
    options?: {
      reliable?: boolean;
      serialization?: string;
      metadata?: Record<string, unknown>;
    }
  ): PeerDataConnection;
  reconnect(): void;
  destroy(): void;
}

export interface PeerConstructor {
  new (id?: string, options?: PeerOptions): PeerInstance;
}

export interface ToneTransportLike {
  state: 'started' | 'stopped' | 'paused' | string;
  bpm: { value: number };
  swing: number;
  ticks: number;
  seconds: number;
  PPQ?: number;
  start(time?: number | string, offset?: number | string): void;
  stop(time?: number | string): void;
  on(event: string, callback: (...args: unknown[]) => void): void;
}

export interface ToneLike {
  now(): number;
  Transport: ToneTransportLike;
}

interface Html5QrcodeInstance {
  start(
    cameraIdOrConfig: string | { facingMode: string },
    configuration: {
      fps?: number;
      qrbox?: (viewfinderWidth: number, viewfinderHeight: number) => { width: number; height: number };
    },
    qrCodeSuccessCallback: (decodedText: string) => void | Promise<void>,
    qrCodeErrorCallback: (errorMessage: string) => void
  ): Promise<void>;
  stop(): Promise<void>;
  clear(): Promise<void> | void;
}

interface Html5QrcodeConstructor {
  new (elementId: string): Html5QrcodeInstance;
}

interface QRCodeConstructor {
  new (
    element: HTMLElement,
    options: {
      text: string;
      width?: number;
      height?: number;
      colorDark?: string;
      colorLight?: string;
      correctLevel?: number;
    }
  ): unknown;
  CorrectLevel: {
    L: number;
    M: number;
    Q: number;
    H: number;
  };
}

declare const Peer: PeerConstructor;
declare const Tone: ToneLike;
declare const Html5Qrcode: Html5QrcodeConstructor | undefined;
declare const QRCode: QRCodeConstructor | undefined;

// ==========================================
// DOMAIN TYPES & INTERFACES
// ==========================================

export interface JamTimingConfig {
  pingIntervalMs: number;
  startDelaySec: number;
  paramBufferMs: number;
  heartbeatDriftSec: number;
  heartbeatBpmTolerance: number;
  joinSyncTimeoutMs: number;
}

export interface JamConnectorOptions {
  signalConfig?: PeerOptions;
  timing?: Partial<JamTimingConfig>;
  enableLogging?: boolean;
}

export interface JamPermissions {
  syncTransport: boolean;
  syncMasterSettings: boolean;
  syncPattern: boolean;
  syncDeviceParameterChange: boolean;
  syncMidi: boolean;
  [key: string]: boolean;
}

export interface JamPeerSummary {
  id: string;
  name: string;
  appName?: string;
  rtt: number;
}

export interface JamPeerRecord {
  id: string;
  name: string;
  appName: string;
  conn: PeerDataConnection;
  authenticated: boolean;
  rtt: number;
  timeOffset: number;
  samples: Array<{ rtt: number; offset: number }>;
}

export interface JamSessionInfo {
  sessionId: string;
  authToken: string;
  inviteUrl: string;
}

export interface ParsedInvite {
  sessionId: string;
  authToken: string;
}

export type JamConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'hosting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface JamConnectionState {
  status: JamConnectionStatus;
  message: string;
  isHost: boolean;
  isConnected: boolean;
  sessionId: string | null;
  authToken: string | null;
  inviteUrl: string;
  peers: JamPeerSummary[];
  rtt: number;
}

export interface DeviceParameterChangeItem {
  param: string;
  value: unknown;
  normalizedValue?: number | null;
}

export interface MidiLatencyMeasurement {
  time: number;
  peer: PeerInstance | null;
  senderId: string;
  delta: number;
}

export type JamMessageType =
  | 'AUTH_HELLO'
  | 'AUTH_OK'
  | 'AUTH_REJECTED'
  | 'PING'
  | 'PONG'
  | 'CLOCK_SYNC'
  | 'PEER_LIST'
  | 'PERMISSIONS_UPDATE'
  | 'FULL_STATE_SYNC'
  | 'TRANSPORT_STATE'
  | 'TRANSPORT_HEARTBEAT'
  | 'PATTERN_STEP_UPDATE'
  | 'PATTERN_FULL_UPDATE'
  | 'DEVICE_PARAMETER_CHANGE'
  | 'DEVICE_PARAMETER_CHANGES'
  | 'MASTER_SETTING_UPDATE'
  | 'PAD_PLAY'
  | 'PLAY_NOTE'
  | 'MIDI_NOTE_ON'
  | 'MIDI_NOTE_OFF'
  | 'MIDI_CONTROL_CHANGE'
  | 'MIDI_EVENT';

export interface JamMessage {
  type: JamMessageType;
  appName?: string;
  authToken?: string;
  name?: string;
  reason?: string;
  sessionId?: string | null;
  peerId?: string;
  permissions?: Partial<JamPermissions>;
  snapshot?: unknown;
  hostAppName?: string;
  hostTime?: number;
  hostAudioTime?: number;
  hostSendTime?: number;
  guestReceiveTime?: number;
  senderTime?: number;
  transportState?: string;
  state?: string;
  bpm?: number;
  swing?: number;
  ticks?: number;
  seconds?: number;
  delaySec?: number;
  delayFromSendMs?: number;
  rtt?: number;
  timeOffset?: number;
  peers?: JamPeerSummary[];
  instrument?: string;
  stepIndex?: number;
  stepData?: unknown;
  pattern?: unknown;
  presetName?: string | null;
  param?: string;
  value?: unknown;
  normalizedValue?: number | null;
  changes?: DeviceParameterChangeItem[];
  setting?: string;
  note?: string | number;
  velocity?: number;
  duration?: number | string;
  time?: number;
  extra?: Record<string, unknown>;
  channel?: number;
  controlNumber?: number;
  controlName?: string;
  event?: unknown;
  [key: string]: unknown;
}

export interface AuthenticationHelloMessage implements JamMessage {
  authToken: string;
}

export interface AuthenticationOkMessage implements JamMessage {
  permissions: Partial<JamPermissions>;
  transportState: string;
}

export interface PingMessage implements JamMessage {
  hostSendTime: number;
}

export interface PongMessage implements JamMessage {
  hostSendTime: number;
  guestReceiveTime: number;
}

export interface ClockSyncMessage implements JamMessage {
  rtt:! number;
  timeOffset: number;
}

export interface PeerListMessage implements JamMessage {
  peers: JamPeerSummary[];
}

export interface PermissionsUpdateMessage implements JamMessage {
  permissions: Partial<JamPermissions>;
}

export interface TransportStateMessage implements JamMessage {
  state: string;
}

export interface JamConnectClientState {
  userRole: JamConnectUserRole | null;
  canInvite: boolean;
  canJoin: boolean;
  canStart: boolean;
  canStop: boolean;
  canChangeBpm: boolean;
  isInviting: boolean;
  isJoining: boolean;
  isPlaying: boolean;
  bpm: number;
  sessionId: string | null;
  authToken: string | null;
  inviteUrl: string;
}

// ==========================================
// CONSTANTS & VALIDATION
// ==========================================

const DEFAULT_ICE_SERVERS: PeerIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' }
];

const PEER_PREFIX = 'jam-';
const PING_INTERVAL = 10000;
const HEARTBEAT_INTERVAL = 10000;
const START_DELAY = 0.015;
const PARAM_CHANGE_BUFFER_TIME = 0;

// Timing defaults. Override per instance with new JamConnector(app, Tone, { timing: { ... } })
// or later through connector.timing.
export const JAM_DEFAULT_TIMING: JamTimingConfig = {
  pingIntervalMs: PING_INTERVAL,        // host -> guest clock pings
  startDelaySec: START_DELAY,           // lead time before a shared transport start
  paramBufferMs: PARAM_CHANGE_BUFFER_TIME, // parameter batching window, 0 = send immediately
  heartbeatDriftSec: 0.025,             // heartbeat re-aligns the transport beyond this drift
  heartbeatBpmTolerance: 0.5,           // heartbeat applies the host tempo beyond this difference
  joinSyncTimeoutMs: 2000               // max wait for the first clock sync before joining a running transport
};

const JAM_MESSAGE_TYPES = new Set<string>([
  'AUTH_HELLO', 'AUTH_OK', 'AUTH_REJECTED', 'PING', 'PONG', 'CLOCK_SYNC', 'PEER_LIST',
  'PERMISSIONS_UPDATE', 'FULL_STATE_SYNC', 'TRANSPORT_STATE', 'TRANSPORT_HEARTBEAT',
  'PATTERN_STEP_UPDATE', 'PATTERN_FULL_UPDATE', 'DEVICE_PARAMETER_CHANGE', 'DEVICE_PARAMETER_CHANGES',
  'MASTER_SETTING_UPDATE', 'PAD_PLAY', 'PLAY_NOTE', 'MIDI_NOTE_ON', 'MIDI_NOTE_OFF', 'MIDI_CONTROL_CHANGE', 'MIDI_EVENT'
]);

// Messages only the host may send; guests accept them only from the host connection
const JAM_HOST_ONLY_TYPES = new Set<string>([
  'PING', 'CLOCK_SYNC', 'PEER_LIST', 'PERMISSIONS_UPDATE', 'TRANSPORT_HEARTBEAT'
]);

// Accepted [min, max] for incoming numeric fields. Non-finite values are rejected, others clamped.
const JAM_MESSAGE_LIMITS: Record<string, [number, number]> = {
  bpm: [20, 400],
  swing: [0, 1],
  velocity: [0, 1],
  normalizedValue: [0, 1],
  seconds: [0, Infinity],
  ticks: [0, Infinity],
  delaySec: [0, 10],
  delayFromSendMs: [0, 10000],
  rtt: [0, 60000],
  timeOffset: [-Infinity, Infinity],
  hostTime: [-Infinity, Infinity],
  hostAudioTime: [-Infinity, Infinity],
  hostSendTime: [-Infinity, Infinity],
  guestReceiveTime: [-Infinity, Infinity]
};

const JAM_MAX_STRING_LENGTH = 256;
const JAM_MAX_NAME_LENGTH = 64;
const JAM_MAX_BATCH_SIZE = 512;

export function jamCleanName(name: unknown, fallback: string): string {
  const clean = typeof name === 'string' ? name.trim().slice(0, JAM_MAX_NAME_LENGTH) : '';
  return clean || fallback;
}

export function jamSanitizePermissions(permissions: unknown): Partial<JamPermissions> | null {
  if (!permissions || typeof permissions !== 'object' || Array.isArray(permissions)) return null;
  const out: Partial<JamPermissions> = {};
  for (const [key, value] of Object.entries(permissions as Record<string, unknown>)) {
    if (typeof value === 'boolean') out[key] = value;
  }
  return out;
}

function jamIsValidValue(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.length <= JAM_MAX_STRING_LENGTH;
  return true;
}

function jamClamp(value: number, [min, max]: [number, number]): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Checks the shape of an incoming message and clamps its numeric fields in place.
 * Returns null if the message is acceptable, otherwise the reason it must be dropped.
 */
export function validateJamMessage(rawMsg: unknown): string | null {
  if (!rawMsg || typeof rawMsg !== 'object' || Array.isArray(rawMsg)) return 'not an object';
  const msg = rawMsg as Record<string, unknown>;
  if (typeof msg.type !== 'string' || !JAM_MESSAGE_TYPES.has(msg.type)) return 'unknown type';

  for (const [key, range] of Object.entries(JAM_MESSAGE_LIMITS)) {
    if (msg[key] === undefined || msg[key] === null) continue;
    const val = msg[key];
    if (typeof val !== 'number' || !Number.isFinite(val)) return `invalid ${key}`;
    msg[key] = jamClamp(val, range);
  }

  if (msg.appName !== undefined && msg.appName !== null) {
    if (typeof msg.appName !== 'string') return 'invalid appName';
    msg.appName = msg.appName.slice(0, JAM_MAX_STRING_LENGTH);
  }

  const isNum = (key: string): boolean => typeof msg[key] === 'number';
  const isStr = (key: string): boolean =>
    typeof msg[key] === 'string' && (msg[key] as string).length <= JAM_MAX_STRING_LENGTH;

  switch (msg.type as JamMessageType) {
    case 'AUTH_HELLO':
      if (!isStr('authToken')) return 'invalid authToken';
      break;
    case 'AUTH_OK':
      if (msg.permissions !== undefined && !(msg.permissions = jamSanitizePermissions(msg.permissions))) {
        return 'invalid permissions';
      }
      if (msg.transportState !== undefined && !isStr('transportState')) return 'invalid transportState';
      break;
    case 'PING':
      if (!isNum('hostSendTime')) return 'missing hostSendTime';
      break;
    case 'PONG':
      if (!isNum('hostSendTime') || !isNum('guestReceiveTime')) return 'missing times';
      break;
    case 'CLOCK_SYNC':
      if (!isNum('rtt') || !isNum('timeOffset')) return 'missing rtt/timeOffset';
      break;
    case 'PEER_LIST':
      if (!Array.isArray(msg.peers) || msg.peers.length > JAM_MAX_BATCH_SIZE) return 'invalid peers';
      if (!msg.peers.every((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))) {
        return 'invalid peers';
      }
      msg.peers = msg.peers.map((p) => ({ ...p, name: jamCleanName(p.name, 'Jammer') }));
      break;
    case 'PERMISSIONS_UPDATE':
      if (!(msg.permissions = jamSanitizePermissions(msg.permissions))) return 'invalid permissions';
      break;
    case 'TRANSPORT_STATE':
      if (!isStr('state')) return 'invalid state';
      break;
    case 'DEVICE_PARAMETER_CHANGE':
      if (!isStr('param') || !jamIsValidValue(msg.value)) return 'invalid parameter change';
      break;
    case 'DEVICE_PARAMETER_CHANGES':
      if (!Array.isArray(msg.changes) || msg.changes.length === 0 || msg.changes.length > JAM_MAX_BATCH_SIZE) {
        return 'invalid changes';
      }
      for (const change of msg.changes as Array<Record<string, unknown>>) {
        if (
          !change ||
          typeof change !== 'object' ||
          typeof change.param !== 'string' ||
          change.param.length > JAM_MAX_STRING_LENGTH ||
          !jamIsValidValue(change.value)
        ) {
          return 'invalid change';
        }
        if (change.normalizedValue !== undefined && change.normalizedValue !== null) {
          if (typeof change.normalizedValue !== 'number' || !Number.isFinite(change.normalizedValue)) {
            return 'invalid change';
          }
          change.normalizedValue = jamClamp(change.normalizedValue, JAM_MESSAGE_LIMITS.normalizedValue);
        }
      }
      break;
    case 'MIDI_NOTE_ON':
    case 'MIDI_NOTE_OFF':
    case 'MIDI_CONTROL_CHANGE':
      // TODO: validate hostSendTime / guestReceiveTime if required
      break;
    case 'MASTER_SETTING_UPDATE':
      if (!isStr('setting') || !jamIsValidValue(msg.value)) return 'invalid setting';
      if (msg.setting === 'bpm' && isNum('value')) {
        msg.value = jamClamp(msg.value as number, JAM_MESSAGE_LIMITS.bpm);
      }
      break;
  }
  return null;
}

export function generateRandomCode(
  length = 6,
  alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

// ==========================================
// JAM CONNECTOR
// ==========================================

export class JamConnector {
  appName: string;
  Tone: ToneLike;
  isHost: boolean;
  signalConfig: PeerOptions;
  timing: JamTimingConfig;
  logger: Logger;
  enableLogging: boolean;

  midiLatencyLog: MidiLatencyMeasurement[];
  midiLatencies: number[];
  minLatency: number | null;
  maxLatency: number | null;
  averageLatency: number | null;

  // Session credentials (only thing needed in QR code / URL link)
  sessionId: string | null;
  authToken: string | null;
  peer: PeerInstance | null;

  // Host state
  peers: Map<string, JamPeerRecord>;

  // Guest state
  hostConn: PeerDataConnection | null;
  isConnectedToHost: boolean;
  timeOffset: number; // ms difference: localClock - hostClock (performance.now)
  rtt: number;

  private _clockSynced: boolean;
  private _pendingJoinSync: { msg: JamMessage; receivedAt: number } | null;
  private _pendingJoinTimer: ReturnType<typeof setTimeout> | null;
  private _pendingStartUntil: number;

  // Sync permissions / flags
  permissions: JamPermissions;

  private _pingInterval: ReturnType<typeof setInterval> | null;
  private _heartbeatInterval: ReturnType<typeof setInterval> | null;
  private _paramChangeBuffer: Map<string, DeviceParameterChangeItem>;
  private _paramFlushTimer: ReturnType<typeof setTimeout> | null;

  // True while a remote change is being applied; send* calls made meanwhile are not echoed back
  isApplyingRemoteUpdate: boolean;

  // Event listener callbacks
  onSessionCreated: ((info: JamSessionInfo) => void) | null;
  onPeerConnected: ((peerId: string, peersList: JamPeerSummary[]) => void) | null;
  onPeerDisconnected: ((peerId: string, peersList: JamPeerSummary[]) => void) | null;
  onConnectionStateChange: ((statusObj: JamConnectionState) => void) | null;
  onAuthError: ((reason: string) => void) | null;
  onNotePlayed:
    | ((
        appName: string | undefined,
        instrument: string | undefined,
        note: string | number | undefined,
        velocity: number | undefined,
        duration: number | string | undefined,
        time: number | undefined
      ) => void)
    | null;
  onPadTriggered: ((...args: unknown[]) => void) | null;
  onPatternUpdated:
    | ((
        appName: string | undefined,
        instrument: string | undefined,
        pattern: unknown,
        presetName: string | null | undefined
      ) => void)
    | null;
  onPatternStepUpdated:
    | ((
        appName: string | undefined,
        instrument: string | undefined,
        stepIndex: number | undefined,
        stepData: unknown
      ) => void)
    | null;
  onDeviceParameterChanged:
    | ((
        appName: string | undefined,
        paramName: string | undefined,
        value: unknown,
        normalizedValue?: number | null
      ) => void)
    | null;
  onMasterSettingUpdated:
    | ((appName: string | undefined, settingName: string | undefined, value: unknown) => void)
    | null;
  onMidiNoteOn:
    | ((
        appName: string | undefined,
        channel: number | undefined,
        note: string | number | undefined,
        velocity: number | undefined,
        time: number | undefined
      ) => void)
    | null;
  onMidiNoteOff:
    | ((
        appName: string | undefined,
        channel: number | undefined,
        note: string | number | undefined,
        time: number | undefined
      ) => void)
    | null;
  onMidiControlChange:
    | ((
        appName: string | undefined,
        channel: number | undefined,
        controlNumber: number | undefined,
        controlName: string | undefined,
        value: unknown,
        time: number | undefined
      ) => void)
    | null;
  onMidiMessage: ((appName: string | undefined, midiEvent: unknown) => void) | null;
  onPermissionsUpdated: ((permissions: JamPermissions) => void) | null;
  getFullStateSnapshot: (() => unknown) | null;
  applyFullStateSnapshot: ((appName: string | undefined, snapshot: unknown) => void) | null;

  constructor(appName: string, toneInstance: ToneLike, options: JamConnectorOptions = {}) {
    this.appName = appName;
    this.Tone = toneInstance;
    this.isHost = false;
    this.signalConfig = options.signalConfig || {};
    this.timing = { ...JAM_DEFAULT_TIMING, ...(options.timing || {}) };
    this.logger = new Logger(this);
    this.enableLogging = options.enableLogging || false;
    this.logger.log('JamConnector: Logging = ' + this.enableLogging);

    this.midiLatencyLog = [];
    this.midiLatencies = [];
    this.minLatency = null;
    this.maxLatency = null;
    this.averageLatency = null;

    this.sessionId = null;
    this.authToken = null;
    this.peer = null;

    this.peers = new Map();

    this.hostConn = null;
    this.isConnectedToHost = false;
    this.timeOffset = 0;
    this.rtt = 0;
    this._clockSynced = false;
    this._pendingJoinSync = null;
    this._pendingJoinTimer = null;
    this._pendingStartUntil = 0;

    this.permissions = {
      syncTransport: true,
      syncMasterSettings: true,
      syncPattern: false,
      syncDeviceParameterChange: false,
      syncMidi: true
    };

    this._pingInterval = null;
    this._heartbeatInterval = null;
    this._paramChangeBuffer = new Map();
    this._paramFlushTimer = null;
    this.isApplyingRemoteUpdate = false;

    this.onSessionCreated = null;
    this.onPeerConnected = null;
    this.onPeerDisconnected = null;
    this.onConnectionStateChange = null;
    this.onAuthError = null;
    this.onNotePlayed = null;
    this.onPadTriggered = null;
    this.onPatternUpdated = null;
    this.onPatternStepUpdated = null;
    this.onDeviceParameterChanged = null;
    this.onMasterSettingUpdated = null;
    this.onMidiNoteOn = null;
    this.onMidiNoteOff = null;
    this.onMidiControlChange = null;
    this.onMidiMessage = null;
    this.onPermissionsUpdated = null;
    this.getFullStateSnapshot = null;
    this.applyFullStateSnapshot = null;
  }

  // ==========================================
  // SESSION LINK & CREDENTIAL HELPERS
  // ==========================================

  buildInviteUrl(
    sessionId: string | null = this.sessionId,
    authToken: string | null = this.authToken
  ): string {
    if (!sessionId || !authToken) return '';
    const url = new URL(window.location.href);
    url.searchParams.set('session', sessionId);
    url.searchParams.set('token', authToken);
    url.hash = '';
    return url.toString();
  }

  /**
   * Parses an invite input which can be:
   * 1. A full URL: https://.../?session=303-ABCD&token=XYZ12345
   * 2. Compact string: 303-ABCD:XYZ12345 or 303-ABCD?token=XYZ12345
   * 3. JSON string: {"sessionId":"...","authToken":"..."}
   */
  static parseInviteInput(input: unknown, fallbackToken = ''): ParsedInvite | null {
    if (!input || typeof input !== 'string') return null;
    const trimmed = input.trim();

    // Case 1: URL with searchParams
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes('?session=')) {
      try {
        const url = new URL(trimmed, window.location.origin);
        const sessionId = url.searchParams.get('session') || url.searchParams.get('s');
        const authToken = url.searchParams.get('token') || url.searchParams.get('t') || fallbackToken;
        if (sessionId && authToken) {
          return { sessionId: sessionId.trim().toUpperCase(), authToken: authToken.trim() };
        }
      } catch {
        // Ignore invalid URL
      }
    }

    // Case 2: JSON payload
    if (trimmed.startsWith('{')) {
      try {
        const obj = JSON.parse(trimmed) as { sessionId?: unknown; authToken?: unknown };
        if (obj.sessionId && obj.authToken) {
          return { sessionId: String(obj.sessionId).toUpperCase(), authToken: String(obj.authToken) };
        }
      } catch {
        // Ignore invalid JSON
      }
    }

    // Case 3: Compact "SESSION_ID:AUTH_TOKEN" or "SESSION_ID/AUTH_TOKEN"
    const sepMatch = trimmed.match(/^([A-Za-z0-9-]+)[:/|,\s]+([A-Za-z0-9]+)$/);
    if (sepMatch) {
      return {
        sessionId: sepMatch[1].trim().toUpperCase(),
        authToken: sepMatch[2].trim()
      };
    }

    // Case 4: Session ID + separate fallback token
    if (fallbackToken && trimmed.length >= 3) {
      return {
        sessionId: trimmed.toUpperCase(),
        authToken: fallbackToken.trim()
      };
    }

    return null;
  }

  // ==========================================
  // HOST METHODS (SIGNALING SERVER + AUTH TOKEN)
  // ==========================================

  /**
   * Creates a new WebRTC Jam Session registered on the signaling server.
   * Returns { sessionId, authToken, inviteUrl } — tiny payload ideal for QR & links!
   */
  async createHostSession(
    existingSessionId: string | null = null,
    existingAuthToken: string | null = null
  ): Promise<JamSessionInfo> {
    this.disconnect();
    this.isHost = true;

    const sessionId = existingSessionId || `JAM-${generateRandomCode(4)}`;
    const authToken =
      existingAuthToken ||
      generateRandomCode(8, '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz');
    this.sessionId = sessionId;
    this.authToken = authToken;
    const fullPeerId = `${PEER_PREFIX}${sessionId}`;

    this._emitConnectionState('connecting', 'Registering session on signaling server...');

    return new Promise<JamSessionInfo>((resolve, reject) => {
      const peerOptions: PeerOptions = {
        debug: 1,
        config: { iceServers: DEFAULT_ICE_SERVERS },
        ...this.signalConfig
      };

      const peer = new Peer(fullPeerId, peerOptions);
      this.peer = peer;

      let settled = false;

      peer.on('open', () => {
        settled = true;
        const inviteUrl = this.buildInviteUrl(sessionId, authToken);
        this._startHostTimers();
        this._emitConnectionState('hosting', `Session ${sessionId} active`);
        const info: JamSessionInfo = { sessionId, authToken, inviteUrl };
        if (this.onSessionCreated) {
          this.onSessionCreated(info);
        }
        resolve(info);
      });

      peer.on('connection', (conn) => {
        this._handleIncomingGuestConnection(conn);
      });

      peer.on('disconnected', () => {
        // Auto-reconnect to signaling server if still hosting
        if (this.isHost && this.peer && !this.peer.destroyed) {
          try {
            this.logger.warn('Reconnecting disconnected peer');
            this.peer.reconnect();
          } catch {
            // Ignore reconnect errors
          }
        }
      });

      peer.on('error', (err) => {
        this.logger.error('[JamConnector Host Error]', err);
        if (!settled) {
          if (err && err.type === 'unavailable-id') {
            // Session ID collision: retry with a fresh random ID
            peer.destroy();
            this.createHostSession(null, authToken).then(resolve).catch(reject);
            return;
          }
          settled = true;
          this._emitConnectionState('error', err.message || 'Signaling error');
          reject(err);
        }
      });
    });
  }

  /**
   * Backward-compatible wrapper returning the short invite URL for QR encoding.
   */
  async prepareGuestInvitation(): Promise<string> {
    if (this.isHost && this.peer && !this.peer.destroyed && this.sessionId && this.authToken) {
      return this.buildInviteUrl(this.sessionId, this.authToken);
    }
    const { inviteUrl } = await this.createHostSession();
    return inviteUrl;
  }

  private _handleIncomingGuestConnection(conn: PeerDataConnection): void {
    const peerId = conn.peer || 'guest_' + generateRandomCode(4);
    const metaToken = conn.metadata && conn.metadata.authToken;
    const guestName = jamCleanName(conn.metadata && conn.metadata.name, `Jammer-${peerId.slice(-4)}`);
    const guestAppName = jamCleanName(conn.metadata && conn.metadata.appName, 'unknown');
    const peerRecord: JamPeerRecord = {
      id: peerId,
      name: guestName,
      appName: guestAppName,
      conn,
      authenticated: false,
      rtt: 0,
      timeOffset: 0,
      samples: []
    };

    // Verify metadata token immediately if provided
    if (metaToken && metaToken === this.authToken) {
      peerRecord.authenticated = true;
    }

    this.peers.set(peerId, peerRecord);

    // Timeout unauthenticated connections after 6 seconds
    const authTimeout = setTimeout(() => {
      const p = this.peers.get(peerId);
      if (p && !p.authenticated) {
        this._sendTo(conn, { type: 'AUTH_REJECTED', reason: 'Authentication timeout' });
        conn.close();
        this.peers.delete(peerId);
      }
    }, 6000);

    conn.on('open', () => {
      if (peerRecord.authenticated) {
        clearTimeout(authTimeout);
        this._completeGuestAuth(peerRecord);
      }
    });

    conn.on('data', (raw) => {
      const msg = this._parseIncoming(raw, peerId);
      if (!peerRecord.authenticated) {
        if (msg && msg.type === 'AUTH_HELLO' && msg.authToken === this.authToken) {
          peerRecord.authenticated = true;
          if (msg.name) peerRecord.name = jamCleanName(msg.name, peerRecord.name);
          clearTimeout(authTimeout);
          this._completeGuestAuth(peerRecord);
        } else {
          clearTimeout(authTimeout);
          this._sendTo(conn, { type: 'AUTH_REJECTED', reason: 'Invalid session auth token' });
          setTimeout(() => conn.close(), 150);
          this.peers.delete(peerId);
        }
        return;
      }
      if (msg) this._routeMessage(msg, peerId);
    });

    const cleanup = (): void => {
      clearTimeout(authTimeout);
      const existed = this.peers.delete(peerId);
      if (existed) {
        this._broadcastPeerList();
        if (this.onPeerDisconnected) {
          this.onPeerDisconnected(peerId, this.getConnectedPeersList());
        }
        this._emitConnectionState(
          'hosting',
          `Session ${this.sessionId} (${this.getConnectedPeersList().length} joined)`
        );
      }
    };

    conn.on('close', cleanup);
    conn.on('error', cleanup);
  }

  private _completeGuestAuth(peerRecord: JamPeerRecord): void {
    const { conn, id } = peerRecord;
    const snapshot = this.getFullStateSnapshot ? this.getFullStateSnapshot() : null;

    this._sendTo(conn, {
      type: 'AUTH_OK',
      sessionId: this.sessionId,
      peerId: id,
      permissions: this.permissions,
      snapshot,
      hostAppName: this.appName,
      hostTime: performance.now(),
      hostAudioTime: this.Tone.now(),
      transportState: this.Tone.Transport.state,
      bpm: this.Tone.Transport.bpm.value,
      swing: this.Tone.Transport.swing,
      ticks: this.Tone.Transport.ticks,
      seconds: this.Tone.Transport.seconds
    });

    this._measureClockOffset(conn);
    this._broadcastPeerList();

    if (this.onPeerConnected) {
      this.onPeerConnected(id, this.getConnectedPeersList());
    }
    this._emitConnectionState(
      'hosting',
      `Session ${this.sessionId} (${this.getConnectedPeersList().length} joined)`
    );
  }

  // ==========================================
  // GUEST METHODS
  // ==========================================

  /**
   * Connects to a Host session using either an invite URL, "sessionId:token", or (sessionId, authToken).
   */
  async joinHost(
    inviteInput: string,
    explicitToken = '',
    guestName = ''
  ): Promise<{ sessionId: string }> {
    const parsed = JamConnector.parseInviteInput(inviteInput, explicitToken);
    if (!parsed || !parsed.sessionId || !parsed.authToken) {
      throw new Error('Invalid session link or auth key token.');
    }

    this.disconnect();
    this.isHost = false;
    this.rtt = 0;
    this.timeOffset = 0;
    this._clockSynced = false;
    const sessionId = parsed.sessionId;
    const authToken = parsed.authToken;
    this.sessionId = sessionId;
    this.authToken = authToken;

    const targetHostPeerId = `${PEER_PREFIX}${sessionId}`;
    const myGuestId = `${PEER_PREFIX}guest-${generateRandomCode(5)}`;

    this._emitConnectionState('connecting', `Joining session ${sessionId}...`);

    return new Promise<{ sessionId: string }>((resolve, reject) => {
      const peerOptions: PeerOptions = {
        debug: 1,
        config: { iceServers: DEFAULT_ICE_SERVERS },
        ...this.signalConfig
      };

      const peer = new Peer(myGuestId, peerOptions);
      this.peer = peer;
      let settled = false;

      const connectTimeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.disconnect();
          const err = new Error('Connection timed out. Verify the Session ID is active.');
          this._emitConnectionState('error', err.message);
          reject(err);
        }
      }, 12000);

      peer.on('open', () => {
        const conn = peer.connect(targetHostPeerId, {
          reliable: true,
          serialization: 'json',
          metadata: {
            authToken,
            name: guestName || `${this.appName}-${myGuestId.slice(-4)}`,
            appName: this.appName
          }
        });

        this.hostConn = conn;

        conn.on('open', () => {
          this._sendTo(conn, {
            type: 'AUTH_HELLO',
            authToken,
            name: guestName || `${this.appName}-${myGuestId.slice(-4)}`,
            appName: this.appName
          });
        });

        conn.on('data', (raw) => {
          const msg = this._parseIncoming(raw, 'HOST');
          if (!msg) return;

          if (msg.type === 'AUTH_REJECTED') {
            clearTimeout(connectTimeout);
            settled = true;
            const err = new Error(msg.reason || 'Invalid Auth Key Token');
            this._emitConnectionState('error', err.message);
            if (this.onAuthError) this.onAuthError(err.message);
            this.disconnect();
            reject(err);
            return;
          }

          if (msg.type === 'AUTH_OK') {
            clearTimeout(connectTimeout);
            this.isConnectedToHost = true;
            if (msg.permissions) {
              this.permissions = { ...this.permissions, ...msg.permissions } as JamPermissions;
              if (this.onPermissionsUpdated) this.onPermissionsUpdated(this.permissions);
            }
            if (msg.snapshot && this.applyFullStateSnapshot) {
              this._applyRemote(() => this.applyFullStateSnapshot!(msg.appName, msg.snapshot));
            }
            this._applyJoinTransportSync(msg);
            this._emitConnectionState('connected', `Connected to ${sessionId}`);
            if (this.onPeerConnected) {
              this.onPeerConnected('HOST', [{ id: 'HOST', name: 'Host', rtt: this.rtt }]);
            }
            if (!settled) {
              settled = true;
              resolve({ sessionId });
            }
            return;
          }

          this._routeMessage(msg, 'HOST');
        });

        const handleDisconnect = (): void => {
          clearTimeout(connectTimeout);
          const wasConnected = this.isConnectedToHost;
          this.isConnectedToHost = false;
          this.hostConn = null;
          this._emitConnectionState('disconnected', 'Disconnected from Host');
          if (wasConnected && this.onPeerDisconnected) {
            this.onPeerDisconnected('HOST', []);
          }
          if (!settled) {
            settled = true;
            reject(new Error('Connection closed by Host'));
          }
        };

        conn.on('close', handleDisconnect);
        conn.on('error', handleDisconnect);
      });

      peer.on('error', (err) => {
        clearTimeout(connectTimeout);
        this.logger.warn('[JamConnector Guest Error]', err);
        const friendlyMsg =
          err.type === 'peer-unavailable'
            ? `Session "${sessionId}" not found or Host is offline.`
            : err.message || 'Could not connect to session';
        this._emitConnectionState('error', friendlyMsg);
        if (!settled) {
          settled = true;
          reject(new Error(friendlyMsg));
        }
      });
    });
  }

  disconnect(): void {
    if (this._pingInterval) {
      clearInterval(this._pingInterval);
      this._pingInterval = null;
    }
    if (this._heartbeatInterval) {
      clearInterval(this._heartbeatInterval);
      this._heartbeatInterval = null;
    }
    if (this._paramFlushTimer) {
      clearTimeout(this._paramFlushTimer);
      this._paramFlushTimer = null;
    }
    this._paramChangeBuffer.clear();
    this._cancelPendingJoinSync();

    for (const peer of this.peers.values()) {
      try {
        peer.conn.close();
      } catch {
        // Ignore close errors
      }
    }
    this.peers.clear();

    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // Ignore close errors
      }
      this.hostConn = null;
    }

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore destroy errors
      }
      this.peer = null;
    }

    this.isHost = false;
    this.isConnectedToHost = false;
    this._emitConnectionState('idle', 'Offline');
  }

  getConnectedPeersList(): JamPeerSummary[] {
    const list: JamPeerSummary[] = [];
    for (const p of this.peers.values()) {
      if (p.authenticated && p.conn && p.conn.open) {
        list.push({
          id: p.id,
          name: p.name,
          appName: p.appName,
          rtt: Math.round(p.rtt || 0)
        });
      }
    }
    return list;
  }

  // ==========================================
  // CLOCK SYNC & MESSAGE ROUTING
  // ==========================================

  private _startHostTimers(): void {
    if (this._pingInterval) clearInterval(this._pingInterval);
    if (this._heartbeatInterval) clearInterval(this._heartbeatInterval);

    // Measure RTT and clock offset periodically
    this._pingInterval = setInterval(() => {
      for (const peer of this.peers.values()) {
        if (peer.authenticated && peer.conn && peer.conn.open) {
          this._measureClockOffset(peer.conn);
        } else if (peer.authenticated && peer.conn && !peer.conn.open) {
          this.logger.warn('Peer connection closed', peer);
        }
      }
    }, this.timing.pingIntervalMs);

    /*
      // Send Transport phase/ticks heartbeat periodically while playing
      this._heartbeatInterval = setInterval(() => {
        this.resync();
      }, HEARTBEAT_INTERVAL);
    */
    void HEARTBEAT_INTERVAL;
  }

  private _measureClockOffset(conn: PeerDataConnection): void {
    this._sendTo(conn, {
      type: 'PING',
      hostSendTime: performance.now()
    });
  }

  private _broadcastPeerList(): void {
    const peerList = this.getConnectedPeersList();
    this.broadcast({
      type: 'PEER_LIST',
      peers: peerList
    });
  }

  private _parseIncoming(raw: unknown, senderId: string): JamMessage | null {
    let msg: unknown = raw;
    if (typeof raw === 'string') {
      try {
        msg = JSON.parse(raw);
      } catch {
        msg = null;
      }
    }
    const error = validateJamMessage(msg);
    if (error) {
      this.logger.warn(`[JamConnector] Dropping malformed message from ${senderId}: ${error}`);
      return null;
    }
    return msg as JamMessage;
  }

  private _measureMidiLatency(msg: JamMessage, senderId: string): void {
    if (!this.enableLogging || typeof msg.senderTime !== 'number') return;

    const latencyMeasurement: MidiLatencyMeasurement = {
      time: performance.now(),
      peer: this.peer,
      senderId,
      delta: performance.now() - msg.senderTime
    };
    this.midiLatencyLog.push(latencyMeasurement);

    this.midiLatencies.push(latencyMeasurement.delta);
    if (this.minLatency === null || latencyMeasurement.delta < this.minLatency) {
      this.minLatency = latencyMeasurement.delta;
    }
    if (this.maxLatency === null || latencyMeasurement.delta > this.maxLatency) {
      this.maxLatency = latencyMeasurement.delta;
    }
    this.averageLatency =
      this.midiLatencies.reduce((sum, currentValue) => sum + currentValue, 0) /
      this.midiLatencies.length;

    this.logger.log(
      `Midi message latency: count=${this.midiLatencies.length}, min=${this.minLatency}, max=${this.maxLatency}, avg=${this.averageLatency}`
    );
  }

  private _routeMessage(msg: JamMessage, senderId: string): void {
    if (!msg || !msg.type) return;

    // Host -> guest control messages: the host never accepts them, guests only from the host connection
    if (JAM_HOST_ONLY_TYPES.has(msg.type) && (this.isHost || senderId !== 'HOST')) {
      this.logger.warn(`[JamConnector] Ignoring ${msg.type} from ${senderId}`);
      return;
    }
    // On the host, every guest message is gated by the permission that covers it
    if (this.isHost && senderId !== 'HOST' && !this._isGuestMessageAllowed(msg)) return;

    this.logger.log('_routeMessage, msg=' + msg, senderId);
    switch (msg.type) {
      case 'PING':
        if (this.hostConn && this.hostConn.open) {
          this._sendTo(this.hostConn, {
            type: 'PONG',
            hostSendTime: msg.hostSendTime,
            guestReceiveTime: performance.now()
          });
        }
        break;

      case 'PONG':
        if (this.isHost && typeof msg.hostSendTime === 'number' && typeof msg.guestReceiveTime === 'number') {
          const now = performance.now();
          const rtt = Math.max(0, now - msg.hostSendTime);
          const oneWay = rtt / 2;
          const offset = msg.guestReceiveTime - (msg.hostSendTime + oneWay);

          const peer = this.peers.get(senderId);
          if (peer) {
            peer.rtt = rtt;
            peer.samples.push({ rtt, offset });
            if (peer.samples.length > 8) peer.samples.shift();
            // Use the sample with minimum RTT for highest clock accuracy
            const bestSample = peer.samples.reduce((a, b) => (a.rtt <= b.rtt ? a : b));
            peer.timeOffset = bestSample.offset;

            this._sendTo(peer.conn, {
              type: 'CLOCK_SYNC',
              rtt: Math.round(rtt),
              timeOffset: bestSample.offset
            });
          }
        }
        break;

      case 'CLOCK_SYNC':
        this.rtt = msg.rtt ?? 0;
        this.timeOffset = msg.timeOffset ?? 0;
        this._clockSynced = true;
        this._emitConnectionState('connected', `Connected to ${this.sessionId} (${this.rtt}ms)`);
        this._flushPendingJoinSync();
        break;

      case 'PEER_LIST':
        if (this.onPeerConnected) {
          this.onPeerConnected('HOST', msg.peers || []);
        }
        break;

      case 'PERMISSIONS_UPDATE':
        if (msg.permissions) {
          this.permissions = { ...this.permissions, ...msg.permissions } as JamPermissions;
          if (this.onPermissionsUpdated) this.onPermissionsUpdated(this.permissions);
        }
        break;

      case 'FULL_STATE_SYNC':
        if (msg.snapshot && this.applyFullStateSnapshot) {
          this._applyRemote(() => this.applyFullStateSnapshot!(msg.appName, msg.snapshot));
        }
        if (this.isHost) this.broadcast(msg, senderId);
        break;

      case 'TRANSPORT_STATE': {
        const start = this._applyTransportSync(msg, senderId);
        if (this.isHost) {
          // Relay a guest's start as seen by the host now, so other guests only compensate their own hop
          this.broadcast(
            start ? { ...msg, ...start, hostTime: performance.now() } : msg,
            senderId
          );
        }
        break;
      }

      case 'TRANSPORT_HEARTBEAT':
        this._applyTransportHeartbeat(msg, senderId);
        break;

      case 'PATTERN_STEP_UPDATE':
        if (!this.permissions.syncPattern) return;
        if (this.onPatternStepUpdated) {
          this._applyRemote(() =>
            this.onPatternStepUpdated!(msg.appName, msg.instrument, msg.stepIndex, msg.stepData)
          );
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'PATTERN_FULL_UPDATE':
        if (!this.permissions.syncPattern) return;
        if (this.onPatternUpdated) {
          this._applyRemote(() =>
            this.onPatternUpdated!(msg.appName, msg.instrument, msg.pattern, msg.presetName)
          );
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'DEVICE_PARAMETER_CHANGE':
        if (!this.permissions.syncDeviceParameterChange) return;
        if (this.onDeviceParameterChanged) {
          this.logger.log('onDeviceParameterChanged, param=' + msg.param, msg.value);
          this._applyRemote(() =>
            this.onDeviceParameterChanged!(msg.appName, msg.param, msg.value, msg.normalizedValue)
          );
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'DEVICE_PARAMETER_CHANGES':
        if (!this.permissions.syncDeviceParameterChange) return;
        if (this.onDeviceParameterChanged && msg.changes) {
          this.logger.log('onDeviceParametersChanged, changes=' + msg.changes);
          this._applyRemote(() => {
            msg.changes!.forEach((change) => {
              this.onDeviceParameterChanged!(
                msg.appName,
                change.param,
                change.value,
                change.normalizedValue
              );
            });
          });
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'MASTER_SETTING_UPDATE':
        if (!this.permissions.syncMasterSettings) return;
        if (this.onMasterSettingUpdated) {
          this._applyRemote(() =>
            this.onMasterSettingUpdated!(msg.appName, msg.setting, msg.value)
          );
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'PLAY_NOTE':
        if (!this.permissions.syncMidi) return;
        if (this.onNotePlayed) {
          this.onNotePlayed(msg.appName, msg.instrument, msg.note, msg.velocity, msg.duration, msg.time);
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'PAD_PLAY': {
        if (!this.permissions.syncMidi) return;
        // Remaining delay after the measured one-way transit from the sender
        const padDelayMs = Math.max(0, (msg.delayFromSendMs || 0) - this._rttFor(senderId) / 2);
        if (this.onPadTriggered) {
          const playTime = this.Tone.now() + padDelayMs / 1000;
          this.onPadTriggered(msg.appName, msg.instrument, msg.note, msg.velocity, playTime, msg.extra);
        }
        if (this.isHost) {
          this.broadcast({ ...msg, delayFromSendMs: Math.round(padDelayMs) }, senderId);
        }
        break;
      }

      case 'MIDI_NOTE_ON':
        if (!this.permissions.syncMidi) return;
        this._measureMidiLatency(msg, senderId);
        if (this.onMidiNoteOn) {
          this.onMidiNoteOn(msg.appName, msg.channel, msg.note, msg.velocity, msg.time);
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'MIDI_NOTE_OFF':
        if (!this.permissions.syncMidi) return;
        this._measureMidiLatency(msg, senderId);
        if (this.onMidiNoteOff) {
          this.onMidiNoteOff(msg.appName, msg.channel, msg.note, msg.time);
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'MIDI_CONTROL_CHANGE':
        if (!this.permissions.syncMidi) return;
        this._measureMidiLatency(msg, senderId);
        if (this.onMidiControlChange) {
          this.onMidiControlChange(
            msg.appName,
            msg.channel,
            msg.controlNumber,
            msg.controlName,
            msg.value,
            msg.time
          );
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;

      case 'MIDI_EVENT':
        if (!this.permissions.syncMidi) return;
        if (this.onMidiMessage) {
          this.onMidiMessage(msg.appName, msg.event);
        }
        if (this.isHost) {
          this.broadcast(msg, senderId);
        }
        break;
    }
  }

  private _isGuestMessageAllowed(msg: JamMessage): boolean {
    const p = this.permissions;
    switch (msg.type) {
      case 'AUTH_HELLO':
      case 'PONG':
        return true;
      case 'TRANSPORT_STATE':
        return msg.state === 'bpmchanged' ? !!p.syncMasterSettings : !!p.syncTransport;
      case 'FULL_STATE_SYNC':
        return !!(p.syncPattern && p.syncDeviceParameterChange && p.syncMasterSettings);
      case 'PATTERN_STEP_UPDATE':
      case 'PATTERN_FULL_UPDATE':
        return !!p.syncPattern;
      case 'DEVICE_PARAMETER_CHANGE':
      case 'DEVICE_PARAMETER_CHANGES':
        return !!p.syncDeviceParameterChange;
      case 'MASTER_SETTING_UPDATE':
        return !!p.syncMasterSettings;
      case 'PAD_PLAY':
      case 'PLAY_NOTE':
      case 'MIDI_NOTE_ON':
      case 'MIDI_NOTE_OFF':
      case 'MIDI_CONTROL_CHANGE':
      case 'MIDI_EVENT':
        return !!p.syncMidi;
      default:
        return false;
    }
  }

  private _rttFor(senderId: string): number {
    if (senderId === 'HOST') return this.rtt || 0;
    const peer = this.peers.get(senderId);
    return (peer && peer.rtt) || 0;
  }

  /**
   * Seconds since the sender sent msg. If msg carries the sender's send time (hostTime) and the
   * clock offset to that sender has been measured, uses it; otherwise half the measured RTT plus
   * the time since the message was received.
   */
  private _secondsSinceSent(msg: JamMessage, senderId: string, receivedAt = performance.now()): number {
    const now = performance.now();
    let elapsedMs: number;
    if (senderId === 'HOST' && this._clockSynced && typeof msg.hostTime === 'number') {
      elapsedMs = now - (msg.hostTime + this.timeOffset);
    } else {
      const peer = senderId === 'HOST' ? null : this.peers.get(senderId);
      if (peer && peer.samples.length && typeof msg.hostTime === 'number') {
        elapsedMs = now - (msg.hostTime - peer.timeOffset);
      } else {
        elapsedMs = now - receivedAt + this._rttFor(senderId) / 2;
      }
    }
    return Math.max(0, elapsedMs) / 1000;
  }

  private _ticksPerSecond(bpm = this.Tone.Transport.bpm.value): number {
    return (bpm / 60) * (this.Tone.Transport.PPQ || 192);
  }

  // Transport position (ticks) elapsedSec after the position carried by msg
  private _ticksAfter(msg: JamMessage, elapsedSec: number): number {
    const ticksPerSec = this._ticksPerSecond(typeof msg.bpm === 'number' ? msg.bpm : undefined);
    const baseTicks =
      typeof msg.ticks === 'number'
        ? msg.ticks
        : typeof msg.seconds === 'number'
          ? msg.seconds * ticksPerSec
          : 0;
    return baseTicks + elapsedSec * ticksPerSec;
  }

  /**
   * Applies a transport message. For a start, returns the start as seen from here right now
   * ({ delaySec, ticks, seconds }) so the host can relay it with only the next hop left to compensate.
   */
  private _applyTransportSync(
    msg: JamMessage,
    senderId = 'HOST',
    receivedAt = performance.now()
  ): { delaySec: number; ticks: number; seconds: number } | null {
    this._cancelPendingJoinSync();
    if (typeof msg.bpm === 'number') {
      this.Tone.Transport.bpm.value = msg.bpm;
    }
    if (typeof msg.swing === 'number') {
      this.Tone.Transport.swing = msg.swing;
    }

    if (msg.state === 'started' || msg.transportState === 'started') {
      // The sender starts delaySec after sending. lateSec > 0: it is already playing for that long.
      const delaySec = typeof msg.delaySec === 'number' ? msg.delaySec : 0;
      const lateSec = this._secondsSinceSent(msg, senderId, receivedAt) - delaySec;
      const startInSec = Math.max(0, -lateSec);
      const ticks = Math.max(0, this._ticksAfter(msg, Math.max(0, lateSec)));
      if (this.Tone.Transport.state !== 'started') {
        this.Tone.Transport.start(`+${startInSec}`, `${Math.round(ticks)}i`);
        this._pendingStartUntil = performance.now() + startInSec * 1000;
      } else {
        this.Tone.Transport.ticks = Math.round(ticks);
      }
      return { delaySec: startInSec, ticks, seconds: ticks / this._ticksPerSecond() };
    } else if (msg.state === 'stopped' || msg.transportState === 'stopped') {
      this._pendingStartUntil = 0;
      this.Tone.Transport.stop();
      this.Tone.Transport.seconds = 0;
      this.Tone.Transport.ticks = 0;
    }
    return null;
  }

  // AUTH_OK arrives before the first clock measurement (the host pings right after it). If the
  // host is playing, wait for that CLOCK_SYNC (at most timing.joinSyncTimeoutMs) so the join
  // position is compensated with the measured delay instead of a guess.
  private _applyJoinTransportSync(msg: JamMessage): void {
    const receivedAt = performance.now();
    if (this._clockSynced || msg.transportState !== 'started') {
      this._applyTransportSync(msg, 'HOST', receivedAt);
      return;
    }
    this._cancelPendingJoinSync();
    if (typeof msg.bpm === 'number') this.Tone.Transport.bpm.value = msg.bpm;
    if (typeof msg.swing === 'number') this.Tone.Transport.swing = msg.swing;
    this._pendingJoinSync = { msg, receivedAt };
    this._pendingJoinTimer = setTimeout(
      () => this._flushPendingJoinSync(),
      this.timing.joinSyncTimeoutMs
    );
  }

  private _flushPendingJoinSync(): void {
    const pending = this._pendingJoinSync;
    if (pending) this._applyTransportSync(pending.msg, 'HOST', pending.receivedAt);
  }

  private _cancelPendingJoinSync(): void {
    if (this._pendingJoinTimer) {
      clearTimeout(this._pendingJoinTimer);
      this._pendingJoinTimer = null;
    }
    this._pendingJoinSync = null;
  }

  private _applyTransportHeartbeat(msg: JamMessage, senderId = 'HOST'): void {
    if (
      typeof msg.bpm === 'number' &&
      Math.abs(this.Tone.Transport.bpm.value - msg.bpm) > this.timing.heartbeatBpmTolerance
    ) {
      this.Tone.Transport.bpm.value = msg.bpm;
    }
    // A start scheduled from TRANSPORT_STATE is still pending: don't start early
    if (performance.now() < this._pendingStartUntil) return;
    const expectedTicks = Math.max(
      0,
      Math.round(this._ticksAfter(msg, this._secondsSinceSent(msg, senderId)))
    );
    if (this.Tone.Transport.state !== 'started') {
      this.Tone.Transport.start(undefined, `${expectedTicks}i`);
      return;
    }
    const drift = Math.abs(this.Tone.Transport.ticks - expectedTicks) / this._ticksPerSecond();
    // Re-align if phase drift exceeds timing.heartbeatDriftSec
    if (drift > this.timing.heartbeatDriftSec) {
      this.Tone.Transport.ticks = expectedTicks;
      this.logger.log(`Adjusted drift: ${drift}`);
    } else if (drift !== 0) {
      this.logger.log(`Ignored drift: ${drift}, below threshold: ${this.timing.heartbeatDriftSec}`);
    }
  }

  private _sendTo(conn: PeerDataConnection | null, obj: JamMessage): void {
    if (conn && conn.open) {
      try {
        conn.send(obj);
      } catch (err) {
        this.logger.warn('[JamConnector Send Error]', err);
      }
    }
  }

  broadcast(obj: JamMessage, excludePeerId: string | null = null): void {
    if (this.isHost) {
      this.logger.log('broadcast from host, obj, excludePeerId', obj, excludePeerId);

      for (const [id, peer] of this.peers.entries()) {
        if (id !== excludePeerId && peer.authenticated && peer.conn && peer.conn.open) {
          this._sendTo(peer.conn, obj);
        }
      }
    } else if (this.hostConn && this.hostConn.open) {
      this._sendTo(this.hostConn, obj);
    }
  }

  private _emitConnectionState(status: JamConnectionStatus, message: string): void {
    if (this.onConnectionStateChange) {
      this.onConnectionStateChange({
        status,
        message,
        isHost: this.isHost,
        isConnected: this.isHost || this.isConnectedToHost,
        sessionId: this.sessionId,
        authToken: this.authToken,
        inviteUrl: this.buildInviteUrl(),
        peers: this.getConnectedPeersList(),
        rtt: Math.round(this.rtt || 0)
      });
    }
  }

  // ==========================================
  // PLAYBACK, PATTERN, SYNTH & MIDI SYNC API
  // ==========================================

  startTransport(bpm = this.Tone.Transport.bpm.value): void {
    if (!this.isHost && this.isConnectedToHost && !this.permissions.syncTransport) return;

    this.Tone.Transport.bpm.value = bpm;
    const delaySec = this.timing.startDelaySec; // lead time for a tight simultaneous start
    const futureStartTime = this.Tone.now() + delaySec;
    this.Tone.Transport.seconds = 0;
    this.Tone.Transport.ticks = 0;
    this.Tone.Transport.start(futureStartTime);

    this.broadcast({
      type: 'TRANSPORT_STATE',
      state: 'started',
      bpm,
      swing: this.Tone.Transport.swing,
      seconds: 0,
      ticks: 0,
      delaySec,
      hostAudioTime: futureStartTime,
      hostTime: performance.now()
    });
  }

  stopTransport(): void {
    if (!this.isHost && this.isConnectedToHost && !this.permissions.syncTransport) return;

    this.Tone.Transport.stop();
    this.Tone.Transport.seconds = 0;
    this.Tone.Transport.ticks = 0;

    this.broadcast({
      type: 'TRANSPORT_STATE',
      state: 'stopped',
      bpm: this.Tone.Transport.bpm.value,
      seconds: 0,
      ticks: 0,
      hostAudioTime: this.Tone.now()
    });
  }

  resync(): void {
    if (!this.isHost || this.Tone.Transport.state !== 'started') return;
    this.broadcast({
      type: 'TRANSPORT_HEARTBEAT',
      bpm: this.Tone.Transport.bpm.value,
      swing: this.Tone.Transport.swing,
      ticks: this.Tone.Transport.ticks,
      seconds: this.Tone.Transport.seconds,
      hostTime: performance.now()
    });
  }

  updateBpm(bpm: number): void {
    if (!this.isHost && this.isConnectedToHost && !this.permissions.syncMasterSettings) return;

    this.Tone.Transport.bpm.value = bpm;
    if (this.isApplyingRemoteUpdate) return;
    this.broadcast({
      type: 'TRANSPORT_STATE',
      state: 'bpmchanged',
      bpm: this.Tone.Transport.bpm.value,
      seconds: this.Tone.Transport.seconds,
      ticks: this.Tone.Transport.ticks,
      hostAudioTime: this.Tone.now()
    });
  }

  sendPatternStepUpdate(instrument: string, stepIndex: number, stepData: unknown): void {
    if (this.isApplyingRemoteUpdate) return;
    this.logger.log(
      'sendPatternStepUpdate, instrument, stepIndex, stepData',
      instrument,
      stepIndex,
      stepData
    );

    this.broadcast({
      type: 'PATTERN_STEP_UPDATE',
      appName: this.appName,
      instrument,
      stepIndex,
      stepData
    });
  }

  sendFullPatternUpdate(
    instrument: string,
    pattern: unknown,
    presetName: string | null = null
  ): void {
    if (this.isApplyingRemoteUpdate) return;
    this.logger.log('sendFullPatternUpdate, instrument=' + instrument, pattern, presetName);

    this.broadcast({
      type: 'PATTERN_FULL_UPDATE',
      appName: this.appName,
      instrument,
      pattern,
      presetName
    });
  }

  /**
   * Sends a parameter change. With timing.paramBufferMs > 0, changes made within one window
   * are coalesced (last value per parameter wins) and sent as a single message when it ends.
   */
  sendDeviceParameterChange(
    param: string,
    value: unknown,
    normalizedValue: number | null = null
  ): void {
    if (this.isApplyingRemoteUpdate) return;

    this.broadcast({ type: 'DEVICE_PARAMETER_CHANGE', appName: this.appName, param: { param, value, normalizedValue}});
  }

  private _flushParameterChanges(): void {
    if (this._paramFlushTimer) {
      clearTimeout(this._paramFlushTimer);
      this._paramFlushTimer = null;
    }
    console.log("test1")
    const changes = [...this._paramChangeBuffer.values()];
    this._paramChangeBuffer.clear();
    console.log("test2")
    if (changes.length === 1) {
      this.logger.log(
        'sendDeviceParameterChange, param=' + changes[0].param,
        changes[0].value,
        changes[0].normalizedValue
      );
      this.broadcast({ type: 'DEVICE_PARAMETER_CHANGE', appName: this.appName, ...changes[0] });
    } else if (changes.length > 1) {
      this.logger.log('sendDeviceParameterChange: sent buffer', changes);
      this.broadcast({ type: 'DEVICE_PARAMETER_CHANGES', appName: this.appName, changes });
    }
  }

  private _applyRemote(fn: () => void): void {
    const previous = this.isApplyingRemoteUpdate;
    this.isApplyingRemoteUpdate = true;
    try {
      fn();
    } finally {
      this.isApplyingRemoteUpdate = previous;
    }
  }

  sendMasterSettingUpdate(setting: string, value: unknown): void {
    if (this.isApplyingRemoteUpdate) return;

    this.logger.log('sendMasterSettingUpdate, setting=' + setting, value);

    this.broadcast({
      type: 'MASTER_SETTING_UPDATE',
      appName: this.appName,
      setting,
      value
    });
  }

  sendPermissionsUpdate(permissions: Partial<JamPermissions>): void {
    if (!this.isHost) return;
    this.permissions = { ...this.permissions, ...permissions } as JamPermissions;
    this.broadcast({
      type: 'PERMISSIONS_UPDATE',
      permissions: this.permissions
    });
  }

  sendMidiNoteOn(
    channel: number,
    note: string | number,
    velocity: number,
    time = this.Tone.now()
  ): void {
    this.broadcast({
      type: 'MIDI_NOTE_ON',
      appName: this.appName,
      channel,
      note,
      velocity,
      time,
      senderTime: performance.now()
    });
  }

  sendMidiNoteOff(channel: number, note: string | number, time = this.Tone.now()): void {
    this.broadcast({
      type: 'MIDI_NOTE_OFF',
      appName: this.appName,
      channel,
      note,
      time,
      senderTime: performance.now()
    });
  }

  sendMidiControlChange(
    channel: number,
    controlNumber: number,
    controlName: string,
    value: number,
    time = this.Tone.now()
  ): void {
    this.broadcast({
      type: 'MIDI_CONTROL_CHANGE',
      appName: this.appName,
      channel,
      controlNumber,
      controlName,
      value,
      time,
      senderTime: performance.now()
    });
  }

  sendMidiEvent(event: unknown): void {
    this.broadcast({
      type: 'MIDI_EVENT',
      event
    });
  }

  playNote(
    instrument: string,
    note: string | number,
    velocity: number,
    duration: number | string,
    time: number
  ): void {
    this.broadcast({
      type: 'PLAY_NOTE',
      appName: this.appName,
      instrument,
      note,
      velocity,
      duration,
      time
    });
  }

  /**
   * Triggers a 303 note or drum pad with optional 16th-note quantization.
   */
  triggerPad(
    _appName: string,
    instrument: string,
    note: string | number = 'C2',
    velocity = 0.85,
    snapStrength = 0,
    extra: Record<string, unknown> = {}
  ): void {
    const now = this.Tone.now();
    const bpm = this.Tone.Transport.bpm.value;
    const sixteenthDuration = 60 / bpm / 4;

    let scheduledTime = now;
    if (this.Tone.Transport.state === 'started' && snapStrength > 0) {
      const transportSec = this.Tone.Transport.seconds;
      const remainder = transportSec % sixteenthDuration;
      const deltaToGrid =
        remainder > sixteenthDuration / 2 ? sixteenthDuration - remainder : -remainder;
      scheduledTime = now + Math.max(0, deltaToGrid * snapStrength);
    }

    const delayFromSendMs = Math.round((scheduledTime - now) * 1000);

    if (this.onPadTriggered) {
      this.onPadTriggered(instrument, note, velocity, scheduledTime, extra);
    }

    this.broadcast({
      type: 'PAD_PLAY',
      appName: this.appName,
      instrument,
      note,
      velocity,
      delayFromSendMs,
      extra
    });
  }
}

// ==========================================
// LOGGER
// ==========================================

export class Logger {
  connector: JamConnector;
  alwaysLogWarnings: boolean;
  alwaysLogErrors: boolean;

  constructor(jamConnector: JamConnector, alwaysLogWarnings = true, alwaysLogErrors = true) {
    this.connector = jamConnector;
    this.alwaysLogWarnings = alwaysLogWarnings;
    this.alwaysLogErrors = alwaysLogErrors;
  }

  log(message: string, ...args: unknown[]): void {
    if (!this.connector.enableLogging) return;
    const formatted = `[${this.getTime()}] ${message}`;
    if (args.length > 0) console.log(formatted, args);
    else console.log(formatted);
  }

  warn(message: string, ...args: unknown[]): void {
    if (!this.alwaysLogWarnings && !this.connector.enableLogging) return;
    const formatted = `[${this.getTime()}] ${message}`;
    if (args.length > 0) console.warn(formatted, args);
    else console.warn(formatted);
  }

  error(message: string, ...args: unknown[]): void {
    if (!this.alwaysLogErrors && !this.connector.enableLogging) return;
    const formatted = `[${this.getTime()}] ${message}`;
    if (args.length > 0) console.error(formatted, args);
    else console.error(formatted);
  }

  getTime(): string {
    const d = new Date();
    return d.toLocaleTimeString();
  }
}

// ==========================================
// ROLES, ACTIONS & CLIENT UI
// ==========================================

export const JamConnectUserRoles = {
  Host: 'Host',
  Guest: 'Guest'
} as const;

export type JamConnectUserRole = (typeof JamConnectUserRoles)[keyof typeof JamConnectUserRoles];

export const JamConnectActions = {
  InviteJamGuest: 'InviteJamGuest',
  JoinJamSession: 'JoinJamSession',
  StartJamTransport: 'StartJamTransport',
  StopJamTransport: 'StopJamTransport'
} as const;

export type JamConnectActionName = (typeof JamConnectActions)[keyof typeof JamConnectActions];

export class JamConnectClient {
  private _tone: ToneLike;
  private _connector: JamConnector;
  private _parentElement: HTMLElement | null;
  private _userRole: JamConnectUserRole | null;
  /** @internal */
  _isPlaying: boolean;
  private _scanner: Html5QrcodeInstance | null;
  private _isScannerRunning: boolean;
  private _actions: JamAction[];
  private _onStateChangedCallback: ((state: JamConnectClientState) => void) | null;
  private _qrCodeDisplayElementId: string;
  private _qrScannerElementId: string;

  constructor(
    appName: string,
    parentElement: HTMLElement | null,
    enableLogging = false,
    connectorOptions: JamConnectorOptions = {}
  ) {
    this._tone = Tone;
    this._connector = new JamConnector(appName, this._tone, {
      ...connectorOptions,
      enableLogging
    });
    this._parentElement = parentElement;
    this._userRole = null;
    this._isPlaying = false;
    this._scanner = null;
    this._isScannerRunning = false;
    this._onStateChangedCallback = null;
    this._qrCodeDisplayElementId = 'jamconnect-qr-code';
    this._qrScannerElementId = 'jamconnect-qr-scanner';
    this.isApplyingRemoteUpdate = false;

    this._renderJamUI();
    this._bindInternalEvents();

    Tone.Transport.on('start', () => {
      this._isPlaying = true;
      this.stateChanged();
    });

    Tone.Transport.on('stop', () => {
      this._isPlaying = false;
      this.stateChanged();
    });

    this._actions = [
      new InviteJamGuestAction(this),
      new JoinJamSessionAction(this),
      new StartJamTransportAction(this),
      new StopJamTransportAction(this)
    ];

    this.stateChanged();
  }

  get tone(): ToneLike {
    return this._tone;
  }
  get connector(): JamConnector {
    return this._connector;
  }
  // Shared with the connector, which sets it while applying remote changes and skips send* calls meanwhile
  get isApplyingRemoteUpdate(): boolean {
    return this._connector.isApplyingRemoteUpdate;
  }
  set isApplyingRemoteUpdate(value: boolean) {
    this._connector.isApplyingRemoteUpdate = !!value;
  }
  get userRole(): JamConnectUserRole | null {
    return this._userRole;
  }
  get isPlaying(): boolean {
    return this._isPlaying;
  }
  get bpm(): number {
    return Tone.Transport.bpm.value;
  }
  set bpm(value: number) {
    if (!this.userRole) {
      Tone.Transport.bpm.value = value;
    } else if (!this.canChangeBpm) {
      return;
    } else {
      this.connector.updateBpm(value);
    }
    this.stateChanged();
  }

  get actions(): JamAction[] {
    return this._actions;
  }
  get activeActions(): JamAction[] {
    return this.actions.filter((a) => a.isRunning);
  }

  get canInvite(): boolean {
    return this.getAction(JamConnectActions.InviteJamGuest)?.canStart ?? false;
  }
  get canJoin(): boolean {
    return this.getAction(JamConnectActions.JoinJamSession)?.canStart ?? false;
  }
  get canStartTransport(): boolean {
    return this.getAction(JamConnectActions.StartJamTransport)?.canStart ?? false;
  }
  get canStopTransport(): boolean {
    return this.getAction(JamConnectActions.StopJamTransport)?.canStart ?? false;
  }
  get canChangeBpm(): boolean {
    if (this.userRole === JamConnectUserRoles.Guest) {
      return !!this.connector.permissions.syncMasterSettings;
    }
    return true;
  }

  set onStateChanged(callback: ((state: JamConnectClientState) => void) | null) {
    this._onStateChangedCallback = callback;
  }

  private _renderJamUI(): void {
    if (!this._parentElement) return;
    this._qrCodeDisplayElementId = 'jamconnect-qr-code';
    this._qrScannerElementId = 'jamconnect-qr-scanner';

    this._parentElement.innerHTML = `
      <div class="w-full flex flex-col gap-3 mt-2 text-slate-100">
        <!-- Session Status Header -->
        <div id="jam-status-bar" class="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
          <div class="flex items-center gap-2">
            <span id="jam-status-dot" class="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
            <span id="jam-status-text" class="text-xs font-mono font-bold text-slate-300">SESSION OFFLINE</span>
          </div>
          <div class="flex items-center gap-2">
            <span id="jam-peer-count" class="text-[11px] font-mono bg-slate-800 text-emerald-400 px-2 py-0.5 rounded border border-slate-700">0 PEERS</span>
            <button id="jam-disconnect-btn" style="display:none;" class="px-2.5 py-1 bg-rose-900/80 hover:bg-rose-800 text-rose-100 text-[11px] font-mono font-bold rounded border border-rose-700 transition">
              DISCONNECT
            </button>
          </div>
        </div>

        <!-- Host Panel: Compact QR Code + Session ID + Auth Token + Share Link -->
        <div id="jam-host-panel" style="display:none;" class="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center">
          <div class="flex flex-col items-center bg-white p-3 rounded-xl shadow-lg shrink-0">
            <div id="jamconnect-qr-code" class="w-[180px] h-[180px] flex items-center justify-center"></div>
            <span class="text-[10px] font-mono font-bold text-slate-700 mt-1.5">SCAN TO JOIN JAM</span>
          </div>

          <div class="flex-1 w-full flex flex-col gap-2.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div class="bg-slate-950 border border-slate-800 rounded-lg p-2">
                <div class="text-[10px] font-mono text-slate-400 uppercase">Session ID</div>
                <div id="jam-session-id-display" class="text-base font-mono font-bold text-emerald-400 tracking-wider select-all">---</div>
              </div>
              <div class="bg-slate-950 border border-slate-800 rounded-lg p-2">
                <div class="text-[10px] font-mono text-slate-400 uppercase">Auth Key Token</div>
                <div id="jam-auth-token-display" class="text-base font-mono font-bold text-amber-400 tracking-wider select-all">---</div>
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-[10px] font-mono text-slate-400 uppercase">Direct Invite Link (Session + Auth Token)</label>
              <div class="flex gap-1.5">
                <input id="jam-invite-url-input" type="text" readonly class="flex-1 bg-slate-950 text-slate-200 font-mono text-xs px-2.5 py-1.5 rounded border border-slate-700 outline-none" value="" />
                <button id="jam-copy-link-btn" type="button" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-mono font-bold text-xs rounded transition shrink-0">
                  <img src="images/copy.png">
                </button>
                <button id="jam-share-link-btn" type="button" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-slate-950 font-mono font-bold text-xs rounded transition shrink-0">
                  <img src="images/share.png">
                </button>
              </div>
            </div>

            <!-- Host Co-op Permissions -->
            <div class="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 mt-1">
              <div class="text-[10px] font-mono text-slate-400 uppercase mb-1.5">Jam Sync Options</div>
              <div class="flex flex-wrap gap-3 text-xs font-mono text-slate-300">
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" id="sync-mastersettings" checked class="accent-emerald-500 rounded" /> Tempo/Play/Delay/Swing
                </label>
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" id="sync-pattern" class="accent-emerald-500 rounded" /> Pattern
                </label>
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" id="sync-deviceparameterchange" class="accent-emerald-500 rounded" /> Synth Knobs
                </label>
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" id="sync-midi" class="accent-emerald-500 rounded" /> Live MIDI/Pads
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- Join Panel: Camera QR Scanner + Manual Link / Session ID + Auth Token -->
        <div id="jam-join-panel" style="display:none;" class="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col gap-3">
          <div class="flex justify-between items-center">
            <span class="text-xs font-mono font-bold text-emerald-400 uppercase">Join Host Session</span>
            <button id="jam-cancel-join-btn" type="button" class="text-xs font-mono text-slate-400 hover:text-white px-2 py-0.5 rounded border border-slate-700">
              CLOSE
            </button>
          </div>

          <div id="jamconnect-qr-scanner" style="display:none;" class="w-full max-w-[300px] mx-auto overflow-hidden rounded-lg border border-slate-700"></div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <div class="sm:col-span-1">
              <label class="text-[10px] font-mono text-slate-400 uppercase block mb-1">Session ID or Invite Link</label>
              <input id="jam-join-session-input" type="text" placeholder="303-ABCD or paste link" class="w-full bg-slate-950 text-emerald-400 font-mono text-xs px-2.5 py-2 rounded border border-slate-700 outline-none focus:border-emerald-500" />
            </div>
            <div class="sm:col-span-1">
              <label class="text-[10px] font-mono text-slate-400 uppercase block mb-1">Auth Key Token</label>
              <input id="jam-join-token-input" type="text" placeholder="Auto-filled from link" class="w-full bg-slate-950 text-amber-400 font-mono text-xs px-2.5 py-2 rounded border border-slate-700 outline-none focus:border-amber-500" />
            </div>
            <div class="flex gap-1.5">
              <button id="jam-manual-connect-btn" type="button" class="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-mono font-bold text-xs rounded transition">
                CONNECT
              </button>
              <button id="jam-scan-toggle-btn" type="button" class="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-xs rounded border border-slate-600 transition">
                SCAN QR
              </button>
            </div>
          </div>
          <div id="jam-join-error" style="display:none;" class="text-xs font-mono text-rose-400 bg-rose-950/60 border border-rose-800 rounded px-2.5 py-1.5"></div>
        </div>

        <!-- Connected Peers List -->
        <div id="jam-peers-list" style="display:none;" class="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-wrap gap-2 items-center"></div>
      </div>
    `;
  }

  private _bindInternalEvents(): void {
    const copyBtn = document.getElementById('jam-copy-link-btn') as HTMLButtonElement | null;
    const shareBtn = document.getElementById('jam-share-link-btn') as HTMLButtonElement | null;
    const disconnectBtn = document.getElementById('jam-disconnect-btn') as HTMLButtonElement | null;
    const cancelJoinBtn = document.getElementById('jam-cancel-join-btn') as HTMLButtonElement | null;
    const manualConnectBtn = document.getElementById('jam-manual-connect-btn') as HTMLButtonElement | null;
    const scanToggleBtn = document.getElementById('jam-scan-toggle-btn') as HTMLButtonElement | null;
    const sessionInput = document.getElementById('jam-join-session-input') as HTMLInputElement | null;
    const tokenInput = document.getElementById('jam-join-token-input') as HTMLInputElement | null;

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const url = this.connector.buildInviteUrl();
        if (!url) return;
        try {
          await navigator.clipboard.writeText(url);
          const orig = copyBtn.textContent;
          copyBtn.textContent = 'COPIED!';
          setTimeout(() => {
            copyBtn.textContent = orig;
          }, 1500);
        } catch {
          const input = document.getElementById('jam-invite-url-input') as HTMLInputElement | null;
          if (input) {
            input.select();
            document.execCommand('copy');
          }
        }
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const url = this.connector.buildInviteUrl();
        if (!url) return;
        if (navigator.share) {
          try {
            await navigator.share({
              title: `Join my JAM303 Session (${this.connector.sessionId})`,
              text: `Jam with me on Acid303! Session: ${this.connector.sessionId}`,
              url
            });
          } catch {
            // User cancelled share
          }
        } else if (copyBtn) {
          copyBtn.click();
        }
      });
    }

    if (disconnectBtn) {
      disconnectBtn.addEventListener('click', async () => {
        await this.stopScanner();
        this.connector.disconnect();
        this._userRole = null;
        const hostPanel = document.getElementById('jam-host-panel');
        const joinPanel = document.getElementById('jam-join-panel');
        if (hostPanel) hostPanel.style.display = 'none';
        if (joinPanel) joinPanel.style.display = 'none';
        this.stateChanged();
      });
    }

    if (cancelJoinBtn) {
      cancelJoinBtn.addEventListener('click', async () => {
        await this.stopScanner();
        const joinPanel = document.getElementById('jam-join-panel');
        if (joinPanel) joinPanel.style.display = 'none';
        this.stateChanged();
      });
    }

    if (sessionInput) {
      sessionInput.addEventListener('input', (e: Event) => {
        const target = e.target as HTMLInputElement;
        const parsed = JamConnector.parseInviteInput(target.value);
        if (parsed && parsed.sessionId && parsed.authToken) {
          sessionInput.value = parsed.sessionId;
          if (tokenInput) tokenInput.value = parsed.authToken;
        }
      });
    }

    if (manualConnectBtn) {
      manualConnectBtn.addEventListener('click', async () => {
        const errEl = document.getElementById('jam-join-error');
        if (errEl) errEl.style.display = 'none';
        try {
          manualConnectBtn.disabled = true;
          manualConnectBtn.textContent = 'CONNECTING...';
          await this.stopScanner();
          await this.connector.joinHost(
            sessionInput ? sessionInput.value : '',
            tokenInput ? tokenInput.value : ''
          );
          this._userRole = JamConnectUserRoles.Guest;
          const joinPanel = document.getElementById('jam-join-panel');
          if (joinPanel) joinPanel.style.display = 'none';
          this.stateChanged();
        } catch (err) {
          if (errEl) {
            errEl.textContent = err instanceof Error ? err.message : 'Failed to join session';
            errEl.style.display = 'block';
          }
        } finally {
          manualConnectBtn.disabled = false;
          manualConnectBtn.textContent = 'CONNECT';
        }
      });
    }

    if (scanToggleBtn) {
      scanToggleBtn.addEventListener('click', async () => {
        if (this._isScannerRunning) {
          await this.stopScanner();
          scanToggleBtn.textContent = 'SCAN QR';
        } else {
          scanToggleBtn.textContent = 'STOP CAM';
          await this.scanQrCode(async (scannedText) => {
            scanToggleBtn.textContent = 'SCAN QR';
            const parsed = JamConnector.parseInviteInput(scannedText);
            if (parsed) {
              if (sessionInput) sessionInput.value = parsed.sessionId;
              if (tokenInput) tokenInput.value = parsed.authToken;
              if (manualConnectBtn) manualConnectBtn.click();
            }
          });
        }
      });
    }

    // Permission checkboxes
    const bindPerm = (id: string, key: keyof JamPermissions): void => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (!el) return;
      el.addEventListener('change', () => {
        const update: Partial<JamPermissions> = { [key]: el.checked };
        if (key === 'syncMasterSettings') {
          update.syncTransport = el.checked;
        }
        this.connector.sendPermissionsUpdate(update);
      });
    };
    bindPerm('sync-mastersettings', 'syncMasterSettings');
    bindPerm('sync-pattern', 'syncPattern');
    bindPerm('sync-deviceparameterchange', 'syncDeviceParameterChange');
    bindPerm('sync-midi', 'syncMidi');

    this.connector.onConnectionStateChange = (statusObj) => {
      this._updateStatusUI(statusObj);
      this.stateChanged();
    };

    this.connector.onPermissionsUpdated = () => {
      this.stateChanged();
    };
  }

  private _updateStatusUI(statusObj: JamConnectionState): void {
    const dot = document.getElementById('jam-status-dot');
    const text = document.getElementById('jam-status-text');
    const countEl = document.getElementById('jam-peer-count');
    const disconnectBtn = document.getElementById('jam-disconnect-btn');
    const peersListEl = document.getElementById('jam-peers-list');

    if (text) text.textContent = (statusObj.message || 'OFFLINE').toUpperCase();

    if (dot) {
      if (statusObj.status === 'hosting' || statusObj.status === 'connected') {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse';
      } else if (statusObj.status === 'connecting') {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping';
      } else if (statusObj.status === 'error') {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500';
      } else {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-slate-500';
      }
    }

    const peers = statusObj.peers || [];
    if (countEl) {
      countEl.textContent =
        statusObj.status === 'connected'
          ? `LINKED (${statusObj.rtt || 0}ms)`
          : `${peers.length} PEER${peers.length === 1 ? '' : 'S'}`;
    }

    if (disconnectBtn) {
      disconnectBtn.style.display =
        statusObj.status === 'hosting' ||
        statusObj.status === 'connected' ||
        statusObj.status === 'connecting'
          ? 'inline-block'
          : 'none';
    }

    if (peersListEl) {
      if (peers.length > 0) {
        peersListEl.style.display = 'flex';
        // Peer names come from remote peers: build text nodes, never HTML
        const label = document.createElement('span');
        label.className = 'text-[10px] font-mono text-slate-400 uppercase mr-1';
        label.textContent = 'Connected:';
        const chips = peers.map((p) => {
          const chip = document.createElement('span');
          chip.className =
            'text-xs font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 px-2 py-0.5 rounded';
          chip.textContent = `${jamCleanName(p.name, 'Jammer')} (${Math.round(Number(p.rtt) || 0)}ms)`;
          return chip;
        });
        peersListEl.replaceChildren(label, ...chips);
      } else {
        peersListEl.style.display = 'none';
      }
    }
  }

  stateChanged(): void {
    if (!this._onStateChangedCallback) return;

    this._onStateChangedCallback({
      userRole: this.userRole,
      canInvite: this.canInvite,
      canJoin: this.canJoin,
      canStart: this.canStartTransport,
      canStop: this.canStopTransport,
      canChangeBpm: this.canChangeBpm,
      isInviting: this.isActionActive(JamConnectActions.InviteJamGuest),
      isJoining: this.isActionActive(JamConnectActions.JoinJamSession),
      isPlaying: this.isPlaying,
      bpm: this.bpm,
      sessionId: this.connector.sessionId,
      authToken: this.connector.authToken,
      inviteUrl: this.connector.buildInviteUrl()
    });
  }

  getAction(name: JamConnectActionName): JamAction | undefined {
    return this.actions.find((p) => p.name === name);
  }

  isActionActive(name: JamConnectActionName): boolean {
    return this.getAction(name)?.isRunning ?? false;
  }

  async invite(): Promise<void> {
    const action = this.getAction(JamConnectActions.InviteJamGuest);
    if (!action) return;
    this._userRole = JamConnectUserRoles.Host;
    await action.execute();
    this.stateChanged();
  }

  async join(inviteUrlOrSession: string | null = null, token = ''): Promise<void> {
    const action = this.getAction(JamConnectActions.JoinJamSession);
    if (inviteUrlOrSession) {
      await this.connector.joinHost(inviteUrlOrSession, token);
      this._userRole = JamConnectUserRoles.Guest;
      this.stateChanged();
      return;
    }
    if (action) await action.execute();
  }

  async startTransport(): Promise<void> {
    const action = this.getAction(JamConnectActions.StartJamTransport);
    if (action) await action.execute();
  }

  async stopTransport(): Promise<void> {
    const action = this.getAction(JamConnectActions.StopJamTransport);
    if (action) await action.execute();
  }

  async scanQrCode(
    qrCodeScannedCallback?: (inviteMessage: string) => void | Promise<void>
  ): Promise<void> {
    await this.stopScanner();
    const qrCodeScannerElement = document.getElementById(this._qrScannerElementId);
    if (!qrCodeScannerElement || typeof Html5Qrcode === 'undefined') return;
    qrCodeScannerElement.style.display = 'block';

    const scanner = new Html5Qrcode(this._qrScannerElementId);
    this._scanner = scanner;
    this._isScannerRunning = true;

    const cameraConfig = { facingMode: 'environment' };
    const scanConfig = {
      fps: 15,
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const edge = Math.floor(minEdge * 0.75);
        return { width: edge, height: edge };
      }
    };

    try {
      await scanner.start(
        cameraConfig,
        scanConfig,
        async (inviteMessage) => {
          await this.stopScanner();
          if (qrCodeScannedCallback) {
            await qrCodeScannedCallback(inviteMessage);
          }
        },
        () => {}
      );
    } catch {
      this._isScannerRunning = false;
      qrCodeScannerElement.style.display = 'none';
      const errEl = document.getElementById('jam-join-error');
      if (errEl) {
        errEl.textContent =
          'Camera unavailable. Paste the Invite Link or Session ID + Token below.';
        errEl.style.display = 'block';
      }
    }
  }

  async stopScanner(): Promise<void> {
    if (this._scanner && this._isScannerRunning) {
      try {
        await this._scanner.stop();
        await this._scanner.clear();
      } catch {
        // Ignore stop errors
      }
    }
    this._scanner = null;
    this._isScannerRunning = false;
    this.hideQrScanner();
  }

  hideQrScanner(): void {
    const qrCodeScannerElement = document.getElementById(this._qrScannerElementId);
    if (qrCodeScannerElement) qrCodeScannerElement.style.display = 'none';
  }

  displayQrCode(message: string): void {
    const qrCodeDisplayElement = document.getElementById(this._qrCodeDisplayElementId);
    if (!qrCodeDisplayElement || typeof QRCode === 'undefined') return;
    qrCodeDisplayElement.innerHTML = '';
    new QRCode(qrCodeDisplayElement, {
      text: message,
      width: 180,
      height: 180,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
    qrCodeDisplayElement.style.display = 'flex';
  }

  hideQrCode(): void {
    const qrCodeDisplayElement = document.getElementById(this._qrCodeDisplayElementId);
    if (qrCodeDisplayElement) {
      qrCodeDisplayElement.style.display = 'none';
    }
  }
}

// ==========================================
// JAM ACTIONS
// ==========================================

export abstract class JamAction {
  private _client: JamConnectClient;
  private _name: JamConnectActionName;
  private _isRunning: boolean;

  constructor(jamConnectClient: JamConnectClient, name: JamConnectActionName) {
    this._client = jamConnectClient;
    this._name = name;
    this._isRunning = false;
  }

  get client(): JamConnectClient {
    return this._client;
  }
  get name(): JamConnectActionName {
    return this._name;
  }
  get canStart(): boolean {
    const [canStart] = this.canActionStart();
    return canStart;
  }
  get isRunning(): boolean {
    return this._isRunning;
  }

  canActionStart(): [boolean, string] {
    if (this.isRunning) return [false, 'Action is already running'];

    const startPreventionReason = this._getStartPreventionReason();
    if (startPreventionReason) return [false, startPreventionReason];
    return [true, ''];
  }

  async execute(): Promise<void> {
    const [canStart, reason] = this.canActionStart();
    if (!canStart) throw new Error(reason);
    this._isRunning = true;
    this.client.stateChanged();
    try {
      await this._executeAction();
    } finally {
      this._isRunning = false;
      this.client.stateChanged();
    }
  }

  protected abstract _executeAction(): Promise<void>;
  protected _getStartPreventionReason(): string | void {}
}

export class InviteJamGuestAction extends JamAction {
  constructor(jamConnectClient: JamConnectClient) {
    super(jamConnectClient, JamConnectActions.InviteJamGuest);
  }

  protected async _executeAction(): Promise<void> {
    await this.client.stopScanner();
    const joinPanel = document.getElementById('jam-join-panel');
    if (joinPanel) joinPanel.style.display = 'none';

    const { sessionId, authToken, inviteUrl } = await this.client.connector.createHostSession();

    const hostPanel = document.getElementById('jam-host-panel');
    if (hostPanel) hostPanel.style.display = 'flex';

    const sessionEl = document.getElementById('jam-session-id-display');
    const tokenEl = document.getElementById('jam-auth-token-display');
    const urlInput = document.getElementById('jam-invite-url-input') as HTMLInputElement | null;

    if (sessionEl) sessionEl.textContent = sessionId;
    if (tokenEl) tokenEl.textContent = authToken;
    if (urlInput) urlInput.value = inviteUrl;

    // QR code now embeds ONLY the short session URL (~70 chars instead of 2500+ chars SDP!)
    this.client.displayQrCode(inviteUrl);
  }

  protected _getStartPreventionReason(): string | void {
    if (this.client.userRole === JamConnectUserRoles.Guest) {
      return 'Guests cannot host a session while connected';
    }
  }
}

export class JoinJamSessionAction extends JamAction {
  constructor(jamConnectClient: JamConnectClient) {
    super(jamConnectClient, JamConnectActions.JoinJamSession);
  }

  protected async _executeAction(): Promise<void> {
    const hostPanel = document.getElementById('jam-host-panel');
    if (hostPanel) hostPanel.style.display = 'none';

    const joinPanel = document.getElementById('jam-join-panel');
    if (joinPanel) joinPanel.style.display = 'flex';
  }

  protected _getStartPreventionReason(): string | void {
    if (this.client.userRole === JamConnectUserRoles.Host) {
      return 'Hosts cannot join another session while hosting';
    }
  }
}

export class StartJamTransportAction extends JamAction {
  constructor(jamConnectClient: JamConnectClient) {
    super(jamConnectClient, JamConnectActions.StartJamTransport);
  }

  protected async _executeAction(): Promise<void> {
    if (!this.client.userRole) {
      Tone.Transport.start();
    } else {
      this.client.connector.startTransport(this.client.bpm);
    }
    this.client._isPlaying = true;
  }

  protected _getStartPreventionReason(): string | void {
    if (this.isRunning) return 'Already running';
    if (
      this.client.userRole === JamConnectUserRoles.Guest &&
      !this.client.connector.permissions.syncTransport
    ) {
      return 'Host has locked transport control';
    }
  }
}

export class StopJamTransportAction extends JamAction {
  constructor(jamConnectClient: JamConnectClient) {
    super(jamConnectClient, JamConnectActions.StopJamTransport);
  }

  protected async _executeAction(): Promise<void> {
    if (!this.client.userRole) {
      Tone.Transport.stop();
    } else {
      this.client.connector.stopTransport();
    }
    this.client._isPlaying = false;
  }

  protected _getStartPreventionReason(): string | void {
    if (
      this.client.userRole === JamConnectUserRoles.Guest &&
      !this.client.connector.permissions.syncTransport
    ) {
      return 'Host has locked transport control';
    }
    if (!this.client.isPlaying) return 'Not running';
  }
}
