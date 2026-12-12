using SurveyApp.Core.Entities;

namespace SurveyApp.Core.Interfaces;

public interface IQuestionRepository : IGenericRepository<Question>
{
    Task<List<Question>> GetByIdsAsync(IEnumerable<Guid> ids);
    Task<bool> IsUsedInAnySurveyAsync(Guid questionId);
    Task<bool> IsUsedInOtherUsersSurveyAsync(Guid questionId, Guid ownerId);
    Task<List<Question>> GetAllForUserAsync(Guid userId);
    Task<List<Question>> GetOwnedByUserAsync(Guid userId);
    Task<int> CountOwnedByUserAsync(Guid userId);
    Task<(List<Question> Items, int TotalCount)> GetPagedForUserAsync(Guid userId, int page, int pageSize);
}
