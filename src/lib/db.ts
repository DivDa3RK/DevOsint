import { db } from "./firebase";
import { collection, addDoc, getDocs, setDoc, doc, query, orderBy, getDocFromServer } from "firebase/firestore";

// Local storage fallback keys
const SCANS_KEY = "devfox_scans_v1";
const INCIDENTS_KEY = "devfox_incidents_v1";
const CHATS_KEY = "devfox_chats_v1";

export interface ScanRecord {
  id: string;
  timestamp: string;
  type: "identity" | "auth" | "api" | "cloud" | "data" | "full";
  status: "completed" | "failed" | "running";
  findingsCount: number;
  triggeredBy: string;
  details: string;
}

export interface IncidentRecord {
  id: string;
  timestamp: string;
  title: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "INVESTIGATING" | "RESOLVED";
  description: string;
}

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  timestamp: string;
  groundingMetadata?: any;
}

// Helper to catch firestore permission errors and format according to FirestoreErrorInfo spec (Third Pillar of firebase skill)
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: "guest_uid",
      email: "yaheya.x3@gmail.com",
    },
    operationType,
    path
  };
  console.warn("Firestore Operation Warning - falling back to secure Local cache. Error Details: ", JSON.stringify(errInfo));
}

// Default initial data for nice visualization
const DEFAULT_INCIDENTS: IncidentRecord[] = [
  {
    id: "INC-950",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    title: "Suspicious API Endpoint Enumeration Detected",
    severity: "CRITICAL",
    status: "INVESTIGATING",
    description: "Multi-regional probing of authentication endpoints matching credential stuffing template. Aggregated from cloud security posture checks."
  },
  {
    id: "INC-842",
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    title: "Unauthorized Token Signature Expiry Correlation",
    severity: "HIGH",
    status: "OPEN",
    description: "Session tracking flagged continuous usage of expired authorization token from unknown peer DNS."
  },
  {
    id: "INC-302",
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    title: "Cloud Exposure Score Degraded",
    severity: "MEDIUM",
    status: "RESOLVED",
    description: "Storage policy review identified a publicly readable test bucket. Policy corrected to private access."
  }
];

const DEFAULT_SCANS: ScanRecord[] = [
  {
    id: "SCN-101",
    timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    type: "full",
    status: "completed",
    findingsCount: 3,
    triggeredBy: "system",
    details: "Full SOC vulnerability audit finished successfully."
  },
  {
    id: "SCN-098",
    timestamp: new Date(Date.now() - 60 * 60000).toISOString(),
    type: "api",
    status: "completed",
    findingsCount: 1,
    triggeredBy: "system",
    details: "Ingress path review matched 5 vulnerable templates."
  }
];

export async function getScans(): Promise<ScanRecord[]> {
  try {
    const q = query(collection(db, "scans"));
    const querySnapshot = await getDocs(q);
    const scans: ScanRecord[] = [];
    querySnapshot.forEach((doc) => {
      scans.push(doc.data() as ScanRecord);
    });
    if (scans.length > 0) {
      localStorage.setItem(SCANS_KEY, JSON.stringify(scans));
      return scans;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, "scans");
  }

  // Use localStorage cache
  const stored = localStorage.getItem(SCANS_KEY);
  if (!stored) {
    localStorage.setItem(SCANS_KEY, JSON.stringify(DEFAULT_SCANS));
    return DEFAULT_SCANS;
  }
  return JSON.parse(stored);
}

export async function addScan(scan: ScanRecord): Promise<void> {
  const currentScans = await getScans();
  const updated = [scan, ...currentScans];
  localStorage.setItem(SCANS_KEY, JSON.stringify(updated));

  try {
    await setDoc(doc(db, "scans", scan.id), scan);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `scans/${scan.id}`);
  }
}

export async function getIncidents(): Promise<IncidentRecord[]> {
  try {
    const q = query(collection(db, "incidents"));
    const querySnapshot = await getDocs(q);
    const incidents: IncidentRecord[] = [];
    querySnapshot.forEach((doc) => {
      incidents.push(doc.data() as IncidentRecord);
    });
    if (incidents.length > 0) {
      localStorage.setItem(INCIDENTS_KEY, JSON.stringify(incidents));
      return incidents;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, "incidents");
  }

  const stored = localStorage.getItem(INCIDENTS_KEY);
  if (!stored) {
    localStorage.setItem(INCIDENTS_KEY, JSON.stringify(DEFAULT_INCIDENTS));
    return DEFAULT_INCIDENTS;
  }
  return JSON.parse(stored);
}

export async function addIncident(incident: IncidentRecord): Promise<void> {
  const currentIncidents = await getIncidents();
  const updated = [incident, ...currentIncidents];
  localStorage.setItem(INCIDENTS_KEY, JSON.stringify(updated));

  try {
    await setDoc(doc(db, "incidents", incident.id), incident);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `incidents/${incident.id}`);
  }
}

export async function updateIncidentStatus(id: string, status: "OPEN" | "INVESTIGATING" | "RESOLVED"): Promise<void> {
  const currentIncidents = await getIncidents();
  const updated = currentIncidents.map(inc => inc.id === id ? { ...inc, status } : inc);
  localStorage.setItem(INCIDENTS_KEY, JSON.stringify(updated));

  try {
    // Write-through to db
    await setDoc(doc(db, "incidents", id), { status }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `incidents/${id}`);
  }
}

export async function getChatMessages(): Promise<ChatMessage[]> {
  const stored = localStorage.getItem(CHATS_KEY);
  if (!stored) {
    const initial: ChatMessage[] = [
      {
        role: "model",
        text: "System initialized. Greetings! I am Dev-Fox AI Security Analyst. I am connected directly to live security databases and search logs. Ask me anything about real-time cyber threats, security designs, or audit configurations.",
        timestamp: new Date().toISOString()
      }
    ];
    localStorage.setItem(CHATS_KEY, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(stored);
}

export async function saveChatMessages(messages: ChatMessage[]): Promise<void> {
  localStorage.setItem(CHATS_KEY, JSON.stringify(messages));

  try {
    // Attempt saving to remote chat sessions as well
    const sessionRecord = {
      id: "latest_session",
      userId: "guest_uid",
      updatedAt: new Date().toISOString(),
      messages: JSON.stringify(messages)
    };
    await setDoc(doc(db, "chat_sessions", "latest_session"), sessionRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "chat_sessions/latest_session");
  }
}

export function clearChatHistory(): void {
  localStorage.removeItem(CHATS_KEY);
}
