using FluentValidation;
using SurveyApp.Application.DTOs.Surveys;

namespace SurveyApp.Application.Validators;

public class CreateSurveyRequestValidator : AbstractValidator<CreateSurveyRequest>
{
    public CreateSurveyRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Anket başlığı boş olamaz.")
            .MaximumLength(200).WithMessage("Anket başlığı 200 karakterden uzun olamaz.");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("Anket açıklaması 2000 karakterden uzun olamaz.");

        RuleFor(x => x.StartDate)
            .GreaterThanOrEqualTo(_ => DateTime.UtcNow.Date)
            .WithMessage("Başlangıç tarihi bugünden önce olamaz.");

        RuleFor(x => x.EndDate)
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("Bitiş tarihi, başlangıç tarihinden önce olamaz.")
            .GreaterThanOrEqualTo(_ => DateTime.UtcNow.Date)
            .WithMessage("Bitiş tarihi bugünden önce olamaz.");

        RuleFor(x => x.QuestionIds)
            .NotNull().WithMessage("Soru listesi boş olamaz.")
            .NotEmpty().WithMessage("En az bir soru seçilmelidir.")
            .Must(ids => ids is null || ids.Count <= 100).WithMessage("Bir ankette en fazla 100 soru olabilir.")
            .Must(ids => ids is null || ids.Distinct().Count() == ids.Count)
            .WithMessage("Aynı soru ankete birden fazla kez eklenemez.");

        RuleFor(x => x.AssignedUserIds)
            .Must(ids => ids is null || ids.Count <= 1000).WithMessage("Bir ankete en fazla 1000 kullanıcı atanabilir.")
            .Must(ids => ids is null || ids.Distinct().Count() == ids.Count)
            .WithMessage("Aynı kullanıcı ankete birden fazla kez atanamaz.");
    }
}
