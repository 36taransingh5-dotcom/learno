import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

/** App-name wordmark ("Piko."). `light` for use on the gradient hero. */
export function Wordmark({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
      {APP_NAME}<span className={light ? "text-white/70" : "text-indigo-500"}>.</span>
    </Link>
  );
}
