"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function TrackForm({
  defaultOrder = "",
  defaultEmail = "",
}: {
  defaultOrder?: string;
  defaultEmail?: string;
}) {
  const router = useRouter();
  const [order, setOrder] = useState(defaultOrder);
  const [email, setEmail] = useState(defaultEmail);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams({
          order: order.trim(),
          email: email.trim(),
        });
        router.push(`/track?${params.toString()}`);
      }}
      className="space-y-5"
    >
      <label className="block">
        <span className="block text-[14px] font-medium text-ink mb-1.5">Order number</span>
        <input
          value={order}
          onChange={(e) => setOrder(e.target.value)}
          required
          placeholder="BTCS-XXXXXX"
          className="mono w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink"
        />
      </label>
      <label className="block">
        <span className="block text-[14px] font-medium text-ink mb-1.5">Email on the order</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
          className="w-full h-12 px-3.5 border border-line-strong bg-card text-[16px] text-ink outline-none focus:border-ink"
        />
      </label>
      <Button type="submit" variant="primary" size="lg" full>
        Track order
      </Button>
    </form>
  );
}
