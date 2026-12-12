using SurveyApp.Core.Entities;

namespace SurveyApp.Core.Interfaces;

public interface IRefreshTokenRepository : IGenericRepository<RefreshToken>
{
    Task<RefreshToken?> GetByTokenAsync(string tokenHash);
    Task<bool> TryRevokeAsync(Guid tokenId, DateTime revokedAt);
    Task RevokeAllForUserAsync(Guid userId);
    Task DeleteExpiredForUserAsync(Guid userId, DateTime utcNow);
}
