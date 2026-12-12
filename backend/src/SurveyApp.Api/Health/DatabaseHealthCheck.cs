using Microsoft.Extensions.Diagnostics.HealthChecks;
using SurveyApp.Infrastructure.Data;

namespace SurveyApp.Api.Health;

public class DatabaseHealthCheck : IHealthCheck
{
    private readonly SurveyDbContext _dbContext;

    public DatabaseHealthCheck(SurveyDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        var canConnect = await _dbContext.Database.CanConnectAsync(cancellationToken);
        return canConnect
            ? HealthCheckResult.Healthy("PostgreSQL connection is healthy.")
            : HealthCheckResult.Unhealthy("PostgreSQL connection failed.");
    }
}
