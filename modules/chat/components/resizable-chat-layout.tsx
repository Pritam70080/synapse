"use client"

import { useRef, useState, type ReactNode } from "react"
import { usePanelRef } from "react-resizable-panels"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"

type ResizableChatLayoutProps = {
  sidebar: ReactNode
  mobileSidebar: ReactNode
  children: ReactNode
}

export function ResizableChatLayout({
  sidebar,
  mobileSidebar,
  children,
}: ResizableChatLayoutProps) {
  const { isMobile } = useSidebar()
  const sidebarPanelRef = usePanelRef()
  const lastSidebarSize = useRef(256)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  if (isMobile) {
    return (
      <>
        {mobileSidebar}
        {children}
      </>
    )
  }

  return (
    <ResizablePanelGroup
      aria-label="Chat workspace"
      className="h-dvh max-h-dvh w-full max-w-full min-h-0 overflow-hidden"
    >
      <ResizablePanel
        panelRef={sidebarPanelRef}
        defaultSize={256}
        minSize={220}
        maxSize="45%"
        collapsible
        collapsedSize={0}
        collapsedThreshold={110}
        onResize={(size) => {
          if (size.inPixels > 0) lastSidebarSize.current = size.inPixels
          setSidebarCollapsed(size.inPixels === 0)
        }}
        className="min-w-0 overflow-hidden"
      >
        {sidebar}
      </ResizablePanel>
      <ResizableHandle withHandle className="w-px" />
      <ResizablePanel minSize="35%" className="relative min-h-0 min-w-0 max-w-full overflow-hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            sidebarCollapsed ? "Expand chat sidebar" : "Collapse chat sidebar"
          }
          className="absolute left-3 top-3 z-30"
          onClick={() => {
            if (sidebarPanelRef.current?.isCollapsed()) {
              sidebarPanelRef.current.expand()
              sidebarPanelRef.current.resize(lastSidebarSize.current)
            } else {
              sidebarPanelRef.current?.collapse()
            }
          }}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen aria-hidden="true" />
          ) : (
            <PanelLeftClose aria-hidden="true" />
          )}
        </Button>
        {children}
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
