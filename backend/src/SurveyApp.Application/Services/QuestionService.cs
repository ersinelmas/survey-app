using SurveyApp.Application.DTOs.Common;
using SurveyApp.Application.DTOs.Questions;
using SurveyApp.Application.Exceptions;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;

namespace SurveyApp.Application.Services;

public class QuestionService
{
    public const int MaxQuestionsPerUser = 200;

    private readonly IQuestionRepository _questionRepository;
    private readonly IAnswerTemplateRepository _answerTemplateRepository;
    private readonly ISurveyResponseRepository _responseRepository;

    public QuestionService(
        IQuestionRepository questionRepository,
        IAnswerTemplateRepository answerTemplateRepository,
        ISurveyResponseRepository responseRepository)
    {
        _questionRepository = questionRepository;
        _answerTemplateRepository = answerTemplateRepository;
        _responseRepository = responseRepository;
    }

    public async Task<List<QuestionDto>> GetAllAsync(Guid currentUserId)
    {
        var questions = await _questionRepository.GetAllForUserAsync(currentUserId);
        return questions.Select(q => MapToDto(q, currentUserId)).ToList();
    }

    public async Task<PagedResult<QuestionDto>> GetPagedAsync(int page, int pageSize, Guid currentUserId)
    {
        var (items, totalCount) = await _questionRepository.GetPagedForUserAsync(currentUserId, page, pageSize);
        return new PagedResult<QuestionDto>
        {
            Items = items.Select(q => MapToDto(q, currentUserId)).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<QuestionDto> GetByIdAsync(Guid id, Guid currentUserId, bool isAdmin = false)
    {
        var question = await _questionRepository.GetByIdAsync(id);
        if (question is null || !(isAdmin || IsVisibleTo(question, currentUserId)))
            throw new NotFoundException("Soru bulunamadı.");

        return MapToDto(question, currentUserId);
    }

    public async Task<QuestionDto> CreateAsync(CreateQuestionRequest request, Guid currentUserId, bool isAdmin = false)
    {
        if (!isAdmin && await _questionRepository.CountOwnedByUserAsync(currentUserId) >= MaxQuestionsPerUser)
            throw new BadRequestException($"En fazla {MaxQuestionsPerUser} soru oluşturabilirsiniz.");

        AnswerTemplate? template = null;
        if (request.AnswerTemplateId is { } templateId)
        {
            template = await _answerTemplateRepository.GetByIdAsync(templateId);
            if (template is null || !(template.OwnerId is null || template.OwnerId == currentUserId))
                throw new NotFoundException("Belirtilen cevap şablonu bulunamadı.");
        }

        var question = new Question
        {
            Id = Guid.NewGuid(),
            Text = request.Text.Trim(),
            Type = request.Type,
            AnswerTemplateId = request.AnswerTemplateId,
            OwnerId = currentUserId
        };

        await _questionRepository.AddAsync(question);
        await _questionRepository.SaveChangesAsync();

        question.AnswerTemplate = template;
        return MapToDto(question, currentUserId);
    }

    public async Task<QuestionDto> UpdateAsync(Guid id, UpdateQuestionRequest request, Guid currentUserId, bool isAdmin)
    {
        var question = await _questionRepository.GetByIdAsync(id);
        if (question is null || !(isAdmin || IsVisibleTo(question, currentUserId)))
            throw new NotFoundException("Soru bulunamadı.");

        if (!CanModify(question, currentUserId, isAdmin))
            throw new ForbiddenAccessException("Bu soruyu düzenleme yetkiniz yok.");

        var templateChanged = question.AnswerTemplateId != request.AnswerTemplateId;
        var typeChanged = question.Type != request.Type;

        if (templateChanged || typeChanged)
        {
            var isUsed = await _responseRepository.IsQuestionUsedInAnyResponseAsync(id);
            if (isUsed)
            {
                var reason = typeChanged
                    ? "Bu soru en az bir ankette cevaplanmış, soru tipi değiştirilemez."
                    : "Bu soru en az bir ankette cevaplanmış, cevap şablonu değiştirilemez.";
                throw new ConflictException(reason);
            }
        }

        AnswerTemplate? template;
        if (templateChanged)
        {
            if (request.AnswerTemplateId is { } newTemplateId)
            {
                var targetOwnerId = question.OwnerId ?? currentUserId;
                var newTemplate = await _answerTemplateRepository.GetByIdAsync(newTemplateId);
                if (newTemplate is null || !(newTemplate.OwnerId is null || newTemplate.OwnerId == targetOwnerId))
                    throw new NotFoundException("Belirtilen cevap şablonu bulunamadı.");

                template = newTemplate;
            }
            else
            {
                template = null;
            }
        }
        else
        {
            template = question.AnswerTemplate;
        }

        question.Text = request.Text.Trim();
        question.Type = request.Type;
        question.AnswerTemplateId = request.AnswerTemplateId;
        question.AnswerTemplate = template;

        await _questionRepository.SaveChangesAsync();

        return MapToDto(question, currentUserId);
    }

    public async Task DeleteAsync(Guid id, Guid currentUserId, bool isAdmin)
    {
        var question = await _questionRepository.GetByIdAsync(id);
        if (question is null || !(isAdmin || IsVisibleTo(question, currentUserId)))
            throw new NotFoundException("Soru bulunamadı.");

        if (!CanModify(question, currentUserId, isAdmin))
            throw new ForbiddenAccessException("Bu soruyu silme yetkiniz yok.");

        var isUsedInSurvey = await _questionRepository.IsUsedInAnySurveyAsync(id);
        if (isUsedInSurvey)
            throw new ConflictException("Bu soru bir veya daha fazla ankette kullanılıyor, silinemez. Önce ilgili anketlerden çıkarın.");

        var isUsedInResponse = await _responseRepository.IsQuestionUsedInAnyResponseAsync(id);
        if (isUsedInResponse)
            throw new ConflictException("Bu soruya ait geçmiş anket yanıtları bulunduğu için silinemez.");

        _questionRepository.Remove(question);
        await _questionRepository.SaveChangesAsync();
    }

    public async Task<QuestionDto> DuplicateAsync(Guid id, Guid currentUserId, bool isAdmin = false)
    {
        var source = await _questionRepository.GetByIdAsync(id);
        if (source is null || !(isAdmin || IsVisibleTo(source, currentUserId)))
            throw new NotFoundException("Soru bulunamadı.");

        if (!isAdmin && await _questionRepository.CountOwnedByUserAsync(currentUserId) >= MaxQuestionsPerUser)
            throw new BadRequestException($"En fazla {MaxQuestionsPerUser} soru oluşturabilirsiniz.");

        var copy = new Question
        {
            Id = Guid.NewGuid(),
            Text = source.Text,
            Type = source.Type,
            AnswerTemplateId = source.AnswerTemplateId,
            OwnerId = currentUserId
        };

        await _questionRepository.AddAsync(copy);
        await _questionRepository.SaveChangesAsync();

        copy.AnswerTemplate = source.AnswerTemplate;
        return MapToDto(copy, currentUserId);
    }

    public async Task<QuestionDto> SetIsDefaultAsync(Guid id, bool isDefault, Guid currentUserId, bool isAdmin)
    {
        if (!isAdmin)
            throw new ForbiddenAccessException("Bu işlem için yetkiniz yok.");

        var question = await _questionRepository.GetByIdAsync(id);
        if (question is null)
            throw new NotFoundException("Soru bulunamadı.");

        if (!(question.OwnerId is null || question.OwnerId == currentUserId))
            throw new ForbiddenAccessException("Başka bir kullanıcının içeriğini varsayılan yapamazsınız.");

        if (isDefault && question.AnswerTemplate is not null && question.AnswerTemplate.OwnerId is not null)
            throw new ConflictException("Özel bir cevap şablonuna bağlı soru varsayılan yapılamaz. Önce şablonu varsayılan yapın.");

        if (!isDefault && await _questionRepository.IsUsedInOtherUsersSurveyAsync(id, currentUserId))
            throw new ConflictException("Bu varsayılan soru başka kullanıcıların anketlerinde kullanıldığı için gizlenemez.");

        question.OwnerId = isDefault ? null : currentUserId;
        await _questionRepository.SaveChangesAsync();

        return MapToDto(question, currentUserId);
    }

    private static bool IsVisibleTo(Question question, Guid userId) =>
        question.OwnerId is null || question.OwnerId == userId;

    private static bool CanModify(Question question, Guid userId, bool isAdmin) =>
        isAdmin || question.OwnerId == userId;

    private static QuestionDto MapToDto(Question question, Guid currentUserId)
    {
        return new QuestionDto
        {
            Id = question.Id,
            Text = question.Text,
            Type = question.Type,
            AnswerTemplateId = question.AnswerTemplateId,
            AnswerTemplateName = question.AnswerTemplate?.Name,
            IsDefault = question.OwnerId is null,
            IsMine = question.OwnerId == currentUserId
        };
    }
}
