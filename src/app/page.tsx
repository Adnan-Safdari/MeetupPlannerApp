import { Suspense } from "react";
import { Home } from "@/components/home";

// Suspense lets the date presets ("rest of this month") be computed per visit, not at build time.
export default function Page() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
