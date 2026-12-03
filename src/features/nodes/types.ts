export type NodeStatus = "draft" | "published" | "archived";

export type DbNode = {
  id: string;
  parent_id: string | null;
  slug: string;
  title: string;
  description: string | null;
  depth: number;
  sort_order: number;
  status: NodeStatus;
  tech_sheet: Record<string, string> | null;
  cover_media_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TreeNode = DbNode & {
  children: TreeNode[];
  mediaCount: number;
};
