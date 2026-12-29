# Changelog

## 2.0.3 — consolidated release
- Reinforced compact cell map: two rows, inline cell number and arrow, voltage below, automatic 8×12 for 96 cells, four statistics in one row.
- Visible running card version in header and Settings; warn about a previously registered older resource.
- Added compact layout regression tests and Chromium geometry checks in CI.
- Includes every feature and fix from 2.0.2.

## 2.0.2 — previous consolidated release
- Moved used Ah sensor discovery and explicitly configured optional HA number action into Settings; removed the Special tab and local Ah persistence.
- Human-readable uptime with exact seconds/minutes/hours/days thresholds; missing/invalid values show a dash.
- No direct CAN/MQTT commands, no SOC overrides; explicit confirmation, HA admin, entity scope, Ah unit, range and step checks.
- Actual BMS write support is not confirmed for the current installation.
- Clickable summary: SOC, 12 battery metrics and four cell statistics open the history view with all time presets and return navigation.
- Removed balancing count from summary only; retained in diagnostics.
- Consistent kW/kWh history, BMS extrema and spread history, clearly labelled pack-voltage/count fallback for historical average when no average sensor is available.
- All monitoring and history remain read-only; optional Ah write is isolated and disabled by default.

### Earlier fixes included in 2.0.2
- Fixed minimum/maximum colors in both chart modes, including exact warning/critical thresholds of 15 and 30 mV. Grid borders preserve extrema and warning backgrounds remain.
- Added exact 1-hour and 8-hour history presets.
- Editable settings tab with validation, local browser persistence and reset to HA card configuration.
- No changes to the existing BMS, MQTT, CAN or inverter control paths.

## 2.0.1
- Compact map: two rows per cell, direction arrow next to number, right arrow for neutral.
- Reduced vertical spacing and compact statistics on mobile. No data or history changes.

## 2.0.0
- Battery Monitor Pro: six tabs, automatic Battery Emulator discovery, visual configuration.
- Live cell profile, individual and battery parameter history, range selection.
- Marketplace-ready single-file build and validation workflow.
