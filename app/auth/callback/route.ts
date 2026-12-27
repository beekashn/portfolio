import { huntClient, huntRedirect } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  if (!code || params.has("error")) return huntRedirect("/hunt-auth.html#error");

  const supabase = await huntClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return huntRedirect(error ? "/hunt-auth.html#error" : "/hunt-auth.html#success");
}
