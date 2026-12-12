using System.Net;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SurveyApp.Api.Filters;
using SurveyApp.Api.Health;
using SurveyApp.Application.Interfaces;
using SurveyApp.Application.Services;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;
using SurveyApp.Infrastructure.Repositories;
using SurveyApp.Infrastructure.Services;
using IPNetwork = System.Net.IPNetwork;
using AspNetIPNetwork = Microsoft.AspNetCore.HttpOverrides.IPNetwork;

var builder = WebApplication.CreateBuilder(args);

// Validate JWT configuration at startup (fail-fast)
var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("Jwt:Key konfigürasyonu eksik veya 32 bayttan kısa.");
}
if (string.IsNullOrWhiteSpace(jwtIssuer) || string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException("Jwt:Issuer ve Jwt:Audience konfigürasyonu eksik.");
}
if (!int.TryParse(builder.Configuration["Jwt:ExpiryMinutes"], out var jwtExpiryMinutes) || jwtExpiryMinutes <= 0)
{
    throw new InvalidOperationException("Jwt:ExpiryMinutes geçerli bir pozitif tam sayı olmalıdır.");
}
if (!int.TryParse(builder.Configuration["Jwt:RefreshTokenExpiryDays"], out var refreshTokenExpiryDays) || refreshTokenExpiryDays <= 0)
{
    throw new InvalidOperationException("Jwt:RefreshTokenExpiryDays geçerli bir pozitif tam sayı olmalıdır.");
}

// https://www.cloudflare.com/ips/ - only these ranges are trusted to set CF-Connecting-IP
var cloudflareRanges = new[]
{
    "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22",
    "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
    "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
    "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
    "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32",
    "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32",
}.Select(IPNetwork.Parse).ToArray();

string GetClientIp(HttpContext context)
{
    var remoteIp = context.Connection.RemoteIpAddress;
    if (remoteIp is not null && remoteIp.IsIPv4MappedToIPv6)
        remoteIp = remoteIp.MapToIPv4();

    var requestFromCloudflare = remoteIp is not null && cloudflareRanges.Any(range => range.Contains(remoteIp));

    if (requestFromCloudflare)
    {
        var headerIp = context.Request.Headers["CF-Connecting-IP"].FirstOrDefault()?.Trim();
        if (!string.IsNullOrEmpty(headerIp) && IPAddress.TryParse(headerIp, out var parsedIp))
            return parsedIp.ToString();
    }

    return remoteIp?.ToString() ?? "unknown";
}

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();

    // Trust local host reverse proxy (Caddy) and Docker bridge subnets
    options.KnownNetworks.Add(new AspNetIPNetwork(IPAddress.Parse("127.0.0.0"), 8));
    options.KnownNetworks.Add(new AspNetIPNetwork(IPAddress.IPv6Loopback, 128));
    options.KnownNetworks.Add(new AspNetIPNetwork(IPAddress.Parse("10.0.0.0"), 8));
    options.KnownNetworks.Add(new AspNetIPNetwork(IPAddress.Parse("172.16.0.0"), 12));
    options.KnownNetworks.Add(new AspNetIPNetwork(IPAddress.Parse("192.168.0.0"), 16));
});

var dpKeyPath = builder.Configuration["DataProtection:KeyPath"];
if (!string.IsNullOrWhiteSpace(dpKeyPath))
{
    builder.Services.AddDataProtection()
        .PersistKeysToFileSystem(new DirectoryInfo(dpKeyPath))
        .SetApplicationName("SurveyApp");
}

// Add services to the container.
builder.Services.AddControllers(options =>
    {
        options.Filters.Add<ValidationActionFilter>();
    })
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddValidatorsFromAssemblyContaining<SurveyApp.Application.Validators.CreateAnswerTemplateRequestValidator>();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (allowedOrigins is null || allowedOrigins.Length == 0)
{
    throw new InvalidOperationException("Cors:AllowedOrigins konfigürasyonu eksik veya boş.");
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .WithMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
              .WithHeaders("Authorization", "Content-Type")
              .AllowCredentials();
    });
});

builder.Services.AddDbContext<SurveyDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("postgresql");

// Custom services
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
var registrationEnabled = builder.Configuration.GetValue<bool>("Registration:Enabled", true);
builder.Services.AddScoped<AuthService>(sp => new AuthService(
    sp.GetRequiredService<IUserRepository>(),
    sp.GetRequiredService<IRefreshTokenRepository>(),
    sp.GetRequiredService<IPasswordHasher>(),
    sp.GetRequiredService<IJwtTokenGenerator>(),
    sp.GetRequiredService<IUnitOfWork>(),
    refreshTokenExpiryDays,
    registrationEnabled));
builder.Services.AddScoped<IAnswerTemplateRepository, AnswerTemplateRepository>();
builder.Services.AddScoped<AnswerTemplateService>();
builder.Services.AddScoped<IQuestionRepository, QuestionRepository>();
builder.Services.AddScoped<QuestionService>();
builder.Services.AddScoped<ISurveyRepository, SurveyRepository>();
builder.Services.AddScoped<SurveyService>();
builder.Services.AddScoped<ISurveyAssignmentRepository, SurveyAssignmentRepository>();
builder.Services.AddScoped<ISurveyResponseRepository, SurveyResponseRepository>();
builder.Services.AddScoped<SurveyFillingService>();
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<UserService>();

// JWT Authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy =>
        policy.RequireAssertion(ctx => ctx.User.FindFirst("IsAdmin")?.Value == "true"));
});
builder.Services.AddSingleton<Microsoft.AspNetCore.Authorization.IAuthorizationMiddlewareResultHandler,
    SurveyApp.Api.Middleware.CustomAuthorizationMiddlewareResultHandler>();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(GetClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 100,
            Window = TimeSpan.FromMinutes(1),
        }));

    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(GetClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(1),
        }));

    options.AddPolicy("auth-token", context =>
        RateLimitPartition.GetFixedWindowLimiter(GetClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 20,
            Window = TimeSpan.FromMinutes(1),
        }));

    options.AddPolicy("public-submit", context =>
        RateLimitPartition.GetFixedWindowLimiter(GetClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
        }));

    options.AddPolicy("search", context =>
        RateLimitPartition.GetFixedWindowLimiter(GetClientIp(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 30,
            Window = TimeSpan.FromMinutes(1),
        }));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Description = "JWT token'ı girin"
    });

    options.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

app.UseForwardedHeaders();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<SurveyApp.Api.Middleware.ExceptionHandlingMiddleware>();
app.UseMiddleware<SurveyApp.Api.Middleware.SecurityHeadersMiddleware>();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health").AllowAnonymous().DisableRateLimiting();
app.MapControllers();

// Seed admin user
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<SurveyDbContext>();
    var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

    context.Database.Migrate();

    void SeedAdmin(string configSection, bool required)
    {
        var rawEmail = builder.Configuration[$"{configSection}:Email"];
        var password = builder.Configuration[$"{configSection}:Password"];

        if (string.IsNullOrWhiteSpace(rawEmail) || string.IsNullOrWhiteSpace(password))
        {
            if (required)
            {
                throw new InvalidOperationException(
                    $"{configSection}:Email ve {configSection}:Password konfigürasyonu eksik. " +
                    $"Geliştirme ortamında 'dotnet user-secrets set {configSection}:Password <şifre>' ile ayarlayın.");
            }
            return;
        }

        var email = rawEmail.Trim().ToLowerInvariant();
        if (context.Users.Any(u => u.Email.ToLower() == email))
            return;

        var admin = new SurveyApp.Core.Entities.User
        {
            Id = Guid.NewGuid(),
            Email = email,
            PasswordHash = passwordHasher.Hash(password),
            IsAdmin = true
        };

        context.Users.Add(admin);
        context.SaveChanges();

        Console.WriteLine($"Seed: Admin kullanıcı oluşturuldu -> {email}");
    }

    SeedAdmin("AdminSeed", required: true);
}

app.Run();
