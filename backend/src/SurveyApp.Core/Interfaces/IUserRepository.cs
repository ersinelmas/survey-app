using SurveyApp.Core.Entities;

namespace SurveyApp.Core.Interfaces;

public interface IUserRepository : IGenericRepository<User>
{
    Task<User?> GetByEmailAsync(string email);
    Task<List<User>> GetByIdsAsync(IEnumerable<Guid> ids);
    Task<List<User>> SearchByEmailAsync(string query, int limit);
    Task<int> CountAdminsAsync();
}
