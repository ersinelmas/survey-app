using Moq;
using SurveyApp.Application.DTOs.Auth;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Interfaces;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class AuthServiceTests
{
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly Mock<IRefreshTokenRepository> _refreshTokenRepository = new();
    private readonly Mock<IPasswordHasher> _passwordHasher = new();
    private readonly Mock<IJwtTokenGenerator> _jwtTokenGenerator = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<Task>, CancellationToken>((action, _) => action());

        _sut = new AuthService(
            _userRepository.Object,
            _refreshTokenRepository.Object,
            _passwordHasher.Object,
            _jwtTokenGenerator.Object,
            _unitOfWork.Object,
            refreshTokenExpiryDays: 7);

        _jwtTokenGenerator.Setup(j => j.GenerateToken(It.IsAny<User>())).Returns("fake-access-token");
    }

    [Fact]
    public async Task RegisterAsync_WithNewEmail_NormalizesEmailCreatesUserAndHashesRefreshToken()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("new@user.com")).ReturnsAsync((User?)null);
        _passwordHasher.Setup(p => p.Hash("Password1!")).Returns("hashed");

        var result = await _sut.RegisterAsync(new RegisterRequest { Email = "  New@User.com ", Password = "Password1!", AcceptLegalTerms = true });

        Assert.Equal("new@user.com", result.Email);
        Assert.Equal("fake-access-token", result.Token);
        Assert.NotEmpty(result.RefreshToken);
        _userRepository.Verify(r => r.AddAsync(It.Is<User>(u =>
            u.Email == "new@user.com" &&
            !u.IsAdmin &&
            u.LegalAcceptedAt != null &&
            u.LegalAcceptedVersion == AuthService.CurrentLegalVersion)), Times.Once);
        _refreshTokenRepository.Verify(
            r => r.AddAsync(It.Is<RefreshToken>(rt => rt.Token == AuthService.HashToken(result.RefreshToken))),
            Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_WithExistingEmail_ThrowsConflictException()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("taken@user.com")).ReturnsAsync(new User { Email = "taken@user.com" });

        await Assert.ThrowsAsync<ConflictException>(() =>
            _sut.RegisterAsync(new RegisterRequest { Email = "TAKEN@user.com", Password = "Password1!", AcceptLegalTerms = true }));

        _userRepository.Verify(r => r.AddAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_WithCorrectCredentials_ReturnsTokensAndResetsLockout()
    {
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "user@user.com",
            PasswordHash = "hashed",
            IsAdmin = true,
            FailedLoginAttempts = 3
        };
        _userRepository.Setup(r => r.GetByEmailAsync("user@user.com")).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("correct-password", "hashed")).Returns(true);

        var result = await _sut.LoginAsync(new LoginRequest { Email = " User@User.com ", Password = "correct-password" });

        Assert.True(result.IsAdmin);
        Assert.Equal("fake-access-token", result.Token);
        Assert.Equal(0, user.FailedLoginAttempts);
        Assert.Null(user.LockedUntil);
    }

    [Fact]
    public async Task LoginAsync_WithWrongPassword_IncrementsFailedAttemptsAndLocksAtFive()
    {
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "user@user.com",
            PasswordHash = "hashed",
            FailedLoginAttempts = 4
        };
        _userRepository.Setup(r => r.GetByEmailAsync("user@user.com")).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("wrong-password", "hashed")).Returns(false);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginRequest { Email = "user@user.com", Password = "wrong-password" }));

        Assert.Equal(0, user.FailedLoginAttempts);
        Assert.NotNull(user.LockedUntil);
        Assert.True(user.LockedUntil > DateTime.UtcNow);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task LoginAsync_WhenLockedOut_ThrowsUnauthorizedExceptionWithoutVerifyingPassword()
    {
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "user@user.com",
            PasswordHash = "hashed",
            LockedUntil = DateTime.UtcNow.AddMinutes(10)
        };
        _userRepository.Setup(r => r.GetByEmailAsync("user@user.com")).ReturnsAsync(user);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginRequest { Email = "user@user.com", Password = "any" }));

        _passwordHasher.Verify(p => p.Verify(It.IsAny<string>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task LoginAsync_WithUnknownEmail_PerformsDummyVerifyAndThrowsUnauthorizedException()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("nobody@user.com")).ReturnsAsync((User?)null);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginRequest { Email = "nobody@user.com", Password = "whatever" }));

        _passwordHasher.Verify(p => p.Verify("whatever", It.IsAny<string>()), Times.Once);
    }

    [Fact]
    public async Task RefreshAsync_WithValidToken_AtomicallyRevokesOldAndIssuesNewOne()
    {
        var userId = Guid.NewGuid();
        var rawToken = "valid-refresh-token";
        var tokenHash = AuthService.HashToken(rawToken);
        var existingToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            Token = tokenHash,
            UserId = userId,
            ExpiresAt = DateTime.UtcNow.AddDays(1),
            RevokedAt = null
        };
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(tokenHash)).ReturnsAsync(existingToken);
        _refreshTokenRepository.Setup(r => r.TryRevokeAsync(existingToken.Id, It.IsAny<DateTime>())).ReturnsAsync(true);
        _userRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(new User { Id = userId, Email = "user@user.com" });

        var result = await _sut.RefreshAsync(rawToken);

        Assert.NotEqual(rawToken, result.RefreshToken);
        _refreshTokenRepository.Verify(r => r.TryRevokeAsync(existingToken.Id, It.IsAny<DateTime>()), Times.Once);
        _refreshTokenRepository.Verify(r => r.AddAsync(It.IsAny<RefreshToken>()), Times.Once);
    }

    [Fact]
    public async Task RefreshAsync_WithExpiredToken_ThrowsUnauthorizedException()
    {
        var rawToken = "expired-token";
        var tokenHash = AuthService.HashToken(rawToken);
        var expiredToken = new RefreshToken
        {
            Token = tokenHash,
            UserId = Guid.NewGuid(),
            ExpiresAt = DateTime.UtcNow.AddDays(-1),
            RevokedAt = null
        };
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(tokenHash)).ReturnsAsync(expiredToken);

        await Assert.ThrowsAsync<UnauthorizedException>(() => _sut.RefreshAsync(rawToken));
    }

    [Fact]
    public async Task RefreshAsync_WithAlreadyRevokedTokenPastGracePeriod_RevokesAllUserTokens()
    {
        var userId = Guid.NewGuid();
        var rawToken = "reused-token";
        var tokenHash = AuthService.HashToken(rawToken);
        var revokedToken = new RefreshToken
        {
            Token = tokenHash,
            UserId = userId,
            ExpiresAt = DateTime.UtcNow.AddDays(1),
            RevokedAt = DateTime.UtcNow.AddMinutes(-5)
        };
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(tokenHash)).ReturnsAsync(revokedToken);

        await Assert.ThrowsAsync<UnauthorizedException>(() => _sut.RefreshAsync(rawToken));

        _refreshTokenRepository.Verify(r => r.RevokeAllForUserAsync(userId), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RefreshAsync_WhenUserIsLockedOut_ThrowsUnauthorizedException()
    {
        var userId = Guid.NewGuid();
        var rawToken = "valid-token";
        var tokenHash = AuthService.HashToken(rawToken);
        var existingToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            Token = tokenHash,
            UserId = userId,
            ExpiresAt = DateTime.UtcNow.AddDays(1),
            RevokedAt = null
        };
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(tokenHash)).ReturnsAsync(existingToken);
        _userRepository.Setup(r => r.GetByIdAsync(userId)).ReturnsAsync(new User
        {
            Id = userId,
            Email = "locked@user.com",
            LockedUntil = DateTime.UtcNow.AddMinutes(5)
        });

        await Assert.ThrowsAsync<UnauthorizedException>(() => _sut.RefreshAsync(rawToken));
        _refreshTokenRepository.Verify(r => r.TryRevokeAsync(It.IsAny<Guid>(), It.IsAny<DateTime>()), Times.Never);
    }

    [Fact]
    public async Task RefreshAsync_WithUnknownToken_ThrowsUnauthorizedException()
    {
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync((RefreshToken?)null);

        await Assert.ThrowsAsync<UnauthorizedException>(() => _sut.RefreshAsync("unknown-token"));
    }

    [Fact]
    public async Task ChangePasswordAsync_WithWrongCurrentPassword_ThrowsBadRequestException()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "user@user.com", PasswordHash = "old-hash" };
        _userRepository.Setup(r => r.GetByIdAsync(user.Id)).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("wrong", "old-hash")).Returns(false);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.ChangePasswordAsync(user.Id, new ChangePasswordRequest { CurrentPassword = "wrong", NewPassword = "NewPassword1!" }));

        _refreshTokenRepository.Verify(r => r.RevokeAllForUserAsync(It.IsAny<Guid>()), Times.Never);
    }

    [Fact]
    public async Task ChangePasswordAsync_WithValidPassword_RevokesOldTokensAndReturnsFreshTokens()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "user@user.com", PasswordHash = "old-hash" };
        _userRepository.Setup(r => r.GetByIdAsync(user.Id)).ReturnsAsync(user);
        _passwordHasher.Setup(p => p.Verify("old-pass", "old-hash")).Returns(true);
        _passwordHasher.Setup(p => p.Hash("new-password-1")).Returns("new-hash");

        var result = await _sut.ChangePasswordAsync(user.Id, new ChangePasswordRequest
        {
            CurrentPassword = "old-pass",
            NewPassword = "new-password-1"
        });

        Assert.Equal("new-hash", user.PasswordHash);
        Assert.Equal("fake-access-token", result.Token);
        Assert.NotEmpty(result.RefreshToken);
        _refreshTokenRepository.Verify(r => r.RevokeAllForUserAsync(user.Id), Times.Once);
        _refreshTokenRepository.Verify(r => r.AddAsync(It.IsAny<RefreshToken>()), Times.Once);
    }

    [Fact]
    public async Task LogoutAsync_WithValidToken_RevokesByHash()
    {
        var rawToken = "active-token";
        var tokenHash = AuthService.HashToken(rawToken);
        var token = new RefreshToken { Id = Guid.NewGuid(), Token = tokenHash, RevokedAt = null };
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(tokenHash)).ReturnsAsync(token);

        await _sut.LogoutAsync(rawToken);

        _refreshTokenRepository.Verify(r => r.TryRevokeAsync(token.Id, It.IsAny<DateTime>()), Times.Once);
    }

    [Fact]
    public async Task LogoutAsync_WithUnknownToken_DoesNotThrow()
    {
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync(It.IsAny<string>())).ReturnsAsync((RefreshToken?)null);

        await _sut.LogoutAsync("missing-token");

        _refreshTokenRepository.Verify(r => r.TryRevokeAsync(It.IsAny<Guid>(), It.IsAny<DateTime>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_WhenLegalTermsNotAccepted_ThrowsBadRequestException()
    {
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.RegisterAsync(new RegisterRequest { Email = "new@user.com", Password = "Password1!", AcceptLegalTerms = false }));

        _userRepository.Verify(r => r.AddAsync(It.IsAny<User>()), Times.Never);
    }

    [Fact]
    public async Task RegisterAsync_WhenRegistrationDisabled_ThrowsForbiddenAccessException()
    {
        var disabledSut = new AuthService(
            _userRepository.Object,
            _refreshTokenRepository.Object,
            _passwordHasher.Object,
            _jwtTokenGenerator.Object,
            _unitOfWork.Object,
            refreshTokenExpiryDays: 7,
            registrationEnabled: false);

        await Assert.ThrowsAsync<ForbiddenAccessException>(() =>
            disabledSut.RegisterAsync(new RegisterRequest { Email = "new@user.com", Password = "Password1!", AcceptLegalTerms = true }));

        _userRepository.Verify(r => r.AddAsync(It.IsAny<User>()), Times.Never);
    }
}
