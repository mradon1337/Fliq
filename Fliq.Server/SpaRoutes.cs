using System.Text.Json;
using Microsoft.Extensions.FileProviders;

namespace Fliq.Server
{
    /// <summary>Adres w aplikacji React: czy go zna i czy trzeba przekierować na właściwy (np. stary adres słowa).</summary>
    public readonly record struct SpaRoute(bool Known, string? RedirectTo = null);

    /// <summary>
    /// Trasy aplikacji React (fliq.client/src/App.tsx). Pod znanym adresem serwer zwraca stronę z kodem 200, pod
    /// nieznanym — powłokę aplikacji (pokaże „Nie znaleziono”) z kodem 404, żeby wyszukiwarki nie indeksowały
    /// przypadkowych adresów jako stron. Słowa i talie zna z spa-routes.json, który zapisuje build klienta
    /// (build/seoFiles.ts): adres słowa z numerem z listy częstości (/slowka/40) przekierowuje na /slowka/good.
    /// Strony „pokój po angielsku” (/po-angielsku/pokój) też — adres bez polskich znaków (pokoj) przekierowuje na właściwy.
    /// Bez tego pliku (np. przed pierwszym buildem klienta) każde słowo, talia i polskie słowo uchodzą za znane.
    /// </summary>
    public sealed class SpaRoutes
    {
        private static readonly HashSet<string> Pages = new(StringComparer.OrdinalIgnoreCase)
        {
            "", "quiz", "wpisz", "fiszki", "slowka", "trudne", "talie", "statystyki", "liga", "logowanie", "o-fliq", "prywatnosc",
        };

        /// <summary>Numer słowa → adres słowa (good); null, gdy nie ma spa-routes.json.</summary>
        private readonly Dictionary<string, string>? wordsById;
        private readonly HashSet<string>? words;
        private readonly HashSet<string>? decks;
        private readonly HashSet<string>? polish;
        /// <summary>Polskie słowo bez polskich znaków → adres z nimi (pokoj → pokój).</summary>
        private readonly Dictionary<string, string>? polishAscii;

        public SpaRoutes(IWebHostEnvironment environment) : this(environment.WebRootFileProvider.GetFileInfo("spa-routes.json"))
        {
        }

        public SpaRoutes(IFileInfo file)
        {
            if (!file.Exists) return;
            using var stream = file.CreateReadStream();
            var data = JsonSerializer.Deserialize<RoutesFile>(stream, new JsonSerializerOptions(JsonSerializerDefaults.Web))
                ?? throw new InvalidDataException("spa-routes.json jest pusty.");
            wordsById = data.Words;
            words = new HashSet<string>(data.Words.Values, StringComparer.Ordinal);
            decks = new HashSet<string>(data.Decks, StringComparer.Ordinal);
            // Starszy plik bez polskich słów: każde polskie słowo uchodzi za znane
            if (data.Polish is not null) polish = new HashSet<string>(data.Polish, StringComparer.Ordinal);
            polishAscii = data.PolishAscii;
        }

        private sealed record RoutesFile(
            Dictionary<string, string> Words, string[] Decks, string[]? Polish = null, Dictionary<string, string>? PolishAscii = null);

        public SpaRoute Match(PathString path)
        {
            var segments = (path.Value ?? "").Trim('/').Split('/');
            if (segments.Length == 1) return new(Pages.Contains(segments[0]));
            if (segments.Length != 2 || segments[1].Length == 0) return new(false);

            var (section, item) = (segments[0], segments[1]);
            if (section.Equals("talie", StringComparison.OrdinalIgnoreCase)) return new(decks?.Contains(item) ?? true);
            if (section.Equals("po-angielsku", StringComparison.OrdinalIgnoreCase)) return MatchPolish(item);
            if (!section.Equals("slowka", StringComparison.OrdinalIgnoreCase)) return new(false);
            if (words is null || words.Contains(item)) return new(true);
            if (wordsById!.TryGetValue(item, out var slug)) return new(true, $"/slowka/{slug}");
            var lower = item.ToLowerInvariant();
            return words.Contains(lower) ? new(true, $"/slowka/{lower}") : new(false);
        }

        private SpaRoute MatchPolish(string item)
        {
            if (polish is null || polish.Contains(item)) return new(true);
            var lower = item.ToLowerInvariant();
            if (polish.Contains(lower)) return new(true, $"/po-angielsku/{lower}");
            return polishAscii?.TryGetValue(lower, out var slug) == true ? new(true, $"/po-angielsku/{slug}") : new(false);
        }
    }
}
