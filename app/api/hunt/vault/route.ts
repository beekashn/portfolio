import { loadVault } from "@/lib/hunt-progress";
import { privateHeaders } from "@/lib/supabase/server";

export async function GET() {
  const vault = await loadVault();
  if (vault instanceof Response) return vault;
  return Response.json(vault, { headers: privateHeaders });
}
