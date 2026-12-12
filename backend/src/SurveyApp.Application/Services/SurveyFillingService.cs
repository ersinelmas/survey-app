using SurveyApp.Application.DTOs.SurveyFilling;
using SurveyApp.Application.Exceptions;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Enums;
using SurveyApp.Core.Interfaces;

namespace SurveyApp.Application.Services;

public class SurveyFillingService
{
    private readonly ISurveyAssignmentRepository _assignmentRepository;
    private readonly ISurveyRepository _surveyRepository;
    private readonly ISurveyResponseRepository _responseRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SurveyFillingService(
        ISurveyAssignmentRepository assignmentRepository,
        ISurveyRepository surveyRepository,
        ISurveyResponseRepository responseRepository,
        IUnitOfWork unitOfWork)
    {
        _assignmentRepository = assignmentRepository;
        _surveyRepository = surveyRepository;
        _responseRepository = responseRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<List<AssignedSurveyDto>> GetMyActiveSurveysAsync(Guid userId)
    {
        var assignments = await _assignmentRepository.GetActivePendingByUserIdAsync(userId, DateTime.UtcNow);

        return assignments
            .Select(a => new AssignedSurveyDto
            {
                SurveyId = a.Survey.Id,
                Title = a.Survey.Title,
                Description = a.Survey.Description,
                EndDate = a.Survey.EndDate
            })
            .ToList();
    }

    public async Task<SurveyFillDetailDto> GetSurveyToFillAsync(Guid userId, Guid surveyId)
    {
        var assignment = await _assignmentRepository.GetByUserAndSurveyAsync(userId, surveyId);
        if (assignment is null)
            throw new NotFoundException("Bu anket size atanmamış.");

        if (assignment.IsCompleted)
            throw new ConflictException("Bu anketi zaten doldurdunuz.");

        EnsureSurveyIsOpen(assignment.Survey, DateTime.UtcNow);

        return new SurveyFillDetailDto
        {
            SurveyId = assignment.Survey.Id,
            Title = assignment.Survey.Title,
            Description = assignment.Survey.Description,
            Questions = MapFillQuestions(assignment.Survey.SurveyQuestions)
        };
    }

    public async Task SubmitAsync(Guid userId, Guid surveyId, SubmitSurveyRequest request)
    {
        var assignment = await _assignmentRepository.GetByUserAndSurveyAsync(userId, surveyId);
        if (assignment is null)
            throw new NotFoundException("Bu anket size atanmamış.");

        if (assignment.IsCompleted)
            throw new ConflictException("Bu anketi zaten doldurdunuz.");

        var now = DateTime.UtcNow;
        EnsureSurveyIsOpen(assignment.Survey, now);

        var alreadyRespondedElsewhere = await _responseRepository.HasRespondedAsync(surveyId, userId, respondentToken: null);
        if (alreadyRespondedElsewhere)
        {
            var lastAnswered = await _responseRepository.GetLastAnsweredAtByUsersAsync(surveyId, new[] { userId });
            assignment.IsCompleted = true;
            assignment.CompletedAt = lastAnswered.TryGetValue(userId, out var answeredAt) ? answeredAt : now;
            await _unitOfWork.SaveChangesAsync();
            throw new ConflictException("Bu anketi zaten doldurdunuz.");
        }

        var surveyQuestionsById = assignment.Survey.SurveyQuestions.ToDictionary(sq => sq.QuestionId);
        ValidateAnswers(surveyQuestionsById, request.Answers);

        var questionsById = surveyQuestionsById.ToDictionary(kvp => kvp.Key, kvp => kvp.Value.Question);

        var submissionId = Guid.NewGuid();
        var responses = BuildResponses(questionsById, request.Answers, r =>
        {
            r.SurveyId = surveyId;
            r.UserId = userId;
            r.SubmissionId = submissionId;
            r.AnsweredAt = now;
        });

        await _unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await _responseRepository.AddRangeAsync(responses);
            assignment.IsCompleted = true;
            assignment.CompletedAt = now;
            await _unitOfWork.SaveChangesAsync();
        });
    }

    public async Task<PublicSurveyDetailDto> GetPublicSurveyAsync(Guid surveyId, Guid? currentUserId)
    {
        var survey = await _surveyRepository.GetByIdForFillingAsync(surveyId);
        if (survey is null || !survey.IsPublic)
            throw new NotFoundException("Anket bulunamadı.");

        EnsureSurveyIsOpen(survey, DateTime.UtcNow);

        var requireLogin = survey.RequireLoginForPublicResponses;
        if (requireLogin && !currentUserId.HasValue)
        {
            return new PublicSurveyDetailDto
            {
                SurveyId = survey.Id,
                Title = survey.Title,
                Description = survey.Description,
                RequireLogin = true,
                HasAlreadyResponded = false,
                Questions = new List<SurveyFillQuestionDto>()
            };
        }

        var hasAlreadyResponded = currentUserId.HasValue &&
            await _responseRepository.HasRespondedAsync(surveyId, currentUserId.Value, respondentToken: null);

        return new PublicSurveyDetailDto
        {
            SurveyId = survey.Id,
            Title = survey.Title,
            Description = survey.Description,
            RequireLogin = requireLogin,
            HasAlreadyResponded = hasAlreadyResponded,
            Questions = MapFillQuestions(survey.SurveyQuestions)
        };
    }

    public async Task SubmitPublicAsync(Guid surveyId, Guid? currentUserId, SubmitPublicSurveyRequest request)
    {
        var survey = await _surveyRepository.GetByIdForFillingAsync(surveyId);
        if (survey is null || !survey.IsPublic)
            throw new NotFoundException("Anket bulunamadı.");

        var now = DateTime.UtcNow;
        EnsureSurveyIsOpen(survey, now);

        if (survey.RequireLoginForPublicResponses && !currentUserId.HasValue)
            throw new UnauthorizedException("Bu anketi yanıtlamak için giriş yapmalısınız.");

        var normalizedToken = currentUserId.HasValue ? null : request.RespondentToken?.Trim();
        if (!currentUserId.HasValue && string.IsNullOrWhiteSpace(normalizedToken))
            throw new BadRequestException("Anonim yanıt için katılımcı belirteci gereklidir.");

        var alreadyResponded = await _responseRepository.HasRespondedAsync(surveyId, currentUserId, normalizedToken);
        if (alreadyResponded)
            throw new ConflictException("Bu anketi zaten yanıtladınız.");

        var surveyQuestionsById = survey.SurveyQuestions.ToDictionary(sq => sq.QuestionId);
        ValidateAnswers(surveyQuestionsById, request.Answers);

        var questionsById = surveyQuestionsById.ToDictionary(kvp => kvp.Key, kvp => kvp.Value.Question);

        var submissionId = Guid.NewGuid();
        var responses = BuildResponses(questionsById, request.Answers, r =>
        {
            r.SurveyId = surveyId;
            r.UserId = currentUserId;
            r.RespondentToken = normalizedToken;
            r.SubmissionId = submissionId;
            r.AnsweredAt = now;
        });

        await _unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await _responseRepository.AddRangeAsync(responses);

            if (currentUserId.HasValue)
            {
                var assignment = await _assignmentRepository.GetByUserAndSurveyAsync(currentUserId.Value, surveyId);
                if (assignment is not null && !assignment.IsCompleted)
                {
                    assignment.IsCompleted = true;
                    assignment.CompletedAt = now;
                }
            }

            await _unitOfWork.SaveChangesAsync();
        });
    }

    private static void EnsureSurveyIsOpen(Survey survey, DateTime utcNow)
    {
        if (!survey.IsActive || survey.StartDate > utcNow || survey.EndDate < utcNow)
            throw new ConflictException("Bu anket şu anda aktif değil.");
    }

    private static void ValidateAnswers(IReadOnlyDictionary<Guid, SurveyQuestion> surveyQuestionsById, List<SubmitAnswerDto> answers)
    {
        if (answers.Count == 0)
            throw new BadRequestException("En az bir soru cevaplanmalıdır.");

        if (answers.Select(a => a.QuestionId).Distinct().Count() != answers.Count)
            throw new BadRequestException("Aynı soru için birden fazla cevap gönderilemez.");

        if (!answers.All(a => surveyQuestionsById.ContainsKey(a.QuestionId)))
            throw new BadRequestException("Gönderilen cevaplardan biri bu ankete ait değil.");

        var answersByQuestionId = answers.ToDictionary(a => a.QuestionId);

        if (surveyQuestionsById.Values.Any(sq => sq.IsRequired && !answersByQuestionId.ContainsKey(sq.QuestionId)))
            throw new BadRequestException("Anketteki tüm zorunlu sorular cevaplanmalıdır.");

        foreach (var answer in answers)
        {
            var question = surveyQuestionsById[answer.QuestionId].Question;

            switch (question.Type)
            {
                case QuestionType.SingleChoice:
                    if (!string.IsNullOrWhiteSpace(answer.TextValue))
                        throw new BadRequestException("Seçmeli sorularda serbest metin gönderilemez.");
                    if (answer.SelectedOptionIds.Count != 1)
                        throw new BadRequestException("Tekli seçim sorularında tam olarak bir şık seçilmelidir.");
                    ValidateOptionsBelongToQuestion(question, answer.SelectedOptionIds);
                    break;

                case QuestionType.MultipleChoice:
                    if (!string.IsNullOrWhiteSpace(answer.TextValue))
                        throw new BadRequestException("Seçmeli sorularda serbest metin gönderilemez.");
                    if (answer.SelectedOptionIds.Count == 0)
                        throw new BadRequestException("Çoktan seçmeli sorularda en az bir şık seçilmelidir.");
                    if (answer.SelectedOptionIds.Distinct().Count() != answer.SelectedOptionIds.Count)
                        throw new BadRequestException("Aynı şık birden fazla kez seçilemez.");
                    ValidateOptionsBelongToQuestion(question, answer.SelectedOptionIds);
                    break;

                case QuestionType.FreeText:
                    if (answer.SelectedOptionIds.Count > 0)
                        throw new BadRequestException("Serbest metin sorularında şık seçilemez.");
                    if (string.IsNullOrWhiteSpace(answer.TextValue))
                        throw new BadRequestException("Serbest metin sorusu boş bırakılamaz.");
                    break;
            }
        }
    }

    private static void ValidateOptionsBelongToQuestion(Question question, IEnumerable<Guid> selectedOptionIds)
    {
        if (question.AnswerTemplate is null)
            throw new BadRequestException("Sorunun cevap şablonu bulunamadı.");

        var validOptionIds = question.AnswerTemplate.Options.Select(o => o.Id).ToHashSet();
        if (selectedOptionIds.Any(id => !validOptionIds.Contains(id)))
            throw new BadRequestException("Seçilen şık, ilgili soruya ait değil.");
    }

    private static List<SurveyResponse> BuildResponses(
        IReadOnlyDictionary<Guid, Question> questionsById,
        List<SubmitAnswerDto> answers,
        Action<SurveyResponse> configure)
    {
        var result = new List<SurveyResponse>();
        foreach (var answer in answers)
        {
            var question = questionsById[answer.QuestionId];
            switch (question.Type)
            {
                case QuestionType.SingleChoice:
                case QuestionType.MultipleChoice:
                    foreach (var optionId in answer.SelectedOptionIds)
                    {
                        var response = new SurveyResponse
                        {
                            Id = Guid.NewGuid(),
                            QuestionId = answer.QuestionId,
                            SelectedOptionId = optionId
                        };
                        configure(response);
                        result.Add(response);
                    }
                    break;

                case QuestionType.FreeText:
                    var textResponse = new SurveyResponse
                    {
                        Id = Guid.NewGuid(),
                        QuestionId = answer.QuestionId,
                        TextValue = answer.TextValue!.Trim()
                    };
                    configure(textResponse);
                    result.Add(textResponse);
                    break;
            }
        }
        return result;
    }

    private static List<SurveyFillQuestionDto> MapFillQuestions(IEnumerable<SurveyQuestion> surveyQuestions)
    {
        return surveyQuestions
            .OrderBy(sq => sq.Order)
            .Select(sq => new SurveyFillQuestionDto
            {
                QuestionId = sq.Question.Id,
                Text = sq.Question.Text,
                Type = sq.Question.Type,
                IsRequired = sq.IsRequired,
                Options = sq.Question.AnswerTemplate?.Options
                    .OrderBy(o => o.Order)
                    .Select(o => new SurveyFillOptionDto
                    {
                        OptionId = o.Id,
                        Text = o.Text
                    }).ToList() ?? new List<SurveyFillOptionDto>()
            }).ToList();
    }
}
