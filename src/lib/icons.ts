import {
  Bike,
  Briefcase,
  Building2,
  Car,
  Coins,
  CreditCard,
  GraduationCap,
  Home,
  Landmark,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export const LOAN_ICON_OPTIONS = [
  { key: "wallet", label: "Wallet (Personal)" },
  { key: "home", label: "Home" },
  { key: "briefcase", label: "Briefcase (Business)" },
  { key: "car", label: "Car" },
  { key: "bike", label: "Two Wheeler" },
  { key: "building", label: "Property / Building" },
  { key: "coins", label: "Gold / Coins" },
  { key: "graduation-cap", label: "Education" },
  { key: "landmark", label: "General Finance" },
  { key: "credit-card", label: "Card" },
] as const;

const ICON_MAP: Record<string, LucideIcon> = {
  wallet: Wallet,
  home: Home,
  briefcase: Briefcase,
  car: Car,
  bike: Bike,
  building: Building2,
  coins: Coins,
  "graduation-cap": GraduationCap,
  landmark: Landmark,
  "credit-card": CreditCard,
};

export function getLoanIcon(iconKey: string): LucideIcon {
  return ICON_MAP[iconKey] ?? Landmark;
}
