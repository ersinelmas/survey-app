namespace SurveyApp.Application.DTOs.Users;

public class UserDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
}

public class UserSearchDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
}
