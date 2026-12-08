#!/usr/bin/env bash
# Builds the plugin in the .NET 10 SDK container and packages it into dist/.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(grep -oP '(?<=<AssemblyVersion>)[^<]+' Jellyfin.Plugin.Randomizer/Jellyfin.Plugin.Randomizer.csproj)
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e DOTNET_CLI_TELEMETRY_OPTOUT=1 \
  -v "$PWD":/src -w /src mcr.microsoft.com/dotnet/sdk:10.0 \
  dotnet publish Jellyfin.Plugin.Randomizer/Jellyfin.Plugin.Randomizer.csproj -c Release -o /src/out
rm -rf dist && mkdir -p dist/Randomizer
cp out/Jellyfin.Plugin.Randomizer.dll meta.json dist/Randomizer/ && cp docs/logo.png dist/Randomizer/logo.png
# Jellyfin repositories expect the files at the zip root.
(cd dist/Randomizer && zip -qX "../randomizer_${VERSION}.zip" Jellyfin.Plugin.Randomizer.dll meta.json logo.png)
echo "Built dist/randomizer_${VERSION}.zip  md5=$(md5sum "dist/randomizer_${VERSION}.zip" | cut -d' ' -f1)"
