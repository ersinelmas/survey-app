using FluentValidation;
using SurveyApp.Application.DTOs.AnswerTemplates;

namespace SurveyApp.Application.Validators;

public class UpdateAnswerTemplateRequestValidator : AbstractValidator<UpdateAnswerTemplateRequest>
{
    public UpdateAnswerTemplateRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Şablon adı boş olamaz.")
            .MaximumLength(200).WithMessage("Şablon adı 200 karakterden uzun olamaz.");

        RuleFor(x => x.Options)
            .NotNull().WithMessage("Şık listesi boş olamaz.")
            .Must(o => o is not null && o.Count >= 2 && o.Count <= 10)
            .WithMessage("Şık sayısı 2 ile 10 arasında olmalıdır.");

        RuleFor(x => x.Options)
            .Must(o => o is null || o.Select(option => (option?.Text ?? string.Empty).Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase).Count() == o.Count)
            .WithMessage("Aynı şablonda aynı metne sahip iki şık olamaz.");

        RuleForEach(x => x.Options)
            .NotNull().WithMessage("Şık bilgisi boş olamaz.")
            .ChildRules(option =>
            {
                option.RuleFor(o => o.Text)
                    .NotEmpty().WithMessage("Şık metni boş olamaz.")
                    .MaximumLength(200).WithMessage("Şık metni 200 karakterden uzun olamaz.");
            });
    }
}
