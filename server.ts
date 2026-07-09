import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { FlatData, VisitorLog, EmergencyContact, VisitorCategory, WingType, FamilyMember } from "./src/types";

// Database file path
const DB_FILE = path.join(process.cwd(), "orchid_db.json");

interface DatabaseState {
  flats: Record<string, FlatData>;
  visitorLogs: VisitorLog[];
  emergencyContacts: EmergencyContact[];
}

// Helper to generate 96 flats (A-101 to A-1204, B-101 to B-1204)
function generateInitialFlats(): Record<string, FlatData> {
  const flats: Record<string, FlatData> = {};
  const wings: WingType[] = ["A", "B"];
  
  // 12 floors, 4 flats per floor (e.g., 101, 102, 103, 104, ..., 1201, 1202, 1203, 1204)
  const mockGujNames = [
    "રમેશભાઈ પટેલ", "સુરેશભાઈ શાહ", "જયેશભાઈ જોશી", "કિરીટભાઈ મહેતા",
    "ધર્મેન્દ્રભાઈ ચૌહાણ", "અરવિંદભાઈ રાઠોડ", "હરેશભાઈ વ્યાસ", "માનસિંગભાઈ જાડેજા",
    "ગોપાલભાઈ ત્રિવેદી", "હસમુખભાઈ ભટ્ટ", "મનહરભાઈ પંચાલ", "બિપિનભાઈ કાપડિયા",
    "રાજેશભાઈ કણજારીયા", "દિનેશભાઈ ગોહેલ", "શૈલેષભાઈ પરમાર", "ભરતભાઈ સોલંકી",
    "જીતેન્દ્રભાઈ અમીન", "કાંતિલાલ મહેતા", "પ્રવીણભાઈ નાયક", "અશ્વિનભાઈ દવે"
  ];

  const getMockName = (index: number) => mockGujNames[index % mockGujNames.length];
  const getMockPhone = (id: string) => `98765${id.replace("-", "").padStart(5, "0")}`;

  wings.forEach(wing => {
    for (let floor = 1; floor <= 12; floor++) {
      for (let flatNum = 1; flatNum <= 4; flatNum++) {
        const numStr = `${floor}${flatNum.toString().padStart(2, "0")}`; // e.g., "101", "1204"
        const flatId = `${wing}-${numStr}`; // "A-101"
        
        // Let's pre-populate about 40% of the flats with residents, and leave the rest blank
        const isPopulated = (floor + flatNum) % 3 !== 0;
        const ownerName = isPopulated ? getMockName(floor * 4 + flatNum) : "";
        const ownerPhone = isPopulated ? getMockPhone(flatId) : "";
        
        flats[flatId] = {
          id: flatId,
          wing: wing,
          number: numStr,
          ownerName: ownerName,
          ownerPhone: ownerPhone,
          passwordChanged: false,
          passwordHash: "Admin123", // Default password
          familyMembers: isPopulated ? [
            { name: `${ownerName.replace("ભાઈ", "")}બેન`, phone: `99887${flatId.replace("-", "").padStart(5, "1")}` }
          ] : []
        };
      }
    }
  });

  return flats;
}

// Initial emergency contacts
const INITIAL_CONTACTS: EmergencyContact[] = [
  { id: "c1", category: "સીક્યોરીટી (Security)", name: "રામસિંહ ભાઈ (મુખ્ય ગાર્ડ)", phone: "9825011223" },
  { id: "c2", category: "સફાઇ કામદાર (Sweeper)", name: "નરેશભાઈ", phone: "9898123456" },
  { id: "c3", category: "દુધવાળા (Milkman)", name: "ગોપાલ ડેરી", phone: "9909054321" },
  { id: "c4", category: "પ્લમ્બર (Plumber)", name: "વિજયભાઈ પ્લમ્બર", phone: "9426098765" },
  { id: "c5", category: "કેબલ કનેકશન (Cable TV)", name: "રાધે ડિજિટલ", phone: "9879012345" },
  { id: "c6", category: "વાઇફાઇ ઇન્ટરનેટ (Wi-Fi)", name: "ઓર્કિડ બ્રોડબેન્ડ", phone: "9977055443" },
  { id: "c7", category: "રસોઇ કરવા વાળા (Cook)", name: "ગીતાબેન (રસોઈવાળા)", phone: "9157088990" },
  { id: "c8", category: "ગાડી સાફ કરવા વાળા (Car Cleaner)", name: "સંજયભાઈ", phone: "9328011220" },
  { id: "c9", category: "લિફ્ટ મેન્ટેનન્સ (Lift Service)", name: "ખેતાન એલિવેટર્સ", phone: "9099022110" },
  { id: "c10", category: "સોલાર પેનલ (Solar)", name: "સન પાવર સોલાર", phone: "9512033445" },
  { id: "c11", category: "માળી (Gardener)", name: "મોહનભાઈ માળી", phone: "9879944332" }
];

// Load or initialize Database State
function loadState(): DatabaseState {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    } catch (err) {
      console.error("Error reading DB file, recreating...", err);
    }
  }
  
  // Initialize state
  const state: DatabaseState = {
    flats: generateInitialFlats(),
    visitorLogs: [
      {
        id: "v-init-1",
        flatId: "A-101",
        wing: "A",
        flatNumber: "101",
        name: "કેતન શાહ",
        phone: "9824055667",
        photo: null,
        category: "સગા સબંધી",
        purpose: "મળવા માટે આવ્યા છે",
        arrivalTime: new Date(Date.now() - 3600000).toLocaleTimeString("gu-IN", { hour: "2-digit", minute: "2-digit" }),
        status: "approved",
        resolvedAt: new Date(Date.now() - 3500000).toISOString(),
        resolvedBy: "રમેશભાઈ પટેલ"
      },
      {
        id: "v-init-2",
        flatId: "B-202",
        wing: "B",
        flatNumber: "202",
        name: "મુકેશ ચૌહાણ",
        phone: "9428011223",
        photo: null,
        category: "કુરીયર વાળા",
        purpose: "એમેઝોન પાર્સલ",
        arrivalTime: new Date(Date.now() - 1800000).toLocaleTimeString("gu-IN", { hour: "2-digit", minute: "2-digit" }),
        status: "approved",
        resolvedAt: new Date(Date.now() - 1700000).toISOString(),
        resolvedBy: "સુરેશભાઈ શાહ"
      }
    ],
    emergencyContacts: INITIAL_CONTACTS
  };
  saveState(state);
  return state;
}

function saveState(state: DatabaseState) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing DB file", err);
  }
}

// Setup Express
async function startServer() {
  const app = express();
  const PORT = 3000;
  
  // Use high limits to support photo upload (base64)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Load active DB state
  const dbState = loadState();

  // Active intercom alerts map
  // Key: flatId, Value: VisitorLog currently active
  const activeAlerts: Record<string, VisitorLog> = {};

  // Active logged-in users tracking
  // Key: socket/token/session, Value: user details
  // Here we can just simulate in memory
  let loggedInUsers: Record<string, { flatId?: string; role: "security" | "resident" | "admin"; memberIndex?: number }> = {};

  // --- API ROUTES ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date() });
  });

  // Get full state (Admin / general use)
  app.get("/api/state", (req, res) => {
    res.json({
      flats: dbState.flats,
      visitorLogs: dbState.visitorLogs,
      emergencyContacts: dbState.emergencyContacts,
      activeAlerts: activeAlerts
    });
  });

  // Login handler
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body; // username can be "A-101", "B-1204", "admin", "security"
    
    if (!username || !password) {
      return res.status(400).json({ error: "વપરાશકર્તા નામ અને પાસવર્ડ જરૂરી છે" });
    }

    const rawInput = username.trim().toUpperCase();

    // Admin login
    if (rawInput === "ADMIN") {
      if (password === "Admin123") {
        return res.json({
          role: "admin",
          username: "Admin",
          flatId: null,
          passwordChanged: true
        });
      } else {
        return res.status(401).json({ error: "ખોટો પાસવર્ડ" });
      }
    }

    // Security login
    if (rawInput === "SECURITY") {
      if (password === "Security123" || password === "Admin123") {
        return res.json({
          role: "security",
          username: "Security Guard",
          flatId: null,
          passwordChanged: true
        });
      } else {
        return res.status(401).json({ error: "ખોટો પાસવર્ડ" });
      }
    }

    // Resident login
    // Extract Wing (A or B) and the flat number from any format (e.g., "A-101", "A 101", "101-A", "a101", "A - 101")
    let wing = "";
    let num = "";

    const letters = rawInput.match(/[A-B]/g);
    const digits = rawInput.match(/\d+/g);

    if (letters && letters.length > 0 && digits && digits.length > 0) {
      wing = letters[0]; // First occurrence of A or B
      num = digits[0];   // First number sequence
    }

    let formattedFlatId = "";
    if (wing && num) {
      formattedFlatId = `${wing}-${num}`;
    } else {
      formattedFlatId = rawInput.replace(/\s+/g, "").replace(/-+/g, "-");
    }

    const flat = dbState.flats[formattedFlatId];
    if (!flat) {
      return res.status(404).json({ error: "આવો કોઈ ફ્લેટ નંબર મળ્યો નથી. દા.ત. A-101 અથવા B-101 લખો" });
    }

    if (flat.passwordHash === password) {
      return res.json({
        role: "resident",
        username: flat.id,
        flatId: flat.id,
        flat: {
          id: flat.id,
          wing: flat.wing,
          number: flat.number,
          ownerName: flat.ownerName,
          ownerPhone: flat.ownerPhone,
          familyMembers: flat.familyMembers,
          passwordChanged: flat.passwordChanged
        }
      });
    }

    return res.status(401).json({ error: "ખોટો પાસવર્ડ. ડિફોલ્ટ પાસવર્ડ Admin123 છે" });
  });

  // Change resident password
  app.post("/api/auth/change-password", (req, res) => {
    const { flatId, newPassword } = req.body;
    if (!flatId || !newPassword) {
      return res.status(400).json({ error: "અપૂરતી વિગતો" });
    }

    const flat = dbState.flats[flatId];
    if (!flat) {
      return res.status(404).json({ error: "ફ્લેટ મળ્યો નથી" });
    }

    flat.passwordHash = newPassword;
    flat.passwordChanged = true;
    saveState(dbState);

    res.json({ success: true, message: "પાસવર્ડ સફળતાપૂર્વક બદલાઈ ગયો છે" });
  });

  // Admin resets flat password to default
  app.post("/api/admin/reset-password", (req, res) => {
    const { flatId } = req.body;
    if (!flatId) {
      return res.status(400).json({ error: "ફ્લેટ નંબર જરૂરી છે" });
    }

    const flat = dbState.flats[flatId];
    if (!flat) {
      return res.status(404).json({ error: "ફ્લેટ મળ્યો નથી" });
    }

    flat.passwordHash = "Admin123";
    flat.passwordChanged = false;
    saveState(dbState);

    res.json({ success: true, defaultPassword: "Admin123", message: `ફ્લેટ ${flatId} નો પાસવર્ડ રીસેટ કરીને Admin123 કરવામાં આવ્યો છે` });
  });

  // Update Member Master (Owner Name, Phone, and family members)
  app.post("/api/members/update", (req, res) => {
    const { flatId, ownerName, ownerPhone, familyMembers } = req.body;
    if (!flatId) {
      return res.status(400).json({ error: "ફ્લેટ આઈડી જરૂરી છે" });
    }

    const flat = dbState.flats[flatId];
    if (!flat) {
      return res.status(404).json({ error: "ફ્લેટ મળ્યો નથી" });
    }

    if (ownerName !== undefined) flat.ownerName = ownerName;
    if (ownerPhone !== undefined) flat.ownerPhone = ownerPhone;
    if (familyMembers !== undefined) {
      // Enforce max 2 family members (total 3 including owner)
      flat.familyMembers = familyMembers.slice(0, 2);
    }

    saveState(dbState);
    res.json({ success: true, flat });
  });

  // Check-in Visitor & Trigger Intercom Alert
  app.post("/api/visitors/checkin", (req, res) => {
    const { flatId, name, phone, photo, category, purpose } = req.body;

    if (!flatId || !category) {
      return res.status(400).json({ error: "ફ્લેટ અને પ્રકાર પસંદ કરવો ફરજીયાત છે" });
    }

    const flat = dbState.flats[flatId];
    if (!flat) {
      return res.status(404).json({ error: "ફ્લેટ મળ્યો નથી" });
    }

    // Validation for compulsory fields depending on category
    // "દુધવાળા", "સફાઇ વાળા" do not need name, phone, photo
    const isExempt = category === "દુધવાળા" || category === "સફાઇ વાળા";
    if (!isExempt) {
      if (!name || !phone || !photo) {
        return res.status(400).json({ error: "મુલાકાતીનું નામ, મોબાઇલ નંબર અને ફોટો લેવો ફરજીયાત છે" });
      }
    }

    const logId = `v-${Date.now()}`;
    const arrivalTime = new Date().toLocaleTimeString("gu-IN", { hour: "2-digit", minute: "2-digit" });

    const newLog: VisitorLog = {
      id: logId,
      flatId: flatId,
      wing: flat.wing,
      flatNumber: flat.number,
      name: isExempt ? category : name,
      phone: isExempt ? "" : phone,
      photo: isExempt ? null : photo,
      category: category as VisitorCategory,
      purpose: purpose || `${category} ની મુલાકાત`,
      arrivalTime: arrivalTime,
      status: isExempt ? "approved" : "waiting"
    };

    // Save log
    dbState.visitorLogs.unshift(newLog); // Prepend so it appears on top

    // If not exempt, trigger active alert for resident
    if (!isExempt) {
      activeAlerts[flatId] = newLog;
    }

    saveState(dbState);

    res.json({
      success: true,
      visitorLog: newLog,
      alertTriggered: !isExempt
    });
  });

  // Poll for active alerts (Resident tab checks this every 1-2 seconds)
  app.get("/api/alerts/poll", (req, res) => {
    const { flatId } = req.query;
    if (!flatId) {
      return res.status(400).json({ error: "ફ્લેટ આઈડી જરૂરી છે" });
    }

    const alert = activeAlerts[flatId as string];
    if (alert) {
      return res.json({ alert });
    }

    return res.json({ alert: null });
  });

  // Resident responds to alert (Approve or Reject)
  app.post("/api/alerts/respond", (req, res) => {
    const { flatId, visitorLogId, status, resolvedBy } = req.body; // status: "approved" | "rejected"
    if (!flatId || !visitorLogId || !status) {
      return res.status(400).json({ error: "અપૂરતી વિગતો" });
    }

    const alert = activeAlerts[flatId];
    if (alert && alert.id === visitorLogId) {
      alert.status = status;
      alert.resolvedAt = new Date().toISOString();
      alert.resolvedBy = resolvedBy || "ઘરના સભ્ય";

      // Also update in logs
      const logIdx = dbState.visitorLogs.findIndex(l => l.id === visitorLogId);
      if (logIdx !== -1) {
        dbState.visitorLogs[logIdx].status = status;
        dbState.visitorLogs[logIdx].resolvedAt = alert.resolvedAt;
        dbState.visitorLogs[logIdx].resolvedBy = alert.resolvedBy;
      }

      // Remove active alert after action is taken
      delete activeAlerts[flatId];
      saveState(dbState);

      return res.json({ success: true, visitorLog: dbState.visitorLogs[logIdx] });
    }

    // Check if it already timed out or was handled elsewhere
    const log = dbState.visitorLogs.find(l => l.id === visitorLogId);
    if (log) {
      return res.json({ success: true, visitorLog: log, status: log.status });
    }

    return res.status(404).json({ error: "કોઈ સક્રિય એલર્ટ મળ્યું નથી અથવા સમય મર્યાદા સમાપ્ત થઈ ગઈ છે" });
  });

  // Security polls visitor log status to see if resident has approved/declined
  app.get("/api/visitors/status/:id", (req, res) => {
    const { id } = req.params;
    const log = dbState.visitorLogs.find(l => l.id === id);
    if (!log) {
      return res.status(404).json({ error: "મુલાકાત રેકોર્ડ મળ્યો નથી" });
    }

    // Handle timeout: if log has been in "waiting" for more than 25 seconds, mark as timeout
    if (log.status === "waiting") {
      // In a real production app we check arrival time difference.
      // Let's implement timeout on request if Security polls and it has been waiting too long.
      // We will allow the frontend to also declare timeout or do it server side.
    }

    // Return current status and the resident contact information so guard can dial
    const flat = dbState.flats[log.flatId];

    res.json({
      id: log.id,
      status: log.status,
      resolvedBy: log.resolvedBy,
      resolvedAt: log.resolvedAt,
      residentContacts: flat ? {
        ownerName: flat.ownerName,
        ownerPhone: flat.ownerPhone,
        familyMembers: flat.familyMembers
      } : null
    });
  });

  // Explicit timeout trigger from security guard if no response after 25s
  app.post("/api/visitors/timeout", (req, res) => {
    const { id, flatId } = req.body;
    const log = dbState.visitorLogs.find(l => l.id === id);
    if (log && log.status === "waiting") {
      log.status = "timeout";
      log.resolvedAt = new Date().toISOString();
      log.resolvedBy = "સિસ્ટમ ટાઈમઆઉટ";
      
      if (activeAlerts[flatId] && activeAlerts[flatId].id === id) {
        delete activeAlerts[flatId];
      }
      
      saveState(dbState);
      return res.json({ success: true, status: "timeout" });
    }
    res.json({ success: false, status: log ? log.status : "not_found" });
  });

  // Excel upload simulation: Uploads an excel spreadsheet mock data
  // It automatically populates all flats with Gujarati resident names and mobile numbers.
  app.post("/api/admin/import-excel", (req, res) => {
    // Overwrite flat names/phones with beautiful realistic society spreadsheet data
    const gujNames = [
      "પટેલ હરેશકુમાર", "શાહ નિલેશભાઈ", "જોશી રાજેશકુમાર", "મહેતા પિયુષભાઈ",
      "વ્યાસ ચેતનકુમાર", "ચૌહાણ ભિખુભાઈ", "પરમાર કિરીટભાઈ", "ગોહિલ દિલીપસિંહ",
      "દવે જગદીશભાઈ", "કાપડિયા અતુલભાઈ", "ત્રિવેદી નિતિનકુમાર", "ઠક્કર કમલેશકુમાર",
      "પંચાલ મુકેશભાઈ", "રાઠોડ વિજયસિંહ", "જાડેજા ગીરીરાજસિંહ", "ભટ્ટ શરદભાઈ",
      "સોલંકી હર્ષદભાઈ", "નાયક દિનેશકુમાર", "ચોક્સી ભરતભાઈ", "પરીખ નરેન્દ્રકુમાર",
      "પટેલ કનુભાઈ", "આચાર્ય શિરીષભાઈ", "સંઘવી પ્રણવભાઈ", "શાહ ભદ્રેશભાઈ"
    ];

    const generatePhone = (flatId: string) => `9825${flatId.charCodeAt(0)}${flatId.replace(/\D/g, "").padStart(4, "0")}`;

    Object.keys(dbState.flats).forEach((flatId, index) => {
      const flat = dbState.flats[flatId];
      flat.ownerName = gujNames[index % gujNames.length];
      flat.ownerPhone = generatePhone(flatId);
      // Give some family members
      flat.familyMembers = [
        { name: `${flat.ownerName.split(" ")[0]}બેન પટેલ`, phone: `9974${index.toString().padStart(6, "0")}` }
      ];
    });

    saveState(dbState);
    res.json({ success: true, message: "એક્સેલ શીટ સક્સેસફુલ અપલોડ થઈ ગઈ છે! તમામ 96 ફ્લેટના સભ્યોના નામ અને મોબાઈલ નંબર અપડેટ થઈ ગયા છે." });
  });

  // Emergency contacts endpoints
  app.post("/api/contacts/add", (req, res) => {
    const { category, name, phone } = req.body;
    if (!category || !name || !phone) {
      return res.status(400).json({ error: "બધી વિગતો ભરવી ફરજીયાત છે" });
    }

    const newContact: EmergencyContact = {
      id: `c-${Date.now()}`,
      category,
      name,
      phone
    };

    dbState.emergencyContacts.push(newContact);
    saveState(dbState);
    res.json({ success: true, contact: newContact });
  });

  // Delete contact
  app.post("/api/contacts/delete", (req, res) => {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: "આઈડી જરૂરી છે" });
    }

    dbState.emergencyContacts = dbState.emergencyContacts.filter(c => c.id !== id);
    saveState(dbState);
    res.json({ success: true });
  });

  // Reset entire society logs (Admin only)
  app.post("/api/admin/clear-logs", (req, res) => {
    dbState.visitorLogs = [];
    saveState(dbState);
    res.json({ success: true, message: "તમામ મુલાકાતીઓના રેકોર્ડ સફળતાપૂર્વક સાફ કરવામાં આવ્યા છે" });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
