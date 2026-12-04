import { mediaRouteParamsSchema } from "@/features/media/schemas";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server";

export const dynamic = "force-dynamic";

const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
]);

function notFoundResponse() {
  return new Response("No encontrado", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; variant: string }> },
) {
  const parsed = mediaRouteParamsSchema.safeParse(await context.params);
  if (!parsed.success) {
    return notFoundResponse();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return new Response("Servicio no configurado", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const { id, variant } = parsed.data;
  const proxyMode = new URL(request.url).searchParams.get("proxy") === "1";

  // RLS impide que visitantes lean medios de nodos no publicados.
  const { data: row, error } = await supabase
    .from("node_media")
    .select("id, node_id, kind, storage_path, cover_path")
    .eq("id", id)
    .maybeSingle();

  if (error || !row) {
    return notFoundResponse();
  }

  const objectPath = variant === "cover" ? row.cover_path : row.storage_path;
  if (!objectPath) {
    return notFoundResponse();
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("media")
    .createSignedUrl(objectPath, 60);

  if (signError || !signed?.signedUrl) {
    return notFoundResponse();
  }

  if (!proxyMode) {
    return new Response(null, {
      status: 307,
      headers: {
        Location: signed.signedUrl,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  }

  const upstream = await fetch(signed.signedUrl);
  if (!upstream.ok || !upstream.body) {
    return notFoundResponse();
  }

  const rawType = upstream.headers.get("content-type")?.split(";")[0]?.trim();
  const contentType =
    rawType && ALLOWED_CONTENT_TYPES.has(rawType)
      ? rawType
      : "application/octet-stream";

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Cookie",
    },
  });
}
