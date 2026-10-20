using Microsoft.Data.Sqlite;

namespace Fliq.Server.Data
{
    /// <summary>
    /// Baza SQLite — jeden plik (domyślnie fliq.db obok aplikacji, na serwerze /var/lib/fliq/fliq.db), bez osobnego serwera bazy.
    /// Tabele zakładają magazyny (ProgressStore, LeagueStore) przy starcie, każdy swoje.
    /// </summary>
    public sealed class FliqDatabase
    {
        private readonly string connectionString;

        public FliqDatabase(IConfiguration configuration, IHostEnvironment environment)
        {
            connectionString = configuration.GetConnectionString("Fliq")
                ?? $"Data Source={Path.Combine(environment.ContentRootPath, "fliq.db")}";
            // Folder bazy (np. /var/lib/fliq) może jeszcze nie istnieć przy pierwszym starcie
            var directory = Path.GetDirectoryName(new SqliteConnectionStringBuilder(connectionString).DataSource);
            if (!string.IsNullOrEmpty(directory)) Directory.CreateDirectory(directory);
        }

        public SqliteConnection Open()
        {
            var connection = new SqliteConnection(connectionString);
            connection.Open();
            return connection;
        }

        public void Execute(string sql)
        {
            using var connection = Open();
            using var command = connection.CreateCommand();
            command.CommandText = sql;
            command.ExecuteNonQuery();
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
    }
}
