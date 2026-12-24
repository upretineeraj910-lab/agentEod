export type UserRole = "admin" | "manager" | "agent";
export type BranchLocation = "Delhi" | "Noida" | "Haridwar";

export interface UserSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  manager?: {
    name?: string;
    email?: string;
  } | null;
}

export interface ManagerOption {
  id: string;
  name: string;
  email: string;
  location?: string;
}

export interface ManagerTeamSummary {
  managerId: string;
  managerName: string;
  managerEmail: string;
  location?: string;
  teamCount: number;
  leadsCount: number;
  loginsCount: number;
  loginAmount: number;
  disbursedCount: number;
  disbursedAmount: number;
}

export interface AgentPerformance {
  agentId: string;
  agentName: string;
  agentEmail?: string;
  agentPhone?: string;
  managerId?: string | null;
  managerName: string;
  location?: string;
  leadsCount: number;
  loginsCount: number;
  loginAmount: number;
  disbursedCount: number;
  disbursedAmount: number;
}

export interface LeadRecord {
  id: string;
  date: string;
  clientName: string;
  clientPhone: string;
  company: string;
  salary: number;
  requirement: string;
  followUpDate: string | null;
  followUpTime: string | null;
  isSentForLogin: boolean;
  bankName: string;
  loginAmount: number;
  isDisbursed: boolean;
  disbursedBank: string;
  disbursedAmount: number;
  disbursedDate: string | null;
  status: string;
  remarks: string;
  isToday?: boolean;
  lastUpdatedDate?: string | null;
  lastActivityDate?: string | null;
  createdAt?: string;
  agentName?: string;
  managerId?: string | null;
  managerName?: string;
  location?: string;
  agent?: {
    id: string;
    name: string;
    phone: string;
  } | null;
}

export interface TodayFollowUpItem {
  id: string;
  clientName: string;
  clientPhone: string;
  followUpTime: string;
  status: string;
  requirement: string;
}

export interface UserItem {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  location?: string;
  role: UserRole;
  isActive: boolean;
  manager?: {
    id: string;
    name: string;
    email: string;
    location?: string;
  } | null;
  createdAt: string;
}
