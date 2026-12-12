using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Infrastructure.Repositories;

public class SurveyRepository : GenericRepository<Survey>, ISurveyRepository
{
    public SurveyRepository(SurveyDbContext context) : base(context)
    {
    }

    public override async Task<List<Survey>> GetAllAsync()
    {
        return await _context.Surveys
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments).ThenInclude(a => a.User)
            .ToListAsync();
    }

    public override async Task<(List<Survey> Items, int TotalCount)> GetPagedAsync(int page, int pageSize)
    {
        var totalCount = await _context.Surveys.CountAsync();
        var items = await _context.Surveys
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Owner)
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments).ThenInclude(a => a.User)
            .OrderByDescending(s => s.CreatedAt).ThenBy(s => s.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return (items, totalCount);
    }

    public override async Task<Survey?> GetByIdAsync(Guid id)
    {
        return await _context.Surveys
            .AsSplitQuery()
            .Include(s => s.Owner)
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments).ThenInclude(a => a.User)
            .FirstOrDefaultAsync(s => s.Id == id);
    }

    public async Task<Survey?> GetByIdForFillingAsync(Guid id)
    {
        return await _context.Surveys
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question).ThenInclude(q => q.AnswerTemplate).ThenInclude(at => at!.Options)
            .FirstOrDefaultAsync(s => s.Id == id);
    }

    public void RemoveSurveyQuestions(IEnumerable<SurveyQuestion> items)
    {
        _context.SurveyQuestions.RemoveRange(items);
    }

    public void AddSurveyQuestion(SurveyQuestion item)
    {
        _context.SurveyQuestions.Add(item);
    }

    public void RemoveAssignments(IEnumerable<SurveyAssignment> items)
    {
        _context.SurveyAssignments.RemoveRange(items);
    }

    public void AddAssignment(SurveyAssignment item)
    {
        _context.SurveyAssignments.Add(item);
    }

    public async Task<List<Survey>> GetAllForUserAsync(Guid userId)
    {
        return await _context.Surveys
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments).ThenInclude(a => a.User)
            .Where(s => s.OwnerId == userId)
            .ToListAsync();
    }

    public async Task<List<Survey>> GetOwnedByUserAsync(Guid userId)
    {
        return await _context.Surveys
            .AsSplitQuery()
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments)
            .Where(s => s.OwnerId == userId)
            .ToListAsync();
    }

    public async Task<int> CountOwnedByUserAsync(Guid userId)
    {
        return await _context.Surveys.CountAsync(s => s.OwnerId == userId);
    }

    public async Task<(List<Survey> Items, int TotalCount)> GetPagedForUserAsync(Guid userId, int page, int pageSize)
    {
        var baseQuery = _context.Surveys.Where(s => s.OwnerId == userId);
        var totalCount = await baseQuery.CountAsync();
        var items = await baseQuery
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.SurveyQuestions).ThenInclude(sq => sq.Question)
            .Include(s => s.Assignments).ThenInclude(a => a.User)
            .OrderByDescending(s => s.CreatedAt).ThenBy(s => s.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return (items, totalCount);
    }
}
