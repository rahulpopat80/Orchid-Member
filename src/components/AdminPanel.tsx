import React, { useState } from "react";
import { FlatData, VisitorLog } from "../types";
import ResidentList from "./ResidentList";
import { 
  Users, Shield, FileText, ClipboardList, Database, Trash2, 
  Search, RefreshCw, Layers, CheckCircle2, XCircle, AlertOctagon, HelpCircle 
} from "lucide-react";

interface AdminPanelProps {
  flats: Record<string, FlatData>;
  visitorLogs: VisitorLog[];
  onImportExcel: () => Promise<void>;
  onResetPassword: (flatId: string) => Promise<{ defaultPassword: string }>;
  onClearLogs: () => Promise<void>;
}

export default function AdminPanel({ flats, visitorLogs, onImportExcel, onResetPassword, onClearLogs }: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<"movement" | "residents">("movement");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [logsClearing, setLogsClearing] = useState(false);

  // Statistics
  const totalFlats = Object.keys(flats).length;
  const populatedFlatsCount = Object.values(flats).filter(f => f.ownerName).length;
  const changedPasswordCount = Object.values(flats).filter(f => f.passwordChanged).length;
  
  const todayLogs = visitorLogs;
  const approvedCount = todayLogs.filter(l => l.status === "approved").length;
  const waitingCount = todayLogs.filter(l => l.status === "waiting").length;
  const rejectedCount = todayLogs.filter(l => l.status === "rejected" || l.status === "timeout").length;

  const handleClearLogs = async () => {
    if (confirm("શું તમે ખરેખર સોસાયટીના તમામ મુલાકાતીઓના રેકોર્ડ સાફ કરવા માંગો છો? આ પ્રક્રિયા પાછી ખેંચી શકાશે નહીં.")) {
      setLogsClearing(true);
      try {
        await onClearLogs();
        alert("તમામ મુલાકાતીઓના રેકોર્ડ સાફ કરવામાં આવ્યા છે.");
      } catch (e) {
        alert("રેકોર્ડ કાઢી નાખવામાં ભૂલ થઈ: " + e);
      } finally {
        setLogsClearing(false);
      }
    }
  };

  // Filter logs based on search terms and category selector
  const filteredLogs = todayLogs.filter(log => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      log.name.toLowerCase().includes(searchLower) ||
      (log.phone && log.phone.includes(searchLower)) ||
      log.flatId.toLowerCase().includes(searchLower) ||
      (log.purpose && log.purpose.toLowerCase().includes(searchLower));

    const matchesCategory = selectedCategory === "ALL" || log.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100" id="admin-panel">
      {/* Admin Panel Header */}
      <div className="bg-slate-950 text-white px-4 py-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500 p-1.5 rounded-lg">
            <Shield className="w-4 h-4 text-slate-950" />
          </div>
          <div>
            <h2 className="text-xs font-bold leading-tight font-display">ઓર્કિડ એડમિન પેનલ (Super Admin)</h2>
            <p className="text-[9px] text-emerald-400 font-mono tracking-wider font-semibold">SOCIETY MASTER DASHBOARD</p>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 font-medium">
          કુલ સભ્યો: <span className="font-bold text-emerald-400">{populatedFlatsCount}/{totalFlats}</span>
        </div>
      </div>

      {/* Analytics Bento Grid Bar */}
      <div className="bg-slate-900 text-white p-3 grid grid-cols-4 gap-2 text-center shrink-0 border-b border-slate-800">
        <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/50">
          <p className="text-[8px] text-slate-400 font-semibold font-sans uppercase tracking-wider">કુલ મુલાકાતી</p>
          <p className="text-xs font-mono font-bold text-white mt-0.5">{todayLogs.length}</p>
        </div>
        <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/50">
          <p className="text-[8px] text-slate-400 font-semibold font-sans uppercase tracking-wider">મંજૂર થયેલ</p>
          <p className="text-xs font-mono font-bold text-emerald-400 mt-0.5">{approvedCount}</p>
        </div>
        <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/50">
          <p className="text-[8px] text-slate-400 font-semibold font-sans uppercase tracking-wider">વેઇટિંગ</p>
          <p className="text-xs font-mono font-bold text-amber-400 mt-0.5">{waitingCount}</p>
        </div>
        <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/50">
          <p className="text-[8px] text-slate-400 font-semibold font-sans uppercase tracking-wider">નકારેલ</p>
          <p className="text-xs font-mono font-bold text-rose-400 mt-0.5">{rejectedCount}</p>
        </div>
      </div>

      {/* Admin Menu Switcher Navigation Tabs */}
      <div className="bg-slate-100 p-1.5 flex gap-1 border-b border-slate-200 shrink-0">
        <button
          onClick={() => setActiveSubTab("movement")}
          className={`flex-1 py-2 rounded-lg text-[10px] font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === "movement"
              ? "bg-white text-slate-950 shadow-xs border border-slate-200"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          હલચલ રજીસ્ટર (Live Movement)
        </button>
        <button
          onClick={() => setActiveSubTab("residents")}
          className={`flex-1 py-2 rounded-lg text-[10px] font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === "residents"
              ? "bg-white text-slate-950 shadow-xs border border-slate-200"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          સભ્યો પાસવર્ડ મેનેજમેન્ટ
        </button>
      </div>

      {/* Main panel scroll container */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeSubTab === "movement" ? (
          /* SUBTAB 1: LIVE MOVEMENT TIMER / LOG REGISTER */
          <div className="space-y-3 h-full flex flex-col min-h-0">
            {/* Filter controls */}
            <div className="space-y-1.5 shrink-0">
              <div className="flex gap-1.5">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="flex-1 p-2.5 border border-gray-200 rounded-xl bg-gray-50 text-[10px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="ALL">બધા મુલાકાતીઓ (All)</option>
                  <option value="મુલાકાતી">મુલાકાતી (Visitors)</option>
                  <option value="સગા સબંધી">સગા સબંધી (Relatives)</option>
                  <option value="કુરીયર વાળા">કુરીયર (Courier)</option>
                  <option value="ઓનલાઇન શોપીંગ વાળા">ઓનલાઇન શોપીંગ</option>
                  <option value="દુધવાળા">દુધવાળા (Milkmen)</option>
                  <option value="સફાઇ વાળા">સફાઇ વાળા (Sweepers)</option>
                </select>

                <button
                  onClick={handleClearLogs}
                  disabled={logsClearing || todayLogs.length === 0}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 hover:border-rose-300 font-bold px-3.5 py-1.5 rounded-xl text-[10px] flex items-center gap-1 cursor-pointer disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 transition-all"
                  title="બધા લોગ સાફ કરો"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  સાફ કરો
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="નામ, ફ્લેટ નંબર કે મોબાઇલથી લાઈવ સર્ચ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8.5 pr-3 py-2 border border-gray-200 rounded-xl bg-gray-50/50 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Logs list directory */}
            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {filteredLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  કોઈ મુલાકાતી નોંધાયેલ નથી અથવા શોધ પરિણામ શૂન્ય છે.
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const isPending = log.status === "waiting";
                  const isApproved = log.status === "approved";
                  const isRejected = log.status === "rejected";
                  const isTimeout = log.status === "timeout";

                  return (
                    <div
                      key={log.id}
                      className="p-3 bg-gray-50 border border-gray-200 rounded-xl hover:border-slate-300 transition-all"
                    >
                      <div className="flex gap-3">
                        {/* Visitor Picture Capture Thumbnail */}
                        <div className="w-12 h-12 rounded-lg bg-zinc-800 overflow-hidden shrink-0 border border-gray-200 flex items-center justify-center">
                          {log.photo ? (
                            <img 
                              src={log.photo} 
                              alt="Visitor thumbnail" 
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover" 
                            />
                          ) : (
                            <HelpCircle className="w-5 h-5 text-gray-500" />
                          )}
                        </div>

                        {/* Details content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="inline-block bg-slate-900 text-white font-mono font-bold text-[10px] px-1.5 py-0.5 rounded">
                              ફ્લેટ {log.flatId}
                            </span>
                            <span className="text-[9px] text-gray-400 font-mono font-bold">{log.arrivalTime}</span>
                          </div>

                          <h4 className="text-xs font-bold text-gray-800 mt-1 truncate">
                            {log.name}
                          </h4>

                          {log.phone && (
                            <p className="text-[10px] font-mono text-gray-500">{log.phone}</p>
                          )}

                          <div className="flex items-center gap-1.5 mt-1.5">
                            <span className="text-[9px] bg-slate-100 border border-gray-200 text-slate-700 font-bold px-1.5 py-0.5 rounded-full">
                              {log.category}
                            </span>

                            {/* Status label */}
                            {isApproved && (
                              <span className="text-[9px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                મંજૂર
                              </span>
                            )}
                            {isPending && (
                              <span className="text-[9px] bg-blue-50 border border-blue-200 text-blue-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 animate-pulse">
                                <RefreshCw className="w-2.5 h-2.5 text-blue-600 animate-spin-slow" />
                                કોલ ચાલુ છે...
                              </span>
                            )}
                            {isRejected && (
                              <span className="text-[9px] bg-red-50 border border-red-200 text-red-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                                <XCircle className="w-3 h-3 text-red-600" />
                                અસ્વીકાર
                              </span>
                            )}
                            {isTimeout && (
                              <span className="text-[9px] bg-amber-50 border border-amber-200 text-amber-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                                <AlertOctagon className="w-3 h-3 text-amber-600" />
                                ઉત્તર મળ્યો નથી
                              </span>
                            )}
                          </div>

                          {log.resolvedBy && (
                            <p className="text-[9px] text-gray-400 font-medium mt-1">
                              નિર્ણય: <span className="font-bold text-gray-500">{log.resolvedBy}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* SUBTAB 2: RESIDENT DIRECTORY (PASSWORD RESET TOOL) */
          <div className="h-full flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto">
              <ResidentList
                flats={flats}
                onImportExcel={onImportExcel}
                userRole="admin"
                onResetPassword={onResetPassword}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
