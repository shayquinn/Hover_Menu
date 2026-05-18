// Enhanced Stable Dropdown Navigation Menu - Array-Based Pin Tracking
// All pin operations are driven by a central array data structure

(function () {
    'use strict';

    // ========== GLOBALS ==========
    let navContainer = null;
    let menuData = null;
    let hideTimeout = null;
    let currentOpenPath = [];

    // CENTRAL PIN TRACKING - Single source of truth
    let pinnedItems = new Set(); // Stores DOM elements that are pinned
    let pinnedItemIds = new Set(); // Stores unique IDs for reliable tracking

    // =====================================================================
    // MENU SELECTION CALLBACK — edit this function to handle menu clicks
    // Receives: itemName (string), itemId (string), fullPath (string)
    // Called every time a menu item is clicked.
    // =====================================================================
    function onMenuSelect(itemName, itemId, fullPath) {
        // Your code here — examples:
        // console.log(itemName, itemId, fullPath);
        // if (itemId === 'file_1') doSave();
        // dispatchEvent(new CustomEvent('menuSelect', { detail: { itemName, itemId, fullPath } }));
    }
    // =====================================================================

    // ========== DEMO CODE ==========
    function addDemoContent() {
        if (!document.querySelector('.demo-content')) {
            const demoDiv = document.createElement('div');
            demoDiv.className = 'demo-content';
            demoDiv.innerHTML = `
                <h2>🎯 Hover Menu </h2>
                <p><strong>Click</strong> on any menu button to PIN it open</p>
                <p><strong>Click again</strong> on a pinned button to UNPIN it</p>
                <p><strong>Click outside</strong> the menu to clear all pins</p>
                <div id="selectionOutput" class="selection-display">
                    ⚡ Last selected: (none)
                </div>
                
            `;
            document.body.appendChild(demoDiv);
        }
    }
    // ========== END DEMO CODE ==========


    // Load menu data from JSON file
    async function loadMenuData() {
        const response = await fetch('js/menu-data.json');
        if (!response.ok) {
            throw new Error(`Failed to load menu-data.json: ${response.status} ${response.statusText}`);
        }
        menuData = await response.json();
        return true;
    }

    // ========== HELPER FUNCTIONS ==========
    function generateId(prefix) {
        return prefix + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
    }

    // Get unique ID for a menu item
    function getMenuItemId(element) {
        if (!element) return null;
        if (element._menuId) return element._menuId;

        const label = element.querySelector('.menu-btn, .menu-sub-label');
        const name = label ? label.textContent.trim() : 'unknown';
        const type = element.classList.contains('menu-item') ? 'item' : 'sub';
        element._menuId = `${type}_${name}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        return element._menuId;
    }

    // Apply pin visual state based on array
    function applyPinVisualState() {
        // Reset all buttons first
        const allButtons = document.querySelectorAll('.menu-btn, .menu-sub-label');
        allButtons.forEach(btn => {
            btn.classList.remove('menu-btn--active', 'menu-btn--pinned');
        });

        // Clear any stale hover-driven classes
        document.querySelectorAll('.menu-sub--dimmed').forEach(el => el.classList.remove('menu-sub--dimmed'));
        document.querySelectorAll('.menu-sub-dropdown--elevated').forEach(el => el.classList.remove('menu-sub-dropdown--elevated'));

        // Apply visual state from pinned items array
        pinnedItems.forEach(item => {
            const label = item.querySelector('.menu-btn, .menu-sub-label');
            if (label) {
                label.classList.add('menu-btn--active', 'menu-btn--pinned');
            }

            // Ensure dropdown is open
            const dropdown = item.querySelector(':scope > .menu-dropdown, :scope > .menu-sub-dropdown');
            if (dropdown) {
                dropdown.classList.add('open');
            }
        });
    }

    // Get all parent menu items
    function getAllParents(element) {
        const parents = [];
        let current = element.parentElement?.closest('.menu-item, .menu-sub');
        while (current && current !== navContainer) {
            parents.unshift(current);
            current = current.parentElement?.closest('.menu-item, .menu-sub');
        }
        return parents;
    }

    // Get all children menu items (for cleanup when unpinning)
    function getAllChildren(parentElement) {
        const children = [];
        const descendants = parentElement.querySelectorAll('.menu-item, .menu-sub');
        descendants.forEach(desc => {
            if (desc !== parentElement) {
                children.push(desc);
            }
        });
        return children;
    }

    // Clear all pins - array-based
    function clearAllPins() {
        // Clear the data structures
        pinnedItems.clear();
        pinnedItemIds.clear();

        // Close all dropdowns
        const allDropdowns = document.querySelectorAll('.menu-dropdown, .menu-sub-dropdown');
        allDropdowns.forEach(dropdown => {
            dropdown.classList.remove('open');
        });

        // Remove all visual states
        const allButtons = document.querySelectorAll('.menu-btn, .menu-sub-label');
        allButtons.forEach(btn => {
            btn.classList.remove('menu-btn--active', 'menu-btn--pinned');
        });

        // Clear any stale hover-driven classes
        document.querySelectorAll('.menu-sub--dimmed').forEach(el => el.classList.remove('menu-sub--dimmed'));
        document.querySelectorAll('.menu-sub-dropdown--elevated').forEach(el => el.classList.remove('menu-sub-dropdown--elevated'));

        currentOpenPath = [];
    }

    // Toggle pin for a menu item - array-based operation
    function togglePin(element) {
        if (!element) return;

        const isCurrentlyPinned = pinnedItems.has(element);

        if (isCurrentlyPinned) {
            // UNPIN: Remove this item and all its children from the array
            const childrenToRemove = getAllChildren(element);

            // Remove this item
            pinnedItems.delete(element);
            pinnedItemIds.delete(getMenuItemId(element));

            // Remove all children
            childrenToRemove.forEach(child => {
                pinnedItems.delete(child);
                pinnedItemIds.delete(getMenuItemId(child));

                // Close child dropdowns
                const childDropdown = child.querySelector(':scope > .menu-dropdown, :scope > .menu-sub-dropdown');
                if (childDropdown) {
                    childDropdown.classList.remove('open');
                }
            });


        } else {
            // PIN: Add this item and all parents to the array
            const parentsToAdd = getAllParents(element);

            // Close any other pinned item that shares the same parent container (any level)
            const parentContainer = element.parentNode;
            if (parentContainer) {
                const pinnedSiblings = [...pinnedItems].filter(item =>
                    item !== element && item.parentNode === parentContainer
                );
                pinnedSiblings.forEach(other => {
                    [other, ...getAllChildren(other)].forEach(el => {
                        pinnedItems.delete(el);
                        pinnedItemIds.delete(getMenuItemId(el));
                        const dropdown = el.querySelector(':scope > .menu-dropdown, :scope > .menu-sub-dropdown');
                        if (dropdown) dropdown.classList.remove('open');
                    });
                });
            }

            // Add all parents first (to maintain hierarchy)
            parentsToAdd.forEach(parent => {
                pinnedItems.add(parent);
                pinnedItemIds.add(getMenuItemId(parent));
            });

            // Add the target item
            pinnedItems.add(element);
            pinnedItemIds.add(getMenuItemId(element));


        }

        // Apply visual state from the updated array
        applyPinVisualState();
    }

    // Check if an element is pinned
    function isPinned(element) {
        return pinnedItems.has(element);
    }

    // Check if an element is an ancestor of another
    function isAncestorOf(ancestor, descendant) {
        let current = descendant;
        while (current && current !== navContainer) {
            if (current === ancestor) return true;
            current = current.parentElement?.closest('.menu-item, .menu-sub');
        }
        return false;
    }

    // Get all parents that are pinned
    function getPinnedParents(element) {
        const parents = getAllParents(element);
        return parents.filter(parent => pinnedItems.has(parent));
    }

    // Get full menu path for display
    function getFullMenuPath(element) {
        let path = [];
        let current = element;

        while (current && current !== navContainer) {
            if (current.classList && current.classList.contains('menu-item')) {
                const btn = current.querySelector('.menu-btn');
                if (btn) path.unshift(btn.textContent.trim());
            } else if (current.classList && current.classList.contains('menu-sub')) {
                const label = current.querySelector('.menu-sub-label');
                if (label) path.unshift(label.textContent.trim());
            } else if (current.classList && current.classList.contains('menu-btn')) {
                path.unshift(current.textContent.trim());
                break;
            } else if (current.tagName === 'BUTTON' && !current.classList.contains('menu-btn')) {
                path.push(current.textContent.trim());
                break;
            }
            current = current.parentElement?.closest('.menu-item, .menu-sub, .menu-btn');
            if (current === navContainer) break;
        }

        return path.join(' → ');
    }

    // Build submenu items
    function buildSubmenuItems(itemsArray, parentDropdown, level = 1, menuName = '', idPrefix = '') {
        if (!Array.isArray(itemsArray)) return;

        let rowNum = 0;
        for (let i = 0; i < itemsArray.length; i++) {
            const item = itemsArray[i];
            const isSubArray = Array.isArray(item);

            if (!isSubArray && typeof item === 'string') {
                rowNum++;
                const button = document.createElement('button');
                button.textContent = item;
                button.setAttribute('data-action', item);
                button.setAttribute('data-id', `${menuName}_${idPrefix}${rowNum}`);
                button.addEventListener('click', function (e) {
                    e.stopPropagation();
                    handleMenuItemClick(this, item);
                });
                parentDropdown.appendChild(button);
            } else if (isSubArray && i > 0 && !Array.isArray(itemsArray[i - 1])) {
                const previousButton = parentDropdown.lastChild;
                if (previousButton && previousButton.tagName === 'BUTTON') {
                    const subContainer = document.createElement('div');
                    subContainer.className = 'menu-sub';

                    const subLabel = document.createElement('button');
                    subLabel.className = 'menu-sub-label';
                    subLabel.textContent = previousButton.textContent;
                    subLabel.setAttribute('data-has-submenu', 'true');

                    const subDropdown = document.createElement('div');
                    subDropdown.className = 'menu-sub-dropdown';

                    subContainer.appendChild(subLabel);
                    subContainer.appendChild(subDropdown);

                    parentDropdown.replaceChild(subContainer, previousButton);

                    buildSubmenuItems(item, subDropdown, level + 1, menuName, `${idPrefix}${rowNum}_`);
                    attachSubmenuEvents(subContainer);
                }
            }
        }
    }

    function attachSubmenuEvents(subContainer) {
        let subHideTimeout = null;

        subContainer.addEventListener('mouseenter', function () {
            if (subHideTimeout) clearTimeout(subHideTimeout);

            // Don't auto-open if this menu is pinned (already handled by array)
            if (isPinned(this)) return;

            const subDropdown = this.querySelector('.menu-sub-dropdown');
            if (subDropdown) {
                showSubDropdown(this, false);
                updateOpenPath(this);

                // Elevate hover dropdown above any pinned sibling
                subDropdown.classList.add('menu-sub-dropdown--elevated');

                // Dim any pinned siblings at the same level
                const parentContainer = this.parentNode;
                if (parentContainer) {
                    [...parentContainer.children].forEach(sibling => {
                        if (sibling !== this && sibling.classList.contains('menu-sub') && isPinned(sibling)) {
                            sibling.classList.add('menu-sub--dimmed');
                        }
                    });
                }
            }
        });

        subContainer.addEventListener('mouseleave', function (e) {
            // Don't auto-close if pinned
            if (isPinned(this)) return;

            const subDropdown = this.querySelector('.menu-sub-dropdown');
            const relatedTarget = e.relatedTarget;

            if (subDropdown && !subDropdown.contains(relatedTarget)) {
                // Remove elevation and un-dim siblings
                subDropdown.classList.remove('menu-sub-dropdown--elevated');
                const parentContainer = this.parentNode;
                if (parentContainer) {
                    [...parentContainer.children].forEach(sibling => {
                        if (sibling !== this && sibling.classList.contains('menu-sub')) {
                            sibling.classList.remove('menu-sub--dimmed');
                        }
                    });
                }

                subHideTimeout = setTimeout(() => {
                    if (!this.matches(':hover') && !subDropdown.matches(':hover')) {
                        subDropdown.classList.remove('open');
                        const label = this.querySelector('.menu-sub-label');
                        if (label) label.classList.remove('menu-btn--active');
                    }
                }, 100);
            }
        });

        const subLabel = subContainer.querySelector('.menu-sub-label');
        if (subLabel) {
            subLabel.addEventListener('click', function (e) {
                e.stopPropagation();
                togglePin(subContainer);
            });
        }
    }

    function showSubDropdown(subMenuItemElement, isMovingBack = false) {
        if (!subMenuItemElement) return null;

        const subDropdown = subMenuItemElement.querySelector(':scope > .menu-sub-dropdown');
        if (!subDropdown) return null;

        // Don't auto-open if pinned (already managed by array)
        if (isPinned(subMenuItemElement)) return subDropdown;

        const parentContainer = subMenuItemElement.parentNode;
        if (parentContainer) {
            const siblings = parentContainer.children;
            for (let sibling of siblings) {
                if (sibling !== subMenuItemElement && !isPinned(sibling) && sibling.classList && sibling.classList.contains('menu-sub')) {
                    const siblingSubDropdown = sibling.querySelector(':scope > .menu-sub-dropdown');
                    if (siblingSubDropdown && siblingSubDropdown.classList.contains('open')) {
                        siblingSubDropdown.classList.remove('open');
                        const siblingLabel = sibling.querySelector('.menu-sub-label');
                        if (siblingLabel) siblingLabel.classList.remove('menu-btn--active');
                    }
                }
            }
        }

        if (isMovingBack) {
            const deeperDropdowns = subDropdown.querySelectorAll('.menu-sub-dropdown.open');
            deeperDropdowns.forEach(deep => {
                deep.classList.remove('open');
            });
        }

        subDropdown.classList.add('open');

        const subLabel = subMenuItemElement.querySelector('.menu-sub-label');
        if (subLabel) {
            subLabel.classList.add('menu-btn--active');
        }

        return subDropdown;
    }

    function updateOpenPath(element) {
        const index = currentOpenPath.indexOf(element);
        if (index !== -1) {
            currentOpenPath = currentOpenPath.slice(0, index + 1);
        } else {
            currentOpenPath.push(element);
        }
    }

    function handleMenuItemClick(button, itemName) {
        const fullPath = getFullMenuPath(button);
        const itemId = button.getAttribute('data-id');

        // =====================================================================
        // MENU SELECTION HANDLER
        // This is called every time a menu item is clicked.
        // Use the variables below to act on the selection:
        //
        //   itemName  — the label text of the clicked item  e.g. "Save As"
        //   itemId    — unique positional ID                 e.g. "file_2_1"
        //   fullPath  — full breadcrumb path                 e.g. "File → Save As"
        //
        // Example usage:
        //   if (itemId === 'file_1') { /* handle Save */ }
        //   if (fullPath.startsWith('Edit')) { /* handle Edit menu items */ }
        // =====================================================================
        onMenuSelect(itemName, itemId, fullPath);
        // =====================================================================

        // DEMO - update display (remove with demo code block)
        let outputDiv = document.getElementById('selectionOutput');
        if (!outputDiv) {
            outputDiv = document.createElement('div');
            outputDiv.id = 'selectionOutput';
            outputDiv.className = 'selection-display';
            document.body.appendChild(outputDiv);
        }
        outputDiv.innerHTML = `📋 Last selected: <strong>${itemName}</strong><br>🔑 ID: ${itemId}<br>📍 Path: ${fullPath}`;

        // Don't auto-close menus on selection if something is pinned
        if (pinnedItems.size === 0) {
            setTimeout(() => {
                clearAllPins();
            }, 200);
        }
    }

    function showDropdown(menuItemElement, isMovingBack = false) {
        if (!menuItemElement) return null;

        // Don't auto-open if pinned (already managed by array)
        if (isPinned(menuItemElement)) {
            const dropdown = menuItemElement.querySelector(':scope > .menu-dropdown');
            return dropdown;
        }

        const dropdown = menuItemElement.querySelector(':scope > .menu-dropdown');
        if (!dropdown) return null;

        if (isMovingBack) {
            const deeperDropdowns = dropdown.querySelectorAll('.menu-dropdown.open, .menu-sub-dropdown.open');
            deeperDropdowns.forEach(deep => {
                deep.classList.remove('open');
            });

            const subLabels = dropdown.querySelectorAll('.menu-sub-label');
            subLabels.forEach(label => {
                label.classList.remove('menu-btn--active');
            });
        }

        const parentContainer = menuItemElement.parentNode;
        if (parentContainer) {
            const siblings = parentContainer.children;
            for (let sibling of siblings) {
                if (sibling !== menuItemElement && !isPinned(sibling) && sibling.classList && sibling.classList.contains('menu-item')) {
                    const siblingDropdown = sibling.querySelector(':scope > .menu-dropdown');
                    if (siblingDropdown && siblingDropdown.classList.contains('open')) {
                        siblingDropdown.classList.remove('open');
                        const siblingBtn = sibling.querySelector('.menu-btn');
                        if (siblingBtn) siblingBtn.classList.remove('menu-btn--active');
                    }
                }
            }
        }

        dropdown.classList.add('open');

        const menuBtn = menuItemElement.querySelector('.menu-btn');
        if (menuBtn) {
            document.querySelectorAll('.menu-btn').forEach(btn => {
                if (btn !== menuBtn) btn.classList.remove('menu-btn--active');
            });
            menuBtn.classList.add('menu-btn--active');
        }

        return dropdown;
    }

    function attachMenuItemEvents(menuItem, menuBtn) {
        let hideTimeout = null;

        menuItem.addEventListener('mouseenter', function (e) {
            if (hideTimeout) clearTimeout(hideTimeout);

            // Don't auto-open if pinned
            if (isPinned(this)) return;

            // If any menu is currently pinned, suppress hover-open on other top-level items
            if (pinnedItems.size > 0) return;

            const currentTopItem = currentOpenPath[0];
            const isMovingBack = currentTopItem && isAncestorOf(this, currentTopItem);

            showDropdown(this, isMovingBack);

            if (currentOpenPath.length === 0 || currentOpenPath[0] !== this) {
                currentOpenPath = [this];
            }
        });

        menuItem.addEventListener('mouseleave', function (e) {
            // Don't auto-close if pinned
            if (isPinned(this)) return;

            const dropdown = this.querySelector('.menu-dropdown');
            const relatedTarget = e.relatedTarget;

            if (dropdown && !dropdown.contains(relatedTarget)) {
                hideTimeout = setTimeout(() => {
                    if (!this.matches(':hover') && !dropdown.matches(':hover')) {
                        dropdown.classList.remove('open');
                        menuBtn.classList.remove('menu-btn--active');

                        if (currentOpenPath[0] === this) {
                            currentOpenPath = [];
                        }
                    }
                }, 150);
            }
        });

        menuBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            togglePin(menuItem);
        });
    }

    function buildMenu() {
        if (!navContainer || !menuData) {
            throw new Error('Cannot build menu: container or data missing');
        }

        navContainer.innerHTML = '';
        const menubar = document.createElement('div');
        menubar.id = 'menubar';
        menubar.className = 'menubar';

        for (let i = 0; i < menuData.length; i += 2) {
            const menuTitle = menuData[i];
            const menuChildren = menuData[i + 1];

            if (typeof menuTitle !== 'string') continue;

            const menuItem = document.createElement('div');
            menuItem.className = 'menu-item';

            const menuBtn = document.createElement('button');
            menuBtn.className = 'menu-btn';
            menuBtn.textContent = menuTitle;

            const dropdown = document.createElement('div');
            dropdown.className = 'menu-dropdown';

            menuItem.appendChild(menuBtn);
            menuItem.appendChild(dropdown);
            menubar.appendChild(menuItem);

            if (Array.isArray(menuChildren)) {
                const menuSlug = menuTitle.toLowerCase().replace(/\s+/g, '_');
                buildSubmenuItems(menuChildren, dropdown, 1, menuSlug, '');
            }

            attachMenuItemEvents(menuItem, menuBtn);
        }

        navContainer.appendChild(menubar);
    }

    function attachGlobalEvents() {
        document.body.addEventListener('click', function (event) {
            // Clear all pins when clicking outside the menu
            if (!navContainer.contains(event.target)) {
                clearAllPins();
            }
        });
    }

    function showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #f44336;
            color: white;
            padding: 20px;
            border-radius: 8px;
            font-family: monospace;
            z-index: 10000;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 80%;
        `;
        errorDiv.innerHTML = `
            <strong>Error Loading Menu</strong><br>
            ${message}<br>
            <small style="opacity:0.8;">Make sure menu-data.json exists in the js/ folder</small>
        `;
        document.body.appendChild(errorDiv);

        console.error('Menu Error:', message);
    }

    // ========== INITIALIZATION ==========
    async function init() {
        navContainer = document.getElementById('app');

        if (!navContainer) {
            console.error('Nav container #app not found');
            return;
        }

        navContainer.style.display = 'flex';
        navContainer.style.backgroundColor = '#f5f5f5';

        try {
            await loadMenuData();
            buildMenu();
            attachGlobalEvents();
            addDemoContent();

        } catch (error) {
            showError(error.message);
            navContainer.innerHTML = '<div style="color: red; padding: 10px;">Failed to load menu: ' + error.message + '</div>';
        }
    }

    // Start the application
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();