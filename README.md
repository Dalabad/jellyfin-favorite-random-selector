<p align="center">
  <img src="docs/logo.png" alt="Randomizer for Jellyfin" width="560">
</p>

<h1 align="center">Randomizer for Jellyfin</h1>

<p align="center">
  <b>A random movie &amp; TV show picker for your Jellyfin favorites.</b><br>
  Can't decide what to watch? Spin the reel and let it choose.
</p>

<p align="center">
  <a href="https://github.com/Dalabad/jellyfin-favorite-random-selector/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Dalabad/jellyfin-favorite-random-selector?label=release&color=00a4dc"></a>
  <img alt="Jellyfin 12.x" src="https://img.shields.io/badge/Jellyfin-12.x-aa5cc3?logo=jellyfin&logoColor=white">
  <a href="https://github.com/Dalabad/jellyfin-favorite-random-selector/actions/workflows/build.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Dalabad/jellyfin-favorite-random-selector/build.yml?branch=main"></a>
  <a href="LICENSE"><img alt="License: GPL-3.0" src="https://img.shields.io/github/license/Dalabad/jellyfin-favorite-random-selector"></a>
</p>

<p align="center">
  <img src="docs/demo.gif" alt="Randomizer spinning through favorite movies and landing on one" width="680">
</p>

---

## What it does

The plugin adds a **Randomizer** button to Jellyfin's web interface. Pick **Movies** or **TV Shows**, and a lottery-style reel spins through everything you've marked as a favorite (♥) before it slows down and stops on one title.

From there you can:

- ▶️ **Play** it right away. For TV shows, playback starts at your next unwatched episode, or at S1E1 if you haven't started the show.
- 🎲 **Spin again**. The same title never wins twice in a row.
- ℹ️ Open the **Details** page.
- 🔁 **Switch** between Movies and TV Shows.
- 👁️ **Hide watched**: optionally skip movies you've seen and shows where every episode is watched.

It opens right inside Jellyfin's normal layout, so the header stays visible and the rest of Jellyfin is one click away. It works on desktop and mobile browsers and in the Jellyfin apps that use the web UI. There's also a sound toggle for the ticking reel.

If you've been looking for a *random movie button*, a *"what should I watch" picker*, a *shuffle for favorites*, or a *movie roulette* for Jellyfin, this is it.

## Screenshots

| Desktop | Mobile |
|---|---|
| <img src="docs/winner.png" alt="Winner selected on desktop" width="520"> | <img src="docs/mobile.png" alt="Winner selected on mobile" width="200"> |
| **Randomizer** sits in the top bar next to Favorites<br><img src="docs/header.png" alt="Randomizer link in the Jellyfin header" width="420"> | ...and in the side menu on phones<br><img src="docs/mobile-menu.png" alt="Randomizer link in the mobile menu" width="200"> |

## Installation

> **Requires Jellyfin 12.0 or newer.**

### Option 1: Plugin repository (recommended, gets updates)

1. In Jellyfin, go to **Dashboard → Plugins → Repositories** and click **+**
2. Enter:
   - **Name:** `Randomizer`
   - **URL:**
     ```
     https://raw.githubusercontent.com/Dalabad/jellyfin-favorite-random-selector/main/manifest.json
     ```
3. Open **Plugins → Catalog**, find **Randomizer** under *General*, click **Install**
4. **Restart Jellyfin**
5. Reload the web page with **Ctrl+Shift+R** (Cmd+Shift+R on Mac)

New versions appear as updates in the plugin list.

### Option 2: Manual install (Linux, Docker, Windows)

1. Download `randomizer_<version>.zip` from the [latest release](https://github.com/Dalabad/jellyfin-favorite-random-selector/releases/latest)
2. Unzip it into a new folder in Jellyfin's `plugins` directory, then restart Jellyfin

On Linux (Debian/Ubuntu package, LXC, bare metal):

```bash
sudo mkdir -p /var/lib/jellyfin/plugins/Randomizer
sudo unzip randomizer_*.zip -d /var/lib/jellyfin/plugins/Randomizer
sudo chown -R jellyfin:jellyfin /var/lib/jellyfin/plugins/Randomizer
sudo systemctl restart jellyfin
```

| Install type | Plugins folder |
|---|---|
| Debian / Ubuntu / LXC | `/var/lib/jellyfin/plugins/` |
| Docker | `/config/plugins/` (inside the container) |
| Windows | `%ProgramData%\Jellyfin\Server\plugins\` |
| macOS | `~/.local/share/jellyfin/plugins/` |

## Usage

1. Mark some movies or shows as favorites with the ♥ button
2. Click **Randomizer** in the top bar (on mobile: ☰ menu → Randomizer)
3. Optional: turn on **Hide watched** to only spin through things you haven't finished
4. Choose **Movies** or **TV Shows** and watch it spin

To leave, click any other link in the header or menu. **Esc** goes back one step.

## FAQ

**I don't see the Randomizer button.**
Restart Jellyfin after installing, then hard-refresh the browser (Ctrl+Shift+R). Check that the plugin shows as *Active* under Dashboard → Plugins.

**Does it change Jellyfin's files?**
No. Jellyfin has no plugin API for adding tabs, so the plugin adds one `<script>` tag to the web page **in memory** while the server sends it. Nothing on disk is modified, so it also works with a read-only web folder (Docker, LXC, packages).

**Does it work behind a reverse proxy or with a base URL like `/jellyfin`?**
Yes. All paths are relative.

**Which favorites are used?**
Only the logged-in user's. Each user spins through their own favorites.

**What does "Hide watched" skip?**
Movies marked as watched, and TV shows where *every* episode is watched. Shows you're partway through stay in, and Play picks up at your next episode. The setting is remembered per browser.

**Does Play work on TVs or in native apps?**
Play starts playback in the browser or app you clicked it in, using Jellyfin's remote-control API. If that fails, it opens the title's details page.

## Building from source

You only need Docker:

```bash
./build.sh   # creates dist/randomizer_<version>.zip and prints its md5
```

Or, with the .NET 10 SDK installed:

```bash
dotnet publish Jellyfin.Plugin.Randomizer -c Release -o out
```

### Project layout

| Path | What's in it |
|---|---|
| `Jellyfin.Plugin.Randomizer/Web/randomizer.js` | The whole UI: buttons, reel, play logic |
| `Jellyfin.Plugin.Randomizer/Web/ScriptInjection.cs` | Middleware that adds the script tag to `index.html` |
| `Jellyfin.Plugin.Randomizer/Api/RandomizerController.cs` | Serves the script at `/Randomizer/client.js` |
| `manifest.json` | Plugin repository catalog (updated by CI) |

### Releasing (maintainers)

Releases are fully automated by [GitHub Actions](.github/workflows/release.yml):

```bash
git tag -a v1.1.0.0 -m "What changed in this version"
git push origin v1.1.0.0
```

The workflow builds the plugin, attaches the zip to a GitHub release, and adds the new version (with checksum) to `manifest.json`. Jellyfin servers that use the repository then see the update. The tag message becomes the changelog.

## Contributing

Issues and pull requests are welcome. If a Jellyfin update breaks the button placement, please open an issue with your Jellyfin version.

## License

[GPL-3.0](LICENSE), the same license as Jellyfin.
