using System.Security.Claims;
using Fliq.Server.Auth;
using Fliq.Server.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fliq.Server.Controllers
{
    /// <summary>Logowanie przez Google i sesja (ciasteczko fliq_auth). Konfiguracja: Auth/GoogleLogin.cs.</summary>
    [ApiController]
    [Route("api/auth")]
    public sealed class AccountController(
        IAuthenticationSchemeProvider schemes,
        IConfiguration configuration,
        IHostEnvironment environment,
        ProgressStore store) : ControllerBase
    {
        /// <summary>Konto testowe — to samo przy każdym logowaniu, więc postęp na nim zostaje między sesjami.</summary>
        private static readonly UserAccount TestUser = new("tester", "Tester Fliq", "tester@fliq.local", null);

        /// <summary>
        /// Czy logowanie działa: Google (gdy są klucze) albo konto testowe w trybie deweloperskim.
        /// Bez żadnego z nich przycisk na stronie logowania jest nieaktywny.
        /// </summary>
        [HttpGet("config")]
        public async Task<IActionResult> Config()
        {
            var google = await GoogleLogin.IsEnabledAsync(schemes);
            var test = !google && GoogleLogin.IsTestLoginEnabled(configuration, environment);
            return Ok(new { enabled = google || test, test });
        }

        /// <summary>Przejście do Google; po zalogowaniu powrót na `returnTo` z ?logowanie=ok|anulowano|blad.</summary>
        [HttpGet("login")]
        public async Task<IActionResult> Login([FromQuery] string? returnTo, CancellationToken cancellationToken)
        {
            if (await GoogleLogin.IsEnabledAsync(schemes))
            {
                return Challenge(new AuthenticationProperties { RedirectUri = GoogleLogin.SafeReturnTo(returnTo) }, GoogleDefaults.AuthenticationScheme);
            }
            if (!GoogleLogin.IsTestLoginEnabled(configuration, environment)) return NotFound();

            // Konto testowe: od razu sesja, bez przechodzenia przez Google
            var identity = new ClaimsIdentity(
                [
                    new Claim(ClaimTypes.NameIdentifier, TestUser.Id),
                    new Claim(GoogleLogin.ProviderClaim, "test"),
                    new Claim(ClaimTypes.Name, TestUser.Name),
                    new Claim(ClaimTypes.Email, TestUser.Email),
                ],
                CookieAuthenticationDefaults.AuthenticationScheme);
            var principal = new ClaimsPrincipal(identity);
            await store.UpsertUserAsync(TestUser with { Id = GoogleLogin.UserId(principal) }, cancellationToken);
            await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal);
            return Redirect(GoogleLogin.WithResult(returnTo, "ok"));
        }

        /// <summary>Zalogowany użytkownik albo 401.</summary>
        [Authorize]
        [HttpGet("me")]
        public IActionResult Me() => Ok(new
        {
            id = GoogleLogin.UserId(User),
            name = User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue(ClaimTypes.Email) ?? "Konto Google",
            email = User.FindFirstValue(ClaimTypes.Email) ?? "",
            picture = User.FindFirstValue("picture"),
        });

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return NoContent();
        }
    }
}
