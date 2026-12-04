export type MediaKind = "image" | "pdf";

export type DbMedia = {
  id: string;
  node_id: string;
  kind: MediaKind;
  storage_path: string;
  cover_path: string | null;
  title: string | null;
  alt: string | null;
  sort_order: number;
  created_at: string;
};

export type AdminMediaItem = DbMedia & {
  previewUrl: string;
};
