namespace Fliq.Server
{
    /// <summary>
    /// Trasy aplikacji React (fliq.client/src/App.tsx). Pod znanym adresem serwer zwraca index.html z kodem 200,
    /// pod nieznanym — ten sam index.html (aplikacja pokaże „Nie znaleziono”), ale z kodem 404, żeby wyszukiwarki
    /// nie indeksowały przypadkowych adresów jako stron.
    /// </summary>
    public static class SpaRoutes
    {
        private static readonly HashSet<string> Pages = new(StringComparer.OrdinalIgnoreCase)
        {
            "", "quiz", "wpisz", "fiszki", "slowka", "trudne", "talie", "statystyki", "liga", "logowanie", "o-fliq", "prywatnosc",
        };

        /// <summary>Strony z jednym parametrem: /slowka/:id, /talie/:id.</summary>
        private static readonly HashSet<string> PagesWithId = new(StringComparer.OrdinalIgnoreCase) { "slowka", "talie" };

        public static bool IsKnown(PathString path)
        {
            var segments = (path.Value ?? "").Trim('/').Split('/');
            return segments.Length switch
            {
                1 => Pages.Contains(segments[0]),
                2 => PagesWithId.Contains(segments[0]) && segments[1].Length > 0,
                _ => false,
            };
        }
    }
}
