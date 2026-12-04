"use client";

import { lazy, Suspense } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import * as Tabs from "@radix-ui/react-tabs";
import NotesPanel from "@/components/notes/NotesPanel";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Lazy-load the Canvas whiteboard (no SSR needed — purely client-side)
const CanvasWhiteboard = lazy(
  () => import("@/components/whiteboard/ExcalidrawBoard")
);

function WhiteboardPlaceholder() {
  return (
    <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
      Loading whiteboard…
    </div>
  );
}

export default function RightDrawer({ onTimestampSeek }: { onTimestampSeek?: () => void } = {}) {
  const { rightPanelCollapsed, rightPanel, setRightPanel, toggleRightPanel } =
    useAppStore();

  return (
    <div className="relative flex h-full w-full lg:w-auto shrink-0">
      {/* Toggle button on left edge (desktop only) */}
      <button
        onClick={toggleRightPanel}
        className={cn(
          "hidden lg:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20",
          "h-6 w-6 rounded-full border border-border bg-background shadow-sm",
          "items-center justify-center",
          "hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
        )}
        aria-label={rightPanelCollapsed ? "Expand right panel" : "Collapse right panel"}
      >
        {rightPanelCollapsed ? (
          <ChevronLeft className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
      </button>

      {/* Panel body */}
      <div
        className={cn(
          "flex flex-col h-full lg:border-l border-border bg-background transition-all duration-300 overflow-hidden w-full",
          rightPanelCollapsed ? "lg:w-0" : "lg:w-[380px] xl:w-[440px]"
        )}
      >
        <div className={cn("flex flex-col h-full", rightPanelCollapsed && "lg:hidden")}>
          <Tabs.Root
            value={rightPanel}
            onValueChange={(v) =>
              setRightPanel(v as "notes" | "whiteboard")
            }
            className="flex flex-col h-full"
          >
            {/* Tab List */}
            <Tabs.List className="flex border-b border-border shrink-0 px-2 pt-2 gap-1">
              <Tabs.Trigger
                value="whiteboard"
                className={cn(
                  "flex-1 sm:flex-initial px-4 py-2 text-xs font-medium rounded-t-md border border-b-0 border-transparent transition-colors",
                  "data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:text-[#1D4ED8]",
                  "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground"
                )}
              >
                Whiteboard
              </Tabs.Trigger>
              <Tabs.Trigger
                value="notes"
                className={cn(
                  "flex-1 sm:flex-initial px-4 py-2 text-xs font-medium rounded-t-md border border-b-0 border-transparent transition-colors",
                  "data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:text-[#1D4ED8]",
                  "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground"
                )}
              >
                Notes &amp; Points
              </Tabs.Trigger>
            </Tabs.List>

            {/* Tab Panels */}
            <Tabs.Content
              value="whiteboard"
              className="flex-1 overflow-hidden data-[state=inactive]:hidden"
            >
              <Suspense fallback={<WhiteboardPlaceholder />}>
                <CanvasWhiteboard />
              </Suspense>
            </Tabs.Content>

            <Tabs.Content
              value="notes"
              className="flex-1 overflow-y-auto data-[state=inactive]:hidden"
            >
              <NotesPanel onTimestampSeek={onTimestampSeek} />
            </Tabs.Content>
          </Tabs.Root>
        </div>
      </div>
    </div>
  );
}
