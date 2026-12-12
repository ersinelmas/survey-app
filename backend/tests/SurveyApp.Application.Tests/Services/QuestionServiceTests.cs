using Moq;
using SurveyApp.Application.DTOs.Questions;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Enums;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class QuestionServiceTests
{
    private readonly Mock<IQuestionRepository> _questionRepository = new();
    private readonly Mock<IAnswerTemplateRepository> _answerTemplateRepository = new();
    private readonly Mock<ISurveyResponseRepository> _responseRepository = new();
    private readonly QuestionService _sut;
    private readonly Guid _ownerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public QuestionServiceTests()
    {
        _sut = new QuestionService(_questionRepository.Object, _answerTemplateRepository.Object, _responseRepository.Object);
        _responseRepository.Setup(r => r.IsQuestionUsedInAnyResponseAsync(It.IsAny<Guid>())).ReturnsAsync(false);
    }

    private static AnswerTemplate CreateTemplate(Guid? ownerId, string name = "Memnuniyet") =>
        new() { Id = Guid.NewGuid(), Name = name, OwnerId = ownerId };

    private static Question CreateQuestion(AnswerTemplate? template, Guid? ownerId, string text = "Hizmetten memnun kaldınız mı?", QuestionType type = QuestionType.SingleChoice) =>
        new() { Id = Guid.NewGuid(), Text = text, Type = type, AnswerTemplateId = template?.Id, AnswerTemplate = template, OwnerId = ownerId };

    [Fact]
    public async Task GetAllAsync_ReturnsMappedDtos()
    {
        var template = CreateTemplate(_ownerId);
        var question = CreateQuestion(template, _ownerId);
        _questionRepository.Setup(r => r.GetAllForUserAsync(_ownerId)).ReturnsAsync(new List<Question> { question });

        var result = await _sut.GetAllAsync(_ownerId);

        Assert.Single(result);
        Assert.Equal(question.Text, result[0].Text);
        Assert.Equal(template.Name, result[0].AnswerTemplateName);
        Assert.True(result[0].IsMine);
    }

    [Fact]
    public async Task GetByIdAsync_WhenOwnedByAnotherUserButCallerIsAdmin_ReturnsDto()
    {
        var question = CreateQuestion(CreateTemplate(_ownerId), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);

        var result = await _sut.GetByIdAsync(question.Id, _otherUserId, isAdmin: true);

        Assert.Equal(question.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdAsync_WhenOwnedByAnotherUser_ThrowsNotFoundException()
    {
        var question = CreateQuestion(CreateTemplate(_ownerId), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetByIdAsync(question.Id, _otherUserId));
    }

    [Fact]
    public async Task CreateAsync_WhenTemplateOwnedByAnotherUser_ThrowsNotFoundException()
    {
        var template = CreateTemplate(_otherUserId);
        _answerTemplateRepository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        await Assert.ThrowsAsync<NotFoundException>(
            () => _sut.CreateAsync(new CreateQuestionRequest { Text = "Soru", AnswerTemplateId = template.Id }, _ownerId));
    }

    [Fact]
    public async Task CreateAsync_WhenTemplateIsSystemDefault_AddsQuestionOwnedByCaller()
    {
        var template = CreateTemplate(null);
        _answerTemplateRepository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        var result = await _sut.CreateAsync(new CreateQuestionRequest { Text = "Yeni Soru", AnswerTemplateId = template.Id }, _ownerId);

        Assert.Equal("Yeni Soru", result.Text);
        Assert.True(result.IsMine);
        _questionRepository.Verify(r => r.AddAsync(It.Is<Question>(q => q.Text == "Yeni Soru" && q.OwnerId == _ownerId)), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenSystemDefaultAndCallerNotAdmin_ThrowsForbiddenAccessException()
    {
        var question = CreateQuestion(CreateTemplate(null), null);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);

        await Assert.ThrowsAsync<ForbiddenAccessException>(
            () => _sut.UpdateAsync(question.Id, new UpdateQuestionRequest { Text = "x", AnswerTemplateId = question.AnswerTemplateId }, _otherUserId, isAdmin: false));
    }

    [Fact]
    public async Task UpdateAsync_WhenAdminUpdatesAnotherUsersQuestionWithOwnersPrivateTemplate_Succeeds()
    {
        var oldTemplate = CreateTemplate(_ownerId, "Eski");
        var ownerNewTemplate = CreateTemplate(_ownerId, "Yeni");
        var question = CreateQuestion(oldTemplate, _ownerId, "Eski Metin");
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _answerTemplateRepository.Setup(r => r.GetByIdAsync(ownerNewTemplate.Id)).ReturnsAsync(ownerNewTemplate);

        var result = await _sut.UpdateAsync(
            question.Id,
            new UpdateQuestionRequest { Text = "Admin Düzenledi", Type = QuestionType.SingleChoice, AnswerTemplateId = ownerNewTemplate.Id },
            _otherUserId,
            isAdmin: true);

        Assert.Equal("Admin Düzenledi", result.Text);
        Assert.Equal(ownerNewTemplate.Id, result.AnswerTemplateId);
    }

    [Fact]
    public async Task UpdateAsync_WhenChangingTypeOnAlreadyAnsweredQuestion_ThrowsConflictException()
    {
        var template = CreateTemplate(_ownerId);
        var question = CreateQuestion(template, _ownerId, "Metin", QuestionType.SingleChoice);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _responseRepository.Setup(r => r.IsQuestionUsedInAnyResponseAsync(question.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(
            () => _sut.UpdateAsync(question.Id, new UpdateQuestionRequest
            {
                Text = "Metin",
                Type = QuestionType.MultipleChoice,
                AnswerTemplateId = template.Id
            }, _ownerId, isAdmin: false));

        Assert.Equal(QuestionType.SingleChoice, question.Type);
        _questionRepository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_WhenChangingTemplateOnAlreadyAnsweredQuestion_ThrowsConflictException()
    {
        var oldTemplate = CreateTemplate(_ownerId, "Eski Şablon");
        var newTemplate = CreateTemplate(_ownerId, "Yeni Şablon");
        var question = CreateQuestion(oldTemplate, _ownerId, "Metin");
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _answerTemplateRepository.Setup(r => r.GetByIdAsync(newTemplate.Id)).ReturnsAsync(newTemplate);
        _responseRepository.Setup(r => r.IsQuestionUsedInAnyResponseAsync(question.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(
            () => _sut.UpdateAsync(question.Id, new UpdateQuestionRequest { Text = "Metin", AnswerTemplateId = newTemplate.Id }, _ownerId, isAdmin: false));
    }

    [Fact]
    public async Task DeleteAsync_WhenUsedInSurvey_ThrowsConflictException()
    {
        var question = CreateQuestion(CreateTemplate(_ownerId), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _questionRepository.Setup(r => r.IsUsedInAnySurveyAsync(question.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.DeleteAsync(question.Id, _ownerId, isAdmin: false));
        _questionRepository.Verify(r => r.Remove(It.IsAny<Question>()), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_WhenQuestionHasHistoricalResponses_ThrowsConflictException()
    {
        var question = CreateQuestion(CreateTemplate(_ownerId), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _questionRepository.Setup(r => r.IsUsedInAnySurveyAsync(question.Id)).ReturnsAsync(false);
        _responseRepository.Setup(r => r.IsQuestionUsedInAnyResponseAsync(question.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.DeleteAsync(question.Id, _ownerId, isAdmin: false));
        _questionRepository.Verify(r => r.Remove(It.IsAny<Question>()), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_WhenNotUsed_RemovesAndSaves()
    {
        var question = CreateQuestion(CreateTemplate(_ownerId), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _questionRepository.Setup(r => r.IsUsedInAnySurveyAsync(question.Id)).ReturnsAsync(false);

        await _sut.DeleteAsync(question.Id, _ownerId, isAdmin: false);

        _questionRepository.Verify(r => r.Remove(question), Times.Once);
        _questionRepository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task SetIsDefaultAsync_WhenPublishingQuestionWithPrivateTemplate_ThrowsConflictException()
    {
        var privateTemplate = CreateTemplate(_ownerId);
        var question = CreateQuestion(privateTemplate, _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.SetIsDefaultAsync(question.Id, true, _ownerId, isAdmin: true));
    }

    [Fact]
    public async Task SetIsDefaultAsync_WhenUnpublishingQuestionUsedInOtherUsersSurvey_ThrowsConflictException()
    {
        var question = CreateQuestion(CreateTemplate(null), null);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);
        _questionRepository.Setup(r => r.IsUsedInOtherUsersSurveyAsync(question.Id, _ownerId)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.SetIsDefaultAsync(question.Id, false, _ownerId, isAdmin: true));
    }

    [Fact]
    public async Task SetIsDefaultAsync_WhenPublishingQuestionWithDefaultTemplate_SetsOwnerIdToNull()
    {
        var question = CreateQuestion(CreateTemplate(null), _ownerId);
        _questionRepository.Setup(r => r.GetByIdAsync(question.Id)).ReturnsAsync(question);

        var result = await _sut.SetIsDefaultAsync(question.Id, true, _ownerId, isAdmin: true);

        Assert.True(result.IsDefault);
        Assert.Null(question.OwnerId);
    }

    [Fact]
    public async Task CreateAsync_WhenStandardUserReachesQuota_ThrowsBadRequestExceptionButAdminIsExempt()
    {
        var template = CreateTemplate(null);
        _answerTemplateRepository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _questionRepository.Setup(r => r.CountOwnedByUserAsync(_ownerId)).ReturnsAsync(QuestionService.MaxQuestionsPerUser);

        var request = new CreateQuestionRequest { Text = "Fazla Soru", AnswerTemplateId = template.Id };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateAsync(request, _ownerId, isAdmin: false));
        _questionRepository.Verify(r => r.AddAsync(It.IsAny<Question>()), Times.Never);

        var adminResult = await _sut.CreateAsync(request, _ownerId, isAdmin: true);
        Assert.Equal("Fazla Soru", adminResult.Text);
    }
}
