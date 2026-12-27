import { huntClient, huntOrigin, privateHeaders } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  const supabase = await huntClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return new Response(null, { status: error ? 503 : 204, headers: privateHeaders });
}
