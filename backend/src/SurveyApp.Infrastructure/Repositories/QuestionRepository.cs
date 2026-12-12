using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Infrastructure.Repositories;

public class QuestionRepository : GenericRepository<Question>, IQuestionRepository
{
    public QuestionRepository(SurveyDbContext context) : base(context)
    {
    }

    public override async Task<List<Question>> GetAllAsync()
    {
        return await _context.Questions
            .AsNoTracking()
            .Include(q => q.AnswerTemplate)
            .ToListAsync();
    }

    public override async Task<(List<Question> Items, int TotalCount)> GetPagedAsync(int page, int pageSize)
    {
        var query = _context.Questions.AsNoTracking().Include(q => q.AnswerTemplate);
        var totalCount = await query.CountAsync();
        var items = await query
            .OrderByDescending(q => q.CreatedAt).ThenBy(q => q.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return (items, totalCount);
    }

    public override async Task<Question?> GetByIdAsync(Guid id)
    {
        return await _context.Questions
            .Include(q => q.AnswerTemplate)
            .FirstOrDefaultAsync(q => q.Id == id);
    }

    public async Task<List<Question>> GetByIdsAsync(IEnumerable<Guid> ids)
    {
        var idList = ids.ToList();
        return await _context.Questions
            .AsNoTracking()
            .Where(q => idList.Contains(q.Id))
            .ToListAsync();
    }

    public async Task<bool> IsUsedInAnySurveyAsync(Guid questionId)
    {
        return await _context.SurveyQuestions.AnyAsync(sq => sq.QuestionId == questionId);
    }

    public async Task<bool> IsUsedInOtherUsersSurveyAsync(Guid questionId, Guid ownerId)
    {
        return await _context.SurveyQuestions
            .AnyAsync(sq => sq.QuestionId == questionId && sq.Survey.OwnerId != ownerId);
    }

    public async Task<List<Question>> GetAllForUserAsync(Guid userId)
    {
        return await _context.Questions
            .AsNoTracking()
            .Include(q => q.AnswerTemplate)
            .Where(q => q.OwnerId == null || q.OwnerId == userId)
            .ToListAsync();
    }

    public async Task<List<Question>> GetOwnedByUserAsync(Guid userId)
    {
        return await _context.Questions
            .Where(q => q.OwnerId == userId)
            .ToListAsync();
    }

    public async Task<int> CountOwnedByUserAsync(Guid userId)
    {
        return await _context.Questions.CountAsync(q => q.OwnerId == userId);
    }

    public async Task<(List<Question> Items, int TotalCount)> GetPagedForUserAsync(Guid userId, int page, int pageSize)
    {
        var query = _context.Questions
            .AsNoTracking()
            .Include(q => q.AnswerTemplate)
            .Where(q => q.OwnerId == null || q.OwnerId == userId);

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderByDescending(q => q.CreatedAt).ThenBy(q => q.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return (items, totalCount);
    }
}
