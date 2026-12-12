using SurveyApp.Core.Entities;

namespace SurveyApp.Core.Interfaces;

public interface ISurveyResponseRepository
{
    Task AddRangeAsync(IEnumerable<SurveyResponse> responses);
    Task SaveChangesAsync();
    Task<List<SurveyResponse>> GetBySurveyIdAsync(Guid surveyId);
    Task<Dictionary<Guid, DateTime>> GetLastAnsweredAtByUsersAsync(Guid surveyId, IEnumerable<Guid> userIds);
    Task<List<SurveyResponse>> GetByUserIdAsync(Guid userId);
    Task<bool> IsOptionUsedInAnyResponseAsync(Guid optionId);
    Task<HashSet<Guid>> GetUsedOptionIdsAsync(IEnumerable<Guid> optionIds);
    Task<bool> IsQuestionUsedInAnyResponseAsync(Guid questionId);
    Task<bool> HasRespondedAsync(Guid surveyId, Guid? userId, string? respondentToken);
}
