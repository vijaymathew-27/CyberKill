import {
  BarChart3,
  Building2,
  FileSearch,
  Fingerprint,
  Globe,
  LayoutDashboard,
  MailWarning,
  Network,
  PhoneCall,
  Server,
  Settings,
  ShieldAlert,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Command Centre", icon: LayoutDashboard }],
  },
  {
    label: "Intelligence",
    items: [
      { to: "/behaviour", label: "Behaviour Analysis", icon: Fingerprint },
      { to: "/graph", label: "KinesisGraph", icon: Network },
      { to: "/callers", label: "Caller Intelligence", icon: PhoneCall },
      { to: "/email", label: "Email Intelligence", icon: MailWarning },
      { to: "/websites", label: "Website Intelligence", icon: Globe },
      { to: "/ip", label: "IP Intelligence", icon: Server },
      { to: "/devices", label: "Device Intelligence", icon: Smartphone },
    ],
  },
  {
    label: "Investigation",
    items: [
      { to: "/investigations", label: "Threat Investigations", icon: FileSearch },
      { to: "/alerts", label: "Alerts & Incidents", icon: ShieldAlert, badge: "12" },
      { to: "/organisations", label: "Organisation Registry", icon: Building2 },
    ],
  },
  {
    label: "System",
    items: [
      { to: "/reports", label: "Reports & Analytics", icon: BarChart3 },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const routeMeta: Record<string, { title: string; section: string }> = {
  "/": { title: "Command Centre", section: "Overview" },
  "/behaviour": { title: "Behaviour Analysis", section: "Intelligence" },
  "/graph": { title: "KinesisGraph", section: "Intelligence" },
  "/callers": { title: "Caller Intelligence", section: "Intelligence" },
  "/email": { title: "Email Intelligence", section: "Intelligence" },
  "/websites": { title: "Website Intelligence", section: "Intelligence" },
  "/ip": { title: "IP Intelligence", section: "Intelligence" },
  "/devices": { title: "Device Intelligence", section: "Intelligence" },
  "/investigations": { title: "Threat Investigations", section: "Investigation" },
  "/alerts": { title: "Alerts & Incidents", section: "Investigation" },
  "/organisations": { title: "Organisation Registry", section: "Investigation" },
  "/reports": { title: "Reports & Analytics", section: "System" },
  "/settings": { title: "Settings", section: "System" },
};

export const flatNav = navSections.flatMap((s) => s.items);
