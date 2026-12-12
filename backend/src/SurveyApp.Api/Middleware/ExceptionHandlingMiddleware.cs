using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SurveyApp.Application.Exceptions;

namespace SurveyApp.Api.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred");
            await HandleExceptionAsync(context, ex);
        }
    }

    private static Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        if (context.Response.HasStarted)
            return Task.CompletedTask;

        var (statusCode, message) = exception switch
        {
            BadRequestException => (HttpStatusCode.BadRequest, exception.Message),
            UnauthorizedException => (HttpStatusCode.Unauthorized, exception.Message),
            ForbiddenAccessException => (HttpStatusCode.Forbidden, exception.Message),
            NotFoundException => (HttpStatusCode.NotFound, exception.Message),
            ConflictException => (HttpStatusCode.Conflict, exception.Message),
            DbUpdateException dbEx => MapDbUpdateException(dbEx),
            _ => (HttpStatusCode.InternalServerError, "Sunucu tarafında beklenmeyen bir hata oluştu.")
        };

        context.Response.ContentType = "application/json; charset=utf-8";
        context.Response.StatusCode = (int)statusCode;

        var response = new { message };
        return context.Response.WriteAsync(JsonSerializer.Serialize(response));
    }

    private static (HttpStatusCode StatusCode, string Message) MapDbUpdateException(DbUpdateException exception)
    {
        if (exception.InnerException is PostgresException pgEx)
        {
            return pgEx.SqlState switch
            {
                PostgresErrorCodes.UniqueViolation => (HttpStatusCode.Conflict, "Bu kayıt zaten mevcut veya benzersizlik kuralıyla çakışıyor."),
                PostgresErrorCodes.ForeignKeyViolation => (HttpStatusCode.Conflict, "Bu kayıt başka veriler tarafından kullanıldığı için işlem yapılamıyor."),
                _ => (HttpStatusCode.InternalServerError, "Veritabanı işlemi sırasında beklenmeyen bir hata oluştu.")
            };
        }

        return (HttpStatusCode.InternalServerError, "Veritabanı işlemi sırasında beklenmeyen bir hata oluştu.");
    }
}
