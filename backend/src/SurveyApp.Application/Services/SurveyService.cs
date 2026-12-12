using SurveyApp.Application.DTOs.Common;
using SurveyApp.Application.DTOs.Surveys;
using SurveyApp.Application.Exceptions;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;

namespace SurveyApp.Application.Services;

public class SurveyService
{
    public const int MaxSurveysPerUser = 25;

    private readonly ISurveyRepository _surveyRepository;
    private readonly IQuestionRepository _questionRepository;
    private readonly IUserRepository _userRepository;
    private readonly ISurveyResponseRepository _responseRepository;

    public SurveyService(
        ISurveyRepository surveyRepository,
        IQuestionRepository questionRepository,
        IUserRepository userRepository,
        ISurveyResponseRepository responseRepository)
    {
        _surveyRepository = surveyRepository;
        _questionRepository = questionRepository;
        _userRepository = userRepository;
        _responseRepository = responseRepository;
    }

    public async Task<List<SurveyDto>> GetAllAsync(Guid currentUserId)
    {
        var surveys = await _surveyRepository.GetAllForUserAsync(currentUserId);
        return surveys.Select(MapToDto).ToList();
    }

    public async Task<PagedResult<SurveyDto>> GetPagedAsync(int page, int pageSize, Guid currentUserId)
    {
        var (items, totalCount) = await _surveyRepository.GetPagedForUserAsync(currentUserId, page, pageSize);
        return new PagedResult<SurveyDto>
        {
            Items = items.Select(MapToDto).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<PagedResult<SurveyDto>> GetPagedAllAsync(int page, int pageSize)
    {
        var (items, totalCount) = await _surveyRepository.GetPagedAsync(page, pageSize);
        return new PagedResult<SurveyDto>
        {
            Items = items.Select(MapToDto).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<SurveyDto> GetByIdAsync(Guid id, Guid currentUserId, bool isAdmin)
    {
        var survey = await _surveyRepository.GetByIdAsync(id);
        if (survey is null || !IsVisibleTo(survey, currentUserId, isAdmin))
            throw new NotFoundException("Anket bulunamadı.");

        return MapToDto(survey);
    }

    public async Task<SurveyDto> CreateAsync(CreateSurveyRequest request, Guid currentUserId, bool isAdmin = false)
    {
        if (!isAdmin && await _surveyRepository.CountOwnedByUserAsync(currentUserId) >= MaxSurveysPerUser)
            throw new BadRequestException($"En fazla {MaxSurveysPerUser} anket oluşturabilirsiniz.");

        var survey = new Survey
        {
            Id = Guid.NewGuid(),
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            StartDate = EnsureUtc(request.StartDate),
            EndDate = EnsureUtc(request.EndDate),
            IsActive = request.IsActive,
            IsPublic = request.IsPublic,
            RequireLoginForPublicResponses = request.RequireLoginForPublicResponses,
            OwnerId = currentUserId
        };

        await AttachQuestionsAsync(survey, ResolveQuestionInputs(request.Questions, request.QuestionIds), currentUserId);
        await AttachAssignmentsAsync(survey, request.AssignedUserIds, new Dictionary<Guid, DateTime>());

        await _surveyRepository.AddAsync(survey);
        await _surveyRepository.SaveChangesAsync();

        return await GetByIdAsync(survey.Id, currentUserId, isAdmin: false);
    }

    public async Task<SurveyDto> UpdateAsync(Guid id, UpdateSurveyRequest request, Guid currentUserId, bool isAdmin)
    {
        var survey = await _surveyRepository.GetByIdAsync(id);
        if (survey is null || !IsVisibleTo(survey, currentUserId, isAdmin))
            throw new NotFoundException("Anket bulunamadı.");

        if (!CanModify(survey, currentUserId, isAdmin))
            throw new ForbiddenAccessException("Bu anketi düzenleme yetkiniz yok.");

        survey.Title = request.Title.Trim();
        survey.Description = request.Description.Trim();
        survey.StartDate = EnsureUtc(request.StartDate);
        survey.EndDate = EnsureUtc(request.EndDate);
        survey.IsActive = request.IsActive;
        survey.IsPublic = request.IsPublic;
        survey.RequireLoginForPublicResponses = request.RequireLoginForPublicResponses;

        _surveyRepository.RemoveSurveyQuestions(survey.SurveyQuestions.ToList());
        await AttachQuestionsAsync(survey, ResolveQuestionInputs(request.Questions, request.QuestionIds), survey.OwnerId ?? currentUserId);

        var existingUserIds = survey.Assignments.Select(a => a.UserId).ToHashSet();
        var newUserIds = request.AssignedUserIds.ToHashSet();

        var toRemove = survey.Assignments.Where(a => !newUserIds.Contains(a.UserId)).ToList();
        _surveyRepository.RemoveAssignments(toRemove);

        var toAddUserIds = request.AssignedUserIds.Where(uid => !existingUserIds.Contains(uid)).ToList();
        var lastAnsweredAtByUserId = toAddUserIds.Count > 0
            ? await _responseRepository.GetLastAnsweredAtByUsersAsync(survey.Id, toAddUserIds)
            : new Dictionary<Guid, DateTime>();

        await AttachAssignmentsAsync(survey, toAddUserIds, lastAnsweredAtByUserId);

        await _surveyRepository.SaveChangesAsync();

        return await GetByIdAsync(survey.Id, currentUserId, isAdmin);
    }

    public async Task DeleteAsync(Guid id, Guid currentUserId, bool isAdmin)
    {
        var survey = await _surveyRepository.GetByIdAsync(id);
        if (survey is null || !IsVisibleTo(survey, currentUserId, isAdmin))
            throw new NotFoundException("Anket bulunamadı.");

        if (!CanModify(survey, currentUserId, isAdmin))
            throw new ForbiddenAccessException("Bu anketi silme yetkiniz yok.");

        _surveyRepository.Remove(survey);
        await _surveyRepository.SaveChangesAsync();
    }

    private static List<(Guid QuestionId, bool IsRequired)> ResolveQuestionInputs(
        List<SurveyQuestionInputDto>? questions,
        List<Guid> questionIds)
    {
        if (questions is { Count: > 0 })
            return questions.Select(q => (q.QuestionId, q.IsRequired)).ToList();

        return questionIds.Select(id => (id, true)).ToList();
    }

    private async Task AttachQuestionsAsync(
        Survey survey,
        List<(Guid QuestionId, bool IsRequired)> questionInputs,
        Guid targetOwnerId)
    {
        if (questionInputs.Count == 0)
            return;

        var questions = await _questionRepository.GetByIdsAsync(questionInputs.Select(q => q.QuestionId).Distinct());
        var questionsById = questions.ToDictionary(q => q.Id);

        for (int i = 0; i < questionInputs.Count; i++)
        {
            var (questionId, isRequired) = questionInputs[i];
            if (!questionsById.TryGetValue(questionId, out var question)
                || !(question.OwnerId is null || question.OwnerId == targetOwnerId))
            {
                throw new NotFoundException($"Soru bulunamadı: {questionId}");
            }

            var surveyQuestion = new SurveyQuestion
            {
                Id = Guid.NewGuid(),
                SurveyId = survey.Id,
                QuestionId = question.Id,
                Order = i + 1,
                IsRequired = isRequired
            };
            _surveyRepository.AddSurveyQuestion(surveyQuestion);
        }
    }

    private async Task AttachAssignmentsAsync(
        Survey survey,
        List<Guid> userIds,
        IReadOnlyDictionary<Guid, DateTime> lastAnsweredAtByUserId)
    {
        if (userIds.Count == 0)
            return;

        var users = await _userRepository.GetByIdsAsync(userIds.Distinct());
        var usersById = users.ToDictionary(u => u.Id);

        foreach (var userId in userIds)
        {
            if (!usersById.TryGetValue(userId, out var user))
                throw new NotFoundException($"Kullanıcı bulunamadı: {userId}");

            var hasExistingResponses = lastAnsweredAtByUserId.TryGetValue(userId, out var lastAnsweredAt);

            var assignment = new SurveyAssignment
            {
                Id = Guid.NewGuid(),
                SurveyId = survey.Id,
                UserId = user.Id,
                IsCompleted = hasExistingResponses,
                CompletedAt = hasExistingResponses ? lastAnsweredAt : null
            };
            _surveyRepository.AddAssignment(assignment);
        }
    }

    public async Task<SurveyReportDto> GetReportAsync(Guid surveyId, Guid currentUserId, bool isAdmin)
    {
        var survey = await _surveyRepository.GetByIdAsync(surveyId);
        if (survey is null || !IsVisibleTo(survey, currentUserId, isAdmin))
            throw new NotFoundException("Anket bulunamadı.");

        var responses = await _responseRepository.GetBySurveyIdAsync(surveyId);
        var responsesByQuestionId = responses.ToLookup(r => r.QuestionId);

        var completed = survey.Assignments.Where(a => a.IsCompleted).ToList();
        var pending = survey.Assignments.Where(a => !a.IsCompleted).ToList();

        var currentQuestionIds = survey.SurveyQuestions.Select(sq => sq.QuestionId).ToHashSet();

        var questionSummaries = survey.SurveyQuestions
            .OrderBy(sq => sq.Order)
            .Select(sq => new QuestionResponseSummaryDto
            {
                QuestionId = sq.QuestionId,
                QuestionText = sq.Question.Text,
                IsRemovedFromSurvey = false,
                UserAnswers = BuildUserAnswers(responsesByQuestionId[sq.QuestionId])
            }).ToList();

        var removedQuestionSummaries = responses
            .Where(r => !currentQuestionIds.Contains(r.QuestionId))
            .GroupBy(r => r.QuestionId)
            .Select(g => new QuestionResponseSummaryDto
            {
                QuestionId = g.Key,
                QuestionText = g.First().Question.Text,
                IsRemovedFromSurvey = true,
                UserAnswers = BuildUserAnswers(g)
            });

        questionSummaries.AddRange(removedQuestionSummaries);

        return new SurveyReportDto
        {
            SurveyId = survey.Id,
            Title = survey.Title,
            TotalAssigned = survey.Assignments.Count,
            TotalCompleted = completed.Count,
            TotalRespondents = responses.Select(r => r.SubmissionId).Distinct().Count(),
            CompletedByUsers = completed.Select(a => new UserCompletionDto
            {
                UserId = a.UserId,
                Email = a.User.Email,
                CompletedAt = a.CompletedAt
            }).ToList(),
            PendingUsers = pending.Select(a => new UserCompletionDto
            {
                UserId = a.UserId,
                Email = a.User.Email,
                CompletedAt = null
            }).ToList(),
            QuestionSummaries = questionSummaries
        };
    }

    private static List<UserAnswerDto> BuildUserAnswers(IEnumerable<SurveyResponse> responses)
    {
        return responses
            .GroupBy(r => r.SubmissionId)
            .Select(g =>
            {
                var first = g.First();
                var optionTexts = g
                    .Where(r => r.SelectedOption is not null)
                    .OrderBy(r => r.SelectedOption!.Order)
                    .Select(r => r.SelectedOption!.Text);

                return new UserAnswerDto
                {
                    UserEmail = first.User?.Email ?? "Anonim",
                    AnswerText = first.TextValue ?? string.Join(", ", optionTexts)
                };
            }).ToList();
    }

    private static DateTime EnsureUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };

    private static bool IsVisibleTo(Survey survey, Guid userId, bool isAdmin) =>
        isAdmin || survey.OwnerId == userId;

    private static bool CanModify(Survey survey, Guid userId, bool isAdmin) =>
        isAdmin || survey.OwnerId == userId;

    private static SurveyDto MapToDto(Survey survey)
    {
        return new SurveyDto
        {
            Id = survey.Id,
            Title = survey.Title,
            Description = survey.Description,
            StartDate = survey.StartDate,
            EndDate = survey.EndDate,
            IsActive = survey.IsActive,
            IsPublic = survey.IsPublic,
            RequireLoginForPublicResponses = survey.RequireLoginForPublicResponses,
            OwnerEmail = survey.Owner?.Email,
            Questions = survey.SurveyQuestions
                .OrderBy(sq => sq.Order)
                .Select(sq => new SurveyQuestionDto
                {
                    QuestionId = sq.QuestionId,
                    QuestionText = sq.Question.Text,
                    Order = sq.Order,
                    IsRequired = sq.IsRequired
                }).ToList(),
            AssignedUsers = survey.Assignments
                .Select(a => new SurveyAssignedUserDto
                {
                    UserId = a.UserId,
                    Email = a.User.Email,
                    IsCompleted = a.IsCompleted
                }).ToList()
        };
    }
}
