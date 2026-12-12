using Microsoft.EntityFrameworkCore;
using SurveyApp.Core.Entities;

namespace SurveyApp.Infrastructure.Data;

public class SurveyDbContext : DbContext
{
    public SurveyDbContext(DbContextOptions<SurveyDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<AnswerTemplate> AnswerTemplates => Set<AnswerTemplate>();
    public DbSet<AnswerOption> AnswerOptions => Set<AnswerOption>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<Survey> Surveys => Set<Survey>();
    public DbSet<SurveyQuestion> SurveyQuestions => Set<SurveyQuestion>();
    public DbSet<SurveyAssignment> SurveyAssignments => Set<SurveyAssignment>();
    public DbSet<SurveyResponse> SurveyResponses => Set<SurveyResponse>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.Property(u => u.Email).HasMaxLength(254);
            entity.Property(u => u.LegalAcceptedVersion).HasMaxLength(32);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasIndex(rt => rt.Token).IsUnique();
            entity.HasIndex(rt => rt.UserId)
                .HasFilter("\"RevokedAt\" IS NULL")
                .HasDatabaseName("IX_RefreshTokens_UserId_Active");
        });

        modelBuilder.Entity<AnswerOption>(entity =>
        {
            entity.Property(o => o.Text).HasMaxLength(200);
            entity.HasIndex(o => new { o.AnswerTemplateId, o.Text }).IsUnique();
        });

        modelBuilder.Entity<AnswerTemplate>(entity =>
        {
            entity.Property(t => t.Name).HasMaxLength(200);
            entity.HasIndex(t => new { t.OwnerId, t.CreatedAt, t.Id });
            entity.HasOne(t => t.Owner)
                .WithMany()
                .HasForeignKey(t => t.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Question>(entity =>
        {
            entity.Property(q => q.Text).HasMaxLength(1000);
            entity.HasIndex(q => new { q.OwnerId, q.CreatedAt, q.Id });
            entity.HasOne(q => q.Owner)
                .WithMany()
                .HasForeignKey(q => q.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Survey>(entity =>
        {
            entity.Property(s => s.Title).HasMaxLength(200);
            entity.Property(s => s.Description).HasMaxLength(2000);
            entity.HasIndex(s => new { s.OwnerId, s.CreatedAt, s.Id });
            entity.HasOne(s => s.Owner)
                .WithMany()
                .HasForeignKey(s => s.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SurveyQuestion>(entity =>
        {
            entity.HasIndex(sq => new { sq.SurveyId, sq.QuestionId }).IsUnique();
            entity.Property(sq => sq.IsRequired).HasDefaultValue(true);
        });

        modelBuilder.Entity<SurveyAssignment>(entity =>
        {
            entity.HasIndex(sa => new { sa.SurveyId, sa.UserId }).IsUnique();
            entity.HasIndex(sa => sa.UserId)
                .HasFilter("\"IsCompleted\" = false")
                .HasDatabaseName("IX_SurveyAssignments_UserId_Pending");
        });

        modelBuilder.Entity<SurveyResponse>(entity =>
        {
            entity.Property(sr => sr.TextValue).HasMaxLength(1000);
            entity.Property(sr => sr.RespondentToken).HasMaxLength(128);

            entity.HasIndex(sr => sr.SurveyId);
            entity.HasIndex(sr => sr.SubmissionId);

            entity.HasIndex(sr => new { sr.SurveyId, sr.UserId, sr.QuestionId, sr.SelectedOptionId })
                .IsUnique()
                .HasFilter("\"UserId\" IS NOT NULL AND \"SelectedOptionId\" IS NOT NULL")
                .HasDatabaseName("IX_SurveyResponses_Survey_User_Question_Option");

            entity.HasIndex(sr => new { sr.SurveyId, sr.RespondentToken, sr.QuestionId, sr.SelectedOptionId })
                .IsUnique()
                .HasFilter("\"RespondentToken\" IS NOT NULL AND \"SelectedOptionId\" IS NOT NULL")
                .HasDatabaseName("IX_SurveyResponses_Survey_Token_Question_Option");

            entity.HasIndex(sr => new { sr.SurveyId, sr.UserId, sr.QuestionId })
                .IsUnique()
                .HasFilter("\"UserId\" IS NOT NULL AND \"SelectedOptionId\" IS NULL")
                .HasDatabaseName("IX_SurveyResponses_Survey_User_Question_FreeText");

            entity.HasIndex(sr => new { sr.SurveyId, sr.RespondentToken, sr.QuestionId })
                .IsUnique()
                .HasFilter("\"RespondentToken\" IS NOT NULL AND \"SelectedOptionId\" IS NULL")
                .HasDatabaseName("IX_SurveyResponses_Survey_Token_Question_FreeText");

            entity.HasOne(sr => sr.User)
                .WithMany()
                .HasForeignKey(sr => sr.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(sr => sr.Question)
                .WithMany()
                .HasForeignKey(sr => sr.QuestionId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
