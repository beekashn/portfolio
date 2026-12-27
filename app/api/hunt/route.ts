import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { huntClient, privateHeaders } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await huntClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isAuthSessionMissingError(error) && error.status !== 401 && error.status !== 403) {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
  if (!user || user.app_metadata.provider !== "github") {
    return Response.json({ username: null }, { headers: privateHeaders });
  }
  const { data } = await supabase.from("profiles").select("username").eq("id", user.id).single();
  if (!data) return new Response(null, { status: 503, headers: privateHeaders });
  return Response.json({ username: data.username }, { headers: privateHeaders });
}
