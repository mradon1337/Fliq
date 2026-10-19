using System.Security.Claims;
using Fliq.Server.Auth;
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
    public sealed class AccountController(IAuthenticationSchemeProvider schemes) : ControllerBase
    {
        /// <summary>Czy logowanie jest skonfigurowane — bez kluczy Google przycisk na stronie logowania jest nieaktywny.</summary>
        [HttpGet("config")]
        public async Task<IActionResult> Config() => Ok(new { enabled = await GoogleLogin.IsEnabledAsync(schemes) });

        /// <summary>Przejście do Google; po zalogowaniu powrót na `returnTo` z ?logowanie=ok|anulowano|blad.</summary>
        [HttpGet("login")]
        public async Task<IActionResult> Login([FromQuery] string? returnTo)
        {
            if (!await GoogleLogin.IsEnabledAsync(schemes)) return NotFound();
            return Challenge(new AuthenticationProperties { RedirectUri = GoogleLogin.SafeReturnTo(returnTo) }, GoogleDefaults.AuthenticationScheme);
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
