using System.Globalization;
using Microsoft.Data.Sqlite;

namespace Fliq.Server.Data
{
    /// <summary>Konto użytkownika — z logowania Google (imię, e-mail i zdjęcie aktualizowane przy każdym logowaniu).</summary>
    public sealed record UserAccount(string Id, string Name, string Email, string? Picture);

    /// <summary>Zapisany postęp: JSON w formacie aplikacji (fliq.client/src/progress/progressFormat.ts).</summary>
    public sealed record StoredProgress(string Data, DateTimeOffset UpdatedAt);

    /// <summary>
    /// Konta i postęp nauki w SQLite — jeden plik (domyślnie fliq.db obok aplikacji), bez osobnego serwera bazy.
    /// Postęp trzymamy jako JSON: aplikacja i tak czyta go w całości, a format zmienia się razem z frontendem.
    /// </summary>
    public sealed class ProgressStore
    {
        private readonly string connectionString;

        public ProgressStore(IConfiguration configuration, IHostEnvironment environment)
        {
            connectionString = configuration.GetConnectionString("Fliq")
                ?? $"Data Source={Path.Combine(environment.ContentRootPath, "fliq.db")}";
            // Folder bazy (np. /var/lib/fliq) może jeszcze nie istnieć przy pierwszym starcie
            var directory = Path.GetDirectoryName(new SqliteConnectionStringBuilder(connectionString).DataSource);
            if (!string.IsNullOrEmpty(directory)) Directory.CreateDirectory(directory);
            EnsureSchema();
        }

        /// <summary>Czy baza odpowiada — do /api/health.</summary>
        public bool IsHealthy()
        {
            try
            {
                using var connection = Open();
                using var command = connection.CreateCommand();
                command.CommandText = "SELECT 1";
                return command.ExecuteScalar() is 1L;
            }
            catch (SqliteException)
            {
                return false;
            }
        }

        private SqliteConnection Open()
        {
            var connection = new SqliteConnection(connectionString);
            connection.Open();
            return connection;
        }

        private void EnsureSchema()
        {
            using var connection = Open();
            using var command = connection.CreateCommand();
            command.CommandText = """
                PRAGMA journal_mode = WAL;
                CREATE TABLE IF NOT EXISTS users (
                    id            TEXT PRIMARY KEY,
                    email         TEXT NOT NULL,
                    name          TEXT NOT NULL,
                    picture       TEXT,
                    created_at    TEXT NOT NULL,
                    last_login_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS progress (
                    user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    data       TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                """;
            command.ExecuteNonQuery();
        }

        /// <summary>Tworzy konto przy pierwszym logowaniu, przy kolejnych odświeża dane z Google.</summary>
        public async Task UpsertUserAsync(UserAccount user, CancellationToken cancellationToken = default)
        {
            await using var connection = Open();
            await using var command = connection.CreateCommand();
            command.CommandText = """
                INSERT INTO users (id, email, name, picture, created_at, last_login_at)
                VALUES ($id, $email, $name, $picture, $now, $now)
                ON CONFLICT (id) DO UPDATE SET
                    email = excluded.email, name = excluded.name, picture = excluded.picture, last_login_at = excluded.last_login_at;
                """;
            command.Parameters.AddWithValue("$id", user.Id);
            command.Parameters.AddWithValue("$email", user.Email);
            command.Parameters.AddWithValue("$name", user.Name);
            command.Parameters.AddWithValue("$picture", (object?)user.Picture ?? DBNull.Value);
            command.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToString("O"));
            await command.ExecuteNonQueryAsync(cancellationToken);
        }

        public async Task<StoredProgress?> GetProgressAsync(string userId, CancellationToken cancellationToken = default)
        {
            await using var connection = Open();
            await using var command = connection.CreateCommand();
            command.CommandText = "SELECT data, updated_at FROM progress WHERE user_id = $id;";
            command.Parameters.AddWithValue("$id", userId);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            if (!await reader.ReadAsync(cancellationToken)) return null;
            return new StoredProgress(reader.GetString(0), DateTimeOffset.Parse(reader.GetString(1), CultureInfo.InvariantCulture));
        }

        public async Task<DateTimeOffset> SaveProgressAsync(string userId, string data, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            await using var connection = Open();
            await using var command = connection.CreateCommand();
            command.CommandText = """
                INSERT INTO progress (user_id, data, updated_at) VALUES ($id, $data, $now)
                ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at;
                """;
            command.Parameters.AddWithValue("$id", userId);
            command.Parameters.AddWithValue("$data", data);
            command.Parameters.AddWithValue("$now", now.ToString("O"));
            await command.ExecuteNonQueryAsync(cancellationToken);
            return now;
        }
    }
}
