import type { ReactNode } from "react"
import { ApiTokensPage } from "@/api-tokens/ApiTokensPage"
import { DataModelsPage } from "@/chat-model-settings/DataModelsPage"
import { NavLink } from "@/components/nav-link"
import { GrammarTopicsPage } from "@/grammar-topics/GrammarTopicsPage"
import { ImageModelsPage } from "@/image-model-settings/ImageModelsPage"
import { KnownWordsPage } from "@/known-words/KnownWordsPage"
import { LearningPartnersPage } from "@/learning-partners/LearningPartnersPage"
import { SourceGroupsPage } from "@/source-groups/SourceGroupsPage"
import { DailySessionsPage } from "@/study/DailySessionsPage"
import { VoicesPage } from "@/voices/VoicesPage"

/** The settings pages, in the order the navigation lists them. */
export const settingsPages: {
  path: string
  label: string
  render: () => ReactNode
}[] = [
  {
    path: "/settings/voices",
    label: "Voices",
    render: () => <VoicesPage />,
  },
  {
    path: "/settings/data-models",
    label: "Data Models",
    render: () => <DataModelsPage />,
  },
  {
    path: "/settings/image-models",
    label: "Image Models",
    render: () => <ImageModelsPage />,
  },
  {
    path: "/settings/known-words",
    label: "Known Words",
    render: () => <KnownWordsPage />,
  },
  {
    path: "/settings/learning-partners",
    label: "Learning Partners",
    render: () => <LearningPartnersPage />,
  },
  {
    path: "/settings/source-groups",
    label: "Source Groups",
    render: () => <SourceGroupsPage />,
  },
  {
    path: "/settings/grammar-topics",
    label: "Grammar Topics",
    render: () => <GrammarTopicsPage />,
  },
  {
    path: "/settings/api-tokens",
    label: "API Tokens",
    render: () => <ApiTokensPage />,
  },
  {
    path: "/settings/daily-sessions",
    label: "Daily Sessions",
    render: () => <DailySessionsPage />,
  },
]

/** Whether `pathname` is the Settings area's own address or one of its pages. */
export function isSettingsPath(pathname: string): boolean {
  return (
    pathname === "/settings" ||
    settingsPages.some((page) => page.path === pathname)
  )
}

/**
 * The Settings area at `pathname`: its navigation next to the chosen page. The
 * area's own address shows the first page.
 */
export function SettingsPage({ pathname }: { pathname: string }) {
  const chosen =
    settingsPages.find((page) => page.path === pathname) ?? settingsPages[0]

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
      <nav aria-label="Settings navigation">
        <ul className="flex flex-wrap gap-1 md:flex-col">
          {settingsPages.map((page) => (
            <li key={page.path}>
              <NavLink
                href={page.path}
                current={page === chosen}
                className="block"
              >
                {page.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {chosen.render()}
    </div>
  )
}
