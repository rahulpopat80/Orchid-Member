import React, { useState, useEffect } from "react";
import { FlatData, VisitorLog, EmergencyContact, VisitorCategory } from "./types";
import GuardDevice from "./components/GuardDevice";
import ResidentDevice from "./components/ResidentDevice";
import AdminPanel from "./components/AdminPanel";
import ResidentList from "./components/ResidentList";
import ImportantContacts from "./components/ImportantContacts";
import { stopAllSounds } from "./utils/audio";
import { 
  Shield, User, Users, PhoneCall, Info, Layout, Layers, HelpCircle, 
  Sparkles, Wifi, CheckCircle2, ChevronRight, Tablet, Smartphone
} from "lucide-react";

export default function App() {
  // Global synchronization state
  const [flats, setFlats] = useState<Record<string, FlatData>>({});
  const [visitorLogs, setVisitorLogs] = useState<VisitorLog[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);

  // Simulation mode switcher
  // "split" = Dual Device Intercom Simulator (Guard on left, Resident on right)
  // "single" = Single Device Full View
  const [simMode, setSimMode] = useState<"split" | "single">("split");

  // Single mode active role: "security" | "resident" | "admin"
  const [activeRole, setActiveRole] = useState<"security" | "resident" | "admin">("security");

  // Bottom active tab for single mode: "home" | "directory" | "emergency"
  const [activeTab, setActiveTab] = useState<"home" | "directory" | "emergency">("home");

  // Active Resident Logged-in Session
  const [activeResident, setActiveResident] = useState<FlatData | null>(null);

  // Sync state from server on load and at intervals
  const fetchState = async () => {
    try {
      const res = await fetch("/api/state");
      if (res.ok) {
        const data = await res.json();
        setFlats(data.flats || {});
        setVisitorLogs(data.visitorLogs || []);
        setEmergencyContacts(data.emergencyContacts || []);
        
        // Keep active resident synchronized with any updates
        if (activeResident) {
          const updatedFlat = data.flats[activeResident.id];
          if (updatedFlat) {
            setActiveResident(updatedFlat);
          }
        }
      }
    } catch (e) {
      console.error("Error fetching state", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    
    // Periodically sync directory lists and logs every 4 seconds
    const interval = setInterval(fetchState, 4000);
    return () => clearInterval(interval);
  }, [activeResident?.id]);

  // Handle Resident Login
  const handleResidentLogin = async (flatId: string, pass: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: flatId, password: pass })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.role === "resident") {
          setActiveResident(data.flat);
          return { success: true, flat: data.flat };
        }
      } else {
        const errData = await res.json();
        return { success: false, error: errData.error };
      }
    } catch (e) {
      console.error("Login failure", e);
    }
    return { success: false, error: "સર્વર સાથે જોડાણ થઈ શક્યું નથી" };
  };

  // Handle Resident password change
  const handleResidentPasswordChange = async (flatId: string, newPass: string) => {
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flatId, newPassword: newPass })
      });

      if (res.ok) {
        fetchState();
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  // Handle member master profile updates (Owner & family list)
  const handleUpdateMember = async (flatId: string, update: any) => {
    const res = await fetch("/api/members/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flatId, ...update })
    });
    if (res.ok) {
      const data = await res.json();
      fetchState();
      return { success: true, flat: data.flat };
    }
    throw new Error("અપડેટ કરવામાં અસમર્થ");
  };

  // Handle Security Guest Check-In
  const handleCheckInVisitor = async (visitor: {
    flatId: string;
    name: string;
    phone: string;
    photo: string | null;
    category: VisitorCategory;
    purpose: string;
  }) => {
    const res = await fetch("/api/visitors/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(visitor)
    });

    if (res.ok) {
      const data = await res.json();
      fetchState();
      return {
        success: true,
        visitorLog: data.visitorLog,
        alertTriggered: data.alertTriggered
      };
    }
    throw new Error("ચેક-ઇન કરવામાં અસમર્થ");
  };

  // Add emergency contact
  const handleAddContact = async (contact: { category: string; name: string; phone: string }) => {
    const res = await fetch("/api/contacts/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contact)
    });
    if (res.ok) {
      fetchState();
    } else {
      throw new Error("સંપર્ક ઉમેરી શકાયો નથી");
    }
  };

  // Delete emergency contact
  const handleDeleteContact = async (id: string) => {
    const res = await fetch("/api/contacts/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      fetchState();
    } else {
      throw new Error("ડિલીટ કરી શકાયું નથી");
    }
  };

  // Excel spreadsheet list simulator import
  const handleImportExcel = async () => {
    const res = await fetch("/api/admin/import-excel", { method: "POST" });
    if (res.ok) {
      fetchState();
    } else {
      throw new Error("ઈમ્પોર્ટ નિષ્ફળ");
    }
  };

  // Admin resets flat password to Admin123
  const handleResetPassword = async (flatId: string) => {
    const res = await fetch("/api/admin/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flatId })
    });
    if (res.ok) {
      const data = await res.json();
      fetchState();
      return { defaultPassword: data.defaultPassword };
    }
    throw new Error("પાસવર્ડ રીસેટ નિષ્ફળ");
  };

  // Admin clear logs
  const handleClearLogs = async () => {
    const res = await fetch("/api/admin/clear-logs", { method: "POST" });
    if (res.ok) {
      fetchState();
    } else {
      throw new Error("લોગ ક્લિયર નિષ્ફળ");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans" id="society-app-root">
      {/* Society Master Banner Header */}
      <header className="bg-slate-900 text-white px-6 py-4 shrink-0 shadow-lg border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center font-bold text-xl text-white shadow-md">
              OH
            </div>
            <div className="text-center sm:text-left">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Orchid Heights (ઓર્કિડ હાઇટ્સ)
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                <span>Society Security Management</span>
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                <span className="text-slate-500 font-mono text-[9px]">v1.2.0-SIM</span>
              </p>
            </div>
          </div>

          {/* Quick Config Dock */}
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700/50 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">સિમ્યુલેશન મોડ:</span>
            <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setSimMode("split")}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  simMode === "split" 
                    ? "bg-emerald-500 text-slate-950 shadow-sm font-black" 
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                લાઇવ કૉલ ટેસ્ટર (Split Screen)
              </button>
              <button
                onClick={() => {
                  setSimMode("single");
                  setActiveTab("home");
                }}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  simMode === "single" 
                    ? "bg-emerald-500 text-slate-950 shadow-sm font-black" 
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Tablet className="w-3.5 h-3.5 shrink-0" />
                સિંગલ ડિવાઇસ વ્યૂ (Fullscreen)
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col md:flex-row gap-5 overflow-hidden min-h-0">
        
        {simMode === "split" ? (
          /* =======================================================
             1. DUAL SPLIT INTERCOM TESTER SIMULATOR (Legendary Mode)
             ======================================================= */
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch min-h-0">
            {/* Guide Info Overlay */}
            <div className="md:col-span-12 bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 leading-relaxed shrink-0 shadow-sm">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-white mb-1">💡 સેકન્ડોમાં રિયલ-ટાઇમ ડેમો ટેસ્ટ કરો (Demo Instructions):</h3>
                  <p className="text-slate-300">
                    ૧. ડાબી બાજુ <strong>સિક્યોરિટી કેબિન</strong> માંથી ફ્લેટ <strong>A-101</strong> પસંદ કરો, મુલાકાતીની વિગત ભરો અને <strong>"ઓકે"</strong> આપો. <br />
                    ૨. જમણી બાજુ <strong>ફ્લેટ ધારક (A-101)</strong> માં ડિફોલ્ટ પાસવર્ડ <span className="text-emerald-400 font-mono font-bold">Admin123</span> સાથે લૉગિન કરો, પાસવર્ડ બદલો, અને લાઈવ રિંગટોન વાગશે! <br />
                    ૩. તમે મંજૂર કે અસ્વીકાર કરશો તે મુજબ ડાબી બાજુ સિક્યોરિટીની સ્ક્રીન પર તુરંત લાઈવ અપડેટ આવી જશે!
                  </p>
                </div>
              </div>
            </div>

            {/* Left Hand: Security Guard Terminal (Mock Mobile 1) */}
            <div className="md:col-span-6 flex flex-col items-center justify-start min-h-0">
              <div className="w-full max-w-md h-[640px] bg-slate-900 rounded-[40px] p-3 border-4 border-slate-800 shadow-2xl flex flex-col relative overflow-hidden ring-1 ring-slate-800">
                {/* Mobile notch/earpiece indicator */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-slate-800 rounded-b-2xl z-20 flex items-center justify-center">
                  <div className="w-12 h-1 bg-black rounded-full mb-1" />
                </div>
                {/* Screen frame */}
                <div className="flex-1 bg-white rounded-[32px] overflow-hidden flex flex-col pt-3">
                  {loading ? (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                      ડેટા સિન્ક્રોનાઇઝ થઈ રહ્યો છે...
                    </div>
                  ) : (
                    <GuardDevice flats={flats} onCheckIn={handleCheckInVisitor} />
                  )}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 font-mono uppercase tracking-wider">Device A: Security Guard Mobile</p>
            </div>

            {/* Right Hand: Resident Intercom Receiver (Mock Mobile 2) */}
            <div className="md:col-span-6 flex flex-col items-center justify-start min-h-0">
              <div className="w-full max-w-md h-[640px] bg-emerald-950 rounded-[40px] p-3 border-4 border-emerald-900 shadow-2xl flex flex-col relative overflow-hidden ring-1 ring-emerald-900">
                {/* Mobile notch/earpiece indicator */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-emerald-900 rounded-b-2xl z-20 flex items-center justify-center">
                  <div className="w-12 h-1 bg-black rounded-full mb-1" />
                </div>
                {/* Screen frame */}
                <div className="flex-1 bg-slate-50 rounded-[32px] overflow-hidden flex flex-col pt-3">
                  {loading ? (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                      ડેટા સિન્ક્રોનાઇઝ થઈ રહ્યો છે...
                    </div>
                  ) : (
                    <ResidentDevice
                      onLogin={handleResidentLogin}
                      onUpdateMember={handleUpdateMember}
                      onChangePassword={handleResidentPasswordChange}
                      activeResident={activeResident}
                      onLogout={() => {
                        setActiveResident(null);
                        stopAllSounds();
                      }}
                    />
                  )}
                </div>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 font-mono uppercase tracking-wider">Device B: Resident App ({activeResident ? `Logged in: ${activeResident.id}` : "Not logged in"})</p>
            </div>
          </div>
        ) : (
          /* ==========================================
             2. SINGLE DEVICE VIEW (Fullscreen Mode)
             ========================================== */
          <div className="flex-1 flex flex-col lg:flex-row gap-5 min-h-0">
            {/* Left Rail Menu (Mobile Persona Control) */}
            <div className="lg:w-72 shrink-0 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm">
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 font-display">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  રૂલ સિલેક્ટર (User Role)
                </h3>
                <p className="text-[10px] text-slate-400 leading-normal mb-4">
                  તમે જે પણ પર્સનલ સ્ક્રીન જોવા માંગતા હોવ તેના પર ક્લિક કરો.
                </p>

                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setActiveRole("security");
                      setActiveTab("home");
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                      activeRole === "security"
                        ? "bg-slate-800 border-emerald-500 text-white shadow-md"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${activeRole === "security" ? "bg-emerald-500 text-slate-950" : "bg-slate-800"}`}>
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-display">૧. સિક્યોરિટી કેબિન</h4>
                      <p className="text-[9px] text-slate-500 mt-0.5">ગેટ એન્ટ્રી અને કૉલિંગ</p>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveRole("resident");
                      setActiveTab("home");
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                      activeRole === "resident"
                        ? "bg-slate-800 border-emerald-500 text-white shadow-md"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${activeRole === "resident" ? "bg-emerald-500 text-slate-950" : "bg-slate-800"}`}>
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-display">૨. ફ્લેટ સભ્ય (Resident)</h4>
                      <p className="text-[9px] text-slate-500 mt-0.5">મેમ્બર પ્રોફાઇલ અને ઇન્ટરકોમ</p>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveRole("admin");
                      setActiveTab("home");
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                      activeRole === "admin"
                        ? "bg-slate-800 border-emerald-500 text-white shadow-md"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg ${activeRole === "admin" ? "bg-emerald-500 text-slate-950" : "bg-slate-800"}`}>
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-display">૩. સુપર એડમિન પેનલ</h4>
                      <p className="text-[9px] text-slate-500 mt-0.5">તમામ હલચલ ઉપર નજર</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Utility Tab bar buttons for Directory/Emergency contacts */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-sm">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 font-display">
                  વધારાની ટેબ્સ (System Tabs)
                </h3>
                <div className="space-y-2">
                  <button
                    onClick={() => setActiveTab("directory")}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "directory"
                        ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-sm"
                        : "bg-slate-900/30 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    દરેક સભ્યોના ફોન લિસ્ટ (Tab 2)
                  </button>
                  <button
                    onClick={() => setActiveTab("emergency")}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "emergency"
                        ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-sm"
                        : "bg-slate-900/30 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    અગત્યના સંપર્ક નંબર (Tab 3)
                  </button>
                </div>
              </div>
            </div>

            {/* Right Hand Center: High Fidelity Mobile Shell Frame */}
            <div className="flex-1 flex justify-center items-start min-h-0">
              <div className="w-full max-w-lg h-[650px] bg-slate-950 rounded-[44px] p-3 border-4 border-slate-800 shadow-2xl flex flex-col relative overflow-hidden ring-1 ring-slate-800">
                
                {/* Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-5 bg-slate-800 rounded-b-2xl z-20 flex items-center justify-center">
                  <div className="w-14 h-1 bg-black rounded-full mb-1" />
                </div>

                {/* Mobile screen container */}
                <div className="flex-1 bg-slate-50 rounded-[34px] overflow-hidden flex flex-col pt-3">
                  {loading ? (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                      સિસ્ટમ લોડ થઈ રહી છે...
                    </div>
                  ) : activeTab === "directory" ? (
                    /* Render Tab 2 */
                    <ResidentList
                      flats={flats}
                      onImportExcel={handleImportExcel}
                      userRole={activeRole}
                      onResetPassword={handleResetPassword}
                    />
                  ) : activeTab === "emergency" ? (
                    /* Render Tab 3 */
                    <ImportantContacts
                      contacts={emergencyContacts}
                      onAddContact={handleAddContact}
                      onDeleteContact={handleDeleteContact}
                      userRole={activeRole}
                    />
                  ) : activeRole === "security" ? (
                    /* Render Guard Module */
                    <GuardDevice flats={flats} onCheckIn={handleCheckInVisitor} />
                  ) : activeRole === "resident" ? (
                    /* Render Resident Module */
                    <ResidentDevice
                      onLogin={handleResidentLogin}
                      onUpdateMember={handleUpdateMember}
                      onChangePassword={handleResidentPasswordChange}
                      activeResident={activeResident}
                      onLogout={() => {
                        setActiveResident(null);
                        stopAllSounds();
                      }}
                    />
                  ) : (
                    /* Render Super Admin */
                    <AdminPanel
                      flats={flats}
                      visitorLogs={visitorLogs}
                      onImportExcel={handleImportExcel}
                      onResetPassword={handleResetPassword}
                      onClearLogs={handleClearLogs}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
