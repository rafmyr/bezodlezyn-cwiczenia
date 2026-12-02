import type { Metadata } from "next"
import { PlanProvider } from "@/components/plan-provider"
import { PatientApp } from "@/components/patient/patient-app"
import { S } from "@/lib/strings.pl"

export const metadata: Metadata = {
  title: `${S.patient.screenTitle} · ${S.appName}`,
  description: S.patient.footer,
}

// Trasa pacjenta (odpowiednik trybu dyżuru Karty): ten sam program co
// w edytorze, ale duże przyciski, mało elementów i zero edycji.
export default function PatientPage() {
  return (
    <PlanProvider>
      <PatientApp />
    </PlanProvider>
  )
}
