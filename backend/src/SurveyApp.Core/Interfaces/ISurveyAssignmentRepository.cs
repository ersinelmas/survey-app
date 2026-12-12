using SurveyApp.Core.Entities;

namespace SurveyApp.Core.Interfaces;

public interface ISurveyAssignmentRepository
{
    Task<List<SurveyAssignment>> GetByUserIdAsync(Guid userId);
    Task<List<SurveyAssignment>> GetActivePendingByUserIdAsync(Guid userId, DateTime utcNow);
    Task<SurveyAssignment?> GetByUserAndSurveyAsync(Guid userId, Guid surveyId);
    Task SaveChangesAsync();
}
