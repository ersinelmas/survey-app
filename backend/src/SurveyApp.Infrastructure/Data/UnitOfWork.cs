using SurveyApp.Core.Interfaces;

namespace SurveyApp.Infrastructure.Data;

public class UnitOfWork : IUnitOfWork
{
    private readonly SurveyDbContext _context;

    public UnitOfWork(SurveyDbContext context)
    {
        _context = context;
    }

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return _context.SaveChangesAsync(cancellationToken);
    }

    public async Task ExecuteInTransactionAsync(Func<Task> action, CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        await action();
        await transaction.CommitAsync(cancellationToken);
    }
}
