using System.Net;
using System.Threading.RateLimiting;
using Fliq.Server;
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
builder.Services.AddSingleton<SpaRoutes>();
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

// HSTS na rok (domyślnie 30 dni): przeglądarka nie spróbuje już łączyć się z fliq.fun przez http
builder.Services.AddHsts(options => options.MaxAge = TimeSpan.FromDays(365));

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

// Jeden adres strony dla wyszukiwarek: www.fliq.fun i zapasowe domeny (np. subdomena Mikrusa) przekierowują na
// Seo:CanonicalHost. Bez localhost i adresów IP (sprawdzanie po wdrożeniu) i bez /api (logowanie, zapis postępu).
var canonicalHost = app.Configuration["Seo:CanonicalHost"];
if (!string.IsNullOrWhiteSpace(canonicalHost))
{
    app.Use(async (context, next) =>
    {
        var request = context.Request;
        var host = request.Host.Host;
        var redirect = (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method))
            && !request.Path.StartsWithSegments("/api")
            && !string.Equals(host, canonicalHost, StringComparison.OrdinalIgnoreCase)
            && !string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase)
            && !IPAddress.TryParse(host, out _);
        if (redirect)
        {
            context.Response.Redirect($"https://{canonicalHost}{request.PathBase}{request.Path}{request.QueryString}", permanent: true);
            return;
        }
        await next();
    });
}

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
        // llms.txt i sitemap.xml mają polskie znaki — bez charset część programów czyta je w innym kodowaniu
        if (response.ContentType is "text/plain" or "text/xml")
            response.ContentType += "; charset=utf-8";
        return Task.CompletedTask;
    });
    await next();
});

// Jeden adres na stronę (wyszukiwarki liczyłyby inaczej duplikaty): bez końcowego „/” i bez „/index.html” — 301,
// a pusta powłoka aplikacji /app.html nie jest stroną (404)
app.Use(async (context, next) =>
{
    var path = context.Request.Path.Value ?? "";
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        await next();
        return;
    }
    if (path.Equals("/app.html", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }
    var target = path.EndsWith("/index.html", StringComparison.OrdinalIgnoreCase) ? path[..^"index.html".Length] : path;
    if (target.Length > 1 && target.EndsWith('/')) target = target.TrimEnd('/');
    if (target.Length == 0) target = "/";
    if (target != path)
    {
        // PathString koduje polskie znaki (/po-angielsku/pok%C3%B3j) — nagłówek Location ich wprost nie przyjmie
        context.Response.Redirect($"{context.Request.PathBase}{new PathString(target)}{context.Request.QueryString}", permanent: true);
        return;
    }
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

// Nieznany adres API to 404, a nie strona aplikacji. Reszta to trasy Reacta:
// - strony w indeksie mają gotowy HTML z treścią (build/seoFiles.ts we fliq.client): talie/jedzenie/index.html,
// - pozostałe dostają pustą powłokę aplikacji (app.html; starsze wydania — index.html) z nagłówkiem noindex:
//   to ćwiczenia, konto i słowa spoza indeksu — wyszukiwarka wie to bez uruchamiania JavaScriptu,
// - adres, którego aplikacja nie zna, tę samą powłokę z kodem 404 (SpaRoutes), żeby wyszukiwarki nie brały go za stronę,
// - stary adres słowa z numerem i polskie słowo bez polskich znaków — przekierowanie 301 na właściwy adres.
app.MapFallback("/api/{**rest}", () => Results.NotFound());
app.MapFallback(async (HttpContext context, IWebHostEnvironment environment, SpaRoutes routes) =>
{
    var route = routes.Match(context.Request.Path);
    if (route.RedirectTo is not null)
    {
        context.Response.Redirect($"{context.Request.PathBase}{new PathString(route.RedirectTo)}{context.Request.QueryString}", permanent: true);
        return;
    }
    var files = environment.WebRootFileProvider;
    var known = route.Known;
    var relative = (context.Request.Path.Value ?? "").Trim('/');
    var page = known ? files.GetFileInfo(relative.Length == 0 ? "index.html" : $"{relative}/index.html") : null;
    if (page is not { Exists: true })
    {
        context.Response.Headers["X-Robots-Tag"] = "noindex";
        page = files.GetFileInfo("app.html");
        if (!page.Exists) page = files.GetFileInfo("index.html");
    }
    if (!page.Exists)
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }
    context.Response.StatusCode = known ? StatusCodes.Status200OK : StatusCodes.Status404NotFound;
    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(page);
});

app.Run();
