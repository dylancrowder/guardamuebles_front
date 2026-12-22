"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { DatabaseBackup, LogOut, Users, Wallet } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

const navItems = [
  { href: "/clientes", label: "Guardamuebles", icon: Users },
  { href: "/ventas", label: "Gestión de turnos", icon: Users },
  { href: "/finanzas", label: "Finanzas", icon: Wallet },
  { href: "/configuracion", label: "Respaldo de datos", icon: DatabaseBackup },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex h-12 items-center px-2">
          <span className="text-lg font-semibold">Gestión</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menú</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={pathname === item.href}
                    render={
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    }
                  />
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <div className="p-2">
        <button
          type="button"
          onClick={logout}
          className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent"
        >
          <LogOut className="size-4" />
          Cerrar sesión
        </button>
      </div>
      <SidebarRail />
    </Sidebar>
  )
}
