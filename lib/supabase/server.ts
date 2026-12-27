import "server-only";

import { createServerClient } from "@supabase/ssr";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { siteUrl } from "@/lib/site-url";

export const huntOrigin = process.env.NODE_ENV === "development" ? "http://localhost:3000" : siteUrl;
export const privateHeaders = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  "Referrer-Policy": "no-referrer",
};

export function huntRedirect(location: string) {
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: location } });
}

// Route handlers own refresh and cookie writes. There is no browser auth client.
export async function huntClient(readOnly = false) {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { httpOnly: true, secure: huntOrigin.startsWith("https:"), sameSite: "lax", path: "/" },
      cookies: {
        encode: "tokens-only",
        getAll: () => store.getAll(),
        setAll(changes) {
          // Only route handlers can persist refreshed cookies.
          if (readOnly) return;
          for (const { name, value, options } of changes) store.set(name, value, options);
        },
      },
    },
  );
}

export async function huntPlayer(readOnly = false) {
  const supabase = await huntClient(readOnly);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isAuthSessionMissingError(error) && error.status !== 401 && error.status !== 403) {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
  if (!user || user.app_metadata.provider !== "github") return null;
  return { supabase, user };
}
