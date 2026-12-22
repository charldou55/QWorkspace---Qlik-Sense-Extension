# QWorkspace — Canvas & UX

QWorkspace 1.3.3 combines sheet navigation and filters in one Qlik Sense visualization. Floating controls keep more of the sheet available for charts. A grid placement is also available.

[Download the QMC package](./dist/QWorkspace_1.3.3_QMC.zip)

## Install and try it

1. Download the ZIP in `dist/`. The GitHub source archive contains additional files and is unsuitable for QMC import.
2. Import the package under **Extensions** in QMC. Open a test app in edit mode and add **QWorkspace** to a sheet.
3. Add dimensions in the property panel or use **Smart Import** on a standalone instance. Review the proposed dimensions before applying changes. The importer does not reproduce every native filter pane setting.
4. Switch to analysis mode to try the drawers. Choose floating or grid placement and adjust the drawer sizes to suit the sheet.

The property panel is primarily in English. The navigator supports Hebrew and English. Filter controls and calendar labels are in Hebrew with right-to-left layout. Changing the navigation language does not translate the filter panel.

## Features

- Search sheets, create categories, choose icons and keep favorites.
- Group filters by category, search values, paste exact values and select dates or ranges.
- Reuse a master visualization. Linked deployment can modify eligible sheets. Review the proposed changes in a test copy first.
- Optionally enable report information, support and sharing per object.

## Data handling

The extension uses the current Qlik session. It has no bundled data, analytics service or remote font dependency. Navigation preferences use browser session storage by default. Persistent favorites can store sheet identifiers locally.

Support, sharing and report information start disabled. Support addresses and optional variable names start empty. Users can preview support text before copying it or opening their mail client. A shared link reveals the Qlik host and object identifiers. Selection summaries and copied diagnostic reports can contain app data. Review them before sharing. Use synthetic examples when reporting issues publicly.

## Development

The folder, entry module and manifest use the same identifier, `QWorkspace`. Existing objects with another extension ID are not migrated automatically.

Run the offline checks from the repository root with Node.js 20 or later.

```sh
node tests/check.mjs
```

The checks use simulated Qlik responses. Verify rendering, selection behavior and any sheet edits in a test app before deploying.

To rebuild the installable package with Info-ZIP on Linux or macOS, use a clean checkout and run the following command from the repository root.

```sh
zip -X dist/QWorkspace_1.3.3_QMC.zip QWorkspace/*
```
