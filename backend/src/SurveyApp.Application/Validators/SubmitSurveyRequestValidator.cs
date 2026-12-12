using FluentValidation;
using SurveyApp.Application.DTOs.SurveyFilling;

namespace SurveyApp.Application.Validators;

public class SubmitSurveyRequestValidator : AbstractValidator<SubmitSurveyRequest>
{
    public SubmitSurveyRequestValidator()
    {
        RuleFor(x => x.Answers)
            .NotNull().WithMessage("Cevap listesi boş olamaz.")
            .NotEmpty().WithMessage("En az bir cevap gönderilmelidir.");

        RuleForEach(x => x.Answers)
            .NotNull().WithMessage("Cevap bilgisi boş olamaz.")
            .SetValidator(new SubmitAnswerDtoValidator());
    }
}

public class SubmitPublicSurveyRequestValidator : AbstractValidator<SubmitPublicSurveyRequest>
{
    public SubmitPublicSurveyRequestValidator()
    {
        RuleFor(x => x.Answers)
            .NotNull().WithMessage("Cevap listesi boş olamaz.")
            .NotEmpty().WithMessage("En az bir cevap gönderilmelidir.");

        RuleFor(x => x.RespondentToken)
            .MaximumLength(128).WithMessage("Katılımcı belirteci 128 karakterden uzun olamaz.")
            .When(x => !string.IsNullOrEmpty(x.RespondentToken));

        RuleForEach(x => x.Answers)
            .NotNull().WithMessage("Cevap bilgisi boş olamaz.")
            .SetValidator(new SubmitAnswerDtoValidator());
    }
}

public class SubmitAnswerDtoValidator : AbstractValidator<SubmitAnswerDto>
{
    public SubmitAnswerDtoValidator()
    {
        RuleFor(a => a.QuestionId).NotEmpty().WithMessage("Soru ID boş olamaz.");

        RuleFor(a => a)
            .Must(a => (a.SelectedOptionIds?.Count ?? 0) > 0 || !string.IsNullOrWhiteSpace(a.TextValue))
            .WithMessage("Bir cevap girilmelidir.");

        RuleFor(a => a.TextValue)
            .MaximumLength(1000).WithMessage("Cevap metni 1000 karakterden uzun olamaz.");
    }
}
