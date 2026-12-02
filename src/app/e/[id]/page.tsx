import { Suspense } from "react";
import { EventSkeleton, EventView } from "@/components/event-view";

export default function Page({ params }: PageProps<"/e/[id]">) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      <Event params={params} />
    </Suspense>
  );
}

async function Event({ params }: { params: PageProps<"/e/[id]">["params"] }) {
  const { id } = await params;
  return <EventView id={id} />;
}
