using System.Text.Json;
using Microsoft.Data.Sqlite;

namespace Fliq.Server.Data
{
    public sealed record LeagueMember(string Name, int Xp, bool IsMe);

    /// <summary>Wynik poprzedniego tygodnia: liga, miejsce i awans (+1) / utrzymanie (0) / spadek (−1).</summary>
    public sealed record LeagueResult(int Tier, int Position, int Outcome);

    /// <summary>
    /// Ranking użytkownika w bieżącym tygodniu. `Members` jest pusty, dopóki w tym tygodniu nie zdobył XP —
    /// do grupy dołącza się pierwszą dobrą odpowiedzią.
    /// </summary>
    public sealed record LeagueStanding(
        int Tier,
        DateTimeOffset EndsAt,
        int PromotionSpots,
        int DemotionSpots,
        IReadOnlyList<LeagueMember> Members,
        LeagueResult? LastWeek);

    /// <summary>
    /// Liga tygodniowa (zasady: LeagueRules). XP przelicza się z zapisu postępu przy każdym zapisie na koncie,
    /// a zakończone tygodnie rozlicza pierwsze zapytanie po północy w poniedziałek — bez osobnego zadania w tle.
    /// </summary>
    public sealed class LeagueStore
    {
        private readonly FliqDatabase db;

        public LeagueStore(FliqDatabase db)
        {
            this.db = db;
            db.Execute("""
                CREATE TABLE IF NOT EXISTS league_players (
                    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    tier    INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS league_entries (
                    week     TEXT NOT NULL,
                    user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    tier     INTEGER NOT NULL,
                    grp      INTEGER NOT NULL,
                    xp       INTEGER NOT NULL,
                    xp_at    TEXT NOT NULL,
                    position INTEGER,
                    outcome  INTEGER,
                    PRIMARY KEY (week, user_id)
                );
                CREATE INDEX IF NOT EXISTS league_entries_group ON league_entries (week, tier, grp);
                """);
        }

        /// <summary>Aktualizuje XP użytkownika w tym tygodniu; pierwsze XP w tygodniu zapisuje go do grupy w jego lidze.</summary>
        public async Task RecordProgressAsync(string userId, JsonElement progress, DateTimeOffset now, CancellationToken cancellationToken = default)
        {
            var weekStart = LeagueRules.WeekStart(now);
            var xp = LeagueRules.WeekXp(progress, weekStart);
            if (xp <= 0) return;
            var week = LeagueRules.WeekKey(weekStart);

            await using var connection = db.Open();
            await SettleAsync(connection, week, cancellationToken);
            await using var transaction = connection.BeginTransaction();

            var current = await ScalarAsync(connection, "SELECT xp FROM league_entries WHERE week = $week AND user_id = $user;", cancellationToken,
                ("$week", week), ("$user", userId));
            if (current is long known)
            {
                // XP nie maleje: starszy zapis z innego urządzenia nie cofa miejsca w rankingu
                if (xp > known)
                {
                    await ExecuteAsync(connection, "UPDATE league_entries SET xp = $xp, xp_at = $now WHERE week = $week AND user_id = $user;", cancellationToken,
                        ("$xp", xp), ("$now", now.ToString("O")), ("$week", week), ("$user", userId));
                }
            }
            else
            {
                var tier = await ScalarAsync(connection, "SELECT tier FROM league_players WHERE user_id = $user;", cancellationToken, ("$user", userId)) as long? ?? 0;
                // Pierwsza grupa z wolnym miejscem albo nowa
                var group = await ScalarAsync(connection, """
                    SELECT grp FROM league_entries WHERE week = $week AND tier = $tier
                    GROUP BY grp HAVING COUNT(*) < $size ORDER BY grp LIMIT 1;
                    """, cancellationToken, ("$week", week), ("$tier", tier), ("$size", LeagueRules.GroupSize)) as long?
                    ?? await ScalarAsync(connection, "SELECT COALESCE(MAX(grp) + 1, 0) FROM league_entries WHERE week = $week AND tier = $tier;", cancellationToken,
                        ("$week", week), ("$tier", tier)) as long? ?? 0;
                await ExecuteAsync(connection, """
                    INSERT INTO league_players (user_id, tier) VALUES ($user, $tier) ON CONFLICT (user_id) DO NOTHING;
                    INSERT INTO league_entries (week, user_id, tier, grp, xp, xp_at) VALUES ($week, $user, $tier, $grp, $xp, $now);
                    """, cancellationToken, ("$user", userId), ("$tier", tier), ("$week", week), ("$grp", group), ("$xp", xp), ("$now", now.ToString("O")));
            }
            await transaction.CommitAsync(cancellationToken);
        }

        public async Task<LeagueStanding> GetStandingAsync(string userId, DateTimeOffset now, CancellationToken cancellationToken = default)
        {
            var weekStart = LeagueRules.WeekStart(now);
            var week = LeagueRules.WeekKey(weekStart);
            await using var connection = db.Open();
            await SettleAsync(connection, week, cancellationToken);

            var members = new List<LeagueMember>();
            long? tier = null;
            await using (var command = connection.CreateCommand())
            {
                // Remis: wyżej ten, kto zdobył te XP wcześniej
                command.CommandText = """
                    SELECT e.user_id, u.name, e.xp, e.tier
                    FROM league_entries e
                    JOIN league_entries me ON me.week = e.week AND me.tier = e.tier AND me.grp = e.grp
                    JOIN users u ON u.id = e.user_id
                    WHERE e.week = $week AND me.user_id = $user
                    ORDER BY e.xp DESC, e.xp_at ASC;
                    """;
                command.Parameters.AddWithValue("$week", week);
                command.Parameters.AddWithValue("$user", userId);
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    var id = reader.GetString(0);
                    members.Add(new LeagueMember(LeagueRules.PublicName(reader.GetString(1)), reader.GetInt32(2), id == userId));
                    tier = reader.GetInt64(3);
                }
            }
            tier ??= await ScalarAsync(connection, "SELECT tier FROM league_players WHERE user_id = $user;", cancellationToken, ("$user", userId)) as long? ?? 0;

            LeagueResult? lastWeek = null;
            await using (var command = connection.CreateCommand())
            {
                command.CommandText = "SELECT tier, position, outcome FROM league_entries WHERE week = $week AND user_id = $user AND outcome IS NOT NULL;";
                command.Parameters.AddWithValue("$week", LeagueRules.WeekKey(weekStart.AddDays(-7)));
                command.Parameters.AddWithValue("$user", userId);
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                if (await reader.ReadAsync(cancellationToken)) lastWeek = new LeagueResult(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2));
            }

            var t = (int)tier;
            return new LeagueStanding(t, LeagueRules.WeekEnd(weekStart),
                LeagueRules.PromotionSpots(members.Count, t), LeagueRules.DemotionSpots(members.Count, t), members, lastWeek);
        }

        /// <summary>Rozlicza zakończone tygodnie: miejsca w grupach, awanse i spadki (liga na następny tydzień).</summary>
        private static async Task SettleAsync(SqliteConnection connection, string currentWeek, CancellationToken cancellationToken)
        {
            const string pending = "SELECT 1 FROM league_entries WHERE week < $week AND outcome IS NULL LIMIT 1;";
            if (await ScalarAsync(connection, pending, cancellationToken, ("$week", currentWeek)) is null) return;

            await using var transaction = connection.BeginTransaction();
            // Drugie zapytanie mogło rozliczyć tydzień, zanim dostaliśmy blokadę
            if (await ScalarAsync(connection, pending, cancellationToken, ("$week", currentWeek)) is null) return;

            var entries = new List<(string Week, string User, int Tier, int Group)>();
            await using (var command = connection.CreateCommand())
            {
                command.CommandText = """
                    SELECT week, user_id, tier, grp FROM league_entries
                    WHERE week < $week AND outcome IS NULL
                    ORDER BY week, tier, grp, xp DESC, xp_at ASC;
                    """;
                command.Parameters.AddWithValue("$week", currentWeek);
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                    entries.Add((reader.GetString(0), reader.GetString(1), reader.GetInt32(2), reader.GetInt32(3)));
            }

            foreach (var group in entries.GroupBy(e => (e.Week, e.Tier, e.Group)))
            {
                var members = group.ToList();
                for (var i = 0; i < members.Count; i++)
                {
                    var (week, user, tier, _) = members[i];
                    var outcome = LeagueRules.Outcome(i + 1, members.Count, tier);
                    await ExecuteAsync(connection, """
                        UPDATE league_entries SET position = $position, outcome = $outcome WHERE week = $week AND user_id = $user;
                        INSERT INTO league_players (user_id, tier) VALUES ($user, $tier) ON CONFLICT (user_id) DO UPDATE SET tier = excluded.tier;
                        """, cancellationToken, ("$position", i + 1), ("$outcome", outcome), ("$week", week), ("$user", user), ("$tier", tier + outcome));
                }
            }
            await transaction.CommitAsync(cancellationToken);
        }

        private static async Task<object?> ScalarAsync(SqliteConnection connection, string sql, CancellationToken cancellationToken, params (string Name, object Value)[] parameters)
        {
            await using var command = connection.CreateCommand();
            command.CommandText = sql;
            foreach (var (name, value) in parameters) command.Parameters.AddWithValue(name, value);
            var result = await command.ExecuteScalarAsync(cancellationToken);
            return result is DBNull ? null : result;
        }

        private static async Task ExecuteAsync(SqliteConnection connection, string sql, CancellationToken cancellationToken, params (string Name, object Value)[] parameters)
        {
            await using var command = connection.CreateCommand();
            command.CommandText = sql;
            foreach (var (name, value) in parameters) command.Parameters.AddWithValue(name, value);
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
    }
}
