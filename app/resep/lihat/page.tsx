import { Suspense } from "react";
import DetailResep from "./DetailResep";

export default function Halaman() {
  return (
    <Suspense>
      <DetailResep />
    </Suspense>
  );
}
