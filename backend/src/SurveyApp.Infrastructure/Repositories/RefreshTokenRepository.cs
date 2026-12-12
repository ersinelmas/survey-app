using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Infrastructure.Repositories;

public class RefreshTokenRepository : GenericRepository<RefreshToken>, IRefreshTokenRepository
{
    public RefreshTokenRepository(SurveyDbContext context) : base(context)
    {
    }

    public async Task<RefreshToken?> GetByTokenAsync(string tokenHash)
    {
        return await _context.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(rt => rt.Token == tokenHash);
    }

    public async Task<bool> TryRevokeAsync(Guid tokenId, DateTime revokedAt)
    {
        var affected = await _context.RefreshTokens
            .Where(rt => rt.Id == tokenId && rt.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(rt => rt.RevokedAt, revokedAt));

        return affected == 1;
    }

    public async Task RevokeAllForUserAsync(Guid userId)
    {
        var now = DateTime.UtcNow;
        await _context.RefreshTokens
            .Where(rt => rt.UserId == userId && rt.RevokedAt == null && rt.ExpiresAt > now)
            .ExecuteUpdateAsync(s => s.SetProperty(rt => rt.RevokedAt, now));
    }

    public async Task DeleteExpiredForUserAsync(Guid userId, DateTime utcNow)
    {
        var revokedCutoff = utcNow.AddDays(-1);
        await _context.RefreshTokens
            .Where(rt => rt.UserId == userId &&
                (rt.ExpiresAt <= utcNow || (rt.RevokedAt != null && rt.RevokedAt <= revokedCutoff)))
            .ExecuteDeleteAsync();
    }
}
