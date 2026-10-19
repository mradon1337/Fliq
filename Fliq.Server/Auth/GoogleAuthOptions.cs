namespace Fliq.Server.Auth
{
    /// <summary>
    /// Konfiguracja logowania przez Google (sekcja „Google”). ClientId i ClientSecret trzymamy poza repozytorium:
    /// lokalnie w user-secrets, na serwerze w zmiennych środowiskowych (Google__ClientId, Google__ClientSecret).
    /// </summary>
    public sealed class GoogleAuthOptions
    {
        public const string Section = "Google";

        public string? ClientId { get; set; }

        public string? ClientSecret { get; set; }

        /// <summary>Adres powrotu z Google; domyślnie liczony z adresu żądania. Przydaje się za reverse proxy.</summary>
        public string? RedirectUri { get; set; }

        public string AuthorizationEndpoint { get; set; } = "https://accounts.google.com/o/oauth2/v2/auth";

        public string TokenEndpoint { get; set; } = "https://oauth2.googleapis.com/token";

        public string RevokeEndpoint { get; set; } = "https://oauth2.googleapis.com/revoke";

        public bool IsConfigured => !string.IsNullOrWhiteSpace(ClientId) && !string.IsNullOrWhiteSpace(ClientSecret);
    }
}
