import { Vault, TFile } from "obsidian";
import { ColumnDef } from "./types";

export async function moveTask(
  vault: Vault,
  filePath: string,
  lineNum: number,
  rawLine: string,
  fromCol: ColumnDef,
  toCol: ColumnDef
): Promise<void> {
  const file = vault.getAbstractFileByPath(filePath);
  if (!(file instanceof TFile)) return;

  await vault.process(file, (content) => {
    const lines = content.split("\n");
    if (lineNum >= lines.length) return content;

    // Verify the line still matches what we scanned — if the file was
    // edited since the last scan the line number may be stale.
    if (lines[lineNum] !== rawLine) return content;

    let line = lines[lineNum];

    // Handle completion state
    if (toCol.type === "completed" && !fromCol.type.includes("completed")) {
      line = line.replace("- [ ]", "- [x]");
      const today = new Date().toISOString().split("T")[0];
      line += ` ✅ ${today}`;
    } else if (fromCol.type === "completed" && toCol.type !== "completed") {
      line = line.replace("- [x]", "- [ ]");
      line = line.replace(/\s*✅\s*\d{4}-\d{2}-\d{2}$/, "");
    }

    // Remove old column tag
    if (fromCol.type === "tagged" && fromCol.tag) {
      const escaped = escapeRegex(fromCol.tag);
      line = line.replace(new RegExp(`\\s*#${escaped}(?!\\w)`, "g"), "");
    }

    // Add new column tag after the checkbox
    if (toCol.type === "tagged" && toCol.tag) {
      line = line.replace(
        /^(- \[[ x]\]\s*)/,
        `$1#${toCol.tag} `
      );
    }

    lines[lineNum] = line;
    return lines.join("\n");
  });
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
