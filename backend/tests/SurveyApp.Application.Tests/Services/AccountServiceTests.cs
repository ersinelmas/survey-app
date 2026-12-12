using Moq;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Interfaces;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Enums;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class AccountServiceTests
{
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly Mock<ISurveyRepository> _surveyRepository = new();
    private readonly Mock<IQuestionRepository> _questionRepository = new();
    private readonly Mock<IAnswerTemplateRepository> _answerTemplateRepository = new();
    private readonly Mock<ISurveyResponseRepository> _responseRepository = new();
    private readonly Mock<ISurveyAssignmentRepository> _assignmentRepository = new();
    private readonly Mock<IPasswordHasher> _passwordHasher = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly AccountService _sut;

    public AccountServiceTests()
    {
        _unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<Task>, CancellationToken>((action, _) => action());

        _sut = new AccountService(
            _userRepository.Object,
            _surveyRepository.Object,
            _questionRepository.Object,
            _answerTemplateRepository.Object,
            _responseRepository.Object,
            _assignmentRepository.Object,
            _passwordHasher.Object,
            _unitOfWork.Object);
    }

    [Fact]
    public async Task DeleteOwnAccountAsync_WithWrongPassword_ThrowsBadRequestException()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "user@test.com", PasswordHash = "hash" };
        _userRepository.Setup(r => r.GetByIdAsync(user.Id)).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("wrong", "hash")).Returns(false);

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.DeleteOwnAccountAsync(user.Id, "wrong"));
        _unitOfWork.Verify(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task DeleteOwnAccountAsync_WhenLastAdmin_ThrowsConflictException()
    {
        var admin = new User { Id = Guid.NewGuid(), Email = "admin@test.com", PasswordHash = "hash", IsAdmin = true };
        _userRepository.Setup(r => r.GetByIdAsync(admin.Id)).ReturnsAsync(admin);
        _passwordHasher.Setup(p => p.Verify("pass", "hash")).Returns(true);
        _userRepository.Setup(r => r.CountAdminsAsync()).ReturnsAsync(1);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.DeleteOwnAccountAsync(admin.Id, "pass"));
        _userRepository.Verify(r => r.Remove(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task DeleteOwnAccountAsync_WhenOwnedQuestionUsedInOtherUsersSurvey_ThrowsConflictException()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "user@test.com", PasswordHash = "hash" };
        var question = new Question { Id = Guid.NewGuid(), Text = "Paylaşılan Soru", OwnerId = user.Id };

        _userRepository.Setup(r => r.GetByIdAsync(user.Id)).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("pass", "hash")).Returns(true);
        _surveyRepository.Setup(r => r.GetOwnedByUserAsync(user.Id)).ReturnsAsync(new List<Survey>());
        _questionRepository.Setup(r => r.GetOwnedByUserAsync(user.Id)).ReturnsAsync(new List<Question> { question });
        _questionRepository.Setup(r => r.IsUsedInOtherUsersSurveyAsync(question.Id, user.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.DeleteOwnAccountAsync(user.Id, "pass"));
        _userRepository.Verify(r => r.Remove(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task DeleteOwnAccountAsync_WhenValid_DeletesOwnedResourcesInOrderInsideTransaction()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "user@test.com", PasswordHash = "hash" };
        var survey = new Survey { Id = Guid.NewGuid(), Title = "Anket", OwnerId = user.Id };
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru", OwnerId = user.Id };
        var template = new AnswerTemplate { Id = Guid.NewGuid(), Name = "Şablon", OwnerId = user.Id };

        _userRepository.Setup(r => r.GetByIdAsync(user.Id)).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("pass", "hash")).Returns(true);
        _surveyRepository.Setup(r => r.GetOwnedByUserAsync(user.Id)).ReturnsAsync(new List<Survey> { survey });
        _questionRepository.Setup(r => r.GetOwnedByUserAsync(user.Id)).ReturnsAsync(new List<Question> { question });
        _questionRepository.Setup(r => r.IsUsedInOtherUsersSurveyAsync(question.Id, user.Id)).ReturnsAsync(false);
        _responseRepository.Setup(r => r.IsQuestionUsedInAnyResponseAsync(question.Id)).ReturnsAsync(false);
        _answerTemplateRepository.Setup(r => r.GetOwnedByUserAsync(user.Id)).ReturnsAsync(new List<AnswerTemplate> { template });
        _answerTemplateRepository.Setup(r => r.IsUsedInOtherUsersOrDefaultQuestionAsync(template.Id, user.Id)).ReturnsAsync(false);

        await _sut.DeleteOwnAccountAsync(user.Id, "pass");

        _surveyRepository.Verify(r => r.Remove(survey), Times.Once);
        _questionRepository.Verify(r => r.Remove(question), Times.Once);
        _answerTemplateRepository.Verify(r => r.Remove(template), Times.Once);
        _userRepository.Verify(r => r.Remove(user), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Exactly(4));
    }

    [Fact]
    public async Task GetDataExportAsync_ReturnsAllOwnedDataAndGroupedResponses()
    {
        var userId = Guid.NewGuid();
        var acceptedAt = new DateTime(2026, 12, 12, 18, 0, 0, DateTimeKind.Utc);
        var user = new User { Id = userId, Email = "user@test.com", IsAdmin = false, LegalAcceptedAt = acceptedAt, LegalAcceptedVersion = "2026-12-12" };
        var survey = new Survey { Id = Guid.NewGuid(), Title = "Anketim", OwnerId = userId };
        var question = new Question { Id = Guid.NewGuid(), Text = "Soru 1", Type = QuestionType.FreeText, OwnerId = userId };
        var template = new AnswerTemplate
        {
            Id = Guid.NewGuid(),
            Name = "Evet/Hayır",
            OwnerId = userId,
            Options = new List<AnswerOption> { new() { Id = Guid.NewGuid(), Text = "Evet", Order = 1 } }
        };

        var submissionId = Guid.NewGuid();
        var otherSurvey = new Survey { Id = Guid.NewGuid(), Title = "Diğer Anket" };
        var multiQuestion = new Question { Id = Guid.NewGuid(), Text = "Çoklu Soru", Type = QuestionType.MultipleChoice };
        var opt1 = new AnswerOption { Id = Guid.NewGuid(), Text = "A", Order = 1 };
        var opt2 = new AnswerOption { Id = Guid.NewGuid(), Text = "B", Order = 2 };

        var myResponses = new List<SurveyResponse>
        {
            new() { SubmissionId = submissionId, SurveyId = otherSurvey.Id, Survey = otherSurvey, QuestionId = multiQuestion.Id, Question = multiQuestion, SelectedOptionId = opt2.Id, SelectedOption = opt2, AnsweredAt = DateTime.UtcNow },
            new() { SubmissionId = submissionId, SurveyId = otherSurvey.Id, Survey = otherSurvey, QuestionId = multiQuestion.Id, Question = multiQuestion, SelectedOptionId = opt1.Id, SelectedOption = opt1, AnsweredAt = DateTime.UtcNow },
        };

        _userRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(user);
        _surveyRepository.Setup(r => r.GetOwnedByUserAsync(userId)).ReturnsAsync(new List<Survey> { survey });
        _questionRepository.Setup(r => r.GetOwnedByUserAsync(userId)).ReturnsAsync(new List<Question> { question });
        _answerTemplateRepository.Setup(r => r.GetOwnedByUserAsync(userId)).ReturnsAsync(new List<AnswerTemplate> { template });
        _responseRepository.Setup(r => r.GetByUserIdAsync(userId)).ReturnsAsync(myResponses);
        _assignmentRepository.Setup(r => r.GetByUserIdAsync(userId)).ReturnsAsync(new List<SurveyAssignment>());

        var export = await _sut.GetDataExportAsync(userId);

        Assert.Equal("user@test.com", export.Account.Email);
        Assert.Equal(acceptedAt, export.Account.LegalAcceptedAt);
        Assert.Equal("2026-12-12", export.Account.LegalAcceptedVersion);
        Assert.Single(export.OwnedSurveys);
        Assert.Single(export.OwnedQuestions);
        Assert.Single(export.OwnedAnswerTemplates);
        Assert.Single(export.MyResponses);
        Assert.Equal("A, B", export.MyResponses[0].Answer);
    }
}
