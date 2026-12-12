using FluentValidation;
using SurveyApp.Application.DTOs.Auth;

namespace SurveyApp.Application.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email boş olamaz.")
            .MaximumLength(254).WithMessage("Email adresi 254 karakterden uzun olamaz.")
            .EmailAddress().WithMessage("Geçerli bir email adresi girin.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Şifre boş olamaz.")
            .MinimumLength(8).WithMessage("Şifre en az 8 karakter olmalıdır.")
            .MaximumLength(72).WithMessage("Şifre en fazla 72 karakter olmalıdır.");

        RuleFor(x => x.AcceptLegalTerms)
            .Equal(true).WithMessage("Devam etmek için Kullanım Koşulları ve Gizlilik Politikası'nı kabul etmelisiniz.");
    }
}
