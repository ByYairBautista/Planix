"use client";

import { EmptyState as EmptyStateBase } from "@/components/ui";

export default function EmptyState(props: { title: string; subtitle: string; icon: string; action?: () => void; actionLabel?: string }) {
  return <EmptyStateBase {...props} />;
}
