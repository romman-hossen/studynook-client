"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

// Real numbers from the database (rooms, confirmed bookings, members)
export default function HeroStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiRequest("/stats")
      .then((data) => setStats(data))
      .catch(() => setStats(null));
  }, []);

  const items = [
    { label: "Study Rooms", value: stats?.rooms },
    { label: "Bookings", value: stats?.bookings },
    { label: "Members", value: stats?.users },
  ];

  return (
    <div className="grid grid-cols-3 gap-4 max-w-md">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={index > 0 ? "border-l border-border/70 pl-4" : ""}
        >
          <p className="font-heading text-2xl font-bold text-foreground">
            {stats ? (
              item.value.toLocaleString()
            ) : (
              <span className="inline-block h-7 w-10 animate-pulse rounded-md bg-muted/20 align-middle" />
            )}
          </p>
          <p className="text-xs text-muted font-medium mt-0.5">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
