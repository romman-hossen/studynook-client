import { Suspense } from "react";
import { notFound } from "next/navigation";
import RoomDetailsContent from "@/components/rooms/RoomDetailsContent";
import Spinner from "@/components/common/Spinner";

const API_URL = process.env.API_URL || "http://localhost:5000";

// Get one room from the Express server (returns null if not found)
async function getRoom(id) {
  try {
    const res = await fetch(`${API_URL}/api/rooms/${id}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const room = await getRoom(id);

  if (!room) {
    return {
      title: "StudyNook – Room Not Found",
    };
  }

  return {
    title: `StudyNook – ${room.name}`,
    description: room.description.slice(0, 160),
  };
}

async function RoomDetailsAsync({ params }) {
  const { id } = await params;
  const room = await getRoom(id);

  if (!room) {
    notFound();
  }

  return <RoomDetailsContent initialRoom={room} />;
}

export default function RoomDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="py-24">
          <Spinner fullPage={false} label="Loading room details..." />
        </div>
      }
    >
      <RoomDetailsAsync params={params} />
    </Suspense>
  );
}
