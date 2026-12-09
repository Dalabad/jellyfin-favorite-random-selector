/* Jellyfin Randomizer: spin through your favorite movies or TV shows. */
(function () {
    'use strict';

    if (window.__jfRandomizerLoaded) return;
    window.__jfRandomizerLoaded = true;

    var LABEL = 'Randomizer';
    var STRIP_LENGTH = 60;
    var WINNER_INDEX = 52;
    var SPIN_MS = 6000;

    var state = {
        type: null,          // 'Movie' | 'Series'
        items: [],
        winner: null,
        spinning: false,
        muted: localStorage.getItem('jfRandomizerMuted') === '1',
        hideWatched: localStorage.getItem('jfRandomizerHideWatched') === '1',
        favoriteCount: 0,
        bags: {}             // per type: ids not yet drawn as winner this round
    };

    var overlay = null;
    var audioCtx = null;

    /* ---------- styles ---------- */

    var css = [
        '.jfr-overlay{position:fixed;top:var(--jfr-top,0px);left:var(--jfr-left,0px);right:0;bottom:0;z-index:1050;background-color:var(--jfr-bg,#101010);background-image:radial-gradient(ellipse at top,var(--jfr-accent-soft,rgba(0,164,220,.12)) 0%,transparent 70%),var(--jfr-bg-image,none);background-size:100% 100%,cover;background-position:top;background-repeat:no-repeat;color:var(--jfr-fg,#fff);display:flex;flex-direction:column;overflow-y:auto;font-family:inherit}',
        '.jfr-top{display:flex;align-items:center;gap:.5em;padding:1em 1.5em}',
        '.jfr-title{font-size:1.6em;font-weight:600;flex:1;display:flex;align-items:center;gap:.4em}',
        '.jfr-iconbtn{background:var(--jfr-tint-1,rgba(255,255,255,.08));border:0;color:inherit;border-radius:50%;width:2.6em;height:2.6em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
        '.jfr-iconbtn:hover{background:var(--jfr-tint-3,rgba(255,255,255,.18))}',
        '.jfr-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1em 1em 3em}',
        '.jfr-choose{display:flex;gap:1.5em;flex-wrap:wrap;justify-content:center}',
        '.jfr-choice{width:15em;height:11em;border-radius:1em;border:2px solid var(--jfr-tint-2,rgba(255,255,255,.12));background:var(--jfr-tint-1,rgba(255,255,255,.05));color:inherit;font-size:1.1em;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;transition:transform .15s,border-color .15s,background .15s}',
        '.jfr-choice:hover,.jfr-choice:focus{transform:translateY(-4px);border-color:var(--jfr-accent,#00a4dc);background:var(--jfr-accent-soft,rgba(0,164,220,.12));outline:none}',
        '.jfr-choice .material-icons{font-size:3.2em;color:var(--jfr-accent,#00a4dc)}',
        '.jfr-subtitle{opacity:.7;margin:0 0 1.5em;text-align:center}',
        '.jfr-machine{box-sizing:border-box;width:min(1100px,96vw);padding:18px;border-radius:22px;background:linear-gradient(180deg,#3a2a0a,#1a1205);box-shadow:0 0 0 3px #b8860b,0 20px 60px rgba(0,0,0,.6);position:relative}',
        '.jfr-bulbs{position:absolute;inset:4px;border:7px dotted #ffd75e;border-radius:19px;pointer-events:none;filter:drop-shadow(0 0 4px #ffb300);opacity:.9}',
        '.jfr-spinning .jfr-bulbs{animation:jfr-blink .25s steps(2) infinite}',
        '.jfr-won .jfr-bulbs{animation:jfr-blink .6s steps(2) infinite}',
        '@keyframes jfr-blink{0%{opacity:.35}100%{opacity:1}}',
        '.jfr-window{position:relative;overflow:hidden;border-radius:12px;background:#0b0b0b;box-shadow:inset 0 0 30px rgba(0,0,0,.9);padding:16px 0}',
        '.jfr-window::before,.jfr-window::after{content:"";position:absolute;top:0;bottom:0;width:18%;z-index:2;pointer-events:none}',
        '.jfr-window::before{left:0;background:linear-gradient(90deg,#0b0b0b,transparent)}',
        '.jfr-window::after{right:0;background:linear-gradient(270deg,#0b0b0b,transparent)}',
        '.jfr-pointer{position:absolute;left:50%;width:0;height:0;transform:translateX(-50%);z-index:3;border-left:14px solid transparent;border-right:14px solid transparent}',
        '.jfr-pointer.top{top:0;border-top:18px solid #ffd75e}',
        '.jfr-pointer.bottom{bottom:0;border-bottom:18px solid #ffd75e}',
        '.jfr-strip{display:flex;gap:var(--jfr-gap);will-change:transform}',
        '.jfr-card{flex:0 0 var(--jfr-w);height:calc(var(--jfr-w)*1.5);border-radius:8px;overflow:hidden;background:#222 center/cover no-repeat;position:relative;transition:transform .12s,box-shadow .12s}',
        '.jfr-card .jfr-noimg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:.5em;font-size:.9em;opacity:.8}',
        '.jfr-card.jfr-hit{transform:scale(1.06);box-shadow:0 0 0 3px #ffd75e}',
        '.jfr-card.jfr-final{transform:scale(1.1);box-shadow:0 0 0 4px #ffd75e,0 0 40px #ffd75e}',
        '.jfr-result{box-sizing:border-box;width:min(1100px,96vw);margin-top:1.5em;min-height:9em;text-align:center}',
        '.jfr-result h2{margin:.2em 0;font-size:2em}',
        '.jfr-meta{opacity:.75;margin-bottom:.6em}',
        '.jfr-overview{max-width:60em;margin:0 auto 1.2em;opacity:.85;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
        '.jfr-actions{display:flex;gap:1em;justify-content:center;align-items:center;flex-wrap:wrap}',
        // Buttons are Jellyfin's own (.raised.emby-button, .button-submit), so the theme styles them.
        '.jfr-btn{gap:.4em;font-size:1.05em;padding:.75em 1.4em;margin:0}',
        '.jfr-overlay button:disabled{opacity:.4;cursor:default}',
        // Themes that lay the Play button out as a row (ElegantFin's pill) get every button as a pill,
        // label beside the icon, so the row lines up and hover shapes match.
        '.jfr-actions.jfr-rowtheme .detailButton-content{flex-direction:row;align-items:center}',
        '.jfr-actions.jfr-rowtheme .detailButton-text{margin:0 0 0 .4em;font-size:inherit;font-weight:600}',
        '.jfr-actions.jfr-rowtheme .detailButton:not(.btnPlay){border-radius:3em;height:3em;margin:0!important;padding:0 1.2em!important}',
        '.jfr-fade{animation:jfr-fade .4s ease-out}',
        '@keyframes jfr-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
        '.jfr-toggle{display:inline-flex;align-items:center;gap:.7em;margin-top:2em;cursor:pointer;user-select:none;opacity:.9;font-size:1.05em}',
        '.jfr-toggle input{position:absolute;opacity:0;pointer-events:none}',
        '.jfr-knob{width:2.6em;height:1.5em;border-radius:999px;background:var(--jfr-tint-3,rgba(255,255,255,.2));position:relative;transition:background .15s}',
        '.jfr-knob::after{content:"";position:absolute;top:.2em;left:.2em;width:1.1em;height:1.1em;border-radius:50%;background:#fff;transition:transform .15s}',
        '.jfr-toggle input:checked+.jfr-knob{background:var(--jfr-accent,#00a4dc)}',
        '.jfr-toggle input:checked+.jfr-knob::after{transform:translateX(1.1em)}',
        '.jfr-toggle input:focus-visible+.jfr-knob{outline:2px solid currentColor;outline-offset:2px}',
        '.jfr-accent-text,.jfr-nav.jfr-active{color:var(--jfr-accent,#00a4dc) !important}',
        '.jfr-msg{text-align:center;opacity:.85;font-size:1.1em;max-width:30em;line-height:1.5}'
    ].join('\n');

    function injectStyles() {
        if (document.getElementById('jfr-styles')) return;
        var style = document.createElement('style');
        style.id = 'jfr-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    /* ---------- theme ---------- */

    function parseRgb(c) {
        var m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+%?))?/.exec(c || '');
        if (!m) return null;
        var a = m[4] == null ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
        return { r: +m[1], g: +m[2], b: +m[3], a: a };
    }

    function rgba(c, a) { return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; }

    // Read the active theme (stock or custom CSS) from the page, so the randomizer matches it.
    function applyTheme() {
        var root = document.documentElement;
        var probe = document.createElement('button');
        probe.className = 'raised button-submit emby-button';
        probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:-9999px';
        document.body.appendChild(probe);
        var accent = parseRgb(getComputedStyle(probe).backgroundColor);
        probe.remove();

        // The theme paints html and .backgroundContainer; take the first one that is not transparent.
        var bg = null, bgImage = 'none';
        [root, document.body, document.querySelector('.backgroundContainer')].forEach(function (node) {
            if (!node || bg) return;
            var cs = getComputedStyle(node), c = parseRgb(cs.backgroundColor);
            if (c && c.a > 0) { bg = c; bgImage = cs.backgroundImage; }
        });
        var fg = parseRgb(getComputedStyle(root).color);

        var set = function (k, v) { root.style.setProperty(k, v); };
        if (accent && accent.a > 0) {
            set('--jfr-accent', rgba(accent, 1));
            set('--jfr-accent-soft', rgba(accent, 0.12));
        }
        if (bg) {
            set('--jfr-bg', rgba(bg, 1));
            set('--jfr-bg-image', bgImage && bgImage !== 'none' ? bgImage : 'none');
        }
        if (fg) {
            set('--jfr-fg', rgba(fg, 1));
            set('--jfr-tint-1', rgba(fg, 0.06));
            set('--jfr-tint-2', rgba(fg, 0.12));
            set('--jfr-tint-3', rgba(fg, 0.2));
        }
    }

    /* ---------- helpers ---------- */

    function api() { return window.ApiClient; }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function el(html) {
        var t = document.createElement('template');
        t.innerHTML = html.trim();
        return t.content.firstChild;
    }

    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // Draw winners without replacement: every item wins once before any item wins again.
    function drawWinner() {
        var items = state.items;
        var previous = state.winner;
        var ids = {};
        items.forEach(function (i) { ids[i.Id] = i; });
        var bag = (state.bags[state.type] || []).filter(function (id) { return ids[id]; });
        if (!bag.length) bag = items.map(function (i) { return i.Id; });
        // A fresh round may not open with the item that just closed the last one; it stays in the bag for later.
        var choices = bag.length > 1 && previous ? bag.filter(function (id) { return id !== previous.Id; }) : bag;
        var id = pick(choices);
        state.bags[state.type] = bag.filter(function (x) { return x !== id; });
        return ids[id];
    }

    function posterUrl(item) {
        var tag = item.ImageTags && item.ImageTags.Primary;
        if (!tag) return null;
        return api().getUrl('Items/' + item.Id + '/Images/Primary', { maxHeight: 450, quality: 90, tag: tag });
    }

    function tick(freq) {
        if (state.muted) return;
        try {
            audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            var o = audioCtx.createOscillator();
            var g = audioCtx.createGain();
            o.type = 'square';
            o.frequency.value = freq || 1400;
            g.gain.setValueAtTime(0.04, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.04);
            o.connect(g).connect(audioCtx.destination);
            o.start();
            o.stop(audioCtx.currentTime + 0.05);
        } catch (e) { /* audio not available */ }
    }

    function fanfare() {
        [880, 1109, 1319, 1760].forEach(function (f, i) {
            setTimeout(function () { tick(f); }, i * 110);
        });
    }

    /* ---------- data ---------- */

    function loadFavorites(type) {
        var c = api();
        return c.getJSON(c.getUrl('Items', {
            userId: c.getCurrentUserId(),
            IncludeItemTypes: type,
            Filters: 'IsFavorite',
            Recursive: true,
            Fields: 'Overview,Genres,ProductionYear,OfficialRating,CommunityRating,ChildCount',
            EnableImageTypes: 'Primary',
            ImageTypeLimit: 1
        })).then(function (r) {
            var items = (r && r.Items) || [];
            state.favoriteCount = items.length;
            // UserData.Played is true for a show only when every episode is watched.
            if (state.hideWatched) items = items.filter(function (i) { return !(i.UserData && i.UserData.Played); });
            return items;
        });
    }

    function resolvePlayableId(item) {
        if (item.Type !== 'Series') return Promise.resolve(item.Id);
        var c = api();
        var userId = c.getCurrentUserId();
        return c.getJSON(c.getUrl('Shows/NextUp', {
            userId: userId, seriesId: item.Id, limit: 1, enableResumable: true, enableRewatching: false
        })).then(function (r) {
            if (r && r.Items && r.Items.length) return r.Items[0].Id;
            // Never started (or fully watched): start at the first regular episode.
            return c.getJSON(c.getUrl('Shows/' + item.Id + '/Episodes', { userId: userId, limit: 200 }))
                .then(function (eps) {
                    var list = (eps && eps.Items) || [];
                    var first = list.filter(function (e) { return e.ParentIndexNumber > 0; })[0] || list[0];
                    if (!first) throw new Error('This show has no episodes');
                    return first.Id;
                });
        });
    }

    function play(item) {
        var c = api();
        return resolvePlayableId(item).then(function (id) {
            return c.getJSON(c.getUrl('Sessions', { deviceId: c.deviceId() })).then(function (sessions) {
                var session = sessions && sessions[0];
                if (!session) throw new Error('no session');
                return c.ajax({
                    type: 'POST',
                    url: c.getUrl('Sessions/' + session.Id + '/Playing', { playCommand: 'PlayNow', itemIds: id })
                });
            });
        }).then(function () {
            closeOverlay();
        }).catch(function (err) {
            console.warn('[Randomizer] direct play failed, opening details page', err);
            openDetails(item);
        });
    }

    function openDetails(item) {
        closeOverlay();
        window.location.hash = '#/details?id=' + item.Id + '&serverId=' + api().serverId();
    }

    /* ---------- overlay ---------- */

    function openOverlay() {
        if (!api()) return;
        injectStyles();
        if (overlay) return;
        applyTheme();
        overlay = el(
            '<div class="jfr-overlay" role="region" aria-label="' + LABEL + '">' +
                '<div class="jfr-top">' +
                    '<div class="jfr-title"><span class="material-icons">casino</span>' + LABEL + '</div>' +
                    '<button class="jfr-iconbtn jfr-mute" title="Sound"><span class="material-icons"></span></button>' +
                '</div>' +
                '<div class="jfr-body"></div>' +
            '</div>'
        );
        overlay.querySelector('.jfr-mute').addEventListener('click', function () {
            state.muted = !state.muted;
            localStorage.setItem('jfRandomizerMuted', state.muted ? '1' : '0');
            renderMuteIcon();
        });
        document.body.appendChild(overlay);
        document.addEventListener('keydown', onKey, true);
        document.addEventListener('click', onNavClick, true);
        window.addEventListener('resize', placeOverlay);
        placeOverlay();
        setActive(true);
        renderMuteIcon();
        renderChooser();
    }

    function closeOverlay() {
        if (!overlay) return;
        overlay.remove();
        overlay = null;
        state.spinning = false;
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('click', onNavClick, true);
        window.removeEventListener('resize', placeOverlay);
        setActive(false);
    }

    // Keep Jellyfin's header (and a docked side menu, if any) visible above the randomizer.
    function placeOverlay() {
        if (!overlay) return;
        var header = document.querySelector('.MuiAppBar-root') || document.querySelector('.skinHeader');
        var top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
        var left = 0;
        var docked = document.querySelector('.MuiDrawer-docked .MuiDrawer-paper');
        if (docked) left = Math.max(0, docked.getBoundingClientRect().right);
        overlay.style.setProperty('--jfr-top', top + 'px');
        overlay.style.setProperty('--jfr-left', left + 'px');
    }

    // Jellyfin marks the current header link as a MUI primary-colored button, and themes such as
    // ElegantFin style that class. Mark the randomizer link the same way while it is open, and
    // unmark the header link of the page underneath.
    var PRIMARY = [['MuiButton-colorInherit', 'MuiButton-colorPrimary'], ['MuiButton-textInherit', 'MuiButton-textPrimary']];

    function setPrimary(a, on) {
        PRIMARY.forEach(function (p) {
            if (!a.classList.contains(p[0]) && !a.classList.contains(p[1])) return;
            a.classList.toggle(p[0], !on);
            a.classList.toggle(p[1], on);
        });
    }

    function setActive(on) {
        document.querySelectorAll('.MuiToolbar-root .MuiButton-root').forEach(function (a) {
            if (a.classList.contains('jfr-mui')) return;
            if (on && a.classList.contains('MuiButton-colorPrimary')) {
                a.setAttribute('data-jfr-primary', '');
                setPrimary(a, false);
            } else if (!on && a.hasAttribute('data-jfr-primary')) {
                a.removeAttribute('data-jfr-primary');
                setPrimary(a, true);
            }
        });
        document.querySelectorAll('.jfr-mui, .jfr-nav').forEach(function (a) {
            a.classList.toggle('jfr-active', on);
            if (!a.classList.contains('jfr-mui')) return;
            if (a.closest('.MuiToolbar-root')) {
                setPrimary(a, on);
                // Stock themes color primary links through MUI's own styles, which the copied link lacks.
                var bg = getComputedStyle(a).backgroundColor;
                a.classList.toggle('jfr-accent-text', on && (bg === 'transparent' || /,\s*0\)$/.test(bg)));
            } else {
                a.classList.toggle('Mui-selected', on);
            }
        });
    }

    // Any other navigation link (header, menu) closes the randomizer, like switching pages.
    function onNavClick(e) {
        if (!overlay || overlay.contains(e.target)) return;
        var link = e.target.closest && e.target.closest('a[href]');
        if (!link || link.closest('.jfr-mui, .jfr-nav, .jfr-tab')) return;
        closeOverlay();
    }

    function onKey(e) {
        if (overlay && !overlay.contains(document.activeElement) && document.activeElement !== document.body) return;
        if (e.key === 'Escape' || (e.key === 'Backspace' && !/input|textarea/i.test(e.target.tagName))) {
            e.preventDefault();
            e.stopPropagation();
            if (state.type && !state.spinning) renderChooser();
            else if (!state.spinning) closeOverlay();
        }
    }

    function renderMuteIcon() {
        if (!overlay) return;
        overlay.querySelector('.jfr-mute .material-icons').textContent = state.muted ? 'volume_off' : 'volume_up';
    }

    function body() { return overlay.querySelector('.jfr-body'); }

    function renderChooser() {
        state.type = null;
        state.winner = null;
        var b = body();
        b.innerHTML =
            '<p class="jfr-subtitle jfr-fade">What are we watching tonight? Pick one and let fate decide.</p>' +
            '<div class="jfr-choose jfr-fade">' +
                '<button class="jfr-choice" data-type="Movie"><span class="material-icons">movie</span>Movies</button>' +
                '<button class="jfr-choice" data-type="Series"><span class="material-icons">tv</span>TV Shows</button>' +
            '</div>' +
            '<label class="jfr-toggle jfr-fade" title="Skip movies you have watched and shows where every episode is watched">' +
                '<input type="checkbox" class="jfr-hide-watched"' + (state.hideWatched ? ' checked' : '') + '>' +
                '<span class="jfr-knob"></span>Hide watched' +
            '</label>';
        b.querySelector('.jfr-hide-watched').addEventListener('change', function (e) {
            state.hideWatched = e.target.checked;
            localStorage.setItem('jfRandomizerHideWatched', state.hideWatched ? '1' : '0');
        });
        b.querySelectorAll('.jfr-choice').forEach(function (btn) {
            btn.addEventListener('click', function () { startType(btn.getAttribute('data-type')); });
        });
        b.querySelector('.jfr-choice').focus();
    }

    function startType(type) {
        state.type = type;
        var b = body();
        b.innerHTML = '<div class="jfr-msg">Loading your favorites…</div>';
        loadFavorites(type).then(function (items) {
            if (!overlay || state.type !== type) return;
            state.items = items;
            if (!items.length) {
                var noun = type === 'Movie' ? 'movies' : 'TV shows';
                var msg = state.favoriteCount
                    ? 'You have watched all ' + state.favoriteCount + ' of your favorite ' + noun + '.<br>Turn off “Hide watched” to include them.'
                    : 'You have no favorite ' + noun + ' yet.<br>Tap the ♥ on a few ' + noun + ' and come back.';
                b.innerHTML =
                    '<div class="jfr-msg">' + msg + '</div>' +
                    '<div class="jfr-actions" style="margin-top:1.5em"><button class="raised emby-button jfr-btn jfr-back"><span class="material-icons">arrow_back</span>Back</button></div>';
                b.querySelector('.jfr-back').addEventListener('click', renderChooser);
                return;
            }
            renderMachine();
            requestAnimationFrame(function () { spin(); });
        }).catch(function (err) {
            console.error('[Randomizer]', err);
            b.innerHTML = '<div class="jfr-msg">Could not load favorites. Check the browser console.</div>';
        });
    }

    function renderMachine() {
        var b = body();
        var noun = state.type === 'Movie' ? 'movies' : 'TV shows';
        b.innerHTML =
            '<p class="jfr-subtitle">Spinning through ' + state.items.length + (state.hideWatched ? ' unwatched' : '') + ' favorite ' + (state.items.length === 1 ? noun.replace(/s$/, '') : noun) + '</p>' +
            '<div class="jfr-machine">' +
                '<div class="jfr-bulbs"></div>' +
                '<div class="jfr-window">' +
                    '<div class="jfr-pointer top"></div><div class="jfr-pointer bottom"></div>' +
                    '<div class="jfr-strip"></div>' +
                '</div>' +
            '</div>' +
            '<div class="jfr-result"></div>';
        var w = window.innerWidth < 600 ? 110 : 160;
        var strip = b.querySelector('.jfr-strip');
        strip.style.setProperty('--jfr-w', w + 'px');
        strip.style.setProperty('--jfr-gap', '14px');
    }

    function cardHtml(item) {
        var url = posterUrl(item);
        return '<div class="jfr-card"' + (url ? ' style="background-image:url(\'' + esc(url) + '\')"' : '') + '>' +
            (url ? '' : '<div class="jfr-noimg">' + esc(item.Name) + '</div>') + '</div>';
    }

    // The strip repeats one shuffled order, so a poster only reappears after every other one has.
    // Returns the sequence and the index the spin starts from (where startItem sits).
    function buildStrip(winner, startItem) {
        var n = state.items.length;
        var order = shuffle(state.items);
        var place = function (item, pos) {
            var from = order.indexOf(item);
            var t = order[pos]; order[pos] = order[from]; order[from] = t;
        };
        place(winner, WINNER_INDEX % n);
        var start = 2;
        if (startItem && startItem !== winner) {
            // Two slots that share a position in the order can't hold different items.
            if (start % n === WINNER_INDEX % n) start = 3;
            place(startItem, start % n);
        }
        var seq = [];
        for (var i = 0; i < STRIP_LENGTH; i++) seq.push(order[i % n]);
        return { seq: seq, start: start };
    }

    function spin() {
        if (!overlay || state.spinning) return;
        var items = state.items;
        var previous = state.winner;
        var winner = drawWinner();
        state.spinning = true;

        var b = body();
        var machine = b.querySelector('.jfr-machine');
        var win = b.querySelector('.jfr-window');
        var strip = b.querySelector('.jfr-strip');
        var result = b.querySelector('.jfr-result');
        var built = buildStrip(winner, previous && items.indexOf(previous) >= 0 ? previous : null);
        var seq = built.seq;

        strip.innerHTML = seq.map(cardHtml).join('');
        var cards = strip.children;
        var w = cards[0].getBoundingClientRect().width;
        var step = w + 14;
        var center = win.clientWidth / 2;
        var offsetFor = function (index, jitter) { return -(index * step + w / 2 - center + (jitter || 0)); };

        // Start with the previous winner (or item 2) centered, no transition.
        strip.style.transition = 'none';
        strip.style.transform = 'translateX(' + offsetFor(built.start) + 'px)';
        void strip.offsetWidth;

        machine.classList.remove('jfr-won');
        machine.classList.add('jfr-spinning');
        renderResult(result, null);

        var jitter = (Math.random() - 0.5) * w * 0.6;
        var target = offsetFor(WINNER_INDEX, jitter);
        strip.style.transition = 'transform ' + SPIN_MS + 'ms cubic-bezier(0.1, 0.75, 0.12, 1)';
        strip.style.transform = 'translateX(' + target + 'px)';

        // Highlight + tick as each poster passes the pointer.
        var lastIdx = -1;
        (function follow() {
            if (!overlay || !state.spinning) return;
            var m = new DOMMatrixReadOnly(getComputedStyle(strip).transform);
            var x = -m.m41 + center;
            var idx = Math.max(0, Math.min(cards.length - 1, Math.floor(x / step)));
            if (idx !== lastIdx) {
                if (lastIdx >= 0 && cards[lastIdx]) cards[lastIdx].classList.remove('jfr-hit');
                cards[idx].classList.add('jfr-hit');
                if (lastIdx >= 0) tick();
                lastIdx = idx;
            }
            requestAnimationFrame(follow);
        })();

        setTimeout(function () {
            if (!overlay) return;
            state.spinning = false;
            state.winner = winner;
            machine.classList.remove('jfr-spinning');
            machine.classList.add('jfr-won');
            Array.prototype.forEach.call(cards, function (c) { c.classList.remove('jfr-hit'); });
            cards[WINNER_INDEX].classList.add('jfr-final');
            fanfare();
            renderResult(result, winner);
        }, SPIN_MS + 80);
    }

    // Same markup as the buttons on Jellyfin's item details page, so every theme styles them alike.
    // The wrapper is not .mainDetailButtons: some themes add the title as a label there, which would show it twice.
    function detailButton(cls, icon, title, primary, disabled, label) {
        return '<button is="emby-button" type="button" class="button-flat detailButton emby-button ' +
            (primary ? 'btnPlay ' : '') + cls + '" title="' + esc(title) + '" aria-label="' + esc(title) + '"' +
            (disabled ? ' disabled' : '') + '>' +
            '<div class="detailButton-content"><span class="material-icons detailButton-icon ' + icon + '" aria-hidden="true"></span>' +
            '<span class="detailButton-text">' + esc(label || title) + '</span></div>' +
            '</button>';
    }

    // Does the theme lay the Play button out as a row (ElegantFin's pill)? Then style the whole row that way.
    function markRowButtons(root) {
        var bar = root.querySelector('.jfr-actions');
        var play = bar && bar.querySelector('.btnPlay .detailButton-content');
        if (play && getComputedStyle(play).flexDirection.indexOf('row') === 0) bar.classList.add('jfr-rowtheme');
    }

    function renderResult(result, item) {
        if (!item) {
            result.innerHTML =
                '<div class="jfr-actions" style="margin-top:2.5em">' +
                    detailButton('jfr-wait', 'casino', 'Spinning…', true, true) +
                '</div>';
            markRowButtons(result);
            return;
        }
        var meta = [];
        if (item.ProductionYear) meta.push(item.ProductionYear);
        if (item.OfficialRating) meta.push(esc(item.OfficialRating));
        if (item.CommunityRating) meta.push('★ ' + item.CommunityRating.toFixed(1));
        if (item.Type === 'Movie' && item.RunTimeTicks >= 6e8) meta.push(Math.round(item.RunTimeTicks / 6e8) + ' min');
        if (item.Type === 'Series' && item.ChildCount) meta.push(item.ChildCount + (item.ChildCount === 1 ? ' season' : ' seasons'));
        if (item.Genres && item.Genres.length) meta.push(esc(item.Genres.slice(0, 3).join(', ')));

        result.innerHTML =
            '<div class="jfr-fade">' +
                '<h2>' + esc(item.Name) + '</h2>' +
                '<div class="jfr-meta">' + meta.join(' · ') + '</div>' +
                (item.Overview ? '<div class="jfr-overview">' + esc(item.Overview) + '</div>' : '') +
                '<div class="jfr-actions focuscontainer-x">' +
                    detailButton('jfr-play', 'play_arrow', 'Play', true) +
                    detailButton('jfr-again', 'casino', 'Spin again') +
                    detailButton('jfr-details', 'info', 'Details') +
                    detailButton('jfr-switch', 'swap_horiz', item.Type === 'Movie' ? 'Switch to TV Shows' : 'Switch to Movies', false, false, item.Type === 'Movie' ? 'TV Shows' : 'Movies') +
                '</div>' +
            '</div>';
        markRowButtons(result);
        var playBtn = result.querySelector('.jfr-play');
        playBtn.addEventListener('click', function () {
            playBtn.disabled = true;
            play(item);
        });
        result.querySelector('.jfr-again').addEventListener('click', spin);
        result.querySelector('.jfr-details').addEventListener('click', function () { openDetails(item); });
        result.querySelector('.jfr-switch').addEventListener('click', function () {
            state.winner = null;
            startType(item.Type === 'Movie' ? 'Series' : 'Movie');
        });
        playBtn.focus();
    }

    /* ---------- entry points: home tab + side menu ---------- */

    function isHomePage() {
        var h = window.location.hash || '';
        return /^#!?\/home(\.html)?([?/]|$)/.test(h) || h === '' && /\/web\/(index\.html)?$/.test(window.location.pathname);
    }

    function ensureHomeTab() {
        var slider = document.querySelector('.headerTabs .emby-tabs-slider');
        if (!slider) return;
        var existing = slider.querySelector('.jfr-tab');
        if (!isHomePage()) {
            if (existing) existing.remove();
            return;
        }
        if (existing) return;
        var tab = el(
            '<button type="button" class="emby-tab-button emby-button jfr-tab">' +
                '<div class="emby-button-foreground">' + LABEL + '</div>' +
            '</button>'
        );
        tab.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openOverlay();
        });
        slider.appendChild(tab);
    }

    function ensureMenuLink() {
        var drawer = document.querySelector('.mainDrawer');
        if (!drawer || drawer.querySelector('.jfr-nav')) return;
        var home = drawer.querySelector('a.navMenuOption[href="#/home"], a.navMenuOption[href="#/home.html"]');
        if (!home) return;
        var link = el(
            '<a class="navMenuOption lnkMediaFolder jfr-nav" href="#">' +
                '<span class="material-icons navMenuOptionIcon casino" aria-hidden="true"></span>' +
                '<span class="navMenuOptionText">' + LABEL + '</span>' +
            '</a>'
        );
        link.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openOverlay();
        });
        home.insertAdjacentElement('afterend', link);
    }

    /* Jellyfin 12 React/MUI layout: clone the native "Favorites" link so styling matches. */

    var CASINO_PATH = 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2M7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18m0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9m4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5m0-9c-.83 0-1.5-.67-1.5-1.5S15.67 6 16.5 6s1.5.67 1.5 1.5S17.33 9 16.5 9';

    function makeRandomizerLink(favLink) {
        var link = favLink.cloneNode(true);
        link.classList.remove('Mui-selected', 'active');
        link.classList.add('jfr-mui');
        setPrimary(link, false);
        link.setAttribute('href', '#');
        var path = link.querySelector('svg path');
        if (path) path.setAttribute('d', CASINO_PATH);
        var svg = link.querySelector('svg');
        if (svg) svg.removeAttribute('data-testid');
        // Replace the visible label text (last non-empty text node).
        var walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
        var textNode = null;
        while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) textNode = walker.currentNode;
        if (textNode) textNode.nodeValue = LABEL;
        return link;
    }

    function ensureMuiHeaderLink() {
        var toolbar = document.querySelector('.MuiToolbar-root');
        if (!toolbar || toolbar.querySelector('.jfr-mui')) return;
        var fav = toolbar.querySelector('a[href="#/home?tab=1"]');
        if (!fav) return;
        var link = makeRandomizerLink(fav);
        link.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            openOverlay();
        }, true);
        fav.insertAdjacentElement('afterend', link);
    }

    function ensureMuiDrawerLink() {
        var drawer = document.querySelector('.MuiDrawer-paper');
        if (!drawer || drawer.querySelector('.jfr-mui')) return;
        var fav = drawer.querySelector('a[href="#/home?tab=1"]');
        if (!fav) return;
        var favItem = fav.closest('li') || fav;
        var item = favItem.cloneNode(false);
        var link = makeRandomizerLink(fav);
        item.appendChild(link);
        link.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            // Close the MUI drawer by clicking its backdrop, then open the randomizer.
            var backdrop = document.querySelector('.MuiDrawer-root .MuiBackdrop-root');
            if (backdrop) backdrop.click();
            openOverlay();
        }, true);
        favItem.insertAdjacentElement('afterend', item);
    }

    var scheduled = false;
    function refresh() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(function () {
            scheduled = false;
            if (!api() || !api().getCurrentUserId()) return;
            ensureMuiHeaderLink();
            ensureMuiDrawerLink();
            ensureHomeTab();
            ensureMenuLink();
        });
    }

    new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', function () {
        if (overlay) closeOverlay();
        refresh();
    });
    refresh();
})();
