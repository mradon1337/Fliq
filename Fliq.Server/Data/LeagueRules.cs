using System.Globalization;
using System.Text.Json;

namespace Fliq.Server.Data
{
    /// <summary>
    /// Zasady ligi: tydzień od poniedziałku do niedzieli (czas polski), grupy do 30 osób w każdej lidze,
    /// po tygodniu najlepsi awansują, najsłabsi spadają. Nazwy lig są we frontendzie (fliq.client/src/lib/league.ts).
    /// </summary>
    public static class LeagueRules
    {
        /// <summary>Liczba lig: od Brązowej (0) do Diamentowej — musi się zgadzać z `leagueTiers` we frontendzie.</summary>
        public const int TierCount = 6;

        public const int GroupSize = 30;

        private const int MaxZone = 5;

        /// <summary>XP z jednego dnia ponad ten limit się nie liczy — chroni ranking przed podrobionym zapisem postępu.</summary>
        private const int MaxDailyXp = 20_000;

        /// <summary>Starsze zapisy nie mają XP z danego dnia — wtedy liczy się jak za dobrą odpowiedź w quizie.</summary>
        private const int XpPerCorrect = 10;

        private static readonly TimeZoneInfo Poland = FindPoland();

        private static TimeZoneInfo FindPoland()
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById("Europe/Warsaw");
            }
            catch (TimeZoneNotFoundException)
            {
                return TimeZoneInfo.FindSystemTimeZoneById("Central European Standard Time");
            }
        }

        /// <summary>Poniedziałek tygodnia ligi (data w Polsce).</summary>
        public static DateOnly WeekStart(DateTimeOffset now)
        {
            var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, Poland).DateTime);
            return today.AddDays(-(((int)today.DayOfWeek + 6) % 7));
        }

        /// <summary>Klucz tygodnia w bazie, np. „2026-10-19” (poniedziałek).</summary>
        public static string WeekKey(DateOnly weekStart) => weekStart.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        /// <summary>Koniec tygodnia: północ z niedzieli na poniedziałek w Polsce.</summary>
        public static DateTimeOffset WeekEnd(DateOnly weekStart)
        {
            var midnight = weekStart.AddDays(7).ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);
            return new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(midnight, Poland));
        }

        /// <summary>Ilu najlepszych awansuje: co trzeci w grupie, najwyżej 5; z najwyższej ligi nie ma dokąd.</summary>
        public static int PromotionSpots(int members, int tier) => tier >= TierCount - 1 ? 0 : Math.Min(MaxZone, (members + 2) / 3);

        /// <summary>Ilu ostatnich spada: co piąty w grupie, najwyżej 5; z najniższej ligi nie ma dokąd.</summary>
        public static int DemotionSpots(int members, int tier) => tier <= 0 ? 0 : Math.Min(MaxZone, members / 5);

        /// <summary>Awans (+1), utrzymanie (0) albo spadek (−1) dla miejsca w grupie (od 1).</summary>
        public static int Outcome(int position, int members, int tier) =>
            position <= PromotionSpots(members, tier) ? 1 : position > members - DemotionSpots(members, tier) ? -1 : 0;

        /// <summary>
        /// XP z tygodnia z zapisu postępu (format fliq.client/src/progress/progressFormat.ts): pole `xp` (XP z dnia),
        /// a dla dni bez niego — dobre odpowiedzi z `activity`.
        /// </summary>
        public static int WeekXp(JsonElement progress, DateOnly weekStart)
        {
            if (progress.ValueKind != JsonValueKind.Object) return 0;
            var total = 0;
            for (var i = 0; i < 7; i++)
            {
                var day = WeekKey(weekStart.AddDays(i));
                var xp = DayValue(progress, "xp", day) ?? DayValue(progress, "activity", day) * XpPerCorrect ?? 0;
                total += (int)Math.Clamp(xp, 0, MaxDailyXp);
            }
            return total;
        }

        private static double? DayValue(JsonElement progress, string field, string day) =>
            progress.TryGetProperty(field, out var days) && days.ValueKind == JsonValueKind.Object
                && days.TryGetProperty(day, out var value) && value.TryGetDouble(out var number) && double.IsFinite(number)
                ? number
                : null;

        /// <summary>W rankingu widać tylko imię i inicjał nazwiska („Mateusz R.”), nigdy e-mail.</summary>
        public static string PublicName(string name)
        {
            var parts = name.Split('@')[0].Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
            return parts.Length switch
            {
                0 => "Gracz",
                1 => parts[0],
                _ => $"{parts[0]} {char.ToUpper(parts[^1][0], CultureInfo.GetCultureInfo("pl-PL"))}.",
            };
        }
    }
}
