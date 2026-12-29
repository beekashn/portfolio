import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/": ["./db/supabase-ca.crt"],
    "/vault": ["./db/supabase-ca.crt"],
    "/api/hunt": ["./db/supabase-ca.crt"],
    "/api/hunt/**": ["./db/supabase-ca.crt"],
  },
};

export default nextConfig;
