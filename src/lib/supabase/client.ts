"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";
import { supabasePublishableKey, supabaseUrl } from "./env";

/** Browser client for facilitator pages. Row-level security applies. */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl(), supabasePublishableKey());
}
