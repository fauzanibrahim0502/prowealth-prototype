import {
  Cake, CalendarDays, CircleHelp, CreditCard, Headphones, LayoutGrid, Monitor, Network, Package, RefreshCcw, TrendingUp, UserRoundCog,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  label: string
  icon: LucideIcon
  to?: string
  badge?: string
  children?: string[]
  chevron?: boolean
}

// Order follows the "Fitur Marketing Desk" list. Move the Family Customer View entry to change its place.
export const nav: { dashboard: NavItem; section: string; items: NavItem[] } = {
  dashboard: { label: "Dashboard", icon: LayoutGrid },
  section: "Marketing Desk",
  items: [
    { label: "Onboarding", icon: Monitor, children: ["Input Form", "List Draft", "List Approval", "List Reject", "All List"] },
    { label: "My Customer", icon: Monitor },
    { label: "Family Customer View", icon: Network, to: "/family-customer-view", badge: "BARU" },
    { label: "Upgrade / Downgrade", icon: RefreshCcw, chevron: true },
    { label: "Customer Maintenance", icon: Headphones, chevron: true },
    { label: "Birthday Data", icon: Cake },
    { label: "Customer Handover", icon: UserRoundCog, chevron: true },
    { label: "Marketing Plan", icon: CalendarDays, chevron: true },
    { label: "Card Processing", icon: CreditCard, chevron: true },
    { label: "Products", icon: Package },
    { label: "FAQ", icon: CircleHelp },
    { label: "Upgrade Retail", icon: TrendingUp },
  ],
}
