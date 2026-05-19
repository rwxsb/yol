import { Plugin } from "obsidian";
import { YolSettings, DEFAULT_SETTINGS, VIEW_TYPE } from "./types";
import { BoardView } from "./board-view";
import { YolSettingsTab } from "./settings";

export default class YolPlugin extends Plugin {
  settings: YolSettings = DEFAULT_SETTINGS;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  onunload() {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
  }

  async onload() {
    await this.loadSettings();

    this.registerView(VIEW_TYPE, (leaf) => new BoardView(leaf, this));

    this.addRibbonIcon("list-checks", "Yol Board", () => this.activateView());

    this.addCommand({
      id: "open-yol-board",
      name: "Open board",
      callback: () => this.activateView(),
    });

    this.addSettingTab(new YolSettingsTab(this.app, this));

    this.registerEvent(this.app.vault.on("modify", () => this.refreshBoard()));
    this.registerEvent(this.app.vault.on("delete", () => this.refreshBoard()));
    this.registerEvent(this.app.vault.on("create", () => this.refreshBoard()));
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.refreshBoard();
  }

  async activateView() {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (existing.length) {
      // If already in the main editor split, just reveal it
      if (existing[0].getRoot() === this.app.workspace.rootSplit) {
        this.app.workspace.revealLeaf(existing[0]);
        return;
      }
      // Otherwise detach it from the side panel
      existing[0].detach();
    }

    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  refreshBoard() {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
        if (leaf.view instanceof BoardView) {
          leaf.view.refresh();
        }
      }
    }, 300);
  }
}
