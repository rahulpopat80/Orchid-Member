import React, { useState, useEffect } from "react";
import { FlatData, VisitorLog } from "../types";
import { Phone, User, Users, Lock, LogIn, Eye, EyeOff, CheckCircle2, Shield, AlertTriangle, Key, Plus, Trash2, Home } from "lucide-react";
import { startIncomingRingtone, stopAllSounds, playSuccessChime } from "../utils/audio";

interface ResidentDeviceProps {
  onLogin: (flatId: string, pass: string) => Promise<{ success: boolean; flat?: FlatData; error?: string }>;
  onUpdateMember: (flatId: string, update: { ownerName?: string; ownerPhone?: string; familyMembers?: { name: string; phone: string }[] }) => Promise<{ success: boolean; flat: FlatData }>;
  onChangePassword: (flatId: string, newPass: string) => Promise<boolean>;
  activeResident: FlatData | null;
  onLogout: () => void;
}

export default function ResidentDevice({ onLogin, onUpdateMember, onChangePassword, activeResident, onLogout }: ResidentDeviceProps) {
  // Login form state
  const [loginFlat, setLoginFlat] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Forced password change state
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [passError, setPassError] = useState<string | null>(null);
  const [passLoading, setPassLoading] = useState(false);

  // Member Master Form state
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [familyMembers, setFamilyMembers] = useState<{ name: string; phone: string }[]>([]);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [newFamilyPhone, setNewFamilyPhone] = useState("");
  const [masterLoading, setMasterLoading] = useState(false);
  const [masterSuccess, setMasterSuccess] = useState<string | null>(null);

  // Active Visitor Call state (Intercom popup)
  const [incomingCall, setIncomingCall] = useState<VisitorLog | null>(null);
  const [alertLoading, setAlertLoading] = useState(false);

  // Initialize Member Master values when activeResident changes
  useEffect(() => {
    if (activeResident) {
      setOwnerName(activeResident.ownerName || "");
      setOwnerPhone(activeResident.ownerPhone || "");
      setFamilyMembers(activeResident.familyMembers || []);
    }
  }, [activeResident]);

  // Real-time Intercom Polling
  useEffect(() => {
    let pollInterval: any = null;

    if (activeResident && activeResident.passwordChanged && !incomingCall) {
      // Poll every 1.5 seconds for active alerts
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/alerts/poll?flatId=${activeResident.id}`);
          if (res.ok) {
            const data = await res.json();
            if (data.alert) {
              setIncomingCall(data.alert);
              // Synthesize incoming telephone ringtone loops!
              startIncomingRingtone();
            }
          }
        } catch (e) {
          console.error("Alert polling error", e);
        }
      }, 1500);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [activeResident, incomingCall]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!loginFlat.trim() || !loginPass.trim()) return;

    setLoginLoading(true);
    const res = await onLogin(loginFlat, loginPass);
    setLoginLoading(false);

    if (!res.success) {
      setAuthError(res.error || "ખોટો પાસવર્ડ. ડિફોલ્ટ પાસવર્ડ Admin123 છે");
    }
  };

  const handleQuickLogin = async (flatId: string, pass: string) => {
    setLoginFlat(flatId);
    setLoginPass(pass);
    setAuthError(null);
    setLoginLoading(true);
    const res = await onLogin(flatId, pass);
    setLoginLoading(false);

    if (!res.success) {
      setAuthError(res.error || "ખોટો પાસવર્ડ.");
    }
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);

    if (newPassword.length < 6) {
      setPassError("પાસવર્ડ ઓછામાં ઓછો 6 અક્ષરનો હોવો જોઈએ.");
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setPassError("બંને પાસવર્ડ મેળ ખાતા નથી.");
      return;
    }
    if (newPassword === "Admin123") {
      setPassError("મહેરબાની કરીને નવો મજબૂત પાસવર્ડ સેટ કરો, Admin123 ન રાખો.");
      return;
    }

    setPassLoading(true);
    const success = await onChangePassword(activeResident!.id, newPassword);
    setPassLoading(false);

    if (!success) {
      setPassError("પાસવર્ડ બદલવામાં કોઈ ભૂલ થઈ.");
    }
  };

  const handleMasterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMasterSuccess(null);

    if (!ownerName.trim()) {
      alert("નામ જરૂરી છે.");
      return;
    }
    if (ownerPhone.length !== 10) {
      alert("મુખ્ય સભ્યનો 10 આંકડાનો મોબાઇલ નંબર લખો.");
      return;
    }

    setMasterLoading(true);
    try {
      await onUpdateMember(activeResident!.id, {
        ownerName,
        ownerPhone,
        familyMembers
      });
      setMasterSuccess("સભ્ય વિગતો (Member Master) સેવ થઈ ગઈ છે!");
      setTimeout(() => setMasterSuccess(null), 3000);
    } catch (err) {
      alert("ભૂલ થઈ: " + err);
    } finally {
      setMasterLoading(false);
    }
  };

  const addFamilyMember = () => {
    if (!newFamilyName.trim() || newFamilyPhone.length !== 10) {
      alert("પરિવારના સભ્યનું પૂરું નામ અને 10 આંકડાનો સાચો મોબાઇલ નંબર નાખો.");
      return;
    }
    if (familyMembers.length >= 2) {
      alert("એક ફ્લેટમાં વધુમાં વધુ 3 સભ્યો (1 માલિક + 2 પરિવારના સભ્યો) લોગીન કરી શકે.");
      return;
    }

    setFamilyMembers(prev => [...prev, { name: newFamilyName, phone: newFamilyPhone }]);
    setNewFamilyName("");
    setNewFamilyPhone("");
  };

  const removeFamilyMember = (idx: number) => {
    setFamilyMembers(prev => prev.filter((_, i) => i !== idx));
  };

  // Intercom Ring Alert Response (Approve / Reject)
  const handleAlertResponse = async (status: "approved" | "rejected") => {
    if (!incomingCall) return;

    setAlertLoading(true);
    stopAllSounds(); // stop synthesized ringtone!

    try {
      const activeMemberName = ownerName || activeResident!.id;
      const res = await fetch("/api/alerts/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flatId: activeResident!.id,
          visitorLogId: incomingCall.id,
          status: status,
          resolvedBy: activeMemberName
        })
      });

      if (res.ok) {
        if (status === "approved") {
          playSuccessChime();
        }
        setIncomingCall(null);
      }
    } catch (e) {
      console.error("Alert respond error", e);
    } finally {
      setAlertLoading(false);
    }
  };

  // --- RENDERING VIEWS ---

  // 1. LOGIN SCREEN
  if (!activeResident) {
    return (
      <div className="flex flex-col h-full bg-slate-50 justify-between p-4" id="resident-login-panel">
        <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md mb-2.5">
              <Home className="w-8 h-8" />
            </div>
            <h1 className="text-sm font-bold text-slate-800 font-display">ઓર્કિડ હાઇટ્સ સભ્ય લૉગિન</h1>
            <p className="text-[10px] text-slate-500 font-medium">Residents Control Dashboard</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-150 p-4 space-y-4">
            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-900 p-2.5 rounded-xl text-[10px] leading-relaxed flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">ફ્લેટ નંબર (Flat ID) *</label>
              <div className="relative">
                <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  required
                  placeholder="દા.ત. A-101 અથવા B-101"
                  value={loginFlat}
                  onChange={(e) => setLoginFlat(e.target.value)}
                  className="w-full pl-8.5 pr-3 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 outline-none text-gray-800 font-mono font-bold uppercase focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">પાસવર્ડ (Password) *</label>
              <div className="relative">
                <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  placeholder="તમારો પાસવર્ડ નાખો"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full pl-8.5 pr-8.5 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 outline-none text-gray-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[9px] text-emerald-600 mt-1 font-medium italic">પ્રથમ વખત માટે ડિફોલ્ટ પાસવર્ડ Admin123 છે</p>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:bg-slate-300"
            >
              <LogIn className="w-4 h-4" />
              {loginLoading ? "વેરીફાય થઈ રહ્યું છે..." : "લૉગિન કરો (Login)"}
            </button>

            <div className="pt-2 border-t border-gray-100">
              <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest text-center mb-2">ઝડપી ટેસ્ટ લૉગિન (Quick Test login)</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin("A-101", "Admin123")}
                  disabled={loginLoading}
                  className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                >
                  <span className="text-emerald-900">ફ્લેટ A-101</span>
                  <span className="text-[8px] opacity-75 font-normal">Admin123</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin("B-202", "Admin123")}
                  disabled={loginLoading}
                  className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 py-1.5 px-2 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                >
                  <span className="text-emerald-900">ફ્લેટ B-202</span>
                  <span className="text-[8px] opacity-75 font-normal">Admin123</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Demo Account Tip */}
        <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-[9px] text-emerald-800 text-center font-medium max-w-sm mx-auto">
          ટેસ્ટ કરવા માટે ઉપર આપેલા <span className="font-bold">ઝડપી ટેસ્ટ લૉગિન</span> બટનનો ઉપયોગ કરો અથવા ફ્લેટ <span className="font-bold">A-101</span> અને પાસવર્ડ <span className="font-bold">Admin123</span> જાતે નાખો.
        </div>
      </div>
    );
  }

  // 2. FORCED PASSWORD CHANGE SCREEN (Upon first login)
  if (!activeResident.passwordChanged) {
    return (
      <div className="flex flex-col h-full bg-slate-50 justify-center p-4" id="forced-password-panel">
        <div className="max-w-sm mx-auto w-full">
          <div className="text-center mb-5">
            <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md mb-2.5">
              <Key className="w-8 h-8" />
            </div>
            <h1 className="text-sm font-bold text-slate-800 font-display">પાસવર્ડ બદલવો ફરજીયાત છે</h1>
            <p className="text-[10px] text-slate-500 leading-normal font-medium px-4 mt-0.5">
              તમે ડિફોલ્ટ પાસવર્ડથી લૉગિન કર્યું છે. સોસાયટીની સુરક્ષા માટે કૃપા કરીને તમારો નવો પાસવર્ડ સેટ કરો.
            </p>
          </div>

          <form onSubmit={handlePasswordChangeSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-150 p-4 space-y-3.5">
            {passError && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-2 rounded-xl text-[10px] leading-relaxed flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{passError}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">નવો પાસવર્ડ *</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="નવો સ્ટ્રોંગ પાસવર્ડ સેટ કરો"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50 outline-none text-gray-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">નવો પાસવર્ડ ફરીથી લખો *</label>
              <input
                type="password"
                required
                placeholder="નવો પાસવર્ડ કન્ફર્મ કરો"
                value={newPasswordConfirm}
                onChange={(e) => setNewPasswordConfirm(e.target.value)}
                className="w-full p-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50 outline-none text-gray-800 focus:ring-1 focus:ring-emerald-500 focus:bg-white font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={passLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              પાસવર્ડ બદલો અને આગળ વધો
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. MAIN RESIDENT WORKSPACE (Member Master & Intercom standby)
  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden" id="resident-dashboard-panel">
      {/* Standby Header */}
      <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between shrink-0 border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <div className="bg-slate-800 p-1.5 rounded-lg border border-slate-700">
            <Home className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-xs font-bold leading-tight font-display text-white">ઓર્કિડ હાઇટ્સ ફ્લેટ {activeResident.id}</h2>
            <p className="text-[9px] text-emerald-400 font-semibold tracking-wider">INTERCOM SYSTEM STANDBY</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold px-2.5 py-1 rounded transition-all cursor-pointer"
        >
          લૉગઆઉટ
        </button>
      </div>

      {/* Main Form container */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* Active incoming call intercom notification popup overlay */}
        {incomingCall && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl w-full max-w-sm border border-gray-100 overflow-hidden shadow-2xl animate-scaleUp">
              {/* Pulsing Intercom Header */}
              <div className="bg-red-600 text-white p-4 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.3))] animate-pulse" />
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                    <Phone className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-display font-black text-sm tracking-wide">ઇનકમિંગ ઇન્ટરકોમ કૉલ!</h3>
                  <p className="text-[10px] text-red-100 font-mono tracking-widest mt-0.5 uppercase">LOUD RINGTONE PLAYING</p>
                </div>
              </div>

              {/* Guest Profile and Details */}
              <div className="p-4 flex flex-col items-center">
                {incomingCall.photo ? (
                  <div className="w-28 h-28 rounded-full border-4 border-red-100 overflow-hidden shadow-md mb-3 bg-black">
                    <img 
                      src={incomingCall.photo} 
                      alt="Visitor face" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover" 
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center border-2 border-zinc-200 mb-3 text-zinc-400 font-mono text-[10px]">
                    NO_PHOTO
                  </div>
                )}

                <h4 className="text-sm font-bold text-slate-800">{incomingCall.name || incomingCall.category}</h4>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">{incomingCall.phone || "નંબર ઉપલબ્ધ નથી"}</p>

                <div className="w-full border-t border-gray-100 mt-4 pt-3.5 text-xs text-left space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-gray-400">મહેમાનનો પ્રકાર:</span>
                    <span className="font-bold text-red-600 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded text-[10px]">
                      {incomingCall.category}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">મુલાકાત હેતુ:</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[200px]">{incomingCall.purpose}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">આવવાનો સમય:</span>
                    <span className="font-mono text-slate-800">{incomingCall.arrivalTime}</span>
                  </div>
                </div>
              </div>

              {/* Big High-Contrast Action Buttons */}
              <div className="border-t border-gray-100 p-4 bg-slate-50 grid grid-cols-2 gap-3 shrink-0">
                <button
                  onClick={() => handleAlertResponse("approved")}
                  disabled={alertLoading}
                  className="bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all border border-emerald-400"
                >
                  <CheckCircle2 className="w-4.5 h-4.5" />
                  મંજૂર કરો (Approve)
                </button>
                <button
                  onClick={() => handleAlertResponse("rejected")}
                  disabled={alertLoading}
                  className="bg-red-500 hover:bg-red-600 active:bg-red-700 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-all border border-red-400"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                  નકારો (Reject)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MEMBER MASTER FORM */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="border-b border-gray-100 pb-2 mb-3.5">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600" />
              મેમ્બર માસ્ટર પ્રોફાઇલ (Family Details)
            </h3>
            <p className="text-[9px] text-slate-400 mt-0.5 font-medium">ફ્લેટના પરિવારના મુખ્ય અને અન્ય સભ્યોની નોંધણી</p>
          </div>

          {masterSuccess && (
            <div className="bg-green-50 border border-green-200 text-green-800 text-[10px] p-2 rounded-xl mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="font-semibold">{masterSuccess}</span>
            </div>
          )}

          <form onSubmit={handleMasterSubmit} className="space-y-4 text-xs">
            {/* Owner/Flat holder */}
            <div className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-3 space-y-2.5">
              <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded uppercase tracking-wide">
                મુખ્ય સભ્ય (Flat Owner)
              </span>
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">પૂરું નામ *</label>
                <input
                  type="text"
                  required
                  placeholder="નામ દાખલ કરો"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full p-2 border border-gray-200 rounded-lg bg-white outline-none focus:ring-1 focus:ring-emerald-500 text-gray-800"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">મોબાઇલ નંબર *</label>
                <input
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  placeholder="10 આંકડાનો મોબાઇલ નંબર"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value.replace(/\D/g, ""))}
                  className="w-full p-2 border border-gray-200 rounded-lg bg-white outline-none font-mono focus:ring-1 focus:ring-emerald-500 text-gray-800"
                />
              </div>
            </div>

            {/* Other family members (up to 2 allowed) */}
            <div className="space-y-2.5">
              <span className="text-[10px] text-gray-500 font-bold block">પરિવારના અન્ય સભ્યો (વધુમાં વધુ બે સભ્યો)</span>
              
              {familyMembers.length > 0 && (
                <div className="space-y-1.5">
                  {familyMembers.map((member, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg text-[10px]">
                      <div className="truncate">
                        <p className="font-bold text-gray-700">{member.name}</p>
                        <p className="text-gray-400 font-mono">{member.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFamilyMember(idx)}
                        className="text-red-500 hover:text-red-600 p-1.5 rounded-full hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {familyMembers.length < 2 && (
                <div className="bg-gray-100 p-2.5 rounded-xl border border-gray-200 space-y-2 text-[10px]">
                  <p className="font-semibold text-gray-600">બીજા સભ્ય ઉમેરો:</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      placeholder="સભ્યનું નામ"
                      value={newFamilyName}
                      onChange={(e) => setNewFamilyName(e.target.value)}
                      className="p-1.5 border border-gray-200 bg-white rounded outline-none"
                    />
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="મોબાઇલ નંબર"
                      value={newFamilyPhone}
                      onChange={(e) => setNewFamilyPhone(e.target.value.replace(/\D/g, ""))}
                      className="p-1.5 border border-gray-200 bg-white rounded font-mono outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addFamilyMember}
                    className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 py-1 rounded font-bold transition-all text-[10px] flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    લિસ્ટમાં ઉમેરો
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={masterLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-all shadow-md cursor-pointer disabled:bg-slate-400"
            >
              {masterLoading ? "સેવ થઈ રહ્યું છે..." : "પ્રોફાઇલ સેવ કરો (Save Master Profile)"}
            </button>
          </form>
        </div>

        {/* Notice alert info about intercom system */}
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5 mt-3.5 text-[10px] text-emerald-800 leading-relaxed shadow-xs">
          <span className="font-bold block mb-0.5">💡 રિયલ-ટાઇમ રિંગટોન સૂચના:</span>
          જ્યારે સિક્યોરિટી ગાર્ડ ગેટ પરથી ફ્લેટ નંબર {activeResident.id} માટે કોઈ મહેમાન રજીસ્ટર કરશે, ત્યારે આ સ્ક્રીન પર એક પોપ-અપ ઓટોમેટીક ખુલશે અને રીંગટોન વાગશે. તમે લિસ્ટમાં ઉમેરેલા અન્ય ૨ નંબરો પરથી પણ આ જ એક લીંક થી લોગીન થઈ શકશો.
        </div>
      </div>
    </div>
  );
}
