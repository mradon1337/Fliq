using System.Security.Claims;
using Fliq.Server.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;

namespace Fliq.Server.Auth
{
    /// <summary>
    /// Logowanie przez Google: standardowy handler ASP.NET Core + ciasteczko sesji. Google podaje tylko imię, e-mail
    /// i zdjęcie; postęp trzymamy u siebie (Data/ProgressStore.cs). Bez kluczy w konfiguracji logowanie jest wyłączone.
    /// </summary>
    public static class GoogleLogin
    {
        /// <summary>Adres powrotu z Google — pod /api, żeby w trybie deweloperskim przechodził przez proxy Vite.</summary>
        public const string CallbackPath = "/api/auth/google/callback";

        /// <summary>Wynik logowania dopisywany do adresu powrotu; frontend pokazuje na jego podstawie komunikat.</summary>
        public const string ResultParameter = "logowanie";

        /// <summary>Dostawca konta w id użytkownika; konta Google go nie mają (domyślnie „google”), testowe — „test”.</summary>
        public const string ProviderClaim = "fliq:provider";

        public static void AddFliqAuthentication(this IServiceCollection services, IConfiguration configuration)
        {
            var authentication = services
                .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
                .AddCookie(options =>
                {
                    options.Cookie.Name = "fliq_auth";
                    options.Cookie.HttpOnly = true;
                    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
                    // Lax: ciasteczko musi przyjść przy powrocie z Google; obce strony i tak nie wyślą go w żądaniu POST
                    options.Cookie.SameSite = SameSiteMode.Lax;
                    options.ExpireTimeSpan = TimeSpan.FromDays(180);
                    options.SlidingExpiration = true;
                    // API zamiast przekierowań do strony logowania: frontend sam decyduje, co pokazać
                    options.Events.OnRedirectToLogin = context =>
                    {
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        return Task.CompletedTask;
                    };
                    options.Events.OnRedirectToAccessDenied = context =>
                    {
                        context.Response.StatusCode = StatusCodes.Status403Forbidden;
                        return Task.CompletedTask;
                    };
                });

            var clientId = configuration["Google:ClientId"];
            var clientSecret = configuration["Google:ClientSecret"];
            if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret)) return;

            authentication.AddGoogle(options =>
            {
                options.ClientId = clientId;
                options.ClientSecret = clientSecret;
                options.CallbackPath = CallbackPath;
                options.ClaimActions.MapJsonKey("picture", "picture");
                options.Events.OnTicketReceived = async context =>
                {
                    var principal = context.Principal!;
                    var user = new UserAccount(
                        UserId(principal),
                        principal.FindFirstValue(ClaimTypes.Name) ?? principal.FindFirstValue(ClaimTypes.Email) ?? "Konto Google",
                        principal.FindFirstValue(ClaimTypes.Email) ?? "",
                        principal.FindFirstValue("picture"));
                    await context.HttpContext.RequestServices.GetRequiredService<ProgressStore>().UpsertUserAsync(user, context.HttpContext.RequestAborted);
                    context.ReturnUri = WithResult(context.ReturnUri, "ok");
                };
                options.Events.OnAccessDenied = context =>
                {
                    context.Response.Redirect(WithResult(context.ReturnUrl, "anulowano"));
                    context.HandleResponse();
                    return Task.CompletedTask;
                };
                options.Events.OnRemoteFailure = context =>
                {
                    context.Response.Redirect(WithResult(context.Properties?.RedirectUri, "blad"));
                    context.HandleResponse();
                    return Task.CompletedTask;
                };
            });
        }

        /// <summary>Id konta w bazie: dostawca + identyfikator od Google (stały, w przeciwieństwie do e-maila).</summary>
        public static string UserId(ClaimsPrincipal principal) =>
            $"{principal.FindFirstValue(ProviderClaim) ?? "google"}:{principal.FindFirstValue(ClaimTypes.NameIdentifier)}";

        /// <summary>
        /// Konto testowe zamiast Google — tylko w trybie deweloperskim i tylko gdy Google nie jest skonfigurowany
        /// (appsettings.Development.json: Auth:TestLogin). Pozwala sprawdzić profil i zapis postępu bez kluczy Google.
        /// </summary>
        public static bool IsTestLoginEnabled(IConfiguration configuration, IHostEnvironment environment) =>
            environment.IsDevelopment() && configuration.GetValue<bool>("Auth:TestLogin");

        /// <summary>Tylko ścieżki w obrębie aplikacji — inaczej po logowaniu dałoby się przekierować na obcą stronę.</summary>
        public static string SafeReturnTo(string? returnTo) =>
            returnTo is { Length: > 0 } && returnTo[0] == '/' && !returnTo.StartsWith("//") && !returnTo.StartsWith("/\\") ? returnTo : "/";

        public static string WithResult(string? returnTo, string result)
        {
            var path = SafeReturnTo(returnTo);
            return $"{path}{(path.Contains('?') ? '&' : '?')}{ResultParameter}={result}";
        }

        public static async Task<bool> IsEnabledAsync(IAuthenticationSchemeProvider schemes) =>
            await schemes.GetSchemeAsync(GoogleDefaults.AuthenticationScheme) is not null;
    }
}
