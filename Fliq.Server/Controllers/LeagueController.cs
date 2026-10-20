using Fliq.Server.Auth;
using Fliq.Server.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fliq.Server.Controllers
{
    /// <summary>Liga tygodniowa dla zalogowanych (Data/LeagueStore.cs). XP dopisuje zapis postępu (ProgressController).</summary>
    [ApiController]
    [Authorize]
    [Route("api/league")]
    public sealed class LeagueController(LeagueStore league, TimeProvider time) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> Get(CancellationToken cancellationToken)
        {
            var standing = await league.GetStandingAsync(GoogleLogin.UserId(User), time.GetUtcNow(), cancellationToken);
            return Ok(new
            {
                tier = standing.Tier,
                endsAt = standing.EndsAt,
                promote = standing.PromotionSpots,
                demote = standing.DemotionSpots,
                members = standing.Members.Select(m => new { name = m.Name, xp = m.Xp, me = m.IsMe }),
                lastWeek = standing.LastWeek is { } last ? new { tier = last.Tier, position = last.Position, outcome = last.Outcome } : null,
            });
        }
    }
}
