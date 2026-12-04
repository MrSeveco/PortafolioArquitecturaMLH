import { revalidatePath, revalidateTag } from "next/cache";

export const PUBLIC_CONTENT_TAG = "public-content";

/** Invalida el caché del sitio público y el sitemap tras cambios en el panel. */
export function revalidatePublicSite(): void {
  revalidateTag(PUBLIC_CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}
