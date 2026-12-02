import { PlanProvider } from "@/components/plan-provider"
import { PlanApp } from "@/components/plan-app"

export default function Home() {
  return (
    <PlanProvider>
      <PlanApp />
    </PlanProvider>
  )
}
