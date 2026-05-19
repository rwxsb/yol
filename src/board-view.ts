import { ItemView, Modal, WorkspaceLeaf } from "obsidian";
import { VIEW_TYPE, TaskItem, YolSettings } from "./types";
import { scanTasks, assignColumn } from "./scanner";
import { moveTask } from "./updater";
import type YolPlugin from "./main";

export class BoardView extends ItemView {
  private plugin: YolPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: YolPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE;
  }
  getDisplayText(): string {
    return "Yol";
  }
  getIcon(): string {
    return "list-checks";
  }

  async onOpen() {
    await this.refresh();
  }

  async onClose() {
    this.contentEl.empty();
  }

  async refresh() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("yol-container");

    const settings = this.plugin.settings;
    const tasks = await scanTasks(this.app.vault, settings);

    const grouped = new Map<number, TaskItem[]>();
    for (let i = 0; i < settings.columns.length; i++) {
      grouped.set(i, []);
    }
    for (const task of tasks) {
      const idx = assignColumn(task, settings);
      grouped.get(idx)?.push(task);
    }

    const board = contentEl.createDiv({ cls: "yol-board" });

    for (let i = 0; i < settings.columns.length; i++) {
      const col = settings.columns[i];
      const colTasks = grouped.get(i) || [];
      if (col.type === "completed") {
        colTasks.sort((a, b) => (b.completionDate || "").localeCompare(a.completionDate || ""));
      }
      this.renderColumn(board, col, colTasks, i);
    }
  }

  private renderColumn(
    board: HTMLElement,
    col: YolSettings["columns"][0],
    tasks: TaskItem[],
    colIdx: number
  ) {
    const colEl = board.createDiv({ cls: "yol-column" });

    const header = colEl.createDiv({ cls: "yol-column-header" });
    header.createSpan({ text: col.name, cls: "yol-column-title" });
    header.createSpan({
      text: String(tasks.length),
      cls: "yol-column-count",
    });

    const list = colEl.createDiv({ cls: "yol-card-list" });
    list.dataset.column = String(colIdx);

    list.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      list.addClass("yol-drop-active");
    });

    list.addEventListener("dragleave", (e) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (!related || !list.contains(related)) {
        list.removeClass("yol-drop-active");
      }
    });

    list.addEventListener("drop", async (e) => {
      e.preventDefault();
      list.removeClass("yol-drop-active");

      const raw = e.dataTransfer?.getData("text/plain");
      if (!raw) return;

      let data: { filePath: string; line: number; rawLine: string; fromColumn: number };
      try {
        data = JSON.parse(raw);
      } catch {
        return;
      }

      if (data.fromColumn === colIdx) return;

      const fromCol = this.plugin.settings.columns[data.fromColumn];
      const toCol = this.plugin.settings.columns[colIdx];

      try {
        await moveTask(
          this.app.vault,
          data.filePath,
          data.line,
          data.rawLine,
          fromCol,
          toCol
        );
      } catch (err) {
        console.error("Yol: failed to move task", err);
      }
      // Vault modify event will trigger board refresh
    });

    const limit = this.plugin.settings.completedLimit;
    const isLimited = col.type === "completed" && limit > 0 && tasks.length > limit;
    const visible = isLimited ? tasks.slice(0, limit) : tasks;

    for (const task of visible) {
      this.renderCard(list, task, colIdx);
    }

    if (isLimited) {
      const showMore = list.createDiv({ cls: "yol-show-more" });
      showMore.setText(`Show all ${tasks.length} completed`);
      showMore.addEventListener("click", () => {
        showMore.remove();
        for (const task of tasks.slice(limit)) {
          this.renderCard(list, task, colIdx);
        }
      });
    }
  }

  private renderCard(list: HTMLElement, task: TaskItem, colIdx: number) {
    const card = list.createDiv({ cls: "yol-card" });
    card.draggable = true;

    const displayText = task.text
      .replace(/#[\w-]+(\/[\w-]+)*/g, "")
      .replace(/(?:✅|⏳|📅)\s*\d{4}-\d{2}-\d{2}/gu, "")
      .trim();

    card.createDiv({ cls: "yol-card-text", text: displayText });

    const tagsEl = card.createDiv({ cls: "yol-card-tags" });
    for (const tag of task.tags) {
      tagsEl.createSpan({ cls: "yol-tag", text: `#${tag}` });
    }

    const source = card.createDiv({ cls: "yol-card-source" });
    const pathParts = task.filePath.replace(".md", "").split("/");
    const displayPath = pathParts.length > 1 ? pathParts.slice(-2).join(" / ") : pathParts[0];
    const link = source.createEl("a", {
      text: displayPath,
      cls: "yol-card-link",
    });
    link.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.app.workspace.openLinkText(task.filePath, "", false);
    });

    card.addEventListener("dblclick", () => {
      this.app.workspace.openLinkText(task.filePath, "", false);
    });

    card.addEventListener("click", (e) => {
      if (e.detail !== 1) return;
      const target = e.target as HTMLElement;
      if (target.closest(".yol-card-link")) return;
      new TaskModal(this.app, task, displayText).open();
    });

    card.addEventListener("dragstart", (e) => {
      card.addClass("yol-card-dragging");
      e.dataTransfer?.setData(
        "text/plain",
        JSON.stringify({
          filePath: task.filePath,
          line: task.line,
          rawLine: task.rawLine,
          fromColumn: colIdx,
        })
      );
    });

    card.addEventListener("dragend", () => {
      card.removeClass("yol-card-dragging");
    });
  }
}

class TaskModal extends Modal {
  private task: TaskItem;
  private displayText: string;

  constructor(app: import("obsidian").App, task: TaskItem, displayText: string) {
    super(app);
    this.task = task;
    this.displayText = displayText;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createDiv({ cls: "yol-popup-text", text: this.displayText });

    const tagsEl = contentEl.createDiv({ cls: "yol-popup-tags" });
    for (const tag of this.task.tags) {
      tagsEl.createSpan({ cls: "yol-tag", text: `#${tag}` });
    }

    const source = contentEl.createDiv({ cls: "yol-popup-source" });
    const popupParts = this.task.filePath.replace(".md", "").split("/");
    const popupPath = popupParts.length > 1 ? popupParts.slice(-2).join(" / ") : popupParts[0];
    const link = source.createEl("a", { text: popupPath, cls: "yol-card-link" });
    link.addEventListener("click", (e) => {
      e.preventDefault();
      this.close();
      this.app.workspace.openLinkText(this.task.filePath, "", false);
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}
