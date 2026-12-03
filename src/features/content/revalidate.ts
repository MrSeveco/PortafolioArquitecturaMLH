import { revalidatePath } from "next/cache";

/** Invalida el caché del sitio público y el sitemap tras cambios en el panel. */
export function revalidatePublicSite(): void {
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}
