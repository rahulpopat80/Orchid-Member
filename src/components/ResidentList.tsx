import React, { useState } from "react";
import { FlatData, WingType } from "../types";
import { Search, Users, Phone, Upload, CheckCircle, FileSpreadsheet, Key } from "lucide-react";

interface ResidentListProps {
  flats: Record<string, FlatData>;
  onImportExcel: () => Promise<void>;
  userRole: "security" | "resident" | "admin";
  onResetPassword?: (flatId: string) => Promise<{ defaultPassword: string }>;
}

export default function ResidentList({ flats, onImportExcel, userRole, onResetPassword }: ResidentListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWing, setSelectedWing] = useState<WingType | "ALL">("ALL");
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<Record<string, string>>({});

  const flatList = Object.values(flats).sort((a, b) => {
    if (a.wing !== b.wing) return a.wing.localeCompare(b.wing);
    return Number(a.number) - Number(b.number);
  });

  const handleImport = async () => {
    setImporting(true);
    try {
      await onImportExcel();
      setImportSuccess("સોસાયટી એક્સેલ શીટ સફળતાપૂર્વક અપલોડ અને મર્જ થઈ ગઈ છે! તમામ 96 ફ્લેટના સભ્યોના મોબાઇલ નંબર અને નામ અપડેટ થઈ ગયા છે.");
      setTimeout(() => setImportSuccess(null), 8000);
    } catch (e) {
      alert("એક્સેલ ઈમ્પોર્ટમાં ભૂલ થઈ: " + e);
    } finally {
      setImporting(false);
    }
  };

  const handleResetPass = async (flatId: string) => {
    if (!onResetPassword) return;
    if (confirm(`શું તમે ફ્લેટ ${flatId} નો પાસવર્ડ રીસેટ કરીને ડિફોલ્ટ (Admin123) કરવા માંગો છો?`)) {
      try {
        const res = await onResetPassword(flatId);
        setResetMessage(prev => ({ ...prev, [flatId]: `રીસેટ સફળ! પાસવર્ડ: ${res.defaultPassword}` }));
        setTimeout(() => {
          setResetMessage(prev => {
            const updated = { ...prev };
            delete updated[flatId];
            return updated;
          });
        }, 5000);
      } catch (err) {
        alert("ભૂલ થઈ: " + err);
      }
    }
  };

  const filteredFlats = flatList.filter(flat => {
    const searchLower = searchTerm.toLowerCase();
    const wingMatch = selectedWing === "ALL" || flat.wing === selectedWing;
    const nameMatch = flat.ownerName.toLowerCase().includes(searchLower);
    const phoneMatch = flat.ownerPhone.includes(searchLower);
    const flatNumMatch = flat.id.toLowerCase().includes(searchLower) || flat.number.includes(searchLower);
    const familyMatch = flat.familyMembers.some(f => 
      f.name.toLowerCase().includes(searchLower) || f.phone.includes(searchLower)
    );

    return wingMatch && (nameMatch || phoneMatch || flatNumMatch || familyMatch);
  });

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100" id="resident-list-panel">
      {/* Header */}
      <div className="bg-slate-950 px-4 py-3.5 text-white flex justify-between items-center shrink-0 border-b border-slate-800">
        <div>
          <h2 className="font-display font-bold text-sm">ફ્લેટ ધારકોની યાદી</h2>
          <p className="text-[9px] text-emerald-400 font-sans tracking-wide font-semibold">Orchid Heights Resident Master</p>
        </div>
        <Users className="w-4 h-4 text-emerald-400" />
      </div>

      {/* Main Container */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col">
        {/* Excel Import Simulation Tool (For Admin and general setup) */}
        <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-3 mb-3.5 shrink-0">
          <div className="flex items-start gap-2.5">
            <div className="bg-emerald-100 p-2 rounded-lg text-emerald-800 shrink-0 border border-emerald-200">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xs font-bold text-emerald-900">મોબાઇલ નંબર લિસ્ટ ઓટો-અપલોડ</h3>
              <p className="text-[10px] text-emerald-800 mt-0.5 font-medium leading-relaxed">
                એક્સેલ (.xlsx / .csv) ફાઇલ અપલોડ કરીને તમામ 96 ફ્લેટ ધારકોના નામો અને મોબાઇલ નંબરો સેકન્ડોમાં ઓટો-ઈમ્પોર્ટ કરો.
              </p>
            </div>
          </div>

          <button
            onClick={handleImport}
            disabled={importing}
            className="w-full mt-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer disabled:bg-slate-300"
          >
            <Upload className="w-3.5 h-3.5" />
            {importing ? "એક્સેલ ડેટા ઈમ્પોર્ટ થઈ રહ્યો છે..." : "સોસાયટી મેમ્બર લિસ્ટ એક્સેલ અપલોડ કરો"}
          </button>

          {importSuccess && (
            <div className="bg-emerald-100 border border-emerald-200 text-emerald-900 text-[10px] p-2.5 rounded-lg mt-2.5 flex items-start gap-1.5 leading-normal animate-fadeIn font-medium">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{importSuccess}</span>
            </div>
          )}
        </div>

        {/* Filters and Search */}
        <div className="space-y-2 mb-3 shrink-0">
          <div className="flex gap-1.5">
            <button
              onClick={() => setSelectedWing("ALL")}
              className={`flex-1 py-1.5 px-2.5 rounded-lg border text-[10px] font-bold text-center transition-all cursor-pointer ${
                selectedWing === "ALL" 
                  ? "bg-slate-950 border-slate-950 text-white shadow-sm" 
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              બંને વિંગ (96 બ્લોક)
            </button>
            <button
              onClick={() => setSelectedWing("A")}
              className={`flex-1 py-1.5 px-2.5 rounded-lg border text-[10px] font-bold text-center transition-all cursor-pointer ${
                selectedWing === "A" 
                  ? "bg-slate-950 border-slate-950 text-white shadow-sm" 
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              વિંગ એ (A-Wing)
            </button>
            <button
              onClick={() => setSelectedWing("B")}
              className={`flex-1 py-1.5 px-2.5 rounded-lg border text-[10px] font-bold text-center transition-all cursor-pointer ${
                selectedWing === "B" 
                  ? "bg-slate-950 border-slate-950 text-white shadow-sm" 
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              વિંગ બી (B-Wing)
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="ફ્લેટ નંબર, સભ્યનું નામ કે મોબાઇલ શોધો..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8.5 pr-3 py-2 border border-gray-200 rounded-xl bg-gray-50/50 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Directory Listing */}
        <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
          {filteredFlats.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-xs">
              આ ફિલ્ટર અથવા શોધ મુજબ કોઈ ફ્લેટ ધારક મળ્યા નથી.
            </div>
          ) : (
            filteredFlats.map((flat) => (
              <div
                key={flat.id}
                className="p-3 bg-gray-50/70 border border-gray-200 hover:border-emerald-300 rounded-xl transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block bg-emerald-50 text-emerald-800 font-mono font-bold text-[10px] px-2 py-0.5 rounded-md border border-emerald-200 mb-1.5 shadow-xs">
                      ફ્લેટ {flat.id}
                    </span>
                    {flat.ownerName ? (
                      <div>
                        <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1">
                          {flat.ownerName}
                          <span className="text-[9px] text-emerald-600 font-medium">(મુખ્ય સભ્ય)</span>
                        </h4>
                        <a
                          href={`tel:${flat.ownerPhone}`}
                          className="text-[11px] font-mono font-medium text-emerald-600 hover:underline flex items-center gap-1 mt-1"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-500" />
                          {flat.ownerPhone}
                        </a>
                      </div>
                    ) : (
                      <p className="text-[11px] text-gray-400 italic">રજિસ્ટ્રેશન બાકી છે (ખાલી)</p>
                    )}
                  </div>

                  {/* Password Reset for Admin */}
                  {userRole === "admin" && (
                    <div className="text-right flex flex-col items-end gap-1 shrink-0">
                      <button
                        onClick={() => handleResetPass(flat.id)}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-800 border border-amber-200 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="પાસવર્ડ રીસેટ કરો"
                      >
                        <Key className="w-3 h-3" />
                        રીસેટ પાસવર્ડ
                      </button>
                      
                      {resetMessage[flat.id] && (
                        <div className="bg-amber-100 border border-amber-300 text-amber-900 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded animate-pulse">
                          {resetMessage[flat.id]}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Family Members inside the flat */}
                {flat.familyMembers && flat.familyMembers.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-gray-200/50">
                    <span className="text-[9px] font-semibold text-gray-400 block mb-1">પરિવારના સભ્યો (Family Members):</span>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      {flat.familyMembers.map((member, mIdx) => (
                        <div key={mIdx} className="bg-white/80 p-1.5 rounded border border-gray-200">
                          <p className="font-bold text-gray-700 truncate">{member.name}</p>
                          <a
                            href={`tel:${member.phone}`}
                            className="text-[9px] font-mono text-emerald-600 flex items-center gap-0.5 mt-0.5"
                          >
                            <Phone className="w-2.5 h-2.5 text-emerald-500" />
                            {member.phone}
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
