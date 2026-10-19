using System.Security.Cryptography;
using System.Text.Json.Serialization;
using Fliq.Server.Auth;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Fliq.Server.Controllers
{
    /// <summary>
    /// Logowanie przez Google bez bazy danych. Serwer trzyma tylko refresh token — zaszyfrowany w ciasteczku HttpOnly,
    /// niedostępnym dla JavaScriptu — i na jego podstawie wydaje przeglądarce krótkie tokeny dostępu.
    /// Przeglądarka sama zapisuje nimi postęp na Dysku Google użytkownika, więc nie trzeba co godzinę logować się ponownie.
    /// </summary>
    [ApiController]
    [Route("api/auth")]
    public sealed class AuthController(
        IOptions<GoogleAuthOptions> options,
        IHttpClientFactory httpClientFactory,
        IDataProtectionProvider dataProtection,
        ILogger<AuthController> logger) : ControllerBase
    {
        private const string SessionCookie = "fliq_session";
        private const string StateCookie = "fliq_oauth_state";
        private const string CookiePath = "/api/auth";
        private const string DriveScope = "https://www.googleapis.com/auth/drive.appdata";
        private static readonly string Scopes = $"openid email profile {DriveScope}";
        private static readonly TimeSpan SessionLifetime = TimeSpan.FromDays(180);

        private GoogleAuthOptions Google => options.Value;

        private IDataProtector Protector(string purpose) => dataProtection.CreateProtector($"Fliq.Auth.{purpose}");

        /// <summary>Czy logowanie jest skonfigurowane — bez ClientId/ClientSecret aplikacja ukrywa przycisk.</summary>
        [HttpGet("config")]
        public IActionResult Config() => Ok(new { enabled = Google.IsConfigured });

        /// <summary>Przekierowanie do Google. `state` w ciasteczku chroni powrót przed podrobionym żądaniem (CSRF).</summary>
        [HttpGet("google/start")]
        public IActionResult Start([FromQuery] string? returnTo)
        {
            if (!Google.IsConfigured) return NotFound();

            var state = Base64Url(RandomNumberGenerator.GetBytes(32));
            var cookie = Protector("State").Protect($"{state}|{SafeReturnTo(returnTo)}");
            // Lax, bo przeglądarka musi je wysłać przy powrocie z accounts.google.com
            Response.Cookies.Append(StateCookie, cookie, CookieOptions(SameSiteMode.Lax, TimeSpan.FromMinutes(10)));

            var query = QueryString.Create(new Dictionary<string, string?>
            {
                ["client_id"] = Google.ClientId,
                ["redirect_uri"] = RedirectUri(),
                ["response_type"] = "code",
                ["scope"] = Scopes,
                // offline + consent: Google zawsze zwraca refresh token, także na kolejnym urządzeniu
                ["access_type"] = "offline",
                ["prompt"] = "consent",
                ["include_granted_scopes"] = "true",
                ["state"] = state,
            });
            return Redirect(Google.AuthorizationEndpoint + query);
        }

        /// <summary>Powrót z Google: wymiana kodu na tokeny i zapis refresh tokenu w ciasteczku sesji.</summary>
        [HttpGet("google/callback")]
        public async Task<IActionResult> Callback(string? code, string? state, string? error, CancellationToken cancellationToken)
        {
            var (expectedState, returnTo) = ReadStateCookie();
            Response.Cookies.Delete(StateCookie, CookieOptions(SameSiteMode.Lax));

            if (expectedState is null || state is null || !CryptographicOperations.FixedTimeEquals(
                    System.Text.Encoding.UTF8.GetBytes(expectedState), System.Text.Encoding.UTF8.GetBytes(state)))
            {
                return Redirect(Back(returnTo, "blad"));
            }
            if (error is not null || code is null)
            {
                return Redirect(Back(returnTo, error == "access_denied" ? "anulowano" : "blad"));
            }

            var tokens = await RequestTokens(new Dictionary<string, string>
            {
                ["grant_type"] = "authorization_code",
                ["code"] = code,
                ["redirect_uri"] = RedirectUri(),
            }, cancellationToken);
            if (tokens?.RefreshToken is null)
            {
                return Redirect(Back(returnTo, "blad"));
            }
            if (tokens.Scope is null || !tokens.Scope.Split(' ').Contains(DriveScope))
            {
                // Bez zgody na Dysk nie ma gdzie zapisać postępu — nie zostawiamy też niepotrzebnego dostępu
                await Revoke(tokens.RefreshToken, cancellationToken);
                return Redirect(Back(returnTo, "brak-dysku"));
            }

            Response.Cookies.Append(SessionCookie, Protector("Session").Protect(tokens.RefreshToken), CookieOptions(SameSiteMode.Strict, SessionLifetime));
            return Redirect(Back(returnTo, "ok"));
        }

        /// <summary>Świeży token dostępu (ok. 1 h) z refresh tokenu w ciasteczku. 401 = trzeba zalogować się ponownie.</summary>
        [HttpPost("token")]
        public async Task<IActionResult> Token(CancellationToken cancellationToken)
        {
            var refreshToken = ReadSessionCookie();
            if (refreshToken is null) return Unauthorized();

            var tokens = await RequestTokens(new Dictionary<string, string>
            {
                ["grant_type"] = "refresh_token",
                ["refresh_token"] = refreshToken,
            }, cancellationToken);
            if (tokens?.AccessToken is null)
            {
                // Dostęp cofnięty w ustawieniach konta Google albo sesja wygasła
                Response.Cookies.Delete(SessionCookie, CookieOptions(SameSiteMode.Strict));
                return Unauthorized();
            }
            return Ok(new { accessToken = tokens.AccessToken, expiresIn = tokens.ExpiresIn });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout(CancellationToken cancellationToken)
        {
            var refreshToken = ReadSessionCookie();
            if (refreshToken is not null) await Revoke(refreshToken, cancellationToken);
            Response.Cookies.Delete(SessionCookie, CookieOptions(SameSiteMode.Strict));
            return NoContent();
        }

        private string RedirectUri() =>
            Google.RedirectUri ?? $"{Request.Scheme}://{Request.Host}/api/auth/google/callback";

        private static CookieOptions CookieOptions(SameSiteMode sameSite, TimeSpan? maxAge = null) => new()
        {
            HttpOnly = true,
            Secure = true,
            SameSite = sameSite,
            Path = CookiePath,
            MaxAge = maxAge,
        };

        /// <summary>Tylko ścieżki w obrębie aplikacji — inaczej po logowaniu dałoby się przekierować na obcą stronę.</summary>
        private static string SafeReturnTo(string? returnTo) =>
            returnTo is { Length: > 0 } && returnTo[0] == '/' && !returnTo.StartsWith("//") && !returnTo.StartsWith("/\\") ? returnTo : "/";

        private static string Back(string returnTo, string result) =>
            $"{returnTo}{(returnTo.Contains('?') ? '&' : '?')}logowanie={result}";

        private (string? State, string ReturnTo) ReadStateCookie()
        {
            if (!Request.Cookies.TryGetValue(StateCookie, out var cookie)) return (null, "/");
            try
            {
                var parts = Protector("State").Unprotect(cookie).Split('|', 2);
                return (parts[0], SafeReturnTo(parts.ElementAtOrDefault(1)));
            }
            catch (CryptographicException)
            {
                return (null, "/");
            }
        }

        private string? ReadSessionCookie()
        {
            if (!Request.Cookies.TryGetValue(SessionCookie, out var cookie)) return null;
            try
            {
                return Protector("Session").Unprotect(cookie);
            }
            catch (CryptographicException)
            {
                // Ciasteczko z innego klucza (np. po zmianie maszyny) albo podrobione
                Response.Cookies.Delete(SessionCookie, CookieOptions(SameSiteMode.Strict));
                return null;
            }
        }

        private async Task<GoogleTokenResponse?> RequestTokens(Dictionary<string, string> form, CancellationToken cancellationToken)
        {
            form["client_id"] = Google.ClientId!;
            form["client_secret"] = Google.ClientSecret!;
            try
            {
                using var response = await httpClientFactory.CreateClient().PostAsync(Google.TokenEndpoint, new FormUrlEncodedContent(form), cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    logger.LogWarning("Google odrzucił żądanie tokenu ({Grant}): {Status}", form["grant_type"], (int)response.StatusCode);
                    return null;
                }
                return await response.Content.ReadFromJsonAsync<GoogleTokenResponse>(cancellationToken);
            }
            catch (HttpRequestException exception)
            {
                logger.LogWarning(exception, "Brak połączenia z Google przy żądaniu tokenu");
                return null;
            }
        }

        private async Task Revoke(string token, CancellationToken cancellationToken)
        {
            try
            {
                using var response = await httpClientFactory.CreateClient().PostAsync(
                    Google.RevokeEndpoint, new FormUrlEncodedContent(new Dictionary<string, string> { ["token"] = token }), cancellationToken);
            }
            catch (HttpRequestException exception)
            {
                // Wylogowanie i tak usuwa ciasteczko; cofnięcie dostępu po stronie Google to dodatkowe sprzątanie
                logger.LogInformation(exception, "Nie udało się cofnąć tokenu Google");
            }
        }

        private static string Base64Url(byte[] bytes) =>
            Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

        private sealed record GoogleTokenResponse(
            [property: JsonPropertyName("access_token")] string? AccessToken,
            [property: JsonPropertyName("expires_in")] int ExpiresIn,
            [property: JsonPropertyName("refresh_token")] string? RefreshToken,
            [property: JsonPropertyName("scope")] string? Scope);
    }
}
