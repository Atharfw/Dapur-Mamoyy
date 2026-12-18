"use client";

import { useEffect, useState } from "react";
import { subscribe } from "@/lib/storage";

export function useSimpanan<T>(ambil: () => T, awal: T): [T, boolean] {
  const [nilai, setNilai] = useState<T>(awal);
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    setNilai(ambil());
    setSiap(true);
    return subscribe(() => setNilai(ambil()));
  }, [ambil]);
  return [nilai, siap];
}
