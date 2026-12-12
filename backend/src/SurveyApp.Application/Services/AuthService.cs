using System.Security.Cryptography;
using System.Text;
using SurveyApp.Application.DTOs.Auth;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Interfaces;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;

namespace SurveyApp.Application.Services;

public class AuthService
{
    public const string CurrentLegalVersion = "2026-12-12";

    private const int MaxFailedLoginAttempts = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan RefreshReuseGracePeriod = TimeSpan.FromSeconds(5);
    private const string DummyPasswordHash = "$2a$11$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private readonly IUserRepository _userRepository;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    private readonly IUnitOfWork _unitOfWork;
    private readonly int _refreshTokenExpiryDays;
    private readonly bool _registrationEnabled;

    public AuthService(
        IUserRepository userRepository,
        IRefreshTokenRepository refreshTokenRepository,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator,
        IUnitOfWork unitOfWork,
        int refreshTokenExpiryDays,
        bool registrationEnabled = true)
    {
        _userRepository = userRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
        _unitOfWork = unitOfWork;
        _refreshTokenExpiryDays = refreshTokenExpiryDays;
        _registrationEnabled = registrationEnabled;
    }

    public async Task<AuthTokenResult> RegisterAsync(RegisterRequest request)
    {
        if (!_registrationEnabled)
            throw new ForbiddenAccessException("Yeni üye kaydı şu anda kapalıdır.");

        if (!request.AcceptLegalTerms)
            throw new BadRequestException("Devam etmek için Kullanım Koşulları ve Gizlilik Politikası'nı kabul etmelisiniz.");

        var normalizedEmail = NormalizeEmail(request.Email);
        var existingUser = await _userRepository.GetByEmailAsync(normalizedEmail);
        if (existingUser is not null)
            throw new ConflictException("Bu email adresi zaten kayıtlı.");

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = normalizedEmail,
            PasswordHash = _passwordHasher.Hash(request.Password),
            LegalAcceptedAt = DateTime.UtcNow,
            LegalAcceptedVersion = CurrentLegalVersion
        };

        AuthTokenResult result = null!;
        await _unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await _userRepository.AddAsync(user);
            result = await StageAndSaveTokensAsync(user);
        });

        return result;
    }

    public async Task<AuthTokenResult> LoginAsync(LoginRequest request)
    {
        var normalizedEmail = NormalizeEmail(request.Email);
        var user = await _userRepository.GetByEmailAsync(normalizedEmail);

        if (user is not null && user.LockedUntil is not null && user.LockedUntil > DateTime.UtcNow)
            throw new UnauthorizedException("Çok sayıda başarısız giriş denemesi nedeniyle hesabınız geçici olarak kilitlendi. Lütfen daha sonra tekrar deneyin.");

        var passwordValid = user is not null
            ? _passwordHasher.Verify(request.Password, user.PasswordHash)
            : _passwordHasher.Verify(request.Password, DummyPasswordHash) && false;

        if (user is null || !passwordValid)
        {
            if (user is not null)
                await RegisterFailedLoginAsync(user);

            throw new UnauthorizedException("Email veya şifre hatalı.");
        }

        if (user.FailedLoginAttempts > 0 || user.LockedUntil is not null)
        {
            user.FailedLoginAttempts = 0;
            user.LockedUntil = null;
        }

        await _refreshTokenRepository.DeleteExpiredForUserAsync(user.Id, DateTime.UtcNow);
        return await StageAndSaveTokensAsync(user);
    }

    private async Task RegisterFailedLoginAsync(User user)
    {
        user.FailedLoginAttempts++;
        if (user.FailedLoginAttempts >= MaxFailedLoginAttempts)
        {
            user.LockedUntil = DateTime.UtcNow.Add(LockoutDuration);
            user.FailedLoginAttempts = 0;
        }

        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<AuthTokenResult> RefreshAsync(string rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");

        var now = DateTime.UtcNow;
        var tokenHash = HashToken(rawRefreshToken);
        var existingToken = await _refreshTokenRepository.GetByTokenAsync(tokenHash);

        if (existingToken is null)
            throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");

        if (existingToken.RevokedAt is not null)
        {
            if (now - existingToken.RevokedAt.Value > RefreshReuseGracePeriod)
            {
                await _refreshTokenRepository.RevokeAllForUserAsync(existingToken.UserId);
                await _unitOfWork.SaveChangesAsync();
            }

            throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");
        }

        if (existingToken.ExpiresAt <= now)
            throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");

        var user = await _userRepository.GetByIdAsync(existingToken.UserId)
            ?? throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");

        if (user.LockedUntil is not null && user.LockedUntil > now)
            throw new UnauthorizedException("Hesabınız geçici olarak kilitlenmiştir.");

        AuthTokenResult result = null!;
        await _unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            var claimed = await _refreshTokenRepository.TryRevokeAsync(existingToken.Id, now);
            if (!claimed)
                throw new UnauthorizedException("Refresh token geçersiz veya süresi dolmuş.");

            await _refreshTokenRepository.DeleteExpiredForUserAsync(user.Id, now);
            result = await StageAndSaveTokensAsync(user);
        });

        return result;
    }

    public async Task<AuthTokenResult> ChangePasswordAsync(Guid userId, ChangePasswordRequest request)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new NotFoundException("Kullanıcı bulunamadı.");

        if (!_passwordHasher.Verify(request.CurrentPassword, user.PasswordHash))
            throw new BadRequestException("Mevcut şifre hatalı.");

        AuthTokenResult result = null!;
        await _unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            user.PasswordHash = _passwordHasher.Hash(request.NewPassword);
            await _refreshTokenRepository.RevokeAllForUserAsync(userId);
            await _refreshTokenRepository.DeleteExpiredForUserAsync(userId, DateTime.UtcNow);
            result = await StageAndSaveTokensAsync(user);
        });

        return result;
    }

    public async Task LogoutAsync(string? rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return;

        var tokenHash = HashToken(rawRefreshToken);
        var existingToken = await _refreshTokenRepository.GetByTokenAsync(tokenHash);
        if (existingToken is null || existingToken.RevokedAt is not null)
            return;

        await _refreshTokenRepository.TryRevokeAsync(existingToken.Id, DateTime.UtcNow);
    }

    private async Task<AuthTokenResult> StageAndSaveTokensAsync(User user)
    {
        var accessToken = _jwtTokenGenerator.GenerateToken(user);
        var rawRefreshToken = GenerateSecureToken();

        var refreshToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            Token = HashToken(rawRefreshToken),
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(_refreshTokenExpiryDays)
        };

        await _refreshTokenRepository.AddAsync(refreshToken);
        await _unitOfWork.SaveChangesAsync();

        return new AuthTokenResult
        {
            Token = accessToken,
            RefreshToken = rawRefreshToken,
            Email = user.Email,
            IsAdmin = user.IsAdmin
        };
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public static string HashToken(string rawToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(bytes);
    }

    private static string GenerateSecureToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes);
    }
}
