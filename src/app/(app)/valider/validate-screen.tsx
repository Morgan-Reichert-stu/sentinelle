"use client";

import { useApprovalBus } from "@/components/approval/approval-provider";
import { PhonePrompt } from "@/components/approval/phone-prompt";

export function ValidateScreen() {
  const { signal, notify } = useApprovalBus();
  return <PhonePrompt mode="page" signal={signal} onAnswered={notify} />;
}
