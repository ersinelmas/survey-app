namespace SurveyApp.Application.DTOs.Surveys;

public class SurveyQuestionInputDto
{
    public Guid QuestionId { get; set; }
    public bool IsRequired { get; set; } = true;
}
