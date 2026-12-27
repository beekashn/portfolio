import { huntClient, huntOrigin, huntRedirect } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await huntClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: huntOrigin + "/auth/callback" },
  });
  return huntRedirect(error ? "/hunt-auth.html#error" : data.url);
}
