import { App, PluginSettingTab, Setting } from "obsidian";
import type YolPlugin from "./main";
import { ColumnDef } from "./types";

export class YolSettingsTab extends PluginSettingTab {
  plugin: YolPlugin;

  constructor(app: App, plugin: YolPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Filter tags")
      .setDesc("Comma-separated tags to show on the board (without #)")
      .addText((text) =>
        text
          .setPlaceholder("do, chrw")
          .setValue(this.plugin.settings.filterTags.join(", "))
          .onChange(async (value) => {
            this.plugin.settings.filterTags = value
              .split(",")
              .map((t) => t.trim())
              .filter((t) => t.length > 0);
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Completed column limit")
      .setDesc("Max items shown in completed columns. 0 = show all.")
      .addText((text) =>
        text
          .setPlaceholder("20")
          .setValue(String(this.plugin.settings.completedLimit))
          .onChange(async (value) => {
            const num = parseInt(value, 10);
            this.plugin.settings.completedLimit = isNaN(num) || num < 0 ? 0 : num;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl).setName("Columns").setHeading();

    for (let i = 0; i < this.plugin.settings.columns.length; i++) {
      this.renderColumn(containerEl, i);
    }

    new Setting(containerEl).addButton((btn) =>
      btn.setButtonText("Add column").onClick(async () => {
        this.plugin.settings.columns.push({
          name: "New Column",
          type: "tagged",
          tag: "",
        });
        await this.plugin.saveSettings();
        this.display();
      })
    );
  }

  private renderColumn(containerEl: HTMLElement, index: number) {
    const col = this.plugin.settings.columns[index];

    const s = new Setting(containerEl)
      .setName(`${index + 1}. ${col.name}`)
      .addText((text) =>
        text
          .setPlaceholder("Name")
          .setValue(col.name)
          .onChange(async (value) => {
            col.name = value;
            await this.plugin.saveSettings();
          })
      )
      .addDropdown((drop) =>
        drop
          .addOption("catch-all", "Catch-all")
          .addOption("tagged", "Tagged")
          .addOption("completed", "Completed")
          .setValue(col.type)
          .onChange(async (value) => {
            col.type = value as ColumnDef["type"];
            await this.plugin.saveSettings();
            this.display();
          })
      );

    if (col.type === "tagged") {
      s.addText((text) =>
        text
          .setPlaceholder("tag (without #)")
          .setValue(col.tag || "")
          .onChange(async (value) => {
            col.tag = value.trim();
            await this.plugin.saveSettings();
          })
      );
    }

    s.addButton((btn) =>
      btn
        .setIcon("trash")
        .setTooltip("Remove column")
        .onClick(async () => {
          this.plugin.settings.columns.splice(index, 1);
          await this.plugin.saveSettings();
          this.display();
        })
    );
  }
}
