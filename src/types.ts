export type WingType = "A" | "B";

export interface FamilyMember {
  name: string;
  phone: string;
}

export interface FlatData {
  id: string; // "A-101", "B-1204"
  wing: WingType;
  number: string; // "101", "1204"
  ownerName: string;
  ownerPhone: string;
  passwordChanged: boolean;
  passwordHash: string; // Default: Admin123
  familyMembers: FamilyMember[]; // up to 2 other members, total max 3 logged in
}

export type VisitorCategory = 
  | "મુલાકાતી" // Visitor
  | "સગા સબંધી" // Relative
  | "દુધવાળા" // Milkman
  | "સફાઇ વાળા" // Sweeper / Cleaner
  | "કુરીયર વાળા" // Courier
  | "ઓનલાઇન શોપીંગ વાળા"; // Online Shopping

export interface VisitorLog {
  id: string;
  flatId: string; // e.g. "A-101"
  wing: WingType;
  flatNumber: string;
  name: string;
  phone: string;
  photo: string | null; // base64 photo
  category: VisitorCategory;
  purpose: string;
  arrivalTime: string; // ISO string / formatted time
  status: "waiting" | "approved" | "rejected" | "timeout";
  resolvedAt?: string;
  resolvedBy?: string; // name of family member who approved/rejected
}

export interface EmergencyContact {
  id: string;
  category: string;
  name: string;
  phone: string;
}

export interface AlertNotification {
  visitorLogId: string;
  flatId: string;
  category: VisitorCategory;
  name: string;
  phone: string;
  photo: string | null;
  purpose: string;
  arrivalTime: string;
  status: "waiting" | "approved" | "rejected" | "timeout";
}
