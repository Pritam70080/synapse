"use client"

import Image from "next/image"
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { ArrowUpRight } from "lucide-react"
import { motion } from "motion/react"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { CHAT_TAB_MESSAGES } from "@/modules/chat/constants"

type ChatWelcomeTabsProps = {
  userName: string | null | undefined
  onMessageSelect: (message: string) => void
}

type PillPosition = {
  x: number
  width: number
}

function getMinuteOfDay() {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

function subscribeToClock(onStoreChange: () => void) {
  const intervalId = window.setInterval(onStoreChange, 60_000)
  window.addEventListener("focus", onStoreChange)

  return () => {
    window.clearInterval(intervalId)
    window.removeEventListener("focus", onStoreChange)
  }
}

function getTimeGreeting(minuteOfDay: number) {
  const hour = Math.floor(minuteOfDay / 60)

  if (hour >= 5 && hour < 12) {
    return { greeting: "Good morning", image: "/sun_hero.webp" }
  }
  if (hour >= 12 && hour < 17) {
    return { greeting: "Good afternoon", image: "/sun_hero.webp" }
  }
  if (hour >= 17 && hour < 21) {
    return { greeting: "Good evening", image: "/moon_hero.webp" }
  }

  return { greeting: "Good night", image: "/moon_hero.webp" }
}

export function ChatWelcomeTabs({
  userName,
  onMessageSelect,
}: ChatWelcomeTabsProps) {
  const displayName = userName?.trim() || "there"
  const minuteOfDay = useSyncExternalStore(
    subscribeToClock,
    getMinuteOfDay,
    () => -1,
  )
  const timeGreeting =
    minuteOfDay >= 0
      ? getTimeGreeting(minuteOfDay)
      : { greeting: "Welcome", image: "/sun_hero.webp" }
  const [activeTab, setActiveTab] = useState(CHAT_TAB_MESSAGES[0].tab)
  const [pillPosition, setPillPosition] = useState<PillPosition | null>(null)
  const tabsListRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef(new Map<string, HTMLButtonElement>())

  useLayoutEffect(() => {
    const tabsList = tabsListRef.current
    const activeTrigger = tabRefs.current.get(activeTab)

    if (!tabsList || !activeTrigger) return

    const updatePillPosition = () => {
      const listRect = tabsList.getBoundingClientRect()
      const triggerRect = activeTrigger.getBoundingClientRect()

      setPillPosition({
        x: triggerRect.left - listRect.left,
        width: triggerRect.width,
      })
    }

    updatePillPosition()

    const resizeObserver = new ResizeObserver(updatePillPosition)
    resizeObserver.observe(tabsList)
    resizeObserver.observe(activeTrigger)

    return () => resizeObserver.disconnect()
  }, [activeTab])

  return (
    <section className="w-full space-y-3 sm:space-y-5 lg:space-y-6">
      <div className="flex flex-col items-center text-center">
        <div className="relative h-16 w-full max-w-48 sm:h-24 sm:max-w-60 md:h-32 md:max-w-[22rem] lg:h-36">
          <Image
            src={timeGreeting.image}
            alt="Greeting image"
            fill
            priority
            sizes="(max-width: 640px) 192px, (max-width: 768px) 240px, 352px"
            className="object-contain"
          />
        </div>
        <div className="mt-1 sm:mt-2">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm md:text-base">
            {timeGreeting.greeting}, {displayName}
          </p>
          <h1 className="mt-1 font-heading text-xl font-semibold tracking-tight sm:mt-2 sm:text-2xl md:text-3xl lg:text-4xl">
            What would you like to explore?
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground sm:mt-2 sm:text-sm">
            Pick a starting point or ask anything.
          </p>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value === "string") setActiveTab(value)
        }}
        className="min-w-0"
        aria-label="Prompt ideas"
      >
        <div className="w-full overflow-x-auto scrollbar-none">
          <TabsList
            ref={tabsListRef}
            className="relative mx-auto w-full justify-center px-1 sm:w-max sm:min-w-full sm:justify-start"
          >
            {pillPosition ? (
              <motion.span
                animate={pillPosition}
                initial={false}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                aria-hidden="true"
                className="pointer-events-none absolute top-[3px] bottom-[3px] left-0 z-0 rounded-full bg-background shadow-sm"
              />
            ) : null}
            {CHAT_TAB_MESSAGES.map(({ tab, icon: Icon }) => (
              <TabsTrigger
                key={tab}
                value={tab}
                ref={(element) => {
                  if (element) tabRefs.current.set(tab, element)
                  else tabRefs.current.delete(tab)
                }}
                className="relative z-10 flex-none rounded-full px-2 text-xs data-active:bg-transparent dark:data-active:bg-transparent sm:px-3 sm:text-sm"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon aria-hidden="true" />
                  {tab}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {CHAT_TAB_MESSAGES.map(({ tab, messages }) => (
          <TabsContent key={tab} value={tab} className="mt-3 sm:mt-4">
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
              {messages.map((message) => (
                <button
                  key={message}
                  type="button"
                  onClick={() => onMessageSelect(message)}
                  className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-left text-xs text-card-foreground shadow-sm transition-colors hover:border-primary/25 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:min-h-16 sm:px-4 sm:py-3 sm:text-sm"
                >
                  <span>{message}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                  />
                </button>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}
