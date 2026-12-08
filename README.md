# Jellyfin Favorite Random Selector

Can't decide what to watch? This Jellyfin plugin adds a **Randomizer** link to the top bar (desktop) and side menu (mobile).

1. Pick **Movies** or **TV Shows**
2. A lottery-style reel spins through your **favorites** and stops on one
3. Hit **Play**, **Spin again**, or **Details**

TV shows start at the next unwatched episode (S1E1 if you never started the show).

**Requires Jellyfin 12.x.**

## Install from the plugin repository (recommended)

1. In Jellyfin, open **Dashboard → Plugins → Repositories** (on some versions: Dashboard → Plugins → ⚙ / "Manage repositories")
2. Click **+** and add:
   - **Name:** `Randomizer`
   - **URL:** `https://raw.githubusercontent.com/Dalabad/jellyfin-favorite-random-selector/main/manifest.json`
3. Go to **Plugins → Catalog**, find **Randomizer** (category *General*), click **Install**
4. Restart Jellyfin (Dashboard → **Restart**, or `systemctl restart jellyfin`)
5. Hard-refresh your browser (**Ctrl+Shift+R**)

Updates show up in the same catalog when a new version is released.

## Install manually with the DLL (Linux / Unix)

1. Download `randomizer_<version>.zip` from the [Releases page](https://github.com/Dalabad/jellyfin-favorite-random-selector/releases)
2. Unzip it into the plugins folder:

   ```bash
   sudo mkdir -p /var/lib/jellyfin/plugins/Randomizer_1.0.0.0
   sudo unzip randomizer_1.0.0.0.zip -d /var/lib/jellyfin/plugins/Randomizer_1.0.0.0
   sudo chown -R jellyfin:jellyfin /var/lib/jellyfin/plugins/Randomizer_1.0.0.0
   ```

3. Restart Jellyfin: `sudo systemctl restart jellyfin`
4. Hard-refresh your browser (**Ctrl+Shift+R**)

Plugin folder by install type:

| Install | Plugin folder |
|---|---|
| Debian/Ubuntu package, LXC | `/var/lib/jellyfin/plugins/` |
| Docker | `/config/plugins/` (inside the container) |
| Windows | `%ProgramData%\Jellyfin\Server\plugins\` |

## How it works

Jellyfin has no plugin API for adding tabs. The plugin injects one `<script>` tag into the web client's `index.html` **in memory** as the server sends it. No files on disk are changed, so it works with a read-only web folder.

## Build from source

Needs Docker (no local .NET SDK required):

```bash
./build.sh   # outputs dist/randomizer_<version>.zip and its md5
```

To release a new version:

1. Bump `AssemblyVersion` in the `.csproj` and `version` in `meta.json`
2. Run `./build.sh`
3. Create a GitHub release `v<version>` with the zip attached
4. Add a new entry to `versions` in `manifest.json` with the zip URL and md5 checksum

## Uninstall

Dashboard → Plugins → Randomizer → **Uninstall**, then restart Jellyfin.
