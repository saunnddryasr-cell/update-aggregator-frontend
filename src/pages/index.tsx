import { useEffect, useRef } from "react";
import { useRouter } from "next/router";

export default function IndexPage() {
  const router = useRouter();
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    router.replace("/review").catch(() => {});
  }, [router]);

  return null;
}
