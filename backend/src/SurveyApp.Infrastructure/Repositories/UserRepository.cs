using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Infrastructure.Repositories;

public class UserRepository : GenericRepository<User>, IUserRepository
{
    public UserRepository(SurveyDbContext context) : base(context)
    {
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        return await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalized);
    }

    public async Task<List<User>> GetByIdsAsync(IEnumerable<Guid> ids)
    {
        var idList = ids.ToList();
        return await _context.Users
            .AsNoTracking()
            .Where(u => idList.Contains(u.Id))
            .ToListAsync();
    }

    public override async Task<(List<User> Items, int TotalCount)> GetPagedAsync(int page, int pageSize)
    {
        var query = _context.Users.AsNoTracking();

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return (items, totalCount);
    }

    public async Task<List<User>> SearchByEmailAsync(string query, int limit)
    {
        var normalized = query.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalized) || limit <= 0)
            return new List<User>();

        return await _context.Users
            .AsNoTracking()
            .Where(u => u.Email.ToLower() == normalized)
            .Take(1)
            .ToListAsync();
    }

    public async Task<int> CountAdminsAsync()
    {
        return await _context.Users.CountAsync(u => u.IsAdmin);
    }
}
