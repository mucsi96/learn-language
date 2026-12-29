import { useId } from "react"
import { buttonVariants } from "@/components/ui/button"
import { type BillingIssue, useBillingIssues } from "./api"

/** The time of a refusal in the learner's time zone, as "Mar 5, 2026, 2:30:00 PM". */
const reportTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "medium",
})

/**
 * One alert for each AI provider that refuses work for billing reasons. They
 * take their own room, so they cover none of the page's controls.
 */
export function BillingAlerts() {
  const { data: issues = [] } = useBillingIssues()
  if (issues.length === 0) return null
  return (
    <div className="divide-y divide-destructive-soft-foreground/30 bg-destructive-soft text-destructive-soft-foreground">
      {issues.map((issue) => (
        // By provider, so an alert stays the same one when its time is renewed.
        <BillingAlert key={issue.provider} issue={issue} />
      ))}
    </div>
  )
}

function BillingAlert({ issue }: { issue: BillingIssue }) {
  const { provider, reason, billingUrl, lastDetectedAt } = issue
  const headingId = useId()
  return (
    <div
      role="alert"
      aria-labelledby={headingId}
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 text-sm sm:px-6"
    >
      <div className="space-y-1">
        <h2 id={headingId} className="font-heading text-base font-semibold">
          {provider} billing needs attention
        </h2>
        <p>{reason}</p>
        <p>AI operations using {provider} may fail until this is resolved.</p>
        <p>
          Last reported {reportTime.format(new Date(lastDetectedAt))}. This
          alert stays visible across visits until marked resolved.
        </p>
      </div>
      <a
        href={billingUrl}
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ variant: "secondary", size: "sm" })}
      >
        Open {provider} billing
      </a>
    </div>
  )
}
