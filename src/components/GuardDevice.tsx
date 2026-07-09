import React, { useState, useEffect } from "react";
import { FlatData, VisitorCategory, VisitorLog, WingType } from "../types";
import CameraCapture from "./CameraCapture";
import { Phone, Users, Shield, Send, CheckCircle2, AlertCircle, XCircle, Clock } from "lucide-react";
import { startOutgoingRing, stopAllSounds, playSuccessChime, playDeclineBuzz } from "../utils/audio";

interface GuardDeviceProps {
  flats: Record<string, FlatData>;
  onCheckIn: (visitor: {
    flatId: string;
    name: string;
    phone: string;
    photo: string | null;
    category: VisitorCategory;
    purpose: string;
  }) => Promise<{ success: boolean; visitorLog: VisitorLog; alertTriggered: boolean }>;
}

export default function GuardDevice({ flats, onCheckIn }: GuardDeviceProps) {
  // Flat number picker state
  const [selectedWing, setSelectedWing] = useState<WingType>("A");
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [selectedFlatNum, setSelectedFlatNum] = useState<number>(1);
  
  // Visitor Form state
  const [category, setCategory] = useState<VisitorCategory>("મુલાકાતી");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [purpose, setPurpose] = useState("");

  // System states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<{
    visitorLogId: string;
    flatId: string;
    countdown: number;
    status: "waiting" | "approved" | "rejected" | "timeout";
    residentContacts: {
      ownerName: string;
      ownerPhone: string;
      familyMembers: { name: string; phone: string }[];
    } | null;
  } | null>(null);

  // Derive flat ID based on picker
  const currentFlatId = `${selectedWing}-${selectedFloor}${selectedFlatNum.toString().padStart(2, "0")}`;

  // Guest categories
  const CATEGORIES: { label: string; value: VisitorCategory; desc: string }[] = [
    { label: "મુલાકાતી (Visitor)", value: "મુલાકાતી", desc: "નામ, મોબાઇલ અને ફોટો ફરજીયાત" },
    { label: "સગા સબંધી (Relative)", value: "સગા સબંધી", desc: "નામ, મોબાઇલ અને ફોટો ફરજીયાત" },
    { label: "કુરીયર વાળા (Courier)", value: "કુરીયર વાળા", desc: "નામ, મોબાઇલ અને ફોટો ફરજીયાત" },
    { label: "ઓનલાઇન શોપીંગ (Online)", value: "ઓનલાઇન શોપીંગ વાળા", desc: "નામ, મોબાઇલ અને ફોટો ફરજીયાત" },
    { label: "દુધવાળા (Milkman) 🥛", value: "દુધવાળા", desc: "ડાયરેક્ટ એન્ટ્રી - વિગત જરૂરી નથી" },
    { label: "સફાઇ વાળા (Cleaner) 🧹", value: "સફાઇ વાળા", desc: "ડાયરેક્ટ એન્ટ્રી - વિગત જરૂરી નથી" }
  ];

  // Exempt categories do not require details
  const isExempt = category === "દુધવાળા" || category === "સફાઇ વાળા";

  // Polling interval if we have an active waiting call
  useEffect(() => {
    let intervalId: any = null;

    if (activeCall && activeCall.status === "waiting") {
      // Outgoing Ringback audio sound
      startOutgoingRing();

      // Poll status every 1.5 seconds
      intervalId = setInterval(async () => {
        try {
          const response = await fetch(`/api/visitors/status/${activeCall.visitorLogId}`);
          if (response.ok) {
            const data = await response.json();
            
            // Check if status changed
            if (data.status !== "waiting") {
              stopAllSounds();
              if (data.status === "approved") {
                playSuccessChime();
              } else {
                playDeclineBuzz();
              }
              setActiveCall(prev => prev ? { 
                ...prev, 
                status: data.status,
                residentContacts: data.residentContacts
              } : null);
            }
          }
        } catch (err) {
          console.error("Polling error", err);
        }

        // Handle countdown decrement
        setActiveCall(prev => {
          if (!prev) return null;
          if (prev.countdown <= 1 && prev.status === "waiting") {
            // Out of time! Trigger system timeout
            stopAllSounds();
            playDeclineBuzz();
            
            // Notify server about timeout
            fetch("/api/visitors/timeout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: prev.visitorLogId, flatId: prev.flatId })
            });

            return { ...prev, countdown: 0, status: "timeout" };
          }
          return { ...prev, countdown: prev.countdown - 1 };
        });

      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      stopAllSounds();
    };
  }, [activeCall?.visitorLogId, activeCall?.status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!isExempt) {
      if (!name.trim()) {
        setErrorMsg("મહેરબાની કરીને મહેમાનનું નામ દાખલ કરો.");
        document.getElementById("camera-section")?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (!phone.trim() || phone.length !== 10) {
        setErrorMsg("મહેરબાની કરીને 10-આંકડાનો સાચો મોબાઇલ નંબર દાખલ કરો.");
        return;
      }
      if (!photo) {
        setErrorMsg("મહેમાનનો ફોટો પાડવો ફરજીયાત છે.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await onCheckIn({
        flatId: currentFlatId,
        name: isExempt ? category : name,
        phone: isExempt ? "" : phone,
        photo: isExempt ? null : photo,
        category: category,
        purpose: purpose || `${category} ની સામાન્ય મુલાકાત`
      });

      if (res.success) {
        // Success
        if (res.alertTriggered) {
          // Trigger the intercom calling countdown screen (25 seconds)
          setActiveCall({
            visitorLogId: res.visitorLog.id,
            flatId: currentFlatId,
            countdown: 25,
            status: "waiting",
            residentContacts: null
          });
        } else {
          // Exempt guest is instantly approved
          playSuccessChime();
          alert(`${category} ની એન્ટ્રી મંજૂર થઈ ગઈ છે! (ડાયરેક્ટ ગેટ પાસ)`);
          resetForm();
        }
      } else {
        setErrorMsg("ચેક-ઇન નિષ્ફળ ગયું.");
      }
    } catch (err: any) {
      setErrorMsg("સર્વર સાથે જોડાણ થઈ શક્યું નથી: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setPhoto(null);
    setPurpose("");
    setErrorMsg(null);
    setActiveCall(null);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100" id="guard-device-panel">
      {/* Device Header */}
      <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between shrink-0 border-b border-slate-850">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-500 p-1.5 rounded-lg shadow-sm">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-xs font-bold leading-tight font-display text-white">ઓર્કિડ હાઇટ્સ સિક્યોરિટી</h2>
            <p className="text-[9px] text-slate-400 font-mono tracking-wider">GATE ENTRY TERMINAL</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] bg-slate-800 text-emerald-400 border border-slate-700 font-bold px-2.5 py-0.5 rounded-full">
            ● ઓનલાઇન લોગિન
          </span>
        </div>
      </div>

      {/* Main Screen Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeCall ? (
          /* INTERCOM ALERT COUNTDOWN CALLING SCREEN */
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[300px] text-center animate-fadeIn">
            {activeCall.status === "waiting" ? (
              <>
                <div className="relative mb-5">
                  <div className="w-16 h-16 bg-blue-100 border-2 border-blue-400 rounded-full flex items-center justify-center text-blue-600 animate-pulse">
                    <Phone className="w-8 h-8" />
                  </div>
                  <div className="absolute -top-1 -right-1 bg-red-500 text-white font-mono text-[10px] font-bold w-6 h-6 rounded-full flex items-center justify-center animate-ping" />
                  <div className="absolute -top-1 -right-1 bg-red-500 text-white font-mono text-[10px] font-bold w-6 h-6 rounded-full flex items-center justify-center">
                    {activeCall.countdown}
                  </div>
                </div>

                <span className="text-[10px] bg-blue-50 text-blue-800 font-bold border border-blue-200 px-2.5 py-1 rounded-full mb-2 uppercase tracking-wide font-mono">
                  INTERCOM CALL ACTIVE
                </span>

                <h3 className="text-sm font-bold text-slate-800">
                  ફ્લેટ {activeCall.flatId} ને ઘંટડી વાગી રહી છે...
                </h3>
                <p className="text-[11px] text-gray-500 max-w-xs mt-1 leading-relaxed">
                  ફ્લેટના રજિસ્ટર્ડ સભ્યોના મોબાઇલ પર રિંગટોન વાગી રહી છે. મહેરબાની કરીને પ્રતિક્રિયાની રાહ જુઓ.
                </p>

                {/* Visitor details card */}
                <div className="bg-white border border-gray-200 rounded-xl p-2.5 mt-4 w-full text-left text-[11px] space-y-1">
                  <p className="text-gray-400 font-semibold text-[9px] uppercase tracking-wider">VISITOR DETAIL</p>
                  <p className="text-slate-800 font-bold">નામ: <span className="font-semibold">{name}</span></p>
                  <p className="text-slate-800">પ્રકાર: <span className="font-semibold text-blue-600">{category}</span></p>
                  <p className="text-slate-800">મુલાકાત હેતુ: <span className="font-medium">{purpose || "મળવા માટે"}</span></p>
                </div>
              </>
            ) : activeCall.status === "approved" ? (
              <div className="animate-fadeIn">
                <div className="w-16 h-16 bg-emerald-100 border border-emerald-400 text-emerald-600 rounded-full flex items-center justify-center mb-4 mx-auto shadow-sm">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                  મંજૂર કરેલ છે (Approved)
                </span>
                <h3 className="text-sm font-bold text-emerald-800 mt-3">
                  પ્રવેશ મંજૂર! મહેમાન અંદર જઈ શકે છે.
                </h3>
                {activeCall.resolvedBy && (
                  <p className="text-[10px] text-slate-500 mt-1">
                    નિર્યાત કર્તા: <span className="font-bold">{activeCall.resolvedBy}</span>
                  </p>
                )}
                <button
                  onClick={resetForm}
                  className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  આગામી મહેમાન (Next Visitor)
                </button>
              </div>
            ) : (
              /* DECLINED OR TIMEOUT - DIRECT PHONE DIALPAD FALLBACK */
              <div className="animate-fadeIn w-full">
                <div className="w-16 h-16 bg-red-100 border border-red-400 text-red-600 rounded-full flex items-center justify-center mb-4 mx-auto shadow-sm">
                  <XCircle className="w-10 h-10" />
                </div>
                <span className="text-xs bg-red-50 text-red-800 border border-red-200 font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                  {activeCall.status === "rejected" ? "અસ્વીકાર થયેલ છે" : "સમય મર્યાદા સમાપ્ત (No Response)"}
                </span>

                <h3 className="text-sm font-bold text-red-800 mt-3 px-2">
                  {activeCall.status === "rejected" 
                    ? "ફ્લેટ સભ્યએ પ્રવેશ નકારી કાઢ્યો છે." 
                    : "સભ્યે ઘંટડી ઉપાડી નથી (Time-out)."}
                </h3>
                
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed px-4">
                  મોબાઇલ સ્ક્રીન પર ફ્લેટ ધારકનો સંપર્ક નંબર ઓટોમેટીક આવી ગયો છે. કૃપા કરીને સીધો ફોન કરો.
                </p>

                {/* Direct calling panel for Guard */}
                {flats[activeCall.flatId] && (
                  <div className="bg-white border-2 border-red-100 rounded-2xl p-4 mt-5 shadow-xs text-left">
                    <h4 className="text-xs font-bold text-slate-800 border-b border-gray-100 pb-1.5 flex items-center gap-1">
                      <Clock className="w-4 h-4 text-red-500" />
                      સભ્ય સંપર્ક ડાયરી (Direct Call Sheet)
                    </h4>
                    
                    <div className="space-y-3 mt-3 text-xs">
                      {/* Owner call */}
                      {flats[activeCall.flatId].ownerName ? (
                        <div className="flex items-center justify-between bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                          <div>
                            <p className="font-bold text-slate-800">{flats[activeCall.flatId].ownerName}</p>
                            <p className="text-[10px] text-gray-500 font-mono mt-0.5">{flats[activeCall.flatId].ownerPhone}</p>
                          </div>
                          <a
                            href={`tel:${flats[activeCall.flatId].ownerPhone}`}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all text-[11px] shadow-sm"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            કૉલ કરો
                          </a>
                        </div>
                      ) : (
                        <p className="text-gray-400 italic text-center text-[10px] py-1">આ ફ્લેટમાં કોઈ મુખ્ય સભ્યની વિગતો નથી.</p>
                      )}

                      {/* Family members call */}
                      {flats[activeCall.flatId].familyMembers && flats[activeCall.flatId].familyMembers.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[10px] font-bold text-gray-400">પરિવારના અન્ય સભ્યો:</p>
                          {flats[activeCall.flatId].familyMembers.map((member, index) => (
                            <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded-xl border border-gray-200">
                              <div>
                                <p className="font-bold text-slate-700">{member.name}</p>
                                <p className="text-[10px] text-gray-500 font-mono mt-0.5">{member.phone}</p>
                              </div>
                              <a
                                href={`tel:${member.phone}`}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1 rounded-lg flex items-center gap-1 transition-all text-[10px] shadow-sm"
                              >
                                <Phone className="w-3 h-3" />
                                કૉલ કરો
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <button
                  onClick={resetForm}
                  className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  ચાર્ટ બંધ કરો અને નવો એન્ટ્રી ફોર્મ ખોલો
                </button>
              </div>
            )}
          </div>
        ) : (
          /* VISITOR CHECK-IN FORM */
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span className="font-medium">{errorMsg}</span>
              </div>
            )}

            {/* Flat Selection */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <label className="text-xs font-bold text-slate-800 block mb-2 flex items-center gap-1">
                <Shield className="w-4 h-4 text-slate-700" />
                મુલાકાતી ક્યાં જશે? (Select Flat Location) *
              </label>
              
              <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
                {/* Wing */}
                <div>
                  <label className="block text-[10px] text-gray-400 mb-1">વિંગ (Wing)</label>
                  <select
                    value={selectedWing}
                    onChange={(e) => setSelectedWing(e.target.value as WingType)}
                    className="w-full p-2 border border-slate-200 rounded bg-white text-slate-800 outline-none focus:ring-1 focus:ring-emerald-500 font-bold"
                  >
                    <option value="A">વિંગ A</option>
                    <option value="B">વિંગ B</option>
                  </select>
                </div>

                {/* Floor */}
                <div>
                  <label className="block text-[10px] text-gray-400 mb-1">માળ (Floor)</label>
                  <select
                    value={selectedFloor}
                    onChange={(e) => setSelectedFloor(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded bg-white text-slate-800 outline-none focus:ring-1 focus:ring-emerald-500 font-mono font-bold"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((floor) => (
                      <option key={floor} value={floor}>{floor} માળ</option>
                    ))}
                  </select>
                </div>

                {/* Flat number (01 to 04) */}
                <div>
                  <label className="block text-[10px] text-gray-400 mb-1">ફ્લેટ નંબર (Flat)</label>
                  <select
                    value={selectedFlatNum}
                    onChange={(e) => setSelectedFlatNum(Number(e.target.value))}
                    className="w-full p-2 border border-slate-200 rounded bg-white text-slate-800 outline-none focus:ring-1 focus:ring-emerald-500 font-mono font-bold"
                  >
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num}>
                        {num.toString().padStart(2, "0")} નંબર
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-2.5 bg-white px-2 py-1.5 rounded-lg border border-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-between">
                <span>નિયુક્ત ફ્લેટ આઇડી:</span>
                <span className="text-emerald-700 text-xs font-mono tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  {currentFlatId}
                </span>
              </div>
            </div>

            {/* Guest Category Selection */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-2">
                મુલાકાતીનો પ્રકાર પસંદ કરો (Visitor Category) *
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCategory(cat.value);
                      setErrorMsg(null);
                    }}
                    className={`p-2 rounded-xl border text-left flex flex-col transition-all cursor-pointer ${
                      category === cat.value
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-md ring-1 ring-emerald-600 font-semibold"
                        : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <span className="text-[11px] font-bold">{cat.label}</span>
                    <span className={`text-[8px] ${category === cat.value ? "text-emerald-100" : "text-gray-400"} mt-0.5`}>
                      {cat.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional input fields */}
            {isExempt ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-[11px] leading-relaxed animate-fadeIn">
                <span className="font-bold flex items-center gap-1 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ડાયરેક્ટ ગેટ એન્ટ્રી પાસ:
                </span>
                {category} માટે મોબાઇલ નંબર, ફોટોગ્રાફ કે પરિવારની મંજૂરી મેળવવી ફરજિયાત નથી. "ઓકે" આપતાં જ એન્ટ્રી સેવ થઈ જશે.
              </div>
            ) : (
              <div className="space-y-3.5 animate-fadeIn">
                {/* Guest Name input */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">મહેમાનનું નામ (Visitor Name) *</label>
                  <input
                    type="text"
                    required
                    placeholder="નામ દાખલ કરો"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50/50 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-gray-800"
                  />
                </div>

                {/* Guest Mobile input */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">મહેમાનનો મોબાઇલ નંબર (Mobile No) *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    placeholder="10 આંકડાનો મોબાઇલ નંબર"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    className="w-full p-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50/50 font-mono outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-gray-800"
                  />
                </div>

                {/* Camera Photo capture */}
                <CameraCapture
                  onCapture={(photoData) => setPhoto(photoData)}
                  savedPhoto={photo}
                  onClear={() => setPhoto(null)}
                />
              </div>
            )}

            {/* Purpose Input (Always optional) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">મહેમાનની મુલાકાત બદલનું કારણ (Purpose of Visit)</label>
              <input
                type="text"
                placeholder="દા.ત. ડિલિવરી માટે, સામાન્ય મુલાકાત"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full p-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50/50 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-gray-800"
              />
            </div>

            {/* Check-in Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer disabled:bg-slate-400"
            >
              <Send className="w-3.5 h-3.5" />
              {loading ? "એન્ટ્રી સેવ થઈ રહી છે..." : "ઓકે / રજીસ્ટર કરો (Submit Check-in)"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
