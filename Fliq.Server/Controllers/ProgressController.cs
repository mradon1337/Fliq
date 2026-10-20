using System.Text.Json;
using Fliq.Server.Auth;
using Fliq.Server.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fliq.Server.Controllers
{
    /// <summary>
    /// Postęp nauki zalogowanego użytkownika. Scalanie z postępem z przeglądarki robi frontend (mergeProgress),
    /// a serwer przechowuje wynik — dzięki temu ten sam postęp jest na każdym urządzeniu.
    /// </summary>
    [ApiController]
    [Authorize]
    [Route("api/progress")]
    public sealed class ProgressController(ProgressStore store, LeagueStore league, TimeProvider time) : ControllerBase
    {
        /// <summary>Postęp po roku codziennej nauki to ok. 200 KB — limit z zapasem chroni bazę przed śmieciami.</summary>
        private const int MaxProgressBytes = 2_000_000;

        [HttpGet]
        public async Task<IActionResult> Get(CancellationToken cancellationToken)
        {
            var stored = await store.GetProgressAsync(GoogleLogin.UserId(User), cancellationToken);
            if (stored is null) return Ok(new { data = (JsonElement?)null, updatedAt = (DateTimeOffset?)null });
            using var document = JsonDocument.Parse(stored.Data);
            return Ok(new { data = document.RootElement.Clone(), updatedAt = stored.UpdatedAt });
        }

        [HttpPut]
        [RequestSizeLimit(MaxProgressBytes)]
        public async Task<IActionResult> Put([FromBody] JsonElement progress, CancellationToken cancellationToken)
        {
            if (progress.ValueKind != JsonValueKind.Object) return BadRequest();
            var userId = GoogleLogin.UserId(User);
            var updatedAt = await store.SaveProgressAsync(userId, progress.GetRawText(), cancellationToken);
            // XP z tego tygodnia liczy się z zapisanego postępu — ranking jest zawsze zgodny z tym, co jest na koncie
            await league.RecordProgressAsync(userId, progress, time.GetUtcNow(), cancellationToken);
            return Ok(new { updatedAt });
        }
    }
}
