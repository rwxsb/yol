# Yol

Drag-and-drop kanban task board for [Obsidian](https://obsidian.md/) that scans your vault for tasks by tag.

## How it works

Yol finds all `- [ ]` tasks in your vault that match your configured filter tags (e.g. `#do`, `#chrw`), groups them into columns, and lets you drag cards between columns. When you drop a card, Yol updates the tag in the source markdown file.

## Features

- **Tag-based scanning** — Configure which tags to show on the board.
- **Drag-and-drop** — Move tasks between columns by dragging cards. The source file is updated atomically.
- **Configurable columns** — Define columns as catch-all (untagged tasks), tagged (tasks with a specific tag), or completed.
- **Completion tracking** — Dropping a task into a completed column marks it `- [x]` and appends `✅ YYYY-MM-DD`. Moving it back unchecks it.
- **Completed column sorting** — Done column sorts by completion date, newest first.
- **Completed column limit** — Cap how many completed tasks are shown to prevent scroll fatigue.
- **Card truncation** — Long task text is truncated to 3 lines. Click a card to see the full text in a popup.
- **Source links** — Each card shows the parent folder and note name. Click to navigate to the source file.

## Installation

### From community plugins (after approval)

1. Open **Settings → Community plugins → Browse**.
2. Search for **Yol**.
3. Click **Install**, then **Enable**.

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/rwxsb/yol/releases/latest).
2. Create a folder `yol` inside your vault's `.obsidian/plugins/` directory.
3. Copy the three files into that folder.
4. Reload Obsidian and enable **Yol** in **Settings → Community plugins**.

## Usage

1. Open the board from the ribbon icon or command palette (**Yol: Open board**).
2. Configure filter tags and columns in **Settings → Yol**.
3. Drag tasks between columns.

## Settings

| Setting | Description |
|---|---|
| Filter tags | Comma-separated tags to scan for (without `#`). |
| Completed column limit | Max items shown in completed columns. `0` = show all. |
| Columns | Define column name, type (catch-all / tagged / completed), and tag. |

## License

[MIT](LICENSE)
