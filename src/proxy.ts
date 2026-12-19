import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Facilitator pages only. Pupil pages use their own signed cookie, not Supabase auth.
  matcher: ["/facilitator/:path*", "/auth/:path*"],
};
