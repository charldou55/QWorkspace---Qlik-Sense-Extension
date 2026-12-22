# QWorkspace — Canvas & UX for Qlik Sense

**Give your dashboards more room for analysis.** QWorkspace combines sheet navigation, a filter center and optional report actions in a single Qlik Sense extension. Compact floating buttons keep the canvas available for visualizations; on demand, users open a dedicated drawer instead of occupying permanent space with navigation and filter panes.

[**Download QWorkspace 1.3.3 for QMC**](./dist/QWorkspace_1.3.3_QMC.zip)

![QWorkspace dashboard with compact navigation and filter buttons](docs/screenshots/canvas.png)

*Screenshots show the released QWorkspace 1.3.3 controls running with simulated Qlik responses on an illustrative sales dashboard. All labels, identifiers and business figures are fictional; no production environment is shown.*

## What QWorkspace brings to a sheet

| Capability | What you can do |
| --- | --- |
| **Compact workspace** | Use floating or grid-based controls; customize placement, width, height, colors and presentation. |
| **Sheet navigation** | Search accessible sheets, organize them into categories, customize names and icons, and find favorites or recently visited sheets. |
| **Filter center** | Build a grouped, searchable filter drawer from native Qlik dimensions, with collapsible categories and a configurable initial category. |
| **Value selection** | Open a dedicated value popup, search field values, select possible values and preview a pasted list before applying it. |
| **Date filtering** | Select a single day, year or date range, including calendar shortcuts and current/previous-year presets. |
| **Smart Filter Import** | Review and import eligible native filter-pane dimensions from the current sheet into a standalone QWorkspace object. |
| **Reusable settings** | Use a master visualization and linked instances for consistent navigation and filtering across sheets. |
| **Optional report actions** | Enable report information, support and sharing per object when your organization needs them. |

## Screenshots

### Sheet navigation

A full-height drawer keeps navigation close at hand. Groups, search, favorites and recent sheets make it easier to move around a larger application.

![Sheet navigation drawer with grouped sheets, search and favorites](docs/screenshots/navigation.png)

### Filter center and value popup

Filters are grouped by category, and a value popup opens alongside the drawer without consuming permanent sheet space.

![RTL filter center with grouped dimensions and a region value popup](docs/screenshots/filters.png)

### Date picker

Date filters support date ranges, single days, year selection and quick presets.

![RTL date picker with calendar and date range shortcuts](docs/screenshots/date-picker.png)

## Install and try it

1. Download the [QMC-ready ZIP](./dist/QWorkspace_1.3.3_QMC.zip) from `dist/`. Do not use GitHub's automatically generated source ZIP for QMC import.
2. In Qlik Sense Enterprise on Windows, import the package under **Extensions** in the Qlik Management Console (QMC).
3. Open a test application in edit mode. Add **QWorkspace** to a sheet from the custom objects.
4. Add native dimensions in the property panel, or use **Smart Import** on a standalone instance. Review the proposed dimensions before applying changes; the importer does not reproduce every native filter-pane setting.
5. Switch to analysis mode to try the navigation and filters. Choose floating or grid placement, and adjust the drawer sizes to suit the sheet.

### Configuration

- **General:** enable or disable navigation and access to filters.
- **Filters:** organize dimensions into categories; choose the display mode, initial category and value popup sizing.
- **Navigation:** configure individual sheet overrides, category names, ordering, search and favorites.
- **Size & position / Styling:** adjust floating controls, drawer dimensions and appearance.
- **Report actions:** optionally enable support, report information and sharing.

The property panel is primarily in English. Navigation supports Hebrew (RTL) and English (LTR). Filter controls and calendar labels are in Hebrew with right-to-left layout; changing the navigator language does not translate the filters.

## Compatibility and deployment

- Intended for Qlik Sense Enterprise on Windows (QMC installation).
- Validate the extension with your Qlik version in a separate DEV environment before rolling it out. Offline tests and the demonstration screenshots do not establish compatibility with every server release.
- The folder, entry module and manifest share the extension identifier `QWorkspace`. Existing objects that use a different extension ID are not migrated automatically.
- Replacing an extension in QMC can affect all its instances on that site. A copied application alone does not isolate an extension replacement.
- Linked deployment can modify eligible sheets; review proposed changes before applying them in a test environment.

## Data handling

The extension uses the current Qlik session. It contains no bundled data, analytics service or remote font dependency. Navigation preferences use browser session storage by default; persistent favorites can store sheet identifiers locally.

Support, sharing and report information start disabled. Support addresses and optional variable names start empty. Users can preview support text before copying it or opening their mail client. A shared link can reveal the Qlik host and object identifiers. Selection summaries and copied diagnostic reports can contain application data. Review them before sharing, and use synthetic examples when reporting public issues.

QWorkspace does not replace Qlik's own permission model. Configure access and data security in Qlik itself.

## Development

Run the offline checks from the repository root with Node.js 20 or later:

```sh
node tests/check.mjs
```

The checks use simulated Qlik responses. Verify rendering, selection behavior and any sheet edits in a test application before deploying.

Build the installable package with Info-ZIP on Linux or macOS from a clean checkout:

```sh
zip -X dist/QWorkspace_1.3.3_QMC.zip QWorkspace/*
```

## Feedback

Suggestions and reproducible bug reports are welcome in [GitHub Issues](https://github.com/charldou55/QWorkspace---Qlik-Sense-Extension/issues). Include your Qlik Sense version, QWorkspace version, expected behavior and reproduction steps; remove any workplace data, hostnames, identifiers and credentials.
