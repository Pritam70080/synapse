import { Suspense } from "react"
import { requireAuth } from "@/modules/authentication/actions"
import { LoadingState } from "@/components/loading-state"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { ChatSidebar } from "@/modules/chat/components/chat-sidebar"
import { ResizableChatLayout } from "@/modules/chat/components/resizable-chat-layout"
import { AuthToast } from "@/modules/authentication/components/auth-toast"
import type { ReactNode } from "react"

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <LoadingState label="Loading your workspace..." fullScreen />
      }
    >
      <AuthenticatedLayout>{children}</AuthenticatedLayout>
    </Suspense>
  )
}

async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  await requireAuth();

  return (
    <SidebarProvider>
      <AuthToast />
      <ResizableChatLayout
        sidebar={<ChatSidebar resizable />}
        mobileSidebar={<ChatSidebar />}
      >
        <SidebarInset className="flex h-dvh max-h-dvh min-h-0 min-w-0 flex-col overflow-hidden">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 md:hidden">
            <SidebarTrigger aria-label="Open chat sidebar" />
            <span className="font-heading text-base font-bold tracking-tight">
              Synapse
            </span>
          </header>
          {children}
        </SidebarInset>
      </ResizableChatLayout>
    </SidebarProvider>
  )
}