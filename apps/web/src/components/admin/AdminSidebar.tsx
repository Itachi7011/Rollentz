"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  ShieldCheck,
  CreditCard,
  Layers,
  BookOpen,
  Activity,
  ScrollText,
  HeartPulse,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  type LucideIcon,
} from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";
import { RolloutMark } from "@/components/RolloutMark";

interface NavLeaf {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  icon: LucideIcon;
  children: Array<NavLeaf | (NavGroup & { children: NavLeaf[] })>;
}

type NavItem = NavLeaf | NavGroup;

function isGroup(item: NavItem): item is NavGroup {
  return "children" in item;
}

const NAV: NavItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  {
    label: "Users & Access",
    icon: Users,
    children: [
      { label: "All users", href: "/admin/users", icon: Users },
      { label: "Organizations", href: "/admin/organizations", icon: Building2 },
      {
        label: "Roles & permissions",
        icon: ShieldCheck,
        children: [
          { label: "Support admins", href: "/admin/users?role=SUPPORT_ADMIN", icon: ShieldCheck },
          { label: "Platform admins", href: "/admin/users?role=PLATFORM_ADMIN", icon: ShieldCheck },
        ],
      },
    ],
  },
  {
    label: "Billing",
    icon: CreditCard,
    children: [
      { label: "Plans", href: "/admin/plans", icon: Layers },
      { label: "Subscriptions", href: "/admin/organizations", icon: CreditCard },
    ],
  },
  {
    label: "Content",
    icon: BookOpen,
    children: [{ label: "Knowledge base", href: "/admin/articles", icon: BookOpen }],
  },
  {
    label: "Monitoring",
    icon: Activity,
    children: [
      { label: "Audit logs", href: "/admin/audit-logs", icon: ScrollText },
      { label: "System health", href: "/admin/system-health", icon: HeartPulse },
    ],
  },
];

export function AdminSidebar() {
  const { isExpanded, toggleSidebar } = useSidebar();
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(["Users & Access"]));

  function toggleGroup(label: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  return (
    <aside
      className={`rollentz-admin-sidebar flex h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-300 ease-in-out ${
        isExpanded ? "w-64" : "w-[68px]"
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link href="/admin/dashboard" className="flex items-center gap-2 overflow-hidden">
          <RolloutMark size={24} />
          {isExpanded && <span className="whitespace-nowrap font-display text-sm font-semibold text-text">Rollentz Admin</span>}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4" aria-label="Admin navigation">
        {NAV.map((item) => (
          <SidebarNode
            key={item.label}
            item={item}
            depth={0}
            isExpanded={isExpanded}
            openGroups={openGroups}
            toggleGroup={toggleGroup}
            pathname={pathname}
          />
        ))}
      </nav>

      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        className="flex items-center justify-center gap-2 border-t border-border py-3 text-text-muted transition-colors hover:bg-surface-alt hover:text-text"
      >
        {isExpanded ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
      </button>
    </aside>
  );
}

function SidebarNode({
  item,
  depth,
  isExpanded,
  openGroups,
  toggleGroup,
  pathname,
}: {
  item: NavItem;
  depth: number;
  isExpanded: boolean;
  openGroups: Set<string>;
  toggleGroup: (label: string) => void;
  pathname: string;
}) {
  const Icon = item.icon;

  if (!isGroup(item)) {
    const active = pathname === item.href.split("?")[0];
    return (
      <Link
        href={item.href}
        title={!isExpanded ? item.label : undefined}
        className={`flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm transition-colors ${
          depth > 0 ? "ml-3" : ""
        } ${active ? "bg-primary/10 text-primary" : "text-text-muted hover:bg-surface-alt hover:text-text"}`}
      >
        <Icon size={16} />
        {isExpanded && <span className="truncate">{item.label}</span>}
      </Link>
    );
  }

  const open = openGroups.has(item.label);

  return (
    <div className={depth > 0 ? "ml-3" : ""}>
      <button
        type="button"
        onClick={() => toggleGroup(item.label)}
        aria-expanded={open}
        title={!isExpanded ? item.label : undefined}
        className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm text-text-muted transition-colors hover:bg-surface-alt hover:text-text"
      >
        <Icon size={16} />
        {isExpanded && (
          <>
            <span className="flex-1 truncate text-left">{item.label}</span>
            <ChevronDown size={13} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </>
        )}
      </button>
      {open && isExpanded && (
        <div className="mt-0.5 flex flex-col gap-0.5">
          {item.children.map((child) => (
            <SidebarNode
              key={child.label}
              item={child}
              depth={depth + 1}
              isExpanded={isExpanded}
              openGroups={openGroups}
              toggleGroup={toggleGroup}
              pathname={pathname}
            />
          ))}
        </div>
      )}
    </div>
  );
}
