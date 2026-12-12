using Moq;
using SurveyApp.Application.DTOs.Surveys;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Enums;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class SurveyServiceTests
{
    private readonly Mock<ISurveyRepository> _surveyRepository = new();
    private readonly Mock<IQuestionRepository> _questionRepository = new();
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly Mock<ISurveyResponseRepository> _responseRepository = new();
    private readonly SurveyService _sut;
    private readonly Guid _ownerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public SurveyServiceTests()
    {
        _sut = new SurveyService(
            _surveyRepository.Object,
            _questionRepository.Object,
            _userRepository.Object,
            _responseRepository.Object);
    }

    private static Survey CreateSurvey(Guid? ownerId, string title = "Memnuniyet Anketi")
    {
        return new Survey
        {
            Id = Guid.NewGuid(),
            Title = title,
            Description = "Açıklama",
            StartDate = DateTime.UtcNow,
            EndDate = DateTime.UtcNow.AddDays(7),
            IsActive = true,
            OwnerId = ownerId,
        };
    }

    private void SetUpAddAsyncCapture()
    {
        Survey? capturedSurvey = null;
        _surveyRepository.Setup(r => r.AddAsync(It.IsAny<Survey>()))
            .Callback<Survey>(s => capturedSurvey = s)
            .Returns(Task.CompletedTask);
        _surveyRepository.Setup(r => r.GetByIdAsync(It.IsAny<Guid>()))
            .ReturnsAsync(() => capturedSurvey);
    }

    [Fact]
    public async Task CreateAsync_WhenQuestionMissing_ThrowsNotFoundException()
    {
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question>());

        var request = new CreateSurveyRequest { Title = "x", QuestionIds = new List<Guid> { Guid.NewGuid() } };

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.CreateAsync(request, _ownerId));
        _surveyRepository.Verify(r => r.AddAsync(It.IsAny<Survey>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_WhenQuestionOwnedByAnotherUser_ThrowsNotFoundException()
    {
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = _otherUserId };
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { question });

        var request = new CreateSurveyRequest { Title = "x", QuestionIds = new List<Guid> { question.Id } };

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.CreateAsync(request, _ownerId));
    }

    [Fact]
    public async Task CreateAsync_WhenAssignedUserMissing_ThrowsNotFoundException()
    {
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = _ownerId };
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { question });
        _userRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<User>());

        var request = new CreateSurveyRequest
        {
            Title = "x",
            QuestionIds = new List<Guid> { question.Id },
            AssignedUserIds = new List<Guid> { Guid.NewGuid() },
        };

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.CreateAsync(request, _ownerId));
        _surveyRepository.Verify(r => r.AddAsync(It.IsAny<Survey>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_WhenValid_BatchLoadsQuestionsAndUsersAndSaves()
    {
        SetUpAddAsyncCapture();
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = _ownerId };
        var user = new User { Id = Guid.NewGuid(), Email = "user@user.com" };
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { question });
        _userRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<User> { user });

        var request = new CreateSurveyRequest
        {
            Title = "Yeni Anket",
            QuestionIds = new List<Guid> { question.Id },
            AssignedUserIds = new List<Guid> { user.Id },
        };

        var result = await _sut.CreateAsync(request, _ownerId);

        Assert.Equal("Yeni Anket", result.Title);
        _surveyRepository.Verify(r => r.AddAsync(It.Is<Survey>(s => s.OwnerId == _ownerId)), Times.Once);
        _surveyRepository.Verify(r => r.AddSurveyQuestion(It.Is<SurveyQuestion>(sq => sq.QuestionId == question.Id && sq.Order == 1)), Times.Once);
        _surveyRepository.Verify(r => r.AddAssignment(It.Is<SurveyAssignment>(a => a.UserId == user.Id && !a.IsCompleted)), Times.Once);
        _surveyRepository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenAdminUpdatesAnotherUsersSurvey_ChecksOwnerQuestionsAndSkipsResponseQueryWhenNoNewUsers()
    {
        var survey = CreateSurvey(_ownerId);
        var ownerQuestion = new Question { Id = Guid.NewGuid(), Text = "Sahip Sorusu", OwnerId = _ownerId };
        survey.SurveyQuestions = new List<SurveyQuestion> { new() { SurveyId = survey.Id, QuestionId = ownerQuestion.Id, Question = ownerQuestion, Order = 1 } };

        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { ownerQuestion });

        var request = new UpdateSurveyRequest
        {
            Title = "Admin Kapattı",
            IsActive = false,
            StartDate = survey.StartDate,
            EndDate = survey.EndDate,
            QuestionIds = new List<Guid> { ownerQuestion.Id },
            AssignedUserIds = new List<Guid>(),
        };

        var result = await _sut.UpdateAsync(survey.Id, request, _otherUserId, isAdmin: true);

        Assert.False(result.IsActive);
        _responseRepository.Verify(r => r.GetLastAnsweredAtByUsersAsync(It.IsAny<Guid>(), It.IsAny<IEnumerable<Guid>>()), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_WhenReassigningUserWithPriorResponses_MarksNewAssignmentAsCompleted()
    {
        var survey = CreateSurvey(_ownerId);
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = _ownerId };
        var reassignedUser = new User { Id = Guid.NewGuid(), Email = "reassigned@user.com" };
        var lastAnsweredAt = DateTime.UtcNow.AddDays(-1);

        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { question });
        _userRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<User> { reassignedUser });
        _responseRepository.Setup(r => r.GetLastAnsweredAtByUsersAsync(survey.Id, It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new Dictionary<Guid, DateTime> { { reassignedUser.Id, lastAnsweredAt } });

        var request = new UpdateSurveyRequest
        {
            Title = "Güncellenmiş",
            StartDate = survey.StartDate,
            EndDate = survey.EndDate,
            QuestionIds = new List<Guid> { question.Id },
            AssignedUserIds = new List<Guid> { reassignedUser.Id },
        };

        await _sut.UpdateAsync(survey.Id, request, _ownerId, isAdmin: false);

        _surveyRepository.Verify(r => r.AddAssignment(It.Is<SurveyAssignment>(
            a => a.UserId == reassignedUser.Id && a.IsCompleted && a.CompletedAt == lastAnsweredAt)), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_WhenOwnedByAnotherUserAndCallerNotAdmin_ThrowsNotFoundException()
    {
        var survey = CreateSurvey(_ownerId);
        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.DeleteAsync(survey.Id, _otherUserId, isAdmin: false));
        _surveyRepository.Verify(r => r.Remove(It.IsAny<Survey>()), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_WhenOwnedByAnotherUserButCallerIsAdmin_RemovesAndSaves()
    {
        var survey = CreateSurvey(_ownerId);
        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);

        await _sut.DeleteAsync(survey.Id, _otherUserId, isAdmin: true);

        _surveyRepository.Verify(r => r.Remove(survey), Times.Once);
        _surveyRepository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task GetReportAsync_GroupsBySubmissionIdPreservingMultipleDeletedUsersFreeTextAnswers()
    {
        var survey = CreateSurvey(_ownerId);
        var freeQuestion = new Question { Id = Guid.NewGuid(), Text = "Yorumunuz?", Type = QuestionType.FreeText };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { Id = Guid.NewGuid(), SurveyId = survey.Id, QuestionId = freeQuestion.Id, Question = freeQuestion, Order = 1 }
        };

        var sub1 = Guid.NewGuid();
        var sub2 = Guid.NewGuid();
        var responses = new List<SurveyResponse>
        {
            new() { SurveyId = survey.Id, SubmissionId = sub1, UserId = null, RespondentToken = null, QuestionId = freeQuestion.Id, TextValue = "Birinci yanıt" },
            new() { SurveyId = survey.Id, SubmissionId = sub2, UserId = null, RespondentToken = null, QuestionId = freeQuestion.Id, TextValue = "İkinci yanıt" },
        };

        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);
        _responseRepository.Setup(r => r.GetBySurveyIdAsync(survey.Id)).ReturnsAsync(responses);

        var report = await _sut.GetReportAsync(survey.Id, _ownerId, isAdmin: false);

        Assert.Equal(2, report.TotalRespondents);
        Assert.Equal(2, report.QuestionSummaries[0].UserAnswers.Count);
        Assert.Contains(report.QuestionSummaries[0].UserAnswers, a => a.AnswerText == "Birinci yanıt");
        Assert.Contains(report.QuestionSummaries[0].UserAnswers, a => a.AnswerText == "İkinci yanıt");
    }

    [Fact]
    public async Task GetReportAsync_IncludesResponsesForQuestionRemovedFromSurvey()
    {
        var survey = CreateSurvey(_ownerId);
        var currentQuestion = new Question { Id = Guid.NewGuid(), Text = "Güncel Soru" };
        survey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { SurveyId = survey.Id, QuestionId = currentQuestion.Id, Question = currentQuestion, Order = 1 },
        };

        var removedQuestion = new Question { Id = Guid.NewGuid(), Text = "Anketten Çıkarılan Soru" };
        var user = new User { Id = Guid.NewGuid(), Email = "user@user.com" };
        var option = new AnswerOption { Id = Guid.NewGuid(), Text = "Evet" };
        var responseForRemovedQuestion = new SurveyResponse
        {
            SurveyId = survey.Id,
            SubmissionId = Guid.NewGuid(),
            UserId = user.Id,
            User = user,
            QuestionId = removedQuestion.Id,
            Question = removedQuestion,
            SelectedOptionId = option.Id,
            SelectedOption = option,
        };

        _surveyRepository.Setup(r => r.GetByIdAsync(survey.Id)).ReturnsAsync(survey);
        _responseRepository.Setup(r => r.GetBySurveyIdAsync(survey.Id)).ReturnsAsync(new List<SurveyResponse> { responseForRemovedQuestion });

        var report = await _sut.GetReportAsync(survey.Id, _ownerId, isAdmin: false);

        Assert.Equal(2, report.QuestionSummaries.Count);
        Assert.Equal(1, report.TotalRespondents);
        var removedSummary = report.QuestionSummaries.Single(q => q.QuestionId == removedQuestion.Id);
        Assert.True(removedSummary.IsRemovedFromSurvey);
        Assert.Equal("Anketten Çıkarılan Soru", removedSummary.QuestionText);
        Assert.Single(removedSummary.UserAnswers);
    }

    [Fact]
    public async Task GetPagedAsync_ReturnsMappedPagedResult()
    {
        var survey = CreateSurvey(_ownerId);
        _surveyRepository.Setup(r => r.GetPagedForUserAsync(_ownerId, 1, 10)).ReturnsAsync((new List<Survey> { survey }, 3));

        var result = await _sut.GetPagedAsync(1, 10, _ownerId);

        Assert.Single(result.Items);
        Assert.Equal(3, result.TotalCount);
    }

    [Fact]
    public async Task CreateAndUpdateAsync_PreservesIsRequiredFlagsFromQuestionsInput()
    {
        SetUpAddAsyncCapture();
        var requiredQ = new Question { Id = Guid.NewGuid(), Text = "Zorunlu Soru", OwnerId = _ownerId };
        var optionalQ = new Question { Id = Guid.NewGuid(), Text = "Opsiyonel Soru", OwnerId = _ownerId };
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { requiredQ, optionalQ });

        var createRequest = new CreateSurveyRequest
        {
            Title = "Karma Anket",
            Questions = new List<SurveyQuestionInputDto>
            {
                new() { QuestionId = requiredQ.Id, IsRequired = true },
                new() { QuestionId = optionalQ.Id, IsRequired = false },
            },
        };

        var created = await _sut.CreateAsync(createRequest, _ownerId);

        Assert.Equal("Karma Anket", created.Title);
        _surveyRepository.Verify(r => r.AddSurveyQuestion(It.Is<SurveyQuestion>(
            sq => sq.QuestionId == requiredQ.Id && sq.Order == 1 && sq.IsRequired)), Times.Once);
        _surveyRepository.Verify(r => r.AddSurveyQuestion(It.Is<SurveyQuestion>(
            sq => sq.QuestionId == optionalQ.Id && sq.Order == 2 && !sq.IsRequired)), Times.Once);

        var existingSurvey = CreateSurvey(_ownerId);
        existingSurvey.SurveyQuestions = new List<SurveyQuestion>
        {
            new() { Id = Guid.NewGuid(), SurveyId = existingSurvey.Id, QuestionId = requiredQ.Id, Question = requiredQ, Order = 1, IsRequired = true },
        };
        _surveyRepository.Setup(r => r.GetByIdAsync(existingSurvey.Id)).ReturnsAsync(existingSurvey);

        var updateRequest = new UpdateSurveyRequest
        {
            Title = "Karma Anket",
            StartDate = existingSurvey.StartDate,
            EndDate = existingSurvey.EndDate,
            Questions = new List<SurveyQuestionInputDto>
            {
                new() { QuestionId = requiredQ.Id, IsRequired = false },
            },
        };

        await _sut.UpdateAsync(existingSurvey.Id, updateRequest, _ownerId, isAdmin: false);

        _surveyRepository.Verify(r => r.AddSurveyQuestion(It.Is<SurveyQuestion>(
            sq => sq.SurveyId == existingSurvey.Id && sq.QuestionId == requiredQ.Id && !sq.IsRequired)), Times.Once);
    }

    [Fact]
    public async Task CreateAsync_WhenStandardUserReachesQuota_ThrowsBadRequestExceptionButAdminIsExempt()
    {
        SetUpAddAsyncCapture();
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = _ownerId };
        _questionRepository.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new List<Question> { question });
        _surveyRepository.Setup(r => r.CountOwnedByUserAsync(_ownerId)).ReturnsAsync(SurveyService.MaxSurveysPerUser);

        var request = new CreateSurveyRequest { Title = "Fazla Anket", QuestionIds = new List<Guid> { question.Id } };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateAsync(request, _ownerId, isAdmin: false));
        _surveyRepository.Verify(r => r.AddAsync(It.IsAny<Survey>()), Times.Never);

        var adminResult = await _sut.CreateAsync(request, _ownerId, isAdmin: true);
        Assert.Equal("Fazla Anket", adminResult.Title);
    }
}
