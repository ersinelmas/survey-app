using FluentValidation;
using SurveyApp.Application.DTOs.Auth;

namespace SurveyApp.Application.Validators;

public class RefreshRequestValidator : AbstractValidator<RefreshRequest>
{
    public RefreshRequestValidator()
    {
        RuleFor(x => x.RefreshToken)
            .MaximumLength(512).WithMessage("Refresh token geçersiz.")
            .When(x => !string.IsNullOrEmpty(x.RefreshToken));
    }
}
