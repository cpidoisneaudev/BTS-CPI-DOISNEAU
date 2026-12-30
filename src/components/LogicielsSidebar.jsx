"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/lib/SidebarContext";
import { useAuth } from "@/lib/AuthContext";
import {
  IconLayoutDashboard,
  IconBooks,
  IconUsers,
  IconBriefcase,
  IconFileText,
  IconMenu2,
  IconSchool,
  IconCalendar,
  IconFileUpload,
  IconUsersGroup,
} from "@tabler/icons-react";

// Titre de section (masqué quand la barre est réduite)
const SectionLabel = ({ text, collapsed }) => {
  if (collapsed) return <div className="h-3 mt-2 border-t border-white/10" />;
  return (
    <div className="mt-2 px-4 pt-4 pb-1.5 border-t border-white/10 text-[0.6875rem] font-semibold uppercase tracking-wider text-white/55">
      {text}
    </div>
  );
};

// "/dashboard" n'est actif que sur la page exacte, sinon il resterait
// surligné sur toutes les sous-pages (/dashboard/ressources, …)
const NavLink = ({ href, icon: Icon, label, collapsed, exact = false }) => {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`flex items-center w-full whitespace-nowrap overflow-hidden text-sm border-l-[3px] transition-colors ${
        collapsed ? "justify-center py-2.5" : "gap-3 px-4 py-2"
      } ${
        active
          ? "border-[#4fb3c8] bg-white/10 text-white font-semibold"
          : "border-transparent text-white/80 hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon size={18} className="shrink-0" />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
};

export default function LogicielsSidebar() {
  const { collapsed, setCollapsed } = useSidebar();
  const { userData } = useAuth();
  const gerePublications = userData?.role === "PROF" || userData?.role === "ADMIN";

  return (
    <aside className="w-full h-full bg-cpi-navy flex flex-col overflow-y-auto overflow-x-hidden">
      {/* Ouvrir / réduire */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        title={collapsed ? "Ouvrir le menu" : "Réduire le menu"}
        aria-label={collapsed ? "Ouvrir le menu" : "Réduire le menu"}
        className="flex items-center justify-center p-3.5 text-white/70 hover:text-white shrink-0"
      >
        <IconMenu2 size={20} />
      </button>

      {/* Premier titre sans trait de séparation */}
      {!collapsed && <div className="px-4 pt-2 pb-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-white/55">Plateforme CPI</div>}
      <NavLink href="/dashboard" icon={IconLayoutDashboard} label="Tableau de bord" collapsed={collapsed} exact />
      <NavLink href="/dashboard/ressources" icon={IconBooks} label="Mes enseignements" collapsed={collapsed} />
      {gerePublications && (
        <NavLink href="/dashboard/cours" icon={IconFileUpload} label="Mes publications" collapsed={collapsed} />
      )}
      <NavLink href="/equipe" icon={IconUsers} label="Équipe" collapsed={collapsed} />
      <NavLink href="/stages" icon={IconBriefcase} label="Stage" collapsed={collapsed} />
      <NavLink href="/dashboard/projet" icon={IconFileText} label="Projets" collapsed={collapsed} />
      <NavLink href="/dashboard/calendrier" icon={IconCalendar} label="Calendrier" collapsed={collapsed} />
      <NavLink href="/dashboard/promotions" icon={IconUsersGroup} label="Promotions" collapsed={collapsed} />

      <SectionLabel text="Formations" collapsed={collapsed} />
      <NavLink href="/logiciels" icon={IconSchool} label="Tutoriels" collapsed={collapsed} />

      <SectionLabel text="Ressources" collapsed={collapsed} />
      <NavLink href="/bibliotheque" icon={IconBooks} label="Bibliothèque" collapsed={collapsed} />
      {/* Messages, Exercices, Projets industriels et Calculatrices retirés :
          pages pas encore créées (404). À remettre quand elles existeront. */}
    </aside>
  );
}
