export interface YolSettings {
  filterTags: string[];
  columns: ColumnDef[];
  completedLimit: number;
}

export interface ColumnDef {
  name: string;
  type: "catch-all" | "tagged" | "completed";
  tag?: string;
}

export interface TaskItem {
  filePath: string;
  line: number;
  rawLine: string;
  text: string;
  completed: boolean;
  tags: string[];
  id: string;
  completionDate?: string;
}

export const DEFAULT_SETTINGS: YolSettings = {
  filterTags: ["do"],
  columns: [
    { name: "New", type: "catch-all" },
    { name: "In Progress", type: "tagged", tag: "wip" },
    { name: "Done", type: "completed" },
  ],
  completedLimit: 20,
};

export const VIEW_TYPE = "yol-board";
