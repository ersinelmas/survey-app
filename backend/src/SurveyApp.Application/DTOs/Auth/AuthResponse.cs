namespace SurveyApp.Application.DTOs.Auth;

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
}

public class AuthTokenResult
{
    public string Token { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }

    public AuthResponse ToPublicResponse() => new()
    {
        Token = Token,
        Email = Email,
        IsAdmin = IsAdmin
    };
}
