using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.RateLimiting;
using SurveyApp.Api.Extensions;
using SurveyApp.Application.DTOs.Auth;
using SurveyApp.Application.Services;

namespace SurveyApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private const string RefreshCookieName = "surveyapp_refresh_token";

    private readonly AuthService _authService;
    private readonly AccountService _accountService;
    private readonly IHostEnvironment _environment;
    private readonly int _refreshTokenExpiryDays;

    public AuthController(
        AuthService authService,
        AccountService accountService,
        IHostEnvironment environment,
        IConfiguration configuration)
    {
        _authService = authService;
        _accountService = accountService;
        _environment = environment;
        _refreshTokenExpiryDays = int.Parse(configuration["Jwt:RefreshTokenExpiryDays"]!);
    }

    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var result = await _authService.RegisterAsync(request);
        SetRefreshTokenCookie(result.RefreshToken);
        return Ok(result.ToPublicResponse());
    }

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var result = await _authService.LoginAsync(request);
        SetRefreshTokenCookie(result.RefreshToken);
        return Ok(result.ToPublicResponse());
    }

    [HttpPost("refresh")]
    [EnableRateLimiting("auth-token")]
    public async Task<IActionResult> Refresh([FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RefreshRequest? request = null)
    {
        var rawToken = Request.Cookies[RefreshCookieName];
        if (string.IsNullOrWhiteSpace(rawToken))
            rawToken = request?.RefreshToken;

        var result = await _authService.RefreshAsync(rawToken ?? string.Empty);
        SetRefreshTokenCookie(result.RefreshToken);
        return Ok(result.ToPublicResponse());
    }

    [HttpPost("logout")]
    [EnableRateLimiting("auth-token")]
    public async Task<IActionResult> Logout([FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RefreshRequest? request = null)
    {
        var rawToken = Request.Cookies[RefreshCookieName];
        if (string.IsNullOrWhiteSpace(rawToken))
            rawToken = request?.RefreshToken;

        await _authService.LogoutAsync(rawToken);
        ClearRefreshTokenCookie();
        return NoContent();
    }

    [HttpPut("password")]
    [Authorize]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var result = await _authService.ChangePasswordAsync(User.GetUserId(), request);
        SetRefreshTokenCookie(result.RefreshToken);
        return Ok(result.ToPublicResponse());
    }

    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value;
        var isAdmin = User.FindFirst("IsAdmin")?.Value == "true";
        return Ok(new { email, isAdmin });
    }

    [HttpGet("me/data-export")]
    [Authorize]
    [EnableRateLimiting("auth-token")]
    public async Task<IActionResult> GetDataExport()
    {
        var export = await _accountService.GetDataExportAsync(User.GetUserId());
        return Ok(export);
    }

    [HttpDelete("me")]
    [Authorize]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> DeleteMe(DeleteAccountRequest request)
    {
        await _accountService.DeleteOwnAccountAsync(User.GetUserId(), request.Password);
        ClearRefreshTokenCookie();
        return NoContent();
    }

    private void SetRefreshTokenCookie(string refreshToken)
    {
        Response.Cookies.Append(RefreshCookieName, refreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = !_environment.IsDevelopment(),
            SameSite = SameSiteMode.Lax,
            Path = "/api",
            Expires = DateTimeOffset.UtcNow.AddDays(_refreshTokenExpiryDays),
            IsEssential = true
        });
    }

    private void ClearRefreshTokenCookie()
    {
        Response.Cookies.Delete(RefreshCookieName, new CookieOptions
        {
            HttpOnly = true,
            Secure = !_environment.IsDevelopment(),
            SameSite = SameSiteMode.Lax,
            Path = "/api"
        });
    }
}
