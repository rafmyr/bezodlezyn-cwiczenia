"use client"

import { Modal } from "@/components/modal"
import { Button } from "@/components/ui/button"
import { SafetyMessage } from "@/components/safety-message"
import { S } from "@/lib/strings.pl"

/** Komunikat bezpieczeństwa w oknie: stale dostępny w edytorze i w panelu pacjenta. */
export function SafetyDialog({ open, onClose, large }: { open: boolean; onClose: () => void; large?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={S.safety.title}
      footer={
        <Button className={large ? "min-h-14 px-6 text-base" : "min-h-11 px-4"} onClick={onClose}>
          {S.safety.close}
        </Button>
      }
    >
      <SafetyMessage large={large} />
    </Modal>
  )
}
