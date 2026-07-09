import React, { useState } from "react";
import { EmergencyContact } from "../types";
import { Phone, Plus, Trash2, Search, FileText, CheckCircle } from "lucide-react";

interface ImportantContactsProps {
  contacts: EmergencyContact[];
  onAddContact: (contact: { category: string; name: string; phone: string }) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  userRole: "security" | "resident" | "admin";
}

const CATEGORIES = [
  "સફાઇ કામદાર (Sweeper)",
  "દુધવાળા (Milkman)",
  "પ્લમ્બર (Plumber)",
  "છાપાવાળા (Newspaper)",
  "કેબલ કનેકશન (Cable TV)",
  "વાઇફાઇ વાળા (Wi-Fi)",
  "રસોઇ કરવા વાળા (Cook)",
  "ગાડી સાફ કરવા વાળા (Car Cleaner)",
  "સીક્યોરીટી (Security)",
  "લીફ્ટ મેન્ટેનન્શ (Lift Service)",
  "સોલાર વાળા (Solar Panel)",
  "માળી (Gardener)",
  "અન્ય (Other)"
];

export default function ImportantContacts({ contacts, onAddContact, onDeleteContact, userRole }: ImportantContactsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Can only add/delete if resident or admin
  const canEdit = userRole === "resident" || userRole === "admin";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;

    setLoading(true);
    const categoryName = selectedCategory.startsWith("અન્ય") && customCategory ? customCategory : selectedCategory;
    
    try {
      await onAddContact({
        category: categoryName,
        name: newName,
        phone: newPhone
      });
      setNewName("");
      setNewPhone("");
      setCustomCategory("");
      setShowAddForm(false);
      setSuccessMsg("નંબર સફળતાપૂર્વક એડ થઈ ગયો છે!");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      alert("ભૂલ થઈ: " + err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("શું તમે ખરેખર આ સંપર્ક નંબર કાઢી નાખવા માંગો છો?")) {
      try {
        await onDeleteContact(id);
      } catch (err) {
        alert("ભૂલ થઈ: " + err);
      }
    }
  };

  const filteredContacts = contacts.filter(contact => {
    const searchLower = searchTerm.toLowerCase();
    return (
      contact.name.toLowerCase().includes(searchLower) ||
      contact.phone.includes(searchLower) ||
      contact.category.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100" id="important-contacts-panel">
      {/* Header */}
      <div className="bg-slate-950 px-4 py-3.5 text-white flex justify-between items-center shrink-0 border-b border-slate-800">
        <div>
          <h2 className="font-display font-bold text-sm">અગત્યના સંપર્ક નંબર</h2>
          <p className="text-[9px] text-emerald-400 font-sans tracking-wide font-semibold">Emergency & Utility Directory</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 p-1.5 rounded-lg transition-all cursor-pointer"
            title="નવો સંપર્ક ઉમેરો"
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto p-3">
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-2.5 rounded-xl text-xs mb-3 flex items-center gap-1.5 shadow-sm animate-pulse">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}

        {/* Add Form Block */}
        {showAddForm && (
          <form onSubmit={handleSubmit} className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-3 mb-4 animate-fadeIn">
            <h3 className="text-xs font-bold text-emerald-800 mb-2.5 flex items-center gap-1.5 border-b border-emerald-100 pb-1">
              <FileText className="w-3.5 h-3.5" />
              નવો સંપર્ક નંબર ઉમેરો
            </h3>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-[10px] text-emerald-900 font-semibold mb-1">પ્રકાર (Category) *</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-2 border border-emerald-200 rounded bg-white text-gray-800 outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {CATEGORIES.map((cat, idx) => (
                    <option key={idx} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {selectedCategory.startsWith("અન્ય") && (
                <div>
                  <label className="block text-[10px] text-emerald-900 font-semibold mb-1">કસ્ટમ પ્રકારનું નામ *</label>
                  <input
                    type="text"
                    required
                    placeholder="દા.ત. વાયરમેન"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full p-2 border border-emerald-200 rounded bg-white outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] text-emerald-900 font-semibold mb-1">વ્યક્તિ / દુકાનનું નામ *</label>
                <input
                  type="text"
                  required
                  placeholder="નામ લખો"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2 border border-emerald-200 rounded bg-white outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] text-emerald-900 font-semibold mb-1">મોબાઇલ નંબર *</label>
                <input
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  placeholder="10 આંકડાનો મોબાઇલ નંબર"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))}
                  className="w-full p-2 border border-emerald-200 rounded bg-white outline-none font-mono focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="flex gap-2 pt-1.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-1.5 rounded transition-all text-xs cursor-pointer shadow-sm"
                >
                  {loading ? "સેવ થઈ રહ્યું છે..." : "સેવ કરો (Save)"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-1.5 px-3 rounded transition-all text-xs cursor-pointer"
                >
                  બંધ કરો
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Search Input */}
        <div className="relative mb-3.5 shrink-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="કોન્ટેક્ટ શોધો (નામ, કેટેગરી કે નંબર)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8.5 pr-3 py-2 border border-gray-200 rounded-xl bg-gray-50/50 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        {/* Contacts Directory List */}
        {filteredContacts.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-xs">
            આ નામ અથવા વિગતનો કોઈ નંબર મળ્યો નથી.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between p-2.5 bg-gray-50 border border-gray-200 hover:border-emerald-300 rounded-xl transition-all"
              >
                <div className="flex-1 min-w-0 pr-2">
                  <span className="inline-block bg-emerald-50 text-emerald-800 border border-emerald-100 font-semibold text-[9px] px-1.5 py-0.5 rounded-full mb-1">
                    {contact.category}
                  </span>
                  <h4 className="text-xs font-bold text-gray-800 truncate">{contact.name}</h4>
                  <p className="text-[10px] font-mono font-medium text-gray-500 mt-0.5 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                    {contact.phone}
                  </p>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`tel:${contact.phone}`}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-full transition-all flex items-center justify-center shadow-sm"
                    title={`કૉલ કરો: ${contact.phone}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  {canEdit && (
                    <button
                      onClick={() => handleDelete(contact.id)}
                      className="bg-red-50 hover:bg-red-100 text-red-500 p-2 rounded-full transition-all border border-red-100"
                      title="કાઢી નાખો"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
