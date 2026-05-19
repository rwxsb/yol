import { Vault } from "obsidian";
import { TaskItem, YolSettings } from "./types";

const TASK_REGEX = /^- \[([ x])\]\s+(.*)/;
const TAG_REGEX_SOURCE = "#([\\w-]+(?:\\/[\\w-]+)*)";
const COMPLETION_DATE_REGEX = /✅\s*(\d{4}-\d{2}-\d{2})/;

export async function scanTasks(
  vault: Vault,
  settings: YolSettings
): Promise<TaskItem[]> {
  const tasks: TaskItem[] = [];
  const filterSet = new Set(settings.filterTags);
  const files = vault.getMarkdownFiles();

  for (const file of files) {
    const content = await vault.cachedRead(file);
    const lines = content.split("\n");

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(TASK_REGEX);
      if (!match) continue;

      const completed = match[1] === "x";
      const text = match[2];

      const tags: string[] = [];
      const tagRegex = new RegExp(TAG_REGEX_SOURCE, "g");
      let tagMatch: RegExpExecArray | null;
      while ((tagMatch = tagRegex.exec(text)) !== null) {
        tags.push(tagMatch[1]);
      }

      if (!tags.some((t) => filterSet.has(t))) continue;

      let completionDate: string | undefined;
      if (completed) {
        const dateMatch = text.match(COMPLETION_DATE_REGEX);
        if (dateMatch) completionDate = dateMatch[1];
      }

      tasks.push({
        filePath: file.path,
        line: i,
        rawLine: line,
        text,
        completed,
        tags,
        id: `${file.path}:${i}`,
        completionDate,
      });
    }
  }

  return tasks;
}

export function assignColumn(task: TaskItem, settings: YolSettings): number {
  if (task.completed) {
    const idx = settings.columns.findIndex((c) => c.type === "completed");
    return idx >= 0 ? idx : settings.columns.length - 1;
  }

  for (let i = 0; i < settings.columns.length; i++) {
    const col = settings.columns[i];
    if (col.type === "tagged" && col.tag && task.tags.includes(col.tag)) {
      return i;
    }
  }

  const catchAll = settings.columns.findIndex((c) => c.type === "catch-all");
  return catchAll >= 0 ? catchAll : 0;
}
