/*
 * hi-keys: Inoreader-style keyboard shortcuts for FreshRSS.
 * Listens in the capture phase, before FreshRSS's own handler, and only stops the keys it uses.
 * Calls FreshRSS's global functions (next_entry, mark_read…) when they exist.
 */
(function () {
	'use strict';

	const FONT_KEY = 'hi-keys-font';
	const G_TIMEOUT = 2000;

	const conf = () => (window.context && context.extensions && context.extensions.hi_keys) || {};
	const tr = (key) => (conf().i18n || {})[key] || key;
	const fn = (name) => (typeof window[name] === 'function' ? window[name] : null);
	const call = (name, ...args) => {
		const f = fn(name);
		if (f) {
			f(...args);
			return true;
		}
		return false;
	};
	const current = () => document.querySelector('.flux.current');
	const entries = () => Array.from(document.querySelectorAll('.flux[id^="flux_"]'));
	const visible = (el) => !!el && el.getClientRects().length > 0;

	function click(el) {
		if (!el) {
			return false;
		}
		if (fn('delayedClick')) {
			window.delayedClick(el);
		} else {
			el.click();
		}
		return true;
	}

	/* ---------- Articles ---------- */

	function isLastEntry(div) {
		const list = entries();
		return !!div && list.length > 0 && list[list.length - 1] === div;
	}

	function nextArticle(fromSpace) {
		const cur = current();
		if (fromSpace && cur && isLastEntry(cur)) {
			const more = document.getElementById('load_more');
			if (more && visible(more) && !more.classList.contains('loading')) {
				call('load_more_posts');
				return;
			}
			if (conf().spaceFeed !== false) {
				call('next_feed', true);
				return;
			}
		}
		call('next_entry', false);
	}

	function toggleArticle() {
		if (current()) {
			call('collapse_entry');
		} else {
			call('next_entry', false);
		}
	}

	function openOriginal() {
		const cur = current();
		const link = cur && cur.querySelector('a.go_website, .flux_header .title a[href^="http"]');
		// Web addresses only: a feed could give a "javascript:" or "data:" link.
		if (!link || !/^https?:\/\//i.test(link.href)) {
			return;
		}
		window.open(link.href, '_blank', 'noopener,noreferrer');
		if (fn('mark_read') && cur.classList.contains('not_read')) {
			window.mark_read(cur, true, false);
		}
	}

	function translate() {
		const cur = current();
		if (!cur) {
			return;
		}
		const ht = context.extensions && context.extensions.hi_translate;
		const label = ht && ht.i18n && ht.i18n.button;
		const buttons = Array.from(cur.querySelectorAll('.hi-bar button, [data-hi-translate]'));
		const btn = buttons.find((b) => b.matches('[data-hi-translate]'))
			|| (label && buttons.find((b) => b.textContent.trim() === label))
			|| buttons.find((b) => /tradu|translat|übersetz|переклад/i.test(b.textContent));
		if (btn) {
			btn.click();
		} else {
			toast(tr('no_translate'));
		}
	}

	function toggleRead() {
		const cur = current();
		if (cur) {
			call('mark_read', cur, false, false);
		}
	}

	function markAllRead() {
		click(document.querySelector('.nav_menu .read_all, #nav_menu_read_all .read_all, #bigMarkAsRead'));
	}

	function markBelow() {
		const cur = current();
		if (!cur || !fn('mark_read')) {
			return;
		}
		const list = entries();
		list.slice(list.indexOf(cur) + 1).forEach((div) => window.mark_read(div, true, true));
	}

	function markAbove() {
		const cur = current();
		if (!cur || !fn('mark_read')) {
			return;
		}
		const list = entries();
		list.slice(0, list.indexOf(cur)).forEach((div) => window.mark_read(div, true, true));
	}

	/* ---------- Views ---------- */

	function setView(name) {
		click(document.querySelector('#nav_menu_views .view-' + name));
	}

	/** FreshRSS state bits: 1 read, 2 unread. Keeps the starred bits as they are. */
	function setState(unreadOnly) {
		const url = new URL(location.href);
		const old = parseInt(url.searchParams.get('state') || '0', 10) || 0;
		const keep = old & ~3;
		url.searchParams.set('state', String(keep | (unreadOnly ? 2 : 3)));
		url.searchParams.delete('next');
		location.href = url.toString();
	}

	/* ---------- Text size ---------- */

	/** localStorage can throw (blocked storage, some private modes): the text size is then simply not kept. */
	function stored(change) {
		try {
			return change(localStorage);
		} catch {
			return null;
		}
	}

	function fontScale() {
		const v = parseFloat(stored((s) => s.getItem(FONT_KEY)) || '1');
		return Number.isFinite(v) ? v : 1;
	}

	function applyFont(scale, announce) {
		const s = Math.round(Math.max(0.7, Math.min(2, scale)) * 10) / 10;
		const root = document.documentElement;
		if (s === 1) {
			root.style.removeProperty('--hi-keys-font');
			root.classList.remove('hi-keys-font');
			stored((s) => s.removeItem(FONT_KEY));
		} else {
			root.style.setProperty('--hi-keys-font', String(s));
			root.classList.add('hi-keys-font');
			stored((st) => st.setItem(FONT_KEY, String(s)));
		}
		if (announce) {
			toast(tr('font').replace('%d', Math.round(s * 100) + ' %'));
		}
	}

	/* ---------- Scrolling ---------- */

	function scroller(el) {
		for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
			const style = getComputedStyle(node);
			if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
				return node;
			}
		}
		return document.scrollingElement || document.documentElement;
	}

	function viewport(box) {
		if (box === document.scrollingElement || box === document.documentElement) {
			return { top: 0, bottom: window.innerHeight, height: window.innerHeight };
		}
		const r = box.getBoundingClientRect();
		return { top: r.top, bottom: r.bottom, height: box.clientHeight };
	}

	/** Scrolls the open article by part of a screen. Returns false when it is already at that end. */
	function scrollArticle(down) {
		const cur = current();
		const target = cur ? (cur.querySelector('.flux_content') || cur) : null;
		const box = scroller(target || document.body);
		const view = viewport(box);
		const step = Math.max(60, Math.round(view.height * 0.4));
		if (target) {
			const r = target.getBoundingClientRect();
			const margin = 8;
			if (down && r.bottom <= view.bottom + margin) {
				return false;
			}
			if (!down && r.top >= view.top - margin) {
				return false;
			}
			const room = down ? r.bottom - view.bottom : view.top - r.top;
			box.scrollBy({ top: (down ? 1 : -1) * Math.min(step, room + margin), behavior: 'smooth' });
			return true;
		}
		box.scrollBy({ top: (down ? 1 : -1) * step, behavior: 'smooth' });
		return true;
	}

	function arrow(down) {
		const mode = conf().arrows || 'smart';
		const cur = current();
		const open = !!cur && (cur.classList.contains('active') || context.current_view === 'reader');
		if (mode === 'scroll') {
			scrollArticle(down);
			return;
		}
		if (mode === 'smart' && open && scrollArticle(down)) {
			return;
		}
		call(down ? 'next_entry' : 'prev_entry', false);
	}

	/* ---------- Sidebar ---------- */

	function sidebarItems() {
		return Array.from(document.querySelectorAll('#sidebar .tree-folder, #sidebar .tree-folder-items > .item'))
			.filter((li) => visible(li.querySelector(':scope > a.tree-folder-title, :scope > a.item-title')));
	}

	function highlighted() {
		return document.querySelector('#sidebar .hi-keys-hl');
	}

	function moveHighlight(step) {
		const items = sidebarItems();
		if (items.length === 0) {
			return;
		}
		const from = highlighted() || document.querySelector('#sidebar .item.active') || document.querySelector('#sidebar .tree-folder.active');
		let i = items.indexOf(from);
		i = i < 0 ? 0 : Math.max(0, Math.min(items.length - 1, i + step));
		if (from) {
			from.classList.remove('hi-keys-hl');
		}
		items[i].classList.add('hi-keys-hl');
		items[i].scrollIntoView({ block: 'nearest' });
	}

	function openHighlight() {
		const li = highlighted();
		if (li) {
			click(li.querySelector(':scope > a.tree-folder-title, :scope > a.item-title'));
		}
	}

	/** want: true opens, false closes, null toggles. */
	function foldHighlight(want) {
		const li = highlighted() || document.querySelector('#sidebar .tree-folder.active');
		const folder = li && (li.classList.contains('tree-folder') ? li : li.closest('.tree-folder'));
		const items = folder && folder.querySelector(':scope > .tree-folder-items');
		const btn = folder && folder.querySelector(':scope > .tree-folder-title > button.dropdown-toggle');
		if (!items || !btn) {
			return;
		}
		const isOpen = items.classList.contains('active');
		if (want === null || want !== isOpen) {
			btn.click();
		}
		if (want === false && li !== folder) {
			li.classList.remove('hi-keys-hl');
			folder.classList.add('hi-keys-hl');
		}
	}

	function goTo(kind) {
		click(document.querySelector('#sidebar .category.' + kind + ' > a.tree-folder-title'));
	}

	/* ---------- Toast ---------- */

	let toastTimer = 0;
	function toast(text) {
		let el = document.getElementById('hi-keys-toast');
		if (!el) {
			el = document.createElement('div');
			el.id = 'hi-keys-toast';
			el.setAttribute('role', 'status');
			document.body.appendChild(el);
		}
		el.textContent = text;
		el.classList.add('show');
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => el.classList.remove('show'), 1500);
	}

	/* ---------- Overlays ---------- */

	let overlay = null;

	function closeOverlay() {
		if (overlay) {
			overlay.remove();
			overlay = null;
		}
	}

	function makeOverlay(className, title) {
		closeOverlay();
		const wrap = document.createElement('div');
		wrap.className = 'hi-keys-overlay ' + className;
		wrap.addEventListener('mousedown', (ev) => {
			if (ev.target === wrap) {
				closeOverlay();
			}
		});
		const box = document.createElement('div');
		box.className = 'hi-keys-box';
		box.setAttribute('role', 'dialog');
		box.setAttribute('aria-modal', 'true');
		box.setAttribute('aria-label', title);
		const head = document.createElement('div');
		head.className = 'hi-keys-head';
		const h = document.createElement('h2');
		h.textContent = title;
		const x = document.createElement('button');
		x.type = 'button';
		x.className = 'hi-keys-x';
		x.textContent = '×';
		x.title = tr('close');
		x.setAttribute('aria-label', tr('close'));
		x.addEventListener('click', closeOverlay);
		head.append(h, x);
		box.appendChild(head);
		wrap.appendChild(box);
		document.body.appendChild(wrap);
		overlay = wrap;
		return box;
	}

	function kbd(text) {
		const k = document.createElement('kbd');
		k.textContent = text;
		return k;
	}

	function showHelp() {
		const box = makeOverlay('hi-keys-help', tr('help_title'));
		const grid = document.createElement('div');
		grid.className = 'hi-keys-groups';
		(conf().table || []).forEach((group) => {
			const sec = document.createElement('section');
			sec.className = 'hi-keys-group';
			const h = document.createElement('h3');
			h.textContent = group.title;
			const table = document.createElement('table');
			table.className = 'hi-keys-table';
			group.rows.forEach((row) => {
				const line = document.createElement('tr');
				const keys = document.createElement('td');
				keys.className = 'hi-keys-combo';
				row.keys.forEach((combo, i) => {
					if (i > 0) {
						const or = document.createElement('span');
						or.className = 'hi-keys-or';
						or.textContent = ' ' + tr('or') + ' ';
						keys.appendChild(or);
					}
					combo.forEach((key, j) => {
						if (j > 0) {
							keys.append(row.seq ? ' ' + tr('then') + ' ' : ' + ');
						}
						keys.appendChild(kbd(key));
					});
				});
				const label = document.createElement('td');
				label.textContent = row.label;
				line.append(keys, label);
				table.appendChild(line);
			});
			sec.append(h, table);
			grid.appendChild(sec);
		});
		const note = document.createElement('p');
		note.className = 'hi-keys-note';
		note.textContent = tr('help_native');
		box.append(grid, note);
		box.querySelector('.hi-keys-x').focus();
	}

	/** Every sidebar link: categories, feeds, labels. */
	function quickTargets() {
		const out = [];
		document.querySelectorAll('#sidebar .tree-folder').forEach((folder) => {
			const a = folder.querySelector(':scope > a.tree-folder-title');
			const name = a ? (a.querySelector('.title') || a).textContent.trim() : '';
			const count = (v) => parseInt(String(v || '0').replace(/\D/g, ''), 10) || 0;
			if (a && name) {
				out.push({ name, group: '', link: a, unread: count(a.dataset.unread || folder.dataset.unread) });
			}
			folder.querySelectorAll(':scope > .tree-folder-items > .item > a.item-title').forEach((item) => {
				const label = item.textContent.trim();
				if (label) {
					out.push({ name: label, group: name, link: item, unread: count(item.dataset.unread) });
				}
			});
		});
		return out;
	}

	const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

	function showQuick() {
		const box = makeOverlay('hi-keys-quick', tr('quick_title'));
		const input = document.createElement('input');
		input.type = 'search';
		input.className = 'hi-keys-input';
		input.placeholder = tr('quick_placeholder');
		input.setAttribute('aria-label', tr('quick_placeholder'));
		input.autocomplete = 'off';
		const list = document.createElement('ul');
		list.className = 'hi-keys-list';
		list.setAttribute('role', 'listbox');
		box.append(input, list);

		const all = quickTargets();
		let shown = [];
		let pos = 0;

		function go(i) {
			const t = shown[i];
			closeOverlay();
			if (t) {
				click(t.link);
			}
		}

		function render() {
			const q = fold(input.value.trim());
			shown = all.filter((t) => !q || fold(t.name).includes(q) || fold(t.group).includes(q)).slice(0, 50);
			pos = Math.min(pos, Math.max(0, shown.length - 1));
			list.replaceChildren();
			if (shown.length === 0) {
				const li = document.createElement('li');
				li.className = 'hi-keys-empty';
				li.textContent = tr('quick_empty');
				list.appendChild(li);
				return;
			}
			shown.forEach((t, i) => {
				const li = document.createElement('li');
				li.setAttribute('role', 'option');
				li.className = i === pos ? 'sel' : '';
				li.setAttribute('aria-selected', i === pos ? 'true' : 'false');
				const name = document.createElement('span');
				name.className = 'hi-keys-name';
				name.textContent = t.name;
				li.appendChild(name);
				if (t.group) {
					const g = document.createElement('span');
					g.className = 'hi-keys-in';
					g.textContent = t.group;
					li.appendChild(g);
				}
				if (t.unread > 0) {
					const n = document.createElement('span');
					n.className = 'hi-keys-count';
					n.textContent = String(t.unread);
					li.appendChild(n);
				}
				li.addEventListener('mousedown', (ev) => {
					ev.preventDefault();
					go(i);
				});
				list.appendChild(li);
			});
			const sel = list.querySelector('.sel');
			if (sel) {
				sel.scrollIntoView({ block: 'nearest' });
			}
		}

		input.addEventListener('input', () => {
			pos = 0;
			render();
		});
		input.addEventListener('keydown', (ev) => {
			if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
				ev.preventDefault();
				const n = shown.length;
				if (n > 0) {
					pos = (pos + (ev.key === 'ArrowDown' ? 1 : n - 1)) % n;
					render();
				}
			} else if (ev.key === 'Enter') {
				ev.preventDefault();
				go(pos);
			} else if (ev.key === 'Escape') {
				ev.preventDefault();
				closeOverlay();
			}
			ev.stopPropagation();
		});
		render();
		input.focus();
	}

	/* ---------- Key handling ---------- */

	let gPending = 0;

	function handleG(key) {
		const map = { a: 'all', s: 'favorites', i: 'important' };
		if (map[key]) {
			goTo(map[key]);
			return true;
		}
		return false;
	}

	function typing(ev) {
		const t = ev.target;
		return !!(t && t.closest && t.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"])'));
	}

	/** Returns true when the key was handled. */
	function handle(ev) {
		const key = ev.key;
		const lower = key.length === 1 ? key.toLowerCase() : key;
		const shift = ev.shiftKey;

		if (overlay) {
			if (key === 'Escape' || (overlay.classList.contains('hi-keys-help') && (lower === 'h' || key === '?'))) {
				closeOverlay();
				return true;
			}
			// Keep the page behind still while a panel is open; Tab and Ctrl shortcuts stay free.
			return key !== 'Tab' && !ev.ctrlKey;
		}

		if (ev.ctrlKey) {
			if (lower === 'm' && !shift) {
				markAbove();
				return true;
			}
			return false;
		}

		if (gPending) {
			const fresh = Date.now() - gPending < G_TIMEOUT;
			gPending = 0;
			if (fresh && !shift && handleG(lower)) {
				return true;
			}
		}

		// A FreshRSS menu is open (share, labels, filters): its digits pick an item.
		if (/^#dropdown-/.test(location.hash) && /^[0-9]$/.test(key)) {
			return false;
		}

		// Symbols first, by the character typed, so they work on any keyboard layout.
		switch (key) {
			case '?': showHelp(); return true;
			case '/': {
				const search = document.getElementById('search');
				if (search) {
					search.focus();
					search.select();
				}
				return !!search;
			}
			case '.': showQuick(); return true;
			case '=':
			case '+': applyFont(fontScale() + 0.1, true); return true;
			case '-': applyFont(fontScale() - 0.1, true); return true;
			case '0': applyFont(1, true); return true;
			default:
		}

		// View keys by physical position, so 1 2 3 also work on AZERTY.
		const digit = /^(?:Digit|Numpad)([1-3])$/.exec(ev.code || '');
		if (digit) {
			const n = digit[1];
			if (shift) {
				if (n === '1' || n === '2') {
					setState(n === '1');
					return true;
				}
				return false;
			}
			setView({ 1: 'normal', 2: 'reader', 3: 'global' }[n]);
			return true;
		}

		switch (key) {
			case ' ':
				if (shift) {
					call('prev_entry', false);
				} else {
					nextArticle(true);
				}
				return true;
			case 'Enter':
				if (shift) {
					return false;
				}
				toggleArticle();
				return true;
			case 'ArrowDown':
				if (shift) {
					call('next_entry', true);
				} else {
					arrow(true);
				}
				return true;
			case 'ArrowUp':
				if (shift) {
					call('prev_entry', true);
				} else {
					arrow(false);
				}
				return true;
			case 'ArrowRight':
				if (shift) {
					foldHighlight(true);
				} else {
					call('next_feed', true);
				}
				return true;
			case 'ArrowLeft':
				if (shift) {
					foldHighlight(false);
				} else {
					call('prev_feed');
				}
				return true;
			case 'Escape': {
				const hl = highlighted();
				if (hl) {
					hl.classList.remove('hi-keys-hl');
					return true;
				}
				return false;
			}
			default:
		}

		if (key.length !== 1) {
			return false;
		}

		if (shift) {
			switch (lower) {
				case 'a': markAllRead(); return true;
				case 'm': markBelow(); return true;
				case 'j': call('next_feed', false); return true;
				case 'k': call('prev_feed'); return true;
				case 'n': moveHighlight(1); return true;
				case 'p': moveHighlight(-1); return true;
				case 'o': openHighlight(); return true;
				case 'x': foldHighlight(null); return true;
				default: return false;
			}
		}

		switch (lower) {
			case 'j': call('next_entry', false); return true;
			case 'k': call('prev_entry', false); return true;
			case 'n': call('next_entry', true); return true;
			case 'p': call('prev_entry', true); return true;
			case 'o': toggleArticle(); return true;
			case 'v':
			case 'b': openOriginal(); return true;
			case 'q': translate(); return true;
			case 'e': call('auto_share'); return true;
			case 't': call('mylabels'); return true;
			case 'm': toggleRead(); return true;
			case 'g':
				gPending = Date.now();
				toast(tr('pending_g'));
				return true;
			case 'a': location.href = conf().addUrl || '?c=subscription&a=add'; return true;
			case 'r': click(document.getElementById('actualize')); return true;
			case 'h': showHelp(); return true;
			default: return false;
		}
	}

	function onKey(ev) {
		if (ev.defaultPrevented || ev.isComposing || ev.metaKey || ev.altKey || typing(ev)) {
			return;
		}
		if (!window.context || !conf().table) {
			return;
		}
		if (handle(ev)) {
			ev.preventDefault();
			ev.stopImmediatePropagation();
		}
	}

	window.addEventListener('keydown', onKey, true);

	function init() {
		if (stored((s) => s.getItem(FONT_KEY))) {
			applyFont(fontScale(), false);
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
