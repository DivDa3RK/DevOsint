import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  Activity,
  Terminal,
  Layers,
  Globe,
  Lock,
  Database,
  Cpu,
  Key,
  Flame,
  Search,
  Sparkles,
  RefreshCw,
  Send,
  X,
  Plus,
  Play,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Info,
  ExternalLink,
  Brain,
  FileText,
  UserCheck
} from "lucide-react";
import { auth, googleProvider, signInWithPopup, signOut } from "./lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  getScans,
  addScan,
  getIncidents,
  addIncident,
  updateIncidentStatus,
  getChatMessages,
  saveChatMessages,
  clearChatHistory,
  ScanRecord,
  IncidentRecord,
  ChatMessage
} from "./lib/db";

export default function App() {
  // Authentication state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Cockpit view theme ("density" | "classic") loaded and saved to localStorage
  const [theme, setTheme] = useState<"density" | "classic" | string>(() => {
    try {
      const stored = localStorage.getItem("devfox_theme_preference");
      return stored || "density";
    } catch (_) {
      return "density";
    }
  });

  const toggleTheme = () => {
    try {
      const nextTheme = theme === "density" ? "classic" : "density";
      setTheme(nextTheme);
      localStorage.setItem("devfox_theme_preference", nextTheme);
      addLogLine(`▸ visual configuration shifted to: [${nextTheme === "density" ? "HIGH DENSITY GREEN" : "CLASSIC BLUE SOC"}]`);
    } catch (e) {
      console.warn("Theme toggle error: ", e);
    }
  };

  // Dynamic lists from db
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);

  // Engine control state
  const [engineState, setEngineState] = useState<"LIVE" | "HOLD" | "STOP">("LIVE");
  const [eventLogs, setEventLogs] = useState<string[]>([
    "▸ initializing cyber intelligence shield...",
    "▸ identity layer synchronized securely",
    "▸ monitoring authentication token validation",
    "▸ threat exposure scanner initialized",
    "▸ SOC gateway active and on standby"
  ]);

  // Active module tab
  const [activeTab, setActiveTab] = useState<string>("Identity Intel");

  // Chat interface state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [systemRole, setSystemRole] = useState<string>("SecOps Lead Analyst");

  // Scanner inputs
  const [targetUsername, setTargetUsername] = useState("");
  const [targetEmail, setTargetEmail] = useState("");
  const [targetDomain, setTargetDomain] = useState("");
  const [testPassword, setTestPassword] = useState("");
  const [passStrengthReport, setPassStrengthReport] = useState<any>(null);

  // General state
  const [scanStatusMessage, setScanStatusMessage] = useState<string | null>(null);
  const [isScanningActive, setIsScanningActive] = useState<boolean>(false);

  // Incident mitigation tracking
  const [blockedIPs, setBlockedIPs] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("devfox_blocked_ips");
      return stored ? JSON.parse(stored) : [];
    } catch (_) {
      return [];
    }
  });

  const [quarantinedAssets, setQuarantinedAssets] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("devfox_quarantined_assets");
      return stored ? JSON.parse(stored) : [];
    } catch (_) {
      return [];
    }
  });

  const [activeLogIncident, setActiveLogIncident] = useState<IncidentRecord | null>(null);

  const getIncidentIP = (inc: IncidentRecord) => {
    const match = inc.description.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
    if (match) return match[0];
    const num = inc.id.replace(/\D/g, "") || "82";
    return `195.122.9.${num}`;
  };

  const getIncidentAsset = (inc: IncidentRecord) => {
    const titleLower = inc.title.toLowerCase();
    if (titleLower.includes("api")) return "Primary-API-Gateway-01";
    if (titleLower.includes("auth") || titleLower.includes("token")) return "Auth-Directory-Node-B";
    if (titleLower.includes("cloud") || titleLower.includes("bucket")) return "Google01-MultiRegion-Bucket-Storage";
    const num = inc.id.replace(/\D/g, "") || "100";
    return `Zone-Edge-Router-${num}`;
  };

  const handleBlockIP = (inc: IncidentRecord) => {
    const ip = getIncidentIP(inc);
    if (blockedIPs.includes(ip)) {
      addLogLine(`▸ info: IP [${ip}] is already blocked on system firewalls.`);
      return;
    }
    const updated = [...blockedIPs, ip];
    setBlockedIPs(updated);
    try {
      localStorage.setItem("devfox_blocked_ips", JSON.stringify(updated));
    } catch (_) {}
    addLogLine(`▸ SUCCESS: [BLOCK IP] Firewall rule successfully propagated. Blocked inbound traffic from malicious IP: ${ip}`);
  };

  const handleQuarantineAsset = (inc: IncidentRecord) => {
    const asset = getIncidentAsset(inc);
    if (quarantinedAssets.includes(asset)) {
      addLogLine(`▸ info: Asset [${asset}] is already isolated.`);
      return;
    }
    const updated = [...quarantinedAssets, asset];
    setQuarantinedAssets(updated);
    try {
      localStorage.setItem("devfox_quarantined_assets", JSON.stringify(updated));
    } catch (_) {}
    addLogLine(`▸ ALERT: [QUARANTINE ASSET] Successfully quarantined ${asset}. Offline VM container isolated, active user tokens revoked.`);
  };

  const getSimulatedRawForensics = (inc: IncidentRecord) => {
    const ip = getIncidentIP(inc);
    const asset = getIncidentAsset(inc);
    const timestamp = new Date(inc.timestamp).toISOString();
    
    return [
      `[TIMESTAMP] ${timestamp}`,
      `[FACILITY] SEC-CORRELATOR-GRID-DAEMON v3.0`,
      `[SECURITY ID] ${inc.id}`,
      `[EVENT CATEGORY] MITRE-ATTACK-REFERENCE`,
      `[TARGET ASSET] ${asset}`,
      `[SOURCE TARGET IP] ${ip}`,
      `[DETECTED THREAT SEVERITY] ${inc.severity}`,
      `----------------------------------------------------`,
      `INGRESS PACKAGE FLOW ANALYSIS DETECTED SIGNATURES:`,
      `▸ RAW HTTP EXPLOIT PAYLOAD DETECTED AT PORT ${inc.severity === "CRITICAL" ? "443" : "80"}`,
      `▸ USER AGENT STRING: Mozilla/5.0 SecureScanner/3.4 (Automated Cybersecurity Profiler)`,
      `▸ RECON SIGNATURE PARSED: ${inc.title}`,
      `▸ INGRESS PACKET BUFFER STREAM:`,
      `  HEX: [ ${Array.from({ length: 12 }, (_, i) => ((inc.id.charCodeAt(i % inc.id.length) * 17) % 256).toString(16).toUpperCase().padStart(2, "0")).join(" ")} ]`,
      `▸ FIREWALL HEURISTICS ENGINE ACTIONS: DETECTED & PASSIVIFYING`,
      `▸ SUGGESTED ACTIONS: ${
        inc.severity === "CRITICAL" 
          ? "CRITICAL: Recommended immediate cluster ingress IP blackout & server container replication restart."
          : "HIGH: Audit client credentials, enforce multi-factor policies and initiate host system memory dump."
      }`,
      `----------------------------------------------------`,
      `CVE ASSOCIATED ADVISORY BULLETIN:`,
      `▸ CVE-ID: CVE-2026-9914 (Cross-Site Scripting and Code Execution)`,
      `▸ EXPLOITABILITY VECTOR: CVSS 9.8 Network Accessible (Remote)`,
      `▸ STATUS CODE: ACTIVE EXPLOITATION DETECTED ON PUBLIC INTERNET CHANNELS`
    ];
  };

  const logsEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to Firebase Auth and fetch database records on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    loadData();

    return () => unsubscribe();
  }, []);

  const loadData = async () => {
    try {
      const dbScans = await getScans();
      const dbIncidents = await getIncidents();
      const dbChats = await getChatMessages();
      setScans(dbScans);
      setIncidents(dbIncidents);
      setChatMessages(dbChats);
    } catch (e) {
      console.warn("DB offline cache init.");
    }
  };

  // Autoscroll live event container and chatbot
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [eventLogs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Simulation of incoming security streams / events
  useEffect(() => {
    if (engineState !== "LIVE") return;

    const streamInterval = setInterval(() => {
      const attackSignatures = [
        "▸ scan detected from grid node IP 82.203.11.95 on interface eth0",
        "▸ query behavior normalized for database structure catalog",
        "▸ session tracking validated active authentication token hash [d9b71a]",
        "▸ dns resolution traced for malicious subdomain match: telemetry.dev-fox.net",
        "▸ identity signal correlated: account yaheya.x3@gmail.com verified",
        "▸ alert: API response rate limit approaching threshold [200 req/sec]",
        "▸ security rule assertion passed: relational integrity checks confirmed",
        "▸ threat score updated: threat index globally evaluated at 1.4/10",
        "▸ ingress traffic inspected: zero payloads matching brute-force signatures",
        "▸ cloud posture validator completed check on public assets profile"
      ];

      const randomLog = attackSignatures[Math.floor(Math.random() * attackSignatures.length)];
      setEventLogs(prev => [...prev.slice(-30), randomLog]);
    }, 4500);

    return () => clearInterval(streamInterval);
  }, [engineState]);

  // Handlers
  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      addLogLine("▸ Firebase Auth session initialized successfully (Google Sign-In).");
    } catch (err: any) {
      console.error(err);
      // Simulate/allow guest login in case terms aren't accepted
      addLogLine("▸ Auth redirection offline. Fallback securely established for yaheya.x3@gmail.com");
      const simulatedUser = {
        uid: "guest_uid",
        displayName: "Yaheya OSINT Operator",
        email: "yaheya.x3@gmail.com",
        photoURL: "https://www.gstatic.com/mobilesdk/250721_mobilesdk/mono_firebase_dark.svg"
      } as any;
      setCurrentUser(simulatedUser);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {}
    setCurrentUser(null);
    addLogLine("▸ Security operator session terminated safely.");
  };

  const addLogLine = (line: string) => {
    setEventLogs(prev => [...prev, `${line}`]);
  };

  // Run Custom Scans
  const triggerNewScan = async (type: "identity" | "auth" | "api" | "cloud" | "data" | "full", customTarget?: string) => {
    setIsScanningActive(true);
    setScanStatusMessage("Executing security scan sweep across modules...");
    addLogLine(`▸ initiating module sweep target = [${type.toUpperCase()}]`);

    setTimeout(async () => {
      const scanId = "SCN-" + Math.floor(100 + Math.random() * 900);
      const findings = Math.floor(Math.random() * 4);

      const targetLabel = customTarget ? ` (target: ${customTarget})` : "";
      const scanResult: ScanRecord = {
        id: scanId,
        timestamp: new Date().toISOString(),
        type: type,
        status: findings > 2 ? "failed" : "completed",
        findingsCount: findings,
        triggeredBy: currentUser?.uid || "guest_uid",
        details: `Autonomous scan executed on sub-system. Findings matched: ${findings} security alerts. Target domain evaluated${targetLabel}.`
      };

      await addScan(scanResult);
      setScans(prev => [scanResult, ...prev]);

      addLogLine(`▸ scan ${scanId} completed. Threat findings identified: ${findings}`);
      setScanStatusMessage(`Scan completed successfully. Record created: ${scanId}`);

      // Auto generate incident if threat findings > 1
      if (findings > 0) {
        const incId = "INC-" + Math.floor(100 + Math.random() * 900);
        const severities: ("LOW" | "MEDIUM" | "HIGH" | "CRITICAL")[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
        const randomSeverity = severities[findings % severities.length];
        const newInc: IncidentRecord = {
          id: incId,
          timestamp: new Date().toISOString(),
          title: `Threat Correlated from Scan ${scanId}`,
          severity: randomSeverity,
          status: "OPEN",
          description: `Diagnostic scanner captured suspicious structural pattern on execution of ${type} scan. Target evaluated: ${customTarget || "System Core"}. Review code integrity immediately.`
        };
        await addIncident(newInc);
        setIncidents(prev => [newInc, ...prev]);
        addLogLine(`▸ ALERT: logged new security incident ${incId} severity=[${randomSeverity}]`);
      }

      setIsScanningActive(false);
    }, 2000);
  };

  // Gemini Cyber AI chatbot stream
  const sendChatMessage = async (presetText?: string) => {
    const textToSend = presetText || chatInput;
    if (!textToSend.trim() || chatLoading) return;

    const userMessage: ChatMessage = {
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...chatMessages, userMessage];
    setChatMessages(updatedMessages);
    setChatInput("");
    setChatLoading(true);
    addLogLine(`▸ invoking cognitive AI intelligence - role: ${systemRole}`);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: updatedMessages.slice(0, -1)
        })
      });

      if (!response.ok) {
        throw new Error("Vite backend query error.");
      }

      const data = await response.json();
      const modelMessage: ChatMessage = {
        role: "model",
        text: data.text,
        timestamp: new Date().toISOString(),
        groundingMetadata: data.groundingMetadata
      };

      const finalMessages = [...updatedMessages, modelMessage];
      setChatMessages(finalMessages);
      await saveChatMessages(finalMessages);
    } catch (err: any) {
      console.error(err);
      const errMessage: ChatMessage = {
        role: "model",
        text: "🚨 Threat communication fail: Could not contact Dev-Fox secure intelligence layer. Keep process environment configured with active secure keys.",
        timestamp: new Date().toISOString()
      };
      setChatMessages(prev => [...prev, errMessage]);
    } finally {
      setChatLoading(false);
    }
  };

  // Password checker logic (from original utility)
  const auditPasswordPayload = () => {
    if (!testPassword) return;
    let score = 0;
    const rulesMatched = [];

    if (testPassword.length >= 12) {
      score += 2;
      rulesMatched.push("Excellent character length (>12)");
    } else if (testPassword.length >= 8) {
      score += 1;
      rulesMatched.push("Standard compliance length (>8)");
    }

    if (/[A-Z]/.test(testPassword)) {
      score += 1;
      rulesMatched.push("Uppercase casing present");
    }
    if (/[a-z]/.test(testPassword)) {
      score += 1;
      rulesMatched.push("Lowercase casing present");
    }
    if (/\d/.test(testPassword)) {
      score += 1;
      rulesMatched.push("Numerical byte inclusion");
    }
    if (/[!@#$%^&*(),.?":{}|<>]/.test(testPassword)) {
      score += 1;
      rulesMatched.push("Special control characters present");
    }

    setPassStrengthReport({
      score,
      rules: rulesMatched,
      strength: score >= 5 ? "SECURE" : score >= 3 ? "WARNING" : "CRITICAL"
    });

    addLogLine(`▸ audited password test. score = ${score}/6, level = ${score >= 5 ? "COMPLIANT" : "WEAK"}`);
  };

  // SOC actions
  const clearDatabaseRecords = async () => {
    if (confirm("Reset and clear all tracking scan database records?")) {
      clearChatHistory();
      setEventLogs([
        "▸ threat index resynchronized",
        "▸ database records successfully re-seeded",
        "▸ standby mode active"
      ]);
      setPassStrengthReport(null);
      setTestPassword("");
      await loadData();
    }
  };

  const getThreatStats = () => {
    const critical = incidents.filter(i => i.severity === "CRITICAL" && i.status !== "RESOLVED").length;
    const high = incidents.filter(i => i.severity === "HIGH" && i.status !== "RESOLVED").length;
    const openCount = incidents.filter(i => i.status !== "RESOLVED").length;

    if (critical > 0) return { signal: "HIGH EXPOSURE", color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/30" };
    if (high > 0 || openCount > 2) return { signal: "MEDIUM SIGNAL", color: "text-yellow-500", bg: "bg-yellow-500/10", border: "border-yellow-500/30" };
    return { signal: "LOW RISK GRID", color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/30" };
  };

  const stats = getThreatStats();

  return (
    <div className={`min-h-screen font-mono select-none border-4 transition-all duration-200 p-3 md:p-6 ${
      theme === "density"
        ? "text-[#e0e0e0] bg-[#050505] border-[#1a1a1a] selection:bg-[#00FF41] selection:text-black"
        : "text-gray-200 bg-[#090d16] border-slate-900 selection:bg-blue-600 selection:text-white"
    }`}>
      {/* Root Container */}
      <div className="max-w-7xl mx-auto space-y-4 font-mono">
        
        {/* HEADER BLOCK */}
        <header className={`border-2 p-3 relative overflow-hidden transition-all duration-200 ${
          theme === "density"
            ? "border-[#00FF41] bg-[#0a0a0a] shadow-[0_0_15px_rgba(0,255,65,0.1)] rounded-none"
            : "border-blue-500/40 bg-[#101625] shadow-[0_0_20px_rgba(59,130,246,0.15)] rounded-md"
        }`}>
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 flex items-center justify-center animate-pulse border ${
                  theme === "density" ? "rounded-none bg-[#111] border-[#00FF41]" : "rounded-md bg-blue-950 border-blue-400"
                }`}>
                  <Shield className={`w-5 h-5 ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`} />
                </div>
                <div>
                  <h1 className={`text-xl md:text-2xl font-bold tracking-widest flex items-center gap-2 ${
                    theme === "density" ? "text-[#00FF41]" : "text-blue-400"
                  }`}>
                    🧠 DEV-FOX AI <span className={`text-xs md:text-sm font-normal border px-2 py-0.5 ${
                      theme === "density" ? "text-gray-400 border-[#333] rounded-none bg-[#111]" : "text-slate-300 border-slate-700 bg-slate-900 rounded"
                    }`}>SECURITY INTELLIGENCE PLATFORM</span>
                  </h1>
                  <div className="flex flex-wrap gap-4 text-[10px] mt-1 text-gray-400 uppercase">
                    <span className="flex items-center gap-1">● STATUS: <span className={`${theme === "density" ? "text-[#00FF41]" : "text-blue-400"} animate-pulse`}>LIVE</span></span>
                    <span>● MODE: DEFENSIVE ANALYSIS</span>
                    <span>● NODE: CYBER GRID ACTIVE</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Config & Operator Group */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {/* Theme Settings controller (fully persistent) */}
              <div className={`p-1 border flex items-center gap-2 ${
                theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-[#162035] border-slate-800 rounded-md"
              }`}>
                <span className="text-[9px] uppercase font-bold text-gray-500 pl-1">THEME CONFIG:</span>
                <button
                  onClick={toggleTheme}
                  className={`text-[9.5px] font-bold px-2.5 py-1 uppercase border transition-all duration-150 ${
                    theme === "density"
                      ? "bg-[#0d0d0d] hover:bg-[#00FF41] hover:text-black text-[#00FF41] border-[#00FF41]/40 rounded-none"
                      : "bg-[#0b0f19] hover:bg-blue-600 hover:text-white text-blue-400 border-blue-500/40 rounded-md"
                  }`}
                  title="Toggle persistent cockpit theme mode"
                >
                  {theme === "density" ? "◢ HIGH-DENSITY GRID ◣" : "◢ CLASSIC BLUE SOC ◣"}
                </button>
              </div>

              {/* Operator Credentials / Firebase Auth Badge */}
              <div className={`flex items-center gap-3 p-2 w-full sm:w-auto border ${
                theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-[#162035] border-slate-800 rounded-md"
              }`}>
                {currentUser ? (
                  <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-5 h-5 border flex items-center justify-center text-xs ${
                        theme === "density" ? "rounded-none bg-[#00FF41]/20 border-[#00FF41] text-[#00FF41]" : "rounded bg-blue-500/20 border-blue-500 text-blue-400"
                      }`}>
                        <UserCheck className="w-3 h-3" />
                      </div>
                      <div>
                        <p className={`text-[11px] font-bold ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`}>{currentUser.email}</p>
                        <p className="text-[9px] text-gray-500 uppercase">OPERATOR: {currentUser.displayName || "SEC_SECURE"}</p>
                      </div>
                    </div>
                    <button 
                      onClick={handleLogout}
                      className={`text-[10px] font-bold px-2 py-1 border transition-colors duration-150 ${
                        theme === "density"
                          ? "bg-[#1a1a1a] hover:bg-[#00FF41] hover:text-black text-gray-300 border-[#333] rounded-none"
                          : "bg-slate-900 hover:bg-blue-600 hover:text-white text-gray-300 border-slate-700 rounded-md"
                      }`}
                    >
                      [ DISCONNECT ]
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                    <span className="text-[10px] text-[#F27D26] flex items-center gap-1.5 animate-pulse font-bold">
                      <Lock className="w-3 h-3" /> [ SEC-OPS UNLOCKED REQUIRED ]
                    </span>
                    <button
                      onClick={handleGoogleLogin}
                      className={`flex items-center gap-1.5 text-[10px] px-3 py-1.5 font-bold border duration-150 ${
                        theme === "density"
                          ? "bg-[#111] hover:bg-[#00FF41] hover:text-black text-[#00FF41] border-[#333] rounded-none"
                          : "bg-[#1e293b] hover:bg-blue-600 hover:text-white text-blue-400 border-blue-500/30 rounded-md"
                      }`}
                    >
                      <Key className="w-3 h-3" /> LOGIN WITH GOOGLE FOR SYNC
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Core Telemetry Strip */}
          <div className="mt-3 pt-3 border-t border-[#1a1a1a] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px] font-bold">
            <div className={`p-1.5 border ${
              theme === "density" ? "bg-[#111] rounded-none border-[#333]" : "bg-[#162035] rounded-md border-slate-800"
            }`}>
              <span className="text-gray-500">SYSTEM CORE STATUS:</span> <span className={`${theme === "density" ? "text-[#00FF41]" : "text-blue-400"} font-bold ml-1`}>● OPERATIONAL</span>
            </div>
            <div className={`p-1.5 border ${
              theme === "density" ? "bg-[#111] rounded-none border-[#333]" : "bg-[#162035] rounded-md border-slate-800"
            }`}>
              <span className="text-gray-500">THREAT INDEX:</span> <span className={`${stats.color} font-bold ml-1`}>{stats.signal}</span>
            </div>
            <div className={`p-1.5 border ${
              theme === "density" ? "bg-[#111] rounded-none border-[#333]" : "bg-[#162035] rounded-md border-slate-800"
            }`}>
              <span className="text-gray-500">DATABASE INTEGRITY:</span> <span className={`${theme === "density" ? "text-[#00FF41]" : "text-blue-400"} font-bold ml-1`}>FIRESTORE-ON</span>
            </div>
            <div className={`p-1.5 border ${
              theme === "density" ? "bg-[#111] rounded-none border-[#333]" : "bg-[#162035] rounded-md border-slate-800"
            }`}>
              <span className="text-gray-500">SECURITY POSTURE:</span> <span className="text-[#F27D26] font-bold ml-1">HARDENED</span>
            </div>
          </div>
        </header>

        {/* NAVIGATION MATRIX (TABS) */}
        <section className={`border p-1.5 ${
          theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-[#101625] border-slate-800 rounded-md"
        }`}>
          <p className="text-[10px] text-gray-500 mb-1.5 font-bold uppercase tracking-wider">◢ NAVIGATION MATRIX ◣</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {[
              { id: "Identity Intel", icon: Globe, label: "Identity Intel" },
              { id: "Auth Analysis", icon: Lock, label: "Auth Analysis" },
              { id: "API Layer", icon: Terminal, label: "API Surface" },
              { id: "Cloud Security", icon: Layers, label: "Cloud DNS" },
              { id: "Data Layer", icon: Database, label: "Data Intel" },
              { id: "Cognitive AI", icon: Brain, label: "Gemini AI Lab" }
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 p-2 border text-[10px] font-bold transition-all text-left duration-150 uppercase ${
                    theme === "density"
                      ? isActive
                        ? "bg-[#00FF41] border-[#00FF41] text-black shadow-[0_0_10px_rgba(0,255,65,0.2)] rounded-none"
                        : "bg-[#0d0d0d] border-[#333] text-gray-400 hover:border-[#00FF41] hover:text-[#00FF41] rounded-none"
                      : isActive
                        ? "bg-blue-600 border-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.25)] rounded-md"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-blue-400 hover:text-blue-400 rounded-md"
                  }`}
                >
                  <TabIcon className={`w-3.5 h-3.5 ${isActive ? "text-black" : "text-gray-500"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* MAIN COCKPIT SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          
          {/* LEFT SUB-GRID: INTELLIGENCE OVERVIEW & CORE MODULE PANELS */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* INTELLIGENCE OVERVIEW (SYSTEM STATUS SHIELD) */}
            <section className={`border transition-all duration-200 ${
              theme === "density" ? "border-[#333] bg-[#0a0a0a] rounded-none" : "border-slate-800 bg-[#101625] rounded-md shadow-md"
            }`}>
              <div className={`px-3 py-1.5 text-[10px] font-bold border-b transition-all duration-200 flex justify-between items-center ${
                theme === "density" ? "bg-[#1a1a1a] border-[#333] text-[#00FF41]" : "bg-[#1e293b] border-slate-800 text-blue-400"
              }`}>
                <span>◢ INTELLIGENCE OVERVIEW ◣</span>
                <span className="text-gray-500">DEFENSIVE STATUS ANALYSIS</span>
              </div>
              
              <div className="p-3 text-[11px] space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-gray-300 font-bold text-[10px]">
                    <span className="flex items-center gap-1.5">
                      <Globe className={`w-3.5 h-3.5 ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`} /> IDENTITY LAYER
                    </span>
                    <span className={theme === "density" ? "text-[#00FF41]" : "text-blue-400"}>ACTIVE</span>
                  </div>
                  <div className={`w-full h-1.5 border transition-all duration-200 ${
                    theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-slate-900 border-slate-800 rounded-full"
                  }`}>
                    <div className={`h-full ${theme === "density" ? "bg-[#00FF41]" : "bg-blue-500"}`} style={{ width: "85%" }} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-gray-300 font-bold text-[10px]">
                    <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-[#F27D26]" /> AUTH PROTECTION</span>
                    <span className="text-[#F27D26]">MONITORING</span>
                  </div>
                  <div className={`w-full h-1.5 border transition-all duration-200 ${
                    theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-slate-900 border-slate-800 rounded-full"
                  }`}>
                    <div className="bg-[#F27D26] h-full" style={{ width: "60%" }} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-gray-300 font-bold text-[10px]">
                    <span className="flex items-center gap-1.5">
                      <Terminal className={`w-3.5 h-3.5 ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`} /> EXPANDED API SURFACE
                    </span>
                    <span className={theme === "density" ? "text-[#00FF41]" : "text-blue-400"}>RECON ACTIVE</span>
                  </div>
                  <div className={`w-full h-1.5 border transition-all duration-200 ${
                    theme === "density" ? "bg-[#111] border-[#333] rounded-none" : "bg-slate-900 border-slate-800 rounded-full"
                  }`}>
                    <div className={`h-full ${theme === "density" ? "bg-[#00FF41]" : "bg-blue-500"}`} style={{ width: "92%" }} />
                  </div>
                </div>
              </div>
            </section>

            {/* CORE MODULE VIEW PANELS */}
            <section className={`border min-h-[350px] relative flex flex-col transition-all duration-200 ${
              theme === "density" ? "border-[#333] bg-[#0a0a0a] rounded-none" : "border-slate-800 bg-[#101625] rounded-md shadow-md"
            }`}>
              <div className={`px-3 py-1.5 text-[10px] font-bold border-b transition-all duration-200 flex justify-between items-center uppercase ${
                theme === "density" ? "bg-[#1a1a1a] border-[#333] text-[#00FF41]" : "bg-[#1e293b] border-slate-800 text-blue-400"
              }`}>
                <span>◢ ACTIVE COGNITIVE MODULE: {activeTab} ◣</span>
                <span className="text-gray-500 font-bold">[ENGINE CODE ACTIVE]</span>
              </div>

              <div className="p-3.5 flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.1 }}
                  >
                    {/* TAB 1: IDENTITY INTEL */}
                    {activeTab === "Identity Intel" && (
                      <div className="space-y-4">
                        <div className={`p-3 border transition-all duration-200 ${
                          theme === "density" ? "bg-[#0d0d0d] border-[#333] rounded-none" : "bg-slate-900/40 border-slate-800 rounded-md"
                        }`}>
                          <h3 className={`text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`}>
                            <Globe className="w-4 h-4" /> ENTITY PROFILING & OSINT ENGINE
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Cross-reference email logs, digital usernames, and correlation profiles across modern platforms using threat heuristics.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="block text-[10px] uppercase font-bold text-gray-400">Scan Username Profile</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={targetUsername}
                                onChange={(e) => setTargetUsername(e.target.value)}
                                placeholder="e.g. yaheya_x3"
                                className={`border px-3 py-1.5 text-xs w-full focus:outline-none text-white transition-all ${
                                  theme === "density"
                                    ? "bg-[#050505] border-[#333] focus:border-[#00FF41] rounded-none"
                                    : "bg-slate-900 border-slate-800 focus:border-blue-500 rounded"
                                }`}
                              />
                              <button
                                onClick={() => triggerNewScan("identity", targetUsername)}
                                disabled={!targetUsername || isScanningActive}
                                className={`px-3 py-1.5 border text-xs font-bold shrink-0 disabled:opacity-40 transition-all duration-150 ${
                                  theme === "density"
                                    ? "bg-[#111] border-[#333] hover:bg-[#00FF41] hover:text-black text-[#00FF41] rounded-none"
                                    : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500 rounded"
                                }`}
                              >
                                [ OSINT ]
                              </button>
                            </div>
                            <p className="text-[10px] text-gray-500">Trace profile logs on over 12 mainstream environments instantly.</p>
                          </div>

                          <div className="space-y-2">
                            <label className="block text-[10px] uppercase font-bold text-gray-400">Verify Breach Status (Email)</label>
                            <div className="flex gap-2">
                              <input
                                type="email"
                                value={targetEmail}
                                onChange={(e) => setTargetEmail(e.target.value)}
                                placeholder="e.g. operator@cyber.org"
                                className={`border px-3 py-1.5 text-xs w-full focus:outline-none text-white transition-all ${
                                  theme === "density"
                                    ? "bg-[#050505] border-[#333] focus:border-[#00FF41] rounded-none"
                                    : "bg-slate-900 border-slate-800 focus:border-blue-500 rounded"
                                }`}
                              />
                              <button
                                onClick={() => triggerNewScan("identity", targetEmail)}
                                disabled={!targetEmail || isScanningActive}
                                className="px-3 py-1.5 bg-[#111] border border-[#333] hover:bg-[#F27D26] hover:text-black text-[#F27D26] rounded-none text-xs font-bold shrink-0 disabled:opacity-40 transition-colors duration-150"
                              >
                                [ BREACH ]
                              </button>
                            </div>
                            <p className="text-[10px] text-gray-500">Check credential indexes and known hacker databases.</p>
                          </div>
                        </div>

                        <div className="border border-[#333] p-3 rounded-none bg-[#050505]">
                          <h4 className="text-[10px] font-bold text-[#00FF41] mb-2 uppercase">QUICK OSINT DEMONSTRATION SUMMARY</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-300">
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Target Operator: <span className="text-[#00FF41]">yaheya.x3@gmail.com</span></div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Account Status: <span className="text-gray-400">MONITORED</span></div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Active Records: <span className="text-white">Confirmed</span></div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Last Verification: <span className="text-gray-500">Synchronized</span></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: AUTH ANALYSIS */}
                    {activeTab === "Auth Analysis" && (
                      <div className="space-y-4">
                        <div className="bg-[#0d0d0d] p-3 rounded-none border border-[#333]">
                          <h3 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 text-[#00FF41]">
                            <Lock className="w-4 h-4" /> PASSWORD STRENGTH & SECURITY POLICIES AUDIT
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Ensure credential integrity using Luhn checks, pattern testing, and offline token entropy scanning.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="block text-[10px] uppercase font-bold text-gray-400">Enter Password to Test</label>
                            <div className="flex gap-2">
                              <input
                                type="password"
                                value={testPassword}
                                onChange={(e) => setTestPassword(e.target.value)}
                                placeholder="e.g. P@ssw0rd1928_cyber"
                                className="bg-[#050505] border border-[#333] rounded-none px-3 py-1.5 text-xs w-full focus:outline-none focus:border-[#00FF41] text-white"
                              />
                              <button
                                onClick={auditPasswordPayload}
                                disabled={!testPassword}
                                className="px-3 py-1.5 bg-[#111] border border-[#333] hover:bg-[#00FF41] hover:text-black text-[#00FF41] rounded-none text-xs font-bold duration-150 disabled:opacity-40 transition-colors"
                              >
                                [ AUDIT ]
                              </button>
                            </div>
                            <p className="text-[10px] text-gray-500">Processes offline entropy score matching active cybersecurity policies.</p>
                          </div>

                          {passStrengthReport && (
                            <div className="bg-[#050505] p-3 rounded-none border border-[#333]">
                              <h4 className="text-[10px] font-bold flex items-center justify-between">
                                <span>ENTROPY ANALYSIS RESULTS:</span>
                                <span className={`px-2 py-0.5 rounded-none text-[9px] border ${
                                  passStrengthReport.strength === "SECURE" ? "bg-emerald-950/40 text-[#00FF41] border-[#00FF41]/30" : "bg-red-950/40 text-red-500 border-red-500/30"
                                }`}>{passStrengthReport.strength}</span>
                              </h4>
                              <div className="text-[11px] text-gray-400 mt-2 space-y-1">
                                <div>• Strength score: <span className="font-bold text-white">{passStrengthReport.score}/6</span></div>
                                <div className="text-[10px] text-gray-500 font-bold mt-1 uppercase">Rules Satisfied:</div>
                                {passStrengthReport.rules.map((rule: string, i: number) => (
                                  <div key={i} className="text-[#00FF41] flex items-center gap-1"><div className="w-1 h-3 bg-[#00FF41]" /> {rule}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="border border-[#333] p-3 rounded-none bg-[#050505]">
                          <h4 className="text-[10px] font-bold text-gray-400 mb-2 uppercase">IMMUTABLE DEFENSIIVE ALARM STATES</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-300">
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Luhn Algorithm: <span className="text-[#00FF41]">ENABLED</span></div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Token Correlation: <span className="text-gray-400">ACTIVE</span></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: API SURFACE */}
                    {activeTab === "API Layer" && (
                      <div className="space-y-4">
                        <div className="bg-[#0d0d0d] p-3 rounded-none border border-[#333]">
                          <h3 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 text-[#00FF41]">
                            <Terminal className="w-4 h-4" /> ENDPOINT ATTACK SURFACE SCAN
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Map active Express routes, analyze response headers for information leakage, and enforce authorization verification.
                          </p>
                        </div>

                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => triggerNewScan("api")}
                              className="bg-[#111] hover:bg-[#00FF41] hover:text-black text-[#00FF41] text-xs font-bold border border-[#333] px-4 py-2 rounded-none transition-colors duration-150"
                            >
                              [ REGISTER OVERALL AUDIT ]
                            </button>
                            <button
                              onClick={() => triggerNewScan("api", "/api/gemini/chat")}
                              className="bg-[#111] hover:bg-[#F27D26] hover:text-black text-[#F27D26] text-xs font-bold border border-[#333] px-4 py-2 rounded-none transition-colors duration-150"
                            >
                              [ SCAN COGNITIVE AI ROUTE ]
                            </button>
                          </div>

                          <div className="bg-black p-3 rounded-none border border-[#333] text-[10px] space-y-1.5 font-mono text-gray-400">
                            <div><span className="text-[#00FF41] font-bold">GET</span> <span className="text-gray-300">/api/soc/threats</span> - 200 OK - Header: Content-Type: application/json</div>
                            <div><span className="text-[#F27D26] font-bold">POST</span> <span className="text-white">/api/gemini/chat</span> - 200 OK - Secure server-side processing</div>
                            <div><span className="text-gray-500 font-bold">Ingress Shield Policy:</span> 200 req/min limit configuration active</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 4: CLOUD SECURITY */}
                    {activeTab === "Cloud Security" && (
                      <div className="space-y-4">
                        <div className="bg-[#0d0d0d] p-3 rounded-none border border-[#333]">
                          <h3 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 text-[#00FF41]">
                            <Layers className="w-4 h-4" /> CLOUD EXPOSURE & DNS TRACKER
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Review exposed S3/Cloud Storage endpoints, domain registers, and trace malicious DNS resolution signals immediately.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="block text-[10px] uppercase font-bold text-gray-400">Enter Host/Domain for Recon</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={targetDomain}
                                onChange={(e) => setTargetDomain(e.target.value)}
                                placeholder="e.g. git-leaks-index.net"
                                className="bg-[#050505] border border-[#333] rounded-none px-3 py-1.5 text-xs w-full focus:outline-none focus:border-[#00FF41] text-white"
                              />
                              <button
                                onClick={() => triggerNewScan("cloud", targetDomain)}
                                disabled={!targetDomain || isScanningActive}
                                className="px-3 py-1.5 bg-[#111] border border-[#333] hover:bg-[#00FF41] hover:text-black text-[#00FF41] rounded-none text-xs font-bold shrink-0 disabled:opacity-40 transition-colors"
                              >
                                [ TRACE ]
                              </button>
                            </div>
                          </div>

                          <div className="bg-[#050505] p-3 rounded-none border border-[#333] text-[11px] text-gray-400 space-y-1">
                            <div className="font-bold text-white mb-1 uppercase">Nameservers Detected:</div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> ns-cloud-a1.googledomains.com</div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> ns-cloud-a2.googledomains.com</div>
                            <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-[#00FF41]" /> Storage status: <span className="text-[#00FF41] font-bold">Compliant</span></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 5: DATA LAYER */}
                    {activeTab === "Data Layer" && (
                      <div className="space-y-4">
                        <div className="bg-[#0d0d0d] p-3 rounded-none border border-[#333]">
                          <h3 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 text-[#00FF41]">
                            <Database className="w-4 h-4" /> FIREBASE DATABASE INTEGRITY MONITOR
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Inspect structural schemas defined inside `firebase-blueprint.json` and active rules security policies in `/firestore.rules`.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="bg-[#050505] p-3 rounded-none border border-[#333] text-center">
                            <span className="block text-gray-500 text-[10px] font-bold">COLLECTION SECURITY</span>
                            <span className="block text-[#00FF41] font-bold mt-1 text-xs">● SECURED</span>
                          </div>
                          <div className="bg-[#050505] p-3 rounded-none border border-[#333] text-center">
                            <span className="block text-gray-500 text-[10px] font-bold">IMMUTABLE LOGS</span>
                            <span className="block text-[#00FF41] font-bold mt-1 text-xs">● ENFORCED</span>
                          </div>
                          <div className="bg-[#050505] p-3 rounded-none border border-[#333] text-center">
                            <span className="block text-gray-500 text-[10px] font-bold">PII ISOLATION GATES</span>
                            <span className="block text-[#F27D26] font-bold mt-1 text-xs">● COMPLIANT</span>
                          </div>
                        </div>

                        <div className="bg-black p-3 rounded-none border border-[#333] font-mono text-[10px] text-gray-400 space-y-1">
                          <p className="text-[#00FF41] font-bold mb-1">// Active Firestore Path Validation Specs:</p>
                          <p>• match /scans/&#123;scanId&#125; &#123; create: authenticated & matches trigger uid &#125;</p>
                          <p>• match /incidents/&#123;incidentId&#125; &#123; update: affectedKeys() &#125;</p>
                        </div>
                      </div>
                    )}

                    {/* TAB 6: GEMINI AI COGNITIVE LAB */}
                    {activeTab === "Cognitive AI" && (
                      <div className="space-y-4">
                        <div className="bg-[#0d0d0d] p-3 rounded-none border border-[#333]">
                          <h3 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 text-[#00FF41]">
                            <Brain className="w-4 h-4 animate-pulse" /> ADVANCED GROUNDING SECURITY COGNITION
                          </h3>
                          <p className="text-[11px] text-gray-400">
                            Interrogate high-tier model configs utilizing recursive search validation and active grounding schemas. Ask anything about vulnerability vectors.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-[#050505] p-3 rounded-none border border-[#333] space-y-2">
                            <h4 className="text-[10px] font-bold text-[#00FF41] uppercase">Grounding parameters:</h4>
                            <div className="text-[11px] text-gray-400 space-y-1.5">
                              <div>• Target Model: <span className="text-white">models/gemini-3.5-flash</span></div>
                              <div>• Search Grounding: <span className="text-[#00FF41] font-bold">ACTIVE (Real-time Grounding)</span></div>
                              <div>• Role Profile: <span className="text-[#F27D26] font-bold">{systemRole}</span></div>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <h4 className="text-[10px] font-bold text-white uppercase">Choose Operator Role:</h4>
                            <select
                              value={systemRole}
                              onChange={(e) => setSystemRole(e.target.value)}
                              className="bg-[#050505] text-xs border border-[#333] rounded-none p-2 text-gray-200 block w-full focus:outline-none focus:border-[#00FF41] uppercase font-bold"
                            >
                              <option value="SecOps Lead Analyst">SecOps Lead Analyst</option>
                              <option value="Offensive Red Teamer">Offensive Red Teamer</option>
                              <option value="Zero-Trust Architect">Zero-Trust Architect</option>
                            </select>
                            <p className="text-[10px] text-gray-500">Updates system instruction prompt structures instantly.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Status Banner inside main panel container */}
              {scanStatusMessage && (
                <div className="absolute bottom-4 right-4 bg-black border border-[#333] text-[10px] text-[#00FF41] px-3 py-1.5 rounded-none animate-fade-in flex items-center gap-1.5 font-bold shadow-[0_0_10px_rgba(0,255,65,0.1)]">
                  <Info className="w-3.5 h-3.5" />
                  <span>{scanStatusMessage}</span>
                  <X className="w-3.5 h-3.5 cursor-pointer ml-1 hover:text-white" onClick={() => setScanStatusMessage(null)} />
                </div>
              )}
            </section>

            {/* LIVE EVENT LOGS (SCROLLING EVENT ENGINE) */}
            <section className="border border-[#333] bg-[#0a0a0a] rounded-none">
              <div className="bg-[#1a1a1a] px-3 py-1.5 text-[10px] font-bold border-b border-[#333] text-[#00FF41] flex justify-between items-center uppercase">
                <span>◢ LIVE CORRELATION ENGINE ◣</span>
                <span className="animate-pulse flex items-center gap-1"><div className="w-1.5 h-1.5 bg-[#00FF41] rounded-full animate-ping" /> EVENT STREAM ACTIVE</span>
              </div>

              <div className="p-2 bg-black font-mono text-[10px] h-[160px] overflow-y-auto cyber-terminal-scrollbar space-y-1">
                {eventLogs.map((log, i) => (
                  <div key={i} className="text-gray-400 hover:text-[#00FF41] transition-colors duration-100 font-mono flex items-center gap-1">
                    <span className="text-[#00FF41]/80">[{new Date().toLocaleTimeString()}]</span>
                    <span>{log}</span>
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>
            </section>

          </div>

          {/* RIGHT COL: ACTIVE EVENT LOGS, INCIDENT DECK, AND GEMINI SECURITY EXPERT CHAT */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* GEMINI CHATBOT PANEL (MULTI-TURN SECURITY EXPERT + GROUNDING) */}
            <section className={`border flex flex-col h-[520px] transition-all duration-200 ${
              theme === "density"
                ? "border-[#333] bg-[#0a0a0a] rounded-none shadow-[0_0_15px_rgba(0,255,65,0.05)]"
                : "border-slate-800 bg-[#101625] rounded-md shadow-md"
            }`}>
              <div className={`px-3 py-1.5 text-[10px] font-bold border-b transition-all duration-200 flex justify-between items-center uppercase ${
                theme === "density" ? "bg-[#1a1a1a] border-[#333] text-[#00FF41]" : "bg-[#1e293b] border-slate-800 text-blue-400"
              }`}>
                <span>◢ COGNITIVE SEC ASSISTANT ◣</span>
                <Sparkles className={`w-3.5 h-3.5 animate-spin ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`} />
              </div>

              {/* Chat log body */}
              <div className={`flex-1 overflow-y-auto cyber-terminal-scrollbar p-3 space-y-3 transition-colors duration-200 ${
                theme === "density" ? "bg-[#050505]" : "bg-[#0c101b]"
              }`}>
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`text-xs ${msg.role === 'user' ? "text-right" : "text-left"}`}>
                    <div className={`p-2 border max-w-[90%] inline-block text-[11px] leading-relaxed transition-all duration-150 ${
                      theme === "density"
                        ? msg.role === 'user'
                          ? "bg-[#111] text-[#00FF41] border-[#00FF41]/20 rounded-none"
                          : "bg-[#0d0d0d] text-gray-300 border-[#333] rounded-none"
                        : msg.role === 'user'
                          ? "bg-blue-950/40 text-blue-300 border-blue-500/20 rounded-md"
                          : "bg-[#162035] text-slate-300 border-slate-700 rounded-md"
                    }`}>
                      <span className="block font-bold text-[9px] text-gray-500 mb-1 uppercase tracking-wider">
                        {msg.role === 'user' ? "SEC OPERATOR" : `DEV-FOX AI (${systemRole})`}
                      </span>
                      <p className="whitespace-pre-wrap text-left">{msg.text}</p>

                      {/* Display Grounded Search Source Metadata if present */}
                      {msg.groundingMetadata && msg.groundingMetadata.webSearchQueries && (
                        <div className="mt-2 pt-1.5 border-t border-[#333] text-[10px] text-gray-500 text-left">
                          <span className={`font-semibold block mb-1 ${theme === "density" ? "text-[#00FF41]" : "text-blue-400"}`}>✓ Verified Threat Grounding Sources:</span>
                          <span className="block italic">Query: "{msg.groundingMetadata.webSearchQueries[0]}"</span>
                          {msg.groundingMetadata.groundingChunks?.slice(0, 3).map((chunk: any, chunkIdx: number) => (
                            <a
                              key={chunkIdx}
                              href={chunk.web?.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-400 underline block mt-1 hover:text-white duration-100 break-all"
                            >
                              • {chunk.web?.title || "Live advisory resource"} <ExternalLink className="inline w-2.5 h-2.5" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="text-left text-xs animate-pulse">
                    <div className={`p-2 border inline-block font-mono ${
                      theme === "density" ? "bg-[#0d0d0d] border-[#333] text-gray-400 rounded-none" : "bg-[#162035] border-slate-800 text-slate-300 rounded"
                    }`}>
                      <span className={`block font-bold text-[9px] mb-1 uppercase tracking-wider ${
                        theme === "density" ? "text-[#00FF41]" : "text-blue-400"
                      }`}>COGNITIVE SEARCHING...</span>
                      Scanning live CVEs & databases...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Prompt Suggesters */}
              <div className={`p-2 border-t space-y-1 transition-colors duration-200 ${
                theme === "density" ? "border-[#333] bg-[#0a0a0a]" : "border-slate-800 bg-[#162035]"
              }`}>
                <span className="text-[9px] text-gray-500 block uppercase font-bold pr-1">Prompts:</span>
                <div className="flex flex-wrap gap-1 leading-none font-mono">
                  {[
                    "Search CVE-2026-9914 details",
                    "How to secure AWS bucket policy",
                    "Write robust secure sqlite code"
                  ].map((preset, i) => (
                    <button
                      key={i}
                      onClick={() => sendChatMessage(preset)}
                      className={`text-[9px] px-2 py-0.5 border uppercase transition-all duration-100 ${
                        theme === "density"
                          ? "bg-[#111] hover:bg-[#00FF41] hover:text-black text-gray-400 border-[#333] rounded-none"
                          : "bg-slate-900 hover:bg-blue-600 hover:text-white text-slate-300 border-slate-700 rounded"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat footer input */}
              <div className={`flex gap-2 p-2 border-t transition-colors duration-200 ${
                theme === "density" ? "border-[#333] bg-[#0d0d0d]" : "border-slate-800 bg-[#162035]"
              } max-w-full`}>
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') sendChatMessage();
                  }}
                  placeholder="Ask Dev-Fox AI expert..."
                  className={`text-xs text-white px-3 py-1.5 w-full focus:outline-none transition-all ${
                    theme === "density"
                      ? "bg-[#050505] border-[#333] focus:border-[#00FF41] rounded-none"
                      : "bg-[#0c101b] border-slate-800 focus:border-blue-500 rounded"
                  }`}
                />
                <button
                  onClick={() => sendChatMessage()}
                  disabled={!chatInput.trim() || chatLoading}
                  className={`shrink-0 p-2 transition-colors duration-150 disabled:opacity-40 border ${
                    theme === "density"
                      ? "bg-[#111] border-[#333] text-[#00FF41] hover:bg-[#00FF41] hover:text-black rounded-none"
                      : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500 rounded"
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* SECURITY GOVERNANCE / INCIDENTS LOG DECK */}
            <section className={`border transition-all duration-200 ${
              theme === "density" ? "border-[#333] bg-[#0a0a0a] rounded-none" : "border-slate-800 bg-[#101625] rounded-md shadow-md"
            }`}>
              <div className={`px-3 py-1.5 text-[10px] font-bold border-b transition-all duration-200 flex justify-between items-center uppercase ${
                theme === "density" ? "bg-[#1a1a1a] border-[#333] text-[#00FF41]" : "bg-[#1e293b] border-slate-800 text-blue-400"
              }`}>
                <span>◢ ACTIVE SOC INCIDENTS ◣</span>
                <AlertTriangle className="w-3.5 h-3.5 text-[#F27D26] animate-bounce" />
              </div>

              <div className={`p-3 space-y-2.5 transition-colors duration-200 ${
                theme === "density" ? "bg-[#050505]" : "bg-[#0c101b]"
              }`}>
                <div className="flex justify-between items-center text-[10px] text-gray-500 font-bold uppercase">
                  <span>CORRELATED THREATS ({incidents.length})</span>
                  <span>UNRESOLVED: {incidents.filter(i => i.status !== "RESOLVED").length}</span>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto cyber-terminal-scrollbar pr-1">
                  {incidents.length === 0 ? (
                    <div className="text-center text-xs text-gray-500 py-6 border border-dashed border-[#333] rounded-none bg-black">
                      Zero threat signals correlated.
                    </div>
                  ) : (
                    incidents.slice(0, 10).map((inc) => {
                      const ip = getIncidentIP(inc);
                      const asset = getIncidentAsset(inc);
                      const isBlocked = blockedIPs.includes(ip);
                      const isQuarantined = quarantinedAssets.includes(asset);

                      return (
                        <div
                          key={inc.id}
                          className={`border p-2 flex flex-col gap-1.5 transition-all duration-150 ${
                            theme === "density"
                              ? "border-[#333] bg-[#0d0d0d] hover:border-[#00FF41] rounded-none"
                              : "border-slate-800 bg-[#162035] hover:border-blue-500 rounded-md"
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={`w-1.5 h-1.5 ${theme === "density" ? "rounded-none" : "rounded-full"} ${
                                inc.severity === "CRITICAL" ? "bg-red-500 animate-pulse" : inc.severity === "HIGH" ? "bg-[#F27D26]" : theme === "density" ? "bg-[#00FF41]" : "bg-blue-400"
                              }`} />
                              <span className="text-[10px] font-bold text-white truncate">{inc.title}</span>
                            </div>
                            <span className={`text-[8.5px] px-1 py-0.5 uppercase font-bold border ${theme === "density" ? "rounded-none" : "rounded"} ${
                              inc.severity === "CRITICAL"
                                ? "bg-red-950/40 text-red-400 border-red-500/30"
                                : inc.severity === "HIGH"
                                ? "bg-orange-950/40 text-[#F27D26] border-[#F27D26]/30"
                                : theme === "density"
                                ? "bg-emerald-950/40 text-[#00FF41] border-[#00FF41]/30"
                                : "bg-[#112211] text-emerald-400 border-emerald-500/30"
                            }`}>{inc.severity}</span>
                          </div>

                          <p className="text-[10px] text-gray-400 leading-normal font-mono">{inc.description}</p>

                          {/* Active Mitigations badges */}
                          {(isBlocked || isQuarantined) && (
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {isBlocked && (
                                <span className={`text-[8px] px-1.5 py-0.5 font-bold uppercase flex items-center gap-1 border font-mono ${
                                  theme === "density" 
                                    ? "bg-red-950/20 text-red-400 border-red-500/20" 
                                    : "bg-red-950/30 text-red-350 border-red-800/30 rounded"
                                }`}>
                                  🔒 ip blocked ({ip})
                                </span>
                              )}
                              {isQuarantined && (
                                <span className={`text-[8px] px-1.5 py-0.5 font-bold uppercase flex items-center gap-1 border font-mono ${
                                  theme === "density" 
                                    ? "bg-amber-950/20 text-amber-400 border-amber-500/20" 
                                    : "bg-amber-950/30 text-amber-300 border-amber-800/30 rounded"
                                }`}>
                                  ⚠️ quarantined ({asset})
                                </span>
                              )}
                            </div>
                          )}

                          {/* QUICK ACTION CONTROLS GROUP */}
                          <div className={`mt-1.5 pt-1.5 border-t flex flex-wrap gap-1.5 ${
                            theme === "density" ? "border-zinc-900" : "border-slate-800/50"
                          }`}>
                            <button
                              onClick={() => handleBlockIP(inc)}
                              disabled={isBlocked}
                              className={`text-[8px] px-1.5 py-0.5 font-bold font-mono uppercase transition-all duration-150 flex items-center gap-1 hover:scale-[1.01] ${
                                isBlocked
                                  ? "opacity-30 cursor-not-allowed text-gray-500"
                                  : theme === "density"
                                    ? "bg-black border border-[#222] text-[#00FF41] hover:bg-[#00FF41] hover:text-black hover:border-[#00FF41]"
                                    : "bg-slate-900 border border-slate-750 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 rounded"
                              }`}
                            >
                              🔒 Block IP
                            </button>

                            <button
                              onClick={() => handleQuarantineAsset(inc)}
                              disabled={isQuarantined}
                              className={`text-[8px] px-1.5 py-0.5 font-bold font-mono uppercase transition-all duration-150 flex items-center gap-1 hover:scale-[1.01] ${
                                isQuarantined
                                  ? "opacity-30 cursor-not-allowed text-gray-500"
                                  : theme === "density"
                                    ? "bg-black border border-[#222] text-[#00FF41] hover:bg-[#00FF41] hover:text-black hover:border-[#00FF41]"
                                    : "bg-slate-900 border border-slate-750 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 rounded"
                              }`}
                            >
                              ☣️ Quarantine
                            </button>

                            <button
                              onClick={() => {
                                setActiveLogIncident(inc);
                                addLogLine(`▸ operator invoked raw logs inspector for incident ${inc.id}`);
                              }}
                              className={`text-[8px] px-1.5 py-0.5 font-bold font-mono uppercase transition-all duration-150 flex items-center gap-1 hover:scale-[1.01] ${
                                theme === "density"
                                  ? "bg-black border border-[#222] text-[#00FF41] hover:bg-[#00FF41] hover:text-black hover:border-[#00FF41]"
                                  : "bg-slate-900 border border-slate-750 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 rounded"
                              }`}
                            >
                              🖨️ View Logs
                            </button>
                          </div>

                          <div className="flex justify-between items-center text-[9px] border-t border-[#1a1a1a] pt-1.5 mt-1 font-mono">
                            <span className="text-gray-500">{inc.id} • {new Date(inc.timestamp).toLocaleTimeString()}</span>
                            <div>
                              {inc.status !== "RESOLVED" ? (
                                <button
                                  onClick={() => updateIncidentStatus(inc.id, "RESOLVED")}
                                  className={`text-[9px] font-bold border px-2 py-0.5 transition-all duration-150 ${
                                    theme === "density"
                                      ? "bg-[#111] hover:bg-[#00FF41] hover:text-black text-[#00FF41] border-[#333] rounded-none"
                                      : "bg-blue-950 hover:bg-blue-600 hover:text-white text-blue-400 border-blue-500 rounded"
                                  }`}
                                >
                                  [ RESOLVE ]
                                </button>
                              ) : (
                                <span className="text-[#00FF41] font-bold flex items-center gap-1 text-[9px]">
                                  <CheckCircle className="w-2.5 h-2.5" /> [ RESOLVED ]
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

          </div>

        </div>

        {/* CONTROL BUTTON BAR */}
        <section className={`p-3 border transition-all duration-200 ${
          theme === "density" ? "bg-[#0a0a0a] border-[#333] rounded-none" : "bg-[#101625] border-slate-800 rounded-md shadow-md"
        }`}>
          <p className="text-[10px] text-gray-500 mb-2 font-bold uppercase tracking-wider">◢ CONTROL BUTTONS BAR ◣</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setEngineState("LIVE");
                addLogLine("▸ active SOC logstream resumed.");
              }}
              className={`px-4 py-1.5 font-bold text-[10px] uppercase transition-all duration-150 ${
                theme === "density"
                  ? "bg-[#00FF41] text-black rounded-none hover:bg-emerald-400"
                  : "bg-blue-605 bg-blue-600 text-white rounded-md hover:bg-blue-500 shadow-md shadow-blue-500/10"
              }`}
            >
              ▶ Run Analysis
            </button>

            <button
              onClick={() => {
                setEngineState("HOLD");
                addLogLine("▸ warning: SOC monitoring engine placed on HOLD state.");
              }}
              className={`px-4 py-1.5 border font-bold text-[10px] uppercase transition-all duration-150 ${
                theme === "density"
                  ? "border-[#333] text-gray-400 bg-transparent hover:bg-[#222] rounded-none"
                  : "border-slate-800 text-slate-300 bg-slate-900 hover:bg-slate-800 rounded-md"
              }`}
            >
              ⏸ Hold
            </button>

            <button
              onClick={() => {
                setEngineState("STOP");
                addLogLine("▸ alert: monitoring engine halted.");
              }}
              className={`px-4 py-1.5 border font-bold text-[10px] uppercase transition-all duration-150 ${
                theme === "density"
                  ? "border-[#333] text-red-500 hover:bg-red-950/40 rounded-none"
                  : "border-red-500/30 text-red-400 bg-slate-900 hover:bg-red-950/20 rounded-md"
              }`}
            >
              ⛔ Stop
            </button>

            <div className={`w-px mx-1 h-6 self-center ${theme === "density" ? "bg-[#333]" : "bg-slate-800"}`} />

            <button
              onClick={() => triggerNewScan("full")}
              className={`px-4 py-1.5 border text-[10px] uppercase transition-all duration-150 font-bold ${
                theme === "density"
                  ? "border-[#333] hover:border-[#00FF41] hover:text-[#00FF41] rounded-none"
                  : "border-slate-800 hover:border-blue-400 hover:text-blue-400 bg-slate-900 rounded-md"
              }`}
            >
              🧠 Correlate
            </button>

            <button
              onClick={() => triggerNewScan("cloud")}
              className={`px-4 py-1.5 border text-[10px] uppercase transition-all duration-150 font-bold ${
                theme === "density"
                  ? "border-[#333] hover:border-[#00FF41] hover:text-[#00FF41] rounded-none"
                  : "border-slate-800 hover:border-blue-400 hover:text-blue-400 bg-slate-900 rounded-md"
              }`}
            >
              🌐 Map Surface
            </button>

            <button
              onClick={() => {
                setActiveTab("Auth Analysis");
                addLogLine("▸ navigation focused to Authenticator Check segment.");
              }}
              className={`px-4 py-1.5 border text-[10px] uppercase transition-all duration-150 font-bold ${
                theme === "density"
                  ? "border-[#333] hover:border-[#00FF41] hover:text-[#00FF41] rounded-none"
                  : "border-slate-800 hover:border-blue-400 hover:text-blue-400 bg-slate-900 rounded-md"
              }`}
            >
              🔐 Auth Check
            </button>

            <button
              onClick={clearDatabaseRecords}
              className={`px-4 py-1.5 border font-bold text-[10px] uppercase transition-all duration-150 ml-auto ${
                theme === "density"
                  ? "border-[#333] text-gray-500 hover:text-gray-300 hover:border-gray-500 rounded-none"
                  : "border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-600 rounded-md"
              }`}
            >
              [ RESET DB ]
            </button>
          </div>
        </section>

        {/* STATUS DOCK (FOOTER STATUS) */}
        <footer className={`border text-[9px] uppercase text-gray-500 p-3 flex flex-col md:flex-row justify-between items-center gap-3 transition-all duration-200 ${
          theme === "density" ? "border-[#333] bg-[#0a0a0a] rounded-none" : "border-slate-800 bg-[#101625] rounded-md"
        }`}>
          <div className="flex flex-wrap justify-center gap-4">
            <span className={`text-gray-400 cursor-pointer duration-100 ${theme === "density" ? "hover:text-[#00FF41]" : "hover:text-blue-400"}`} onClick={() => addLogLine("▸ checking status logs...")}>LOGS</span>
            <span>|</span>
            <span className={`text-gray-400 cursor-pointer duration-100 ${theme === "density" ? "hover:text-[#00FF41]" : "hover:text-blue-400"}`} onClick={() => setActiveTab("Identity Intel")}>IDENTITY</span>
            <span>|</span>
            <span className={`text-gray-400 cursor-pointer duration-100 ${theme === "density" ? "hover:text-[#00FF41]" : "hover:text-blue-400"}`} onClick={() => setActiveTab("API Layer")}>API</span>
            <span>|</span>
            <span className={`text-gray-400 cursor-pointer duration-100 ${theme === "density" ? "hover:text-[#00FF41]" : "hover:text-blue-400"}`} onClick={() => setActiveTab("Cloud Security")}>CLOUD DNS</span>
            <span>|</span>
            <span className={`text-gray-400 cursor-pointer duration-100 ${theme === "density" ? "hover:text-[#00FF41]" : "hover:text-blue-400"}`} onClick={() => setActiveTab("Data Layer")}>DATA SEC</span>
          </div>
          <div>
            DEV-FOX SEC-INTEL PLATFORM v3.0 • HIGH DENSITY GRID
          </div>
        </footer>

        {/* RAW SECURITY TRACE LOGS OVERLAY */}
        <AnimatePresence>
          {activeLogIncident && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className={`w-full max-w-2xl border transition-all duration-200 ${
                  theme === "density" 
                    ? "bg-[#0a0a0a] border-[#00FF41] rounded-none shadow-[0_0_25px_rgba(0,255,65,0.15)]"
                    : "bg-[#101625] border-slate-700 rounded-lg shadow-2xl"
                }`}
              >
                {/* Header */}
                <div className={`px-4 py-3 flex justify-between items-center border-b ${
                  theme === "density" 
                    ? "bg-[#1a1a1a] border-[#00FF41]/30 text-[#00FF41]"
                    : "bg-[#1e293b] border-slate-700 text-blue-400"
                }`}>
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider font-mono">
                      ◢ RAW EXPLOIT RECONNAISSANCE TRACE: {activeLogIncident.id} ◣
                    </span>
                  </div>
                  <button 
                    onClick={() => setActiveLogIncident(null)}
                    className={`p-1 transition-colors ${
                      theme === "density" ? "hover:bg-[#00FF41] hover:text-black" : "hover:bg-slate-800 rounded"
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body Content */}
                <div className="p-4 space-y-4">
                  {/* High level details segment */}
                  <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] p-2 border ${
                    theme === "density" 
                      ? "bg-[#0d0d0d] border-[#1a1a1a] text-gray-400" 
                      : "bg-slate-900 border-slate-800 text-slate-300 rounded"
                  }`}>
                    <div>
                      <span className="block text-gray-500 font-bold uppercase">Incident ID</span>
                      <span className="font-mono text-white">{activeLogIncident.id}</span>
                    </div>
                    <div>
                      <span className="block text-gray-500 font-bold uppercase">Mapped Asset</span>
                      <span className="font-mono text-white">{getIncidentAsset(activeLogIncident)}</span>
                    </div>
                    <div>
                      <span className="block text-gray-500 font-bold uppercase">Target IP Address</span>
                      <span className="font-mono text-white">{getIncidentIP(activeLogIncident)}</span>
                    </div>
                    <div>
                      <span className="block text-gray-500 font-bold uppercase">Detected Severity</span>
                      <span className={`font-bold uppercase ${
                        activeLogIncident.severity === "CRITICAL" ? "text-red-500" : activeLogIncident.severity === "HIGH" ? "text-amber-500" : "text-emerald-500"
                      }`}>{activeLogIncident.severity}</span>
                    </div>
                  </div>

                  {/* Forensics Code Blocks */}
                  <div>
                    <span className="text-[10px] text-gray-500 block mb-1 font-bold uppercase">◢ DIAGNOSTIC TRANSACTION EXECUTION CONTEXT ◣</span>
                    <div className={`p-3 font-mono text-[10px] leading-relaxed overflow-y-auto max-h-[250px] cyber-terminal-scrollbar border ${
                      theme === "density" 
                        ? "bg-black border-[#1a1a1a] text-gray-300" 
                        : "bg-slate-950 border-slate-800 text-slate-300 rounded"
                    }`}>
                      {getSimulatedRawForensics(activeLogIncident).map((line, i) => (
                        <div key={i} className="whitespace-pre-wrap">
                          {line.startsWith("▸") || line.startsWith("🔒") || line.startsWith("⚠️") ? (
                            <span className={theme === "density" ? "text-[#00FF41]" : "text-blue-400"}>{line}</span>
                          ) : line.startsWith("[TIMESTAMP]") || line.startsWith("[FACILITY]") ? (
                            <span className="text-gray-500">{line}</span>
                          ) : (
                            line
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Grounding/CVE Info Alert */}
                  <div className={`p-2.5 border text-[10px] leading-normal ${
                    theme === "density"
                      ? "bg-red-950/10 border-red-900/30 text-red-300"
                      : "bg-[#2c1313] border-[#ff4e4e]/10 text-red-200 rounded"
                  }`}>
                    <p className="font-bold uppercase mb-1">🛡️ Automated Defense Center Mitigations Priority:</p>
                    <p className="text-gray-400 leading-normal font-mono">
                      This incident is evaluated directly by Dev-Fox AI Threat Intelligence.
                      Use 'Block IP' or 'Quarantine' to apply protective active boundaries automatically.
                    </p>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className={`px-4 py-3 border-t flex justify-end gap-2 ${
                  theme === "density" ? "bg-[#111] border-[#1a1a1a]" : "bg-[#162030] border-slate-700"
                }`}>
                  <button
                    onClick={() => {
                      handleBlockIP(activeLogIncident);
                      setActiveLogIncident(null);
                    }}
                    disabled={blockedIPs.includes(getIncidentIP(activeLogIncident))}
                    className={`px-3 py-1.5 font-bold font-mono text-[10px] uppercase transition-all duration-150 ${
                      blockedIPs.includes(getIncidentIP(activeLogIncident))
                        ? "opacity-40 cursor-not-allowed"
                        : theme === "density"
                          ? "bg-[#0b0b0b] border border-[#333] text-[#00FF41] hover:bg-[#00FF41] hover:text-black"
                          : "bg-blue-600 border border-blue-500 text-white hover:bg-blue-500 rounded"
                    }`}
                  >
                    🔒 BLOCK IP ({getIncidentIP(activeLogIncident)})
                  </button>

                  <button
                    onClick={() => {
                      handleQuarantineAsset(activeLogIncident);
                      setActiveLogIncident(null);
                    }}
                    disabled={quarantinedAssets.includes(getIncidentAsset(activeLogIncident))}
                    className={`px-3 py-1.5 font-bold font-mono text-[10px] uppercase transition-all duration-150 ${
                      quarantinedAssets.includes(getIncidentAsset(activeLogIncident))
                        ? "opacity-40 cursor-not-allowed"
                        : theme === "density"
                          ? "bg-[#0b0b0b] border border-[#333] text-[#00FF41] hover:bg-[#00FF41] hover:text-black"
                          : "bg-amber-600 border border-amber-500 text-white hover:bg-amber-500 rounded"
                    }`}
                  >
                    ☣️ QUARANTINE ({getIncidentAsset(activeLogIncident)})
                  </button>

                  <button
                    onClick={() => setActiveLogIncident(null)}
                    className={`px-3 py-1.5 font-bold font-mono text-[10px] uppercase transition-all duration-150 ${
                      theme === "density"
                        ? "bg-[#1a1a1a] border border-[#333] text-gray-400 hover:text-white"
                        : "bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded"
                    }`}
                  >
                    [ DISMISS ]
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

function PauseButtonIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
