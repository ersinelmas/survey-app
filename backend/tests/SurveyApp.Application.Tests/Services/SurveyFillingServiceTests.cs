using Moq;
using SurveyApp.Application.DTOs.SurveyFilling;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Enums;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class SurveyFillingServiceTests
{
    private readonly Mock<ISurveyAssignmentRepository> _assignmentRepository = new();
    private readonly Mock<ISurveyRepository> _surveyRepository = new();
    private readonly Mock<ISurveyResponseRepository> _responseRepository = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly SurveyFillingService _sut;

    public SurveyFillingServiceTests()
    {
        _unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<Task>, CancellationToken>((action, _) => action());

        _sut = new SurveyFillingService(
            _assignmentRepository.Object,
            _surveyRepository.Object,
            _responseRepository.Object,
            _unitOfWork.Object);

        _responseRepository.Setup(r => r.HasRespondedAsync(It.IsAny<Guid>(), It.IsAny<Guid?>(), It.IsAny<string?>()))
            .ReturnsAsync(false);
    }

    private static Survey CreateActiveSurvey(string title = "Memnuniyet Anketi", bool isPublic = false, bool requireLoginForPublicResponses = false)
    {
        return new Survey
        {
            Id = Guid.NewGuid(),
            Title = title,
            Description = "Açıklama",
            IsActive = true,
            StartDate = DateTime.UtcNow.AddDays(-1),
            EndDate = DateTime.UtcNow.AddDays(1),
            IsPublic = isPublic,
            RequireLoginForPublicResponses = requireLoginForPublicResponses,
        };
    }

    private static SurveyAssignment CreateAssignment(Survey survey, Guid userId, bool isCompleted = false)
    {
        return new SurveyAssignment { Id = Guid.NewGuid(), SurveyId = survey.Id, Survey = survey, UserId = userId, IsCompleted = isCompleted };
    }

    private static Question CreateQuestionWithOptions(QuestionType type = QuestionType.SingleChoice, params Guid[] optionIds)
    {
        var template = new AnswerTemplate
        {
            Id = Guid.NewGuid(),
            Options = optionIds.Select((id, index) => new AnswerOption { Id = id, Text = $"Şık {index + 1}", Order = index + 1 }).ToList()
        };
        return new Question { Id = Guid.NewGuid(), Text = "Soru", Type = type, AnswerTemplate = template };
    }

    [Fact]
    public async Task GetMyActiveSurveysAsync_UsesSqlFilteredRepositoryMethod()
    {
        var userId = Guid.NewGuid();
        var eligibleSurvey = CreateActiveSurvey("Doldurulabilir Anket");
        var eligibleAssignment = CreateAssignment(eligibleSurvey, userId);

        _assignmentRepository.Setup(r => r.GetActivePendingByUserIdAsync(userId, It.IsAny<DateTime>()))
            .ReturnsAsync(new List<SurveyAssignment> { eligibleAssignment });

        var result = await _sut.GetMyActiveSurveysAsync(userId);

        Assert.Single(result);
        Assert.Equal("Doldurulabilir Anket", result[0].Title);
    }

    [Fact]
    public async Task GetSurveyToFillAsync_WhenNotAssigned_ThrowsNotFoundException()
    {
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(It.IsAny<Guid>(), It.IsAny<Guid>()))
            .ReturnsAsync((SurveyAssignment?)null);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetSurveyToFillAsync(Guid.NewGuid(), Guid.NewGuid()));
    }

    [Fact]
    public async Task GetSurveyToFillAsync_WhenAlreadyCompleted_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey();
        var assignment = CreateAssignment(survey, Guid.NewGuid(), isCompleted: true);
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.GetSurveyToFillAsync(assignment.UserId, survey.Id));
    }

    [Fact]
    public async Task GetSurveyToFillAsync_WhenInactive_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey();
        survey.IsActive = false;
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.GetSurveyToFillAsync(assignment.UserId, survey.Id));
    }

    [Fact]
    public async Task GetSurveyToFillAsync_WhenOutsideDateRange_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey();
        survey.StartDate = DateTime.UtcNow.AddDays(2);
        survey.EndDate = DateTime.UtcNow.AddDays(5);
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.GetSurveyToFillAsync(assignment.UserId, survey.Id));
    }

    [Fact]
    public async Task GetSurveyToFillAsync_WhenEligible_ReturnsQuestionsAndOptionsOrdered()
    {
        var survey = CreateActiveSurvey();
        var template = new AnswerTemplate
        {
            Id = Guid.NewGuid(),
            Options = new List<AnswerOption>
            {
                new() { Id = Guid.NewGuid(), Text = "Hayır", Order = 2 },
                new() { Id = Guid.NewGuid(), Text = "Evet", Order = 1 },
            }
        };
        var question = new Question { Id = Guid.NewGuid(), Text = "Memnun musunuz?", AnswerTemplate = template };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question, Order = 1 },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var result = await _sut.GetSurveyToFillAsync(assignment.UserId, survey.Id);

        Assert.Single(result.Questions);
        Assert.Equal(2, result.Questions[0].Options.Count);
        Assert.Equal("Evet", result.Questions[0].Options[0].Text);
        Assert.Equal("Hayır", result.Questions[0].Options[1].Text);
    }

    [Fact]
    public async Task SubmitAsync_WhenSurveyInactiveOrExpired_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey();
        survey.IsActive = false;
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ConflictException>(
            () => _sut.SubmitAsync(assignment.UserId, survey.Id, new SubmitSurveyRequest()));
    }

    [Fact]
    public async Task SubmitAsync_WhenSurveyExpired_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey();
        survey.StartDate = DateTime.UtcNow.AddDays(-5);
        survey.EndDate = DateTime.UtcNow.AddDays(-1);
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ConflictException>(
            () => _sut.SubmitAsync(assignment.UserId, survey.Id, new SubmitSurveyRequest()));
    }

    [Fact]
    public async Task SubmitAsync_WhenFreeTextQuestionIncludesSelectedOptionIds_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey();
        var question = new Question { Id = Guid.NewGuid(), Text = "Görüşünüz?", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question } };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new()
                {
                    QuestionId = question.Id,
                    TextValue = "Normal metin",
                    SelectedOptionIds = new List<Guid> { Guid.NewGuid() }
                }
            }
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.SubmitAsync(assignment.UserId, survey.Id, request));
        _responseRepository.Verify(r => r.AddRangeAsync(It.IsAny<IEnumerable<SurveyResponse>>()), Times.Never);
    }

    [Fact]
    public async Task SubmitAsync_WhenChoiceQuestionIncludesTextValue_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey();
        var optId = Guid.NewGuid();
        var question = CreateQuestionWithOptions(QuestionType.SingleChoice, optId);
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question } };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new()
                {
                    QuestionId = question.Id,
                    SelectedOptionIds = new List<Guid> { optId },
                    TextValue = "Enjekte metin"
                }
            }
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.SubmitAsync(assignment.UserId, survey.Id, request));
    }

    [Fact]
    public async Task SubmitAsync_WhenSelectedOptionDoesNotBelongToQuestion_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey();
        var question = CreateQuestionWithOptions(QuestionType.SingleChoice, Guid.NewGuid());
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question } };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto> { new() { QuestionId = question.Id, SelectedOptionIds = new List<Guid> { Guid.NewGuid() } } }
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.SubmitAsync(assignment.UserId, survey.Id, request));
        _responseRepository.Verify(r => r.AddRangeAsync(It.IsAny<IEnumerable<SurveyResponse>>()), Times.Never);
    }

    [Fact]
    public async Task SubmitAsync_WhenValidMultiChoiceAndFreeText_StoresSubmissionIdAndMarksCompleted()
    {
        var survey = CreateActiveSurvey();
        var opt1 = Guid.NewGuid();
        var opt2 = Guid.NewGuid();
        var multiQ = CreateQuestionWithOptions(QuestionType.MultipleChoice, opt1, opt2);
        var freeQ = new Question { Id = Guid.NewGuid(), Text = "Yorum", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = multiQ.Id, Question = multiQ, Order = 1 },
            new() { SurveyId = survey.Id, QuestionId = freeQ.Id, Question = freeQ, Order = 2 },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        List<SurveyResponse>? savedResponses = null;
        _responseRepository.Setup(r => r.AddRangeAsync(It.IsAny<IEnumerable<SurveyResponse>>()))
            .Callback<IEnumerable<SurveyResponse>>(r => savedResponses = r.ToList())
            .Returns(Task.CompletedTask);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = multiQ.Id, SelectedOptionIds = new List<Guid> { opt1, opt2 } },
                new() { QuestionId = freeQ.Id, TextValue = "  Harika  " },
            }
        };

        await _sut.SubmitAsync(assignment.UserId, survey.Id, request);

        Assert.NotNull(savedResponses);
        Assert.Equal(3, savedResponses!.Count);
        Assert.Single(savedResponses.Select(r => r.SubmissionId).Distinct());
        Assert.NotEqual(Guid.Empty, savedResponses[0].SubmissionId);
        Assert.Equal("Harika", savedResponses.Single(r => r.QuestionId == freeQ.Id).TextValue);
        Assert.True(assignment.IsCompleted);
    }

    [Fact]
    public async Task SubmitAsync_WhenAlreadyRespondedThroughAnotherChannel_MarksCompletedWithOriginalTimestampAndThrows()
    {
        var survey = CreateActiveSurvey();
        var question = CreateQuestionWithOptions(QuestionType.SingleChoice, Guid.NewGuid());
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question } };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        var originalTime = DateTime.UtcNow.AddHours(-2);

        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);
        _responseRepository.Setup(r => r.HasRespondedAsync(survey.Id, assignment.UserId, null)).ReturnsAsync(true);
        _responseRepository.Setup(r => r.GetLastAnsweredAtByUsersAsync(survey.Id, It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new Dictionary<Guid, DateTime> { { assignment.UserId, originalTime } });

        await Assert.ThrowsAsync<ConflictException>(
            () => _sut.SubmitAsync(assignment.UserId, survey.Id, new SubmitSurveyRequest()));

        Assert.True(assignment.IsCompleted);
        Assert.Equal(originalTime, assignment.CompletedAt);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetPublicSurveyAsync_WhenLoggedInUserAlreadyResponded_SetsHasAlreadyRespondedTrue()
    {
        var survey = CreateActiveSurvey(isPublic: true);
        var userId = Guid.NewGuid();
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);
        _responseRepository.Setup(r => r.HasRespondedAsync(survey.Id, userId, null)).ReturnsAsync(true);

        var result = await _sut.GetPublicSurveyAsync(survey.Id, userId);

        Assert.True(result.HasAlreadyResponded);
    }

    [Fact]
    public async Task SubmitPublicAsync_WhenAnonymousAndTokenMissing_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey(isPublic: true);
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.SubmitPublicAsync(survey.Id, currentUserId: null, new SubmitPublicSurveyRequest { RespondentToken = "   " }));
    }

    [Fact]
    public async Task SubmitPublicAsync_WhenRequiresLoginAndCallerAnonymous_ThrowsUnauthorizedException()
    {
        var survey = CreateActiveSurvey(isPublic: true, requireLoginForPublicResponses: true);
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);

        await Assert.ThrowsAsync<UnauthorizedException>(
            () => _sut.SubmitPublicAsync(survey.Id, currentUserId: null, new SubmitPublicSurveyRequest()));
    }

    [Fact]
    public async Task SubmitPublicAsync_WhenAlreadyRespondedViaToken_ThrowsConflictException()
    {
        var survey = CreateActiveSurvey(isPublic: true);
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);
        _responseRepository.Setup(r => r.HasRespondedAsync(survey.Id, null, "token-123")).ReturnsAsync(true);

        var request = new SubmitPublicSurveyRequest { RespondentToken = "token-123" };

        await Assert.ThrowsAsync<ConflictException>(() => _sut.SubmitPublicAsync(survey.Id, currentUserId: null, request));
    }

    [Fact]
    public async Task SubmitPublicAsync_WhenAnonymousAndValid_StoresResponseWithTrimmedToken()
    {
        var survey = CreateActiveSurvey(isPublic: true);
        var selectedOptionId = Guid.NewGuid();
        var question = CreateQuestionWithOptions(QuestionType.SingleChoice, selectedOptionId, Guid.NewGuid());
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = question.Id, Question = question } };
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);

        var request = new SubmitPublicSurveyRequest
        {
            Answers = new List<SubmitAnswerDto> { new() { QuestionId = question.Id, SelectedOptionIds = new List<Guid> { selectedOptionId } } },
            RespondentToken = "  token-123  ",
        };

        await _sut.SubmitPublicAsync(survey.Id, currentUserId: null, request);

        _responseRepository.Verify(r => r.AddRangeAsync(It.Is<IEnumerable<SurveyResponse>>(
            responses => responses.Single().UserId == null && responses.Single().RespondentToken == "token-123")), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetSurveyToFillAsync_MapsIsRequiredFlagCorrectly()
    {
        var survey = CreateActiveSurvey();
        var requiredQ = new Question { Id = Guid.NewGuid(), Text = "Zorunlu", Type = QuestionType.FreeText };
        var optionalQ = new Question { Id = Guid.NewGuid(), Text = "Opsiyonel", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = requiredQ.Id, Question = requiredQ, Order = 1, IsRequired = true },
            new() { SurveyId = survey.Id, QuestionId = optionalQ.Id, Question = optionalQ, Order = 2, IsRequired = false },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var result = await _sut.GetSurveyToFillAsync(assignment.UserId, survey.Id);

        Assert.True(result.Questions[0].IsRequired);
        Assert.False(result.Questions[1].IsRequired);
    }

    [Fact]
    public async Task SubmitAsync_WhenOptionalQuestionOmittedAndRequiredAnswered_Succeeds()
    {
        var survey = CreateActiveSurvey();
        var optId = Guid.NewGuid();
        var requiredQ = CreateQuestionWithOptions(QuestionType.SingleChoice, optId);
        var optionalQ = new Question { Id = Guid.NewGuid(), Text = "Ek yorum", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = requiredQ.Id, Question = requiredQ, Order = 1, IsRequired = true },
            new() { SurveyId = survey.Id, QuestionId = optionalQ.Id, Question = optionalQ, Order = 2, IsRequired = false },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        List<SurveyResponse>? savedResponses = null;
        _responseRepository.Setup(r => r.AddRangeAsync(It.IsAny<IEnumerable<SurveyResponse>>()))
            .Callback<IEnumerable<SurveyResponse>>(r => savedResponses = r.ToList())
            .Returns(Task.CompletedTask);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = requiredQ.Id, SelectedOptionIds = new List<Guid> { optId } },
            },
        };

        await _sut.SubmitAsync(assignment.UserId, survey.Id, request);

        Assert.NotNull(savedResponses);
        Assert.Single(savedResponses!);
        Assert.Equal(requiredQ.Id, savedResponses![0].QuestionId);
        Assert.True(assignment.IsCompleted);
    }

    [Fact]
    public async Task SubmitAsync_WhenRequiredQuestionOmitted_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey();
        var requiredQ = new Question { Id = Guid.NewGuid(), Text = "Zorunlu", Type = QuestionType.FreeText };
        var optionalQ = new Question { Id = Guid.NewGuid(), Text = "Opsiyonel", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = requiredQ.Id, Question = requiredQ, Order = 1, IsRequired = true },
            new() { SurveyId = survey.Id, QuestionId = optionalQ.Id, Question = optionalQ, Order = 2, IsRequired = false },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        var request = new SubmitSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = optionalQ.Id, TextValue = "Sadece opsiyonel" },
            },
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.SubmitAsync(assignment.UserId, survey.Id, request));
        _responseRepository.Verify(r => r.AddRangeAsync(It.IsAny<IEnumerable<SurveyResponse>>()), Times.Never);
    }

    [Fact]
    public async Task SubmitAsync_WhenAllQuestionsOptionalAndNoAnswersProvided_ThrowsBadRequestException()
    {
        var survey = CreateActiveSurvey();
        var optionalQ = new Question { Id = Guid.NewGuid(), Text = "Opsiyonel", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = optionalQ.Id, Question = optionalQ, Order = 1, IsRequired = false },
        };
        var assignment = CreateAssignment(survey, Guid.NewGuid());
        _assignmentRepository.Setup(r => r.GetByUserAndSurveyAsync(assignment.UserId, survey.Id)).ReturnsAsync(assignment);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.SubmitAsync(assignment.UserId, survey.Id, new SubmitSurveyRequest()));
    }

    [Fact]
    public async Task SubmitPublicAsync_WhenOptionalFreeTextOmitted_Succeeds()
    {
        var survey = CreateActiveSurvey(isPublic: true);
        var optId = Guid.NewGuid();
        var requiredQ = CreateQuestionWithOptions(QuestionType.SingleChoice, optId);
        var optionalFreeQ = new Question { Id = Guid.NewGuid(), Text = "Ek öneri", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = requiredQ.Id, Question = requiredQ, Order = 1, IsRequired = true },
            new() { SurveyId = survey.Id, QuestionId = optionalFreeQ.Id, Question = optionalFreeQ, Order = 2, IsRequired = false },
        };
        _surveyRepository.Setup(r => r.GetByIdForFillingAsync(survey.Id)).ReturnsAsync(survey);

        var request = new SubmitPublicSurveyRequest
        {
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = requiredQ.Id, SelectedOptionIds = new List<Guid> { optId } },
            },
            RespondentToken = "token-opt",
        };

        await _sut.SubmitPublicAsync(survey.Id, currentUserId: null, request);

        _responseRepository.Verify(r => r.AddRangeAsync(It.Is<IEnumerable<SurveyResponse>>(
            responses => responses.Single().QuestionId == requiredQ.Id)), Times.Once);
    }
}
