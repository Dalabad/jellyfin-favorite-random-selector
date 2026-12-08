using Jellyfin.Plugin.Randomizer.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.Randomizer;

/// <summary>
/// Randomizer plugin: spins through your favorite movies or shows and picks one.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>
{
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
    }

    public static Plugin? Instance { get; private set; }

    public override string Name => "Randomizer";

    public override string Description => "Adds a Randomizer tab that spins through your favorite movies or TV shows.";

    public override Guid Id => Guid.Parse("3f6c9a1e-7b2d-4e8f-9c41-5a8d2b7e6f10");
}
