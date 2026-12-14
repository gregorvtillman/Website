# Saved transition fade presets

The active site uses no fade for all three sections. Fade behavior is preserved as a small set of presets for easy comparison later.

| Preset | Completed Works | 22nd Century Arcadia | Professional Work |
| --- | --- | --- | --- |
| `none` (current) | No fade | No fade | No fade |
| `comparison` | Full black | 70% black | No fade |
| `full-black` | Full black | Full black | Full black |

To switch presets, change `activeFadePreset` near the top of `assets/site.js` and set each section page's `data-transition-fade` value to the same preset in its `<body>` tag. Mobile keeps its vertical expansion transition and does not rotate.
