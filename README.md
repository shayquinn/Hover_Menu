# Hover Menu

A lightweight, JSON-driven dropdown navigation menu with hover and click-to-pin support. No dependencies.

![Hover Menu](Screenshot.png)

---

## Getting Started

Drop the files into your project and make sure your HTML includes:

```html
<div id="app"></div>
<link rel="stylesheet" href="css/reset.css">
<link rel="stylesheet" href="css/style.css">
<script src="js/script.js"></script>
```

The menu builds itself automatically from `js/menu-data.json` on page load.

---

## Building Your Menu (menu-data.json)

The JSON is a flat list of **alternating pairs**: a menu title followed by its items array.

```json
[
    "File",     [ "New", "Open", "Save" ],
    "Edit",     [ "Undo", "Redo", "Cut" ],
    "View",     [ "Zoom In", "Zoom Out" ]
]
```

### Adding a Submenu

Place an array **immediately after** the item it should belong to. That item becomes the submenu trigger:

```json
"File",
[
    "New",
    "Open",
    "Save",
    "Save as",
    [ "Word Doc", "PDF", "Plain Text" ]
]
```

`"Save as"` now opens a submenu with three options. Submenus can be nested as deeply as you like — just keep adding arrays after the trigger item.

---

## Features

| Feature | How it works |
|---|---|
| **Hover to open** | Moving over a top-level button opens its dropdown |
| **Click to pin** | Clicking a button locks its dropdown open — hover away and it stays |
| **Click to unpin** | Click the same button again to close and unpin |
| **Child pin cascade** | Unpinning a menu also unpins and closes all its child submenus |
| **Click outside** | Clicking anywhere outside the menu clears all pins and closes everything |
| **Auto-width** | Each dropdown sizes to fit its longest item automatically |
| **Unique IDs** | Every item gets a positional ID e.g. `file_2`, `file_3_1` (menu name + row numbers) |

---

## Handling Menu Selections

Open `js/script.js` and find `onMenuSelect` near the top — this is the only function you need to edit:

```js
function onMenuSelect(itemName, itemId, fullPath) {
    // itemName  — label of the clicked item        e.g. "Save As"
    // itemId    — positional ID                    e.g. "file_4"
    // fullPath  — full breadcrumb                  e.g. "File → Save As"
}
```

Example:

```js
function onMenuSelect(itemName, itemId, fullPath) {
    if (itemId === 'file_3') doSave();
    if (fullPath.startsWith('Edit')) handleEdit(itemName);
}
```

---

## Customising Colours

All colours are CSS variables in `css/style.css`:

```css
:root {
    --bg-toolbar:        #f5f5f5;   /* menu bar background */
    --bg-dropdown:       #ffffff;   /* dropdown background */
    --bg-dropdown-hover: #e0e0e0;   /* item hover highlight */
    --accent:            #0083d4;   /* active/open outline */
    --accent-pinned:     #00d49b;   /* pinned outline */
}
```

---

## Demo Code

The selection display panel at the bottom of the page is demo-only. It is clearly marked in `script.js` between:

```
// ========== DEMO CODE - REMOVE BEFORE PRODUCTION ==========
...
// ========== END DEMO CODE ==========
```

Delete that block and remove the `addDemoContent(); // DEMO` call in `init()` when you no longer need it.
