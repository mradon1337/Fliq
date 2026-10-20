using System.Threading.RateLimiting;
using Fliq.Server.Auth;
using Fliq.Server.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Konta, postęp i liga w SQLite (Data/), logowanie przez Google z ciasteczkiem sesji (Auth/GoogleLogin.cs)
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<FliqDatabase>();
builder.Services.AddSingleton<ProgressStore>();
builder.Services.AddSingleton<LeagueStore>();
builder.Services.AddFliqAuthentication(builder.Configuration);

// Klucze szyfrujące ciasteczka sesji na trwałym dysku — bez tego restart serwera wylogowałby wszystkich
var keysPath = builder.Configuration["DataProtection:KeysPath"];
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("Fliq");
if (!string.IsNullOrWhiteSpace(keysPath)) dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keysPath));

// Za reverse proxy (Caddy/nginx na tym samym serwerze): prawdziwy adres i https z nagłówków X-Forwarded-*,
// inaczej Google dostałby adres powrotu http://… i odrzucił logowanie
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Domyślnie ufamy tylko proxy z localhost (Caddy przekazuje nagłówek Host bez zmian). Gdy HTTPS robi proxy
    // dostawcy na innym serwerze (np. Mikrus, polecenie `domena`), jego adresów nie znamy — wtedy ForwardedHeaders:TrustAll
    if (builder.Configuration.GetValue<bool>("ForwardedHeaders:TrustAll"))
    {
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    }
});

// Ochrona API przed zalewem żądań: 120 na minutę z jednego adresu (aplikacja w normalnym użyciu robi kilka)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("api", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

app.UseForwardedHeaders();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

// Podstawowe nagłówki bezpieczeństwa dla wszystkich odpowiedzi
app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers.XContentTypeOptions = "nosniff";
    headers.XFrameOptions = "DENY";
    headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    // Pliki z /assets mają w nazwie skrót treści (Vite), więc mogą leżeć w cache przeglądarki „na zawsze”,
    // a index.html zawsze sprawdzamy u serwera — po wdrożeniu nowej wersji przeglądarka od razu ją dostanie.
    // MapStaticAssets ustawia własne nagłówki, dlatego nadpisujemy je tuż przed wysłaniem odpowiedzi.
    context.Response.OnStarting(() =>
    {
        var response = context.Response;
        if (context.Request.Path.StartsWithSegments("/assets") && response.StatusCode == StatusCodes.Status200OK)
            response.Headers.CacheControl = "public, max-age=31536000, immutable";
        else if (response.ContentType?.StartsWith("text/html", StringComparison.Ordinal) == true)
            response.Headers.CacheControl = "no-cache";
        return Task.CompletedTask;
    });
    await next();
});

app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Na produkcji HTTPS i przekierowanie z http robi reverse proxy (Caddy), tu tylko w trybie deweloperskim
if (app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers().RequireRateLimiting("api");

// Do sprawdzania po wdrożeniu i do monitoringu: serwer działa i baza odpowiada
app.MapGet("/api/health", (FliqDatabase db) => db.IsHealthy() ? Results.Ok(new { status = "ok" }) : Results.StatusCode(503));

// Nieznany adres API to 404, a nie strona aplikacji; reszta adresów to trasy Reacta (index.html)
app.MapFallback("/api/{**rest}", () => Results.NotFound());
app.MapFallbackToFile("/index.html");

app.Run();
