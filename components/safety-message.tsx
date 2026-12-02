import { UiIcon } from "@/components/ui-icon"
import { Badge } from "@/components/kit"
import { S } from "@/lib/strings.pl"
import { cn } from "@/lib/utils"

/** Treść komunikatu bezpieczeństwa (robocza, do zatwierdzenia) i podział odpowiedzialności. */
export function SafetyMessage({ large }: { large?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3 text-foreground", large ? "text-lg leading-8" : "text-sm leading-6")}>
      <Badge tone="warning" className="self-start">
        <UiIcon name="ostrzezenie" className="size-3.5" />
        {S.safety.draftTag}
      </Badge>
      <p className="font-medium">{S.safety.intro}</p>
      <ul className="list-disc pl-6">
        {S.safety.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className="text-muted-foreground">{S.disclaimer}</p>
    </div>
  )
}
