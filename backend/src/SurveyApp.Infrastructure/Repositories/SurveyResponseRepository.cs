using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Infrastructure.Repositories;

public class SurveyResponseRepository : ISurveyResponseRepository
{
    private readonly SurveyDbContext _context;

    public SurveyResponseRepository(SurveyDbContext context)
    {
        _context = context;
    }

    public async Task AddRangeAsync(IEnumerable<SurveyResponse> responses)
    {
        await _context.SurveyResponses.AddRangeAsync(responses);
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public async Task<List<SurveyResponse>> GetBySurveyIdAsync(Guid surveyId)
    {
        return await _context.SurveyResponses
            .AsNoTracking()
            .Include(r => r.User)
            .Include(r => r.SelectedOption)
            .Include(r => r.Question)
            .Where(r => r.SurveyId == surveyId)
            .ToListAsync();
    }

    public async Task<Dictionary<Guid, DateTime>> GetLastAnsweredAtByUsersAsync(Guid surveyId, IEnumerable<Guid> userIds)
    {
        var idList = userIds.ToList();
        if (idList.Count == 0)
            return new Dictionary<Guid, DateTime>();

        return await _context.SurveyResponses
            .AsNoTracking()
            .Where(r => r.SurveyId == surveyId && r.UserId.HasValue && idList.Contains(r.UserId.Value))
            .GroupBy(r => r.UserId!.Value)
            .Select(g => new { UserId = g.Key, LastAnsweredAt = g.Max(r => r.AnsweredAt) })
            .ToDictionaryAsync(x => x.UserId, x => x.LastAnsweredAt);
    }

    public async Task<List<SurveyResponse>> GetByUserIdAsync(Guid userId)
    {
        return await _context.SurveyResponses
            .AsNoTracking()
            .Include(r => r.Survey)
            .Include(r => r.Question)
            .Include(r => r.SelectedOption)
            .Where(r => r.UserId == userId)
            .ToListAsync();
    }

    public async Task<bool> IsOptionUsedInAnyResponseAsync(Guid optionId)
    {
        return await _context.SurveyResponses.AnyAsync(r => r.SelectedOptionId == optionId);
    }

    public async Task<HashSet<Guid>> GetUsedOptionIdsAsync(IEnumerable<Guid> optionIds)
    {
        var idList = optionIds.ToList();
        if (idList.Count == 0)
            return new HashSet<Guid>();

        var used = await _context.SurveyResponses
            .AsNoTracking()
            .Where(r => r.SelectedOptionId.HasValue && idList.Contains(r.SelectedOptionId.Value))
            .Select(r => r.SelectedOptionId!.Value)
            .Distinct()
            .ToListAsync();

        return used.ToHashSet();
    }

    public async Task<bool> IsQuestionUsedInAnyResponseAsync(Guid questionId)
    {
        return await _context.SurveyResponses.AnyAsync(r => r.QuestionId == questionId);
    }

    public async Task<bool> HasRespondedAsync(Guid surveyId, Guid? userId, string? respondentToken)
    {
        if (userId.HasValue)
            return await _context.SurveyResponses.AnyAsync(r => r.SurveyId == surveyId && r.UserId == userId.Value);

        if (string.IsNullOrEmpty(respondentToken))
            return false;

        return await _context.SurveyResponses.AnyAsync(r => r.SurveyId == surveyId && r.RespondentToken == respondentToken);
    }
}
