"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import RoomForm from "@/components/rooms/RoomForm";
import toast from "react-hot-toast";

export default function AddRoomContent() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (newRoomData) => {
    setIsSubmitting(true);
    try {
      // The server saves the logged in user as the owner
      await apiRequest("/rooms", { method: "POST", body: newRoomData });
      toast.success("Room added successfully");
      router.push("/my-listings");
    } catch (error) {
      toast.error(error.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm max-w-3xl mx-auto">
      <RoomForm
        initialValues={{
          name: "",
          description: "",
          image: "",
          floor: "Floor 1",
          capacity: { min: 2, max: 6 },
          hourlyRate: 8,
          amenities: ["Wi-Fi", "Quiet Zone"],
        }}
        submitLabel="Publish Room"
        isSubmitting={isSubmitting}
        onCancel={() => router.back()}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
