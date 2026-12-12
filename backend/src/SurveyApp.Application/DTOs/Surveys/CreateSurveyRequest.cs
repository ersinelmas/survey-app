namespace SurveyApp.Application.DTOs.Surveys;

public class CreateSurveyRequest
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public bool IsActive { get; set; }
    public bool IsPublic { get; set; }
    public bool RequireLoginForPublicResponses { get; set; }
    public List<Guid> QuestionIds { get; set; } = new(); // sırayla, index = Order
    public List<SurveyQuestionInputDto>? Questions { get; set; }
    public List<Guid> AssignedUserIds { get; set; } = new();
}