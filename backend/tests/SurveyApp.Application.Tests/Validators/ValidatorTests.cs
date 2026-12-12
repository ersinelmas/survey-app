using SurveyApp.Application.DTOs.AnswerTemplates;
using SurveyApp.Application.DTOs.Auth;
using SurveyApp.Application.DTOs.Questions;
using SurveyApp.Application.DTOs.SurveyFilling;
using SurveyApp.Application.DTOs.Surveys;
using SurveyApp.Application.Validators;
using SurveyApp.Core.Enums;
using Xunit;

namespace SurveyApp.Application.Tests.Validators;

public class ValidatorTests
{
    [Fact]
    public void RegisterRequestValidator_Enforces8CharacterMinimumAnd72Max()
    {
        var validator = new RegisterRequestValidator();

        var tooShort = validator.Validate(new RegisterRequest { Email = "a@b.com", Password = "1234567", AcceptLegalTerms = true });
        Assert.False(tooShort.IsValid);

        var tooLong = validator.Validate(new RegisterRequest { Email = "a@b.com", Password = new string('a', 73), AcceptLegalTerms = true });
        Assert.False(tooLong.IsValid);

        var missingConsent = validator.Validate(new RegisterRequest { Email = "a@b.com", Password = "Password123", AcceptLegalTerms = false });
        Assert.False(missingConsent.IsValid);

        var valid = validator.Validate(new RegisterRequest { Email = "a@b.com", Password = "Password123", AcceptLegalTerms = true });
        Assert.True(valid.IsValid);
    }

    [Fact]
    public void ChangePasswordRequestValidator_Enforces8CharacterMinimum()
    {
        var validator = new ChangePasswordRequestValidator();

        var invalid = validator.Validate(new ChangePasswordRequest { CurrentPassword = "old", NewPassword = "short" });
        Assert.False(invalid.IsValid);

        var valid = validator.Validate(new ChangePasswordRequest { CurrentPassword = "oldpassword", NewPassword = "newpassword1" });
        Assert.True(valid.IsValid);
    }

    [Fact]
    public void AnswerTemplateValidators_HandleNullOptionsAndNullOptionTextWithoutThrowing()
    {
        var createValidator = new CreateAnswerTemplateRequestValidator();
        var updateValidator = new UpdateAnswerTemplateRequestValidator();

        var nullOptionsResult = createValidator.Validate(new CreateAnswerTemplateRequest { Name = "Test", Options = null! });
        Assert.False(nullOptionsResult.IsValid);

        var nullTextResult = updateValidator.Validate(new UpdateAnswerTemplateRequest
        {
            Name = "Test",
            Options = new List<UpdateAnswerOptionRequest>
            {
                new() { Text = null!, Order = 1 },
                new() { Text = "Evet", Order = 2 },
            }
        });
        Assert.False(nullTextResult.IsValid);
    }

    [Fact]
    public void CreateSurveyRequestValidator_RejectsDuplicateQuestionsAndDuplicateUsers()
    {
        var validator = new CreateSurveyRequestValidator();
        var qId = Guid.NewGuid();
        var uId = Guid.NewGuid();

        var result = validator.Validate(new CreateSurveyRequest
        {
            Title = "Test",
            StartDate = DateTime.UtcNow.Date,
            EndDate = DateTime.UtcNow.Date.AddDays(1),
            QuestionIds = new List<Guid> { qId, qId },
            AssignedUserIds = new List<Guid> { uId, uId }
        });

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateSurveyRequest.QuestionIds));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateSurveyRequest.AssignedUserIds));
    }

    [Fact]
    public void UpdateSurveyRequestValidator_AllowsEditingExpiredSurvey()
    {
        var validator = new UpdateSurveyRequestValidator();

        var result = validator.Validate(new UpdateSurveyRequest
        {
            Title = "Eski Anket (Pasifleştirildi)",
            StartDate = DateTime.UtcNow.Date.AddDays(-10),
            EndDate = DateTime.UtcNow.Date.AddDays(-2),
            IsActive = false,
            QuestionIds = new List<Guid> { Guid.NewGuid() }
        });

        Assert.True(result.IsValid);
    }

    [Fact]
    public void QuestionValidators_RequireTemplateForChoiceAndForbidTemplateForFreeText()
    {
        var validator = new CreateQuestionRequestValidator();

        var missingTemplate = validator.Validate(new CreateQuestionRequest
        {
            Text = "Seçim?",
            Type = QuestionType.MultipleChoice,
            AnswerTemplateId = null
        });
        Assert.False(missingTemplate.IsValid);

        var unexpectedTemplate = validator.Validate(new CreateQuestionRequest
        {
            Text = "Yorum?",
            Type = QuestionType.FreeText,
            AnswerTemplateId = Guid.NewGuid()
        });
        Assert.False(unexpectedTemplate.IsValid);
    }

    [Fact]
    public void SubmitPublicSurveyRequestValidator_EnforcesTextLengthAndTokenLength()
    {
        var validator = new SubmitPublicSurveyRequestValidator();

        var tooLongText = validator.Validate(new SubmitPublicSurveyRequest
        {
            RespondentToken = "valid-token",
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = Guid.NewGuid(), TextValue = new string('x', 1001) }
            }
        });
        Assert.False(tooLongText.IsValid);

        var tooLongToken = validator.Validate(new SubmitPublicSurveyRequest
        {
            RespondentToken = new string('t', 129),
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = Guid.NewGuid(), TextValue = "Tamam" }
            }
        });
        Assert.False(tooLongToken.IsValid);

        var valid = validator.Validate(new SubmitPublicSurveyRequest
        {
            RespondentToken = "valid-token",
            Answers = new List<SubmitAnswerDto>
            {
                new() { QuestionId = Guid.NewGuid(), TextValue = "Tamam" }
            }
        });
        Assert.True(valid.IsValid);
    }

    [Fact]
    public void SurveyValidators_ValidateQuestionsInputListWithIsRequiredAndRejectDuplicates()
    {
        var createValidator = new CreateSurveyRequestValidator();
        var updateValidator = new UpdateSurveyRequestValidator();
        var q1 = Guid.NewGuid();
        var q2 = Guid.NewGuid();

        var validCreate = createValidator.Validate(new CreateSurveyRequest
        {
            Title = "Test",
            StartDate = DateTime.UtcNow.Date,
            EndDate = DateTime.UtcNow.Date.AddDays(1),
            Questions = new List<SurveyQuestionInputDto>
            {
                new() { QuestionId = q1, IsRequired = true },
                new() { QuestionId = q2, IsRequired = false },
            }
        });
        Assert.True(validCreate.IsValid);

        var duplicateCreate = createValidator.Validate(new CreateSurveyRequest
        {
            Title = "Test",
            StartDate = DateTime.UtcNow.Date,
            EndDate = DateTime.UtcNow.Date.AddDays(1),
            Questions = new List<SurveyQuestionInputDto>
            {
                new() { QuestionId = q1, IsRequired = true },
                new() { QuestionId = q1, IsRequired = false },
            }
        });
        Assert.False(duplicateCreate.IsValid);

        var emptyGuidUpdate = updateValidator.Validate(new UpdateSurveyRequest
        {
            Title = "Test",
            StartDate = DateTime.UtcNow.Date,
            EndDate = DateTime.UtcNow.Date.AddDays(1),
            Questions = new List<SurveyQuestionInputDto>
            {
                new() { QuestionId = Guid.Empty, IsRequired = false },
            }
        });
        Assert.False(emptyGuidUpdate.IsValid);
    }
}
