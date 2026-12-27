import { huntOrigin, privateHeaders } from "@/lib/supabase/server";
import { loadHuntProgress } from "@/lib/hunt-progress";

export async function GET() {
  return progress(false);
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  return progress(true);
}

async function progress(start: boolean) {
  const data = await loadHuntProgress(start);
  if (data instanceof Response) return data;
  return Response.json(data ?? { username: null }, { headers: privateHeaders });
}
