using Moq;
using SurveyApp.Application.DTOs.AnswerTemplates;
using SurveyApp.Application.Exceptions;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class AnswerTemplateServiceTests
{
    private readonly Mock<IAnswerTemplateRepository> _repository = new();
    private readonly Mock<ISurveyResponseRepository> _responseRepository = new();
    private readonly AnswerTemplateService _sut;
    private readonly Guid _ownerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();

    public AnswerTemplateServiceTests()
    {
        _sut = new AnswerTemplateService(_repository.Object, _responseRepository.Object);
        _responseRepository.Setup(r => r.GetUsedOptionIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new HashSet<Guid>());
    }

    private static AnswerTemplate CreateTemplate(Guid? ownerId, string name = "Memnuniyet", params (Guid Id, string Text, int Order)[] options)
    {
        var template = new AnswerTemplate { Id = Guid.NewGuid(), Name = name, OwnerId = ownerId };
        template.Options = options
            .Select(o => new AnswerOption { Id = o.Id, Text = o.Text, Order = o.Order, AnswerTemplateId = template.Id })
            .ToList();
        return template;
    }

    [Fact]
    public async Task GetAllAsync_ReturnsTemplatesOrderedOptionsMappedToDto()
    {
        var optionId = Guid.NewGuid();
        var template = CreateTemplate(_ownerId, "Memnuniyet", (optionId, "Evet", 1));
        _repository.Setup(r => r.GetAllForUserAsync(_ownerId)).ReturnsAsync(new List<AnswerTemplate> { template });

        var result = await _sut.GetAllAsync(_ownerId);

        Assert.Single(result);
        Assert.Equal("Memnuniyet", result[0].Name);
        Assert.Equal("Evet", result[0].Options[0].Text);
        Assert.True(result[0].IsMine);
        Assert.False(result[0].IsDefault);
    }

    [Fact]
    public async Task GetByIdAsync_WhenOwnedByAnotherUserButCallerIsAdmin_ReturnsDto()
    {
        var template = CreateTemplate(_ownerId);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        var result = await _sut.GetByIdAsync(template.Id, _otherUserId, isAdmin: true);

        Assert.Equal(template.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdAsync_WhenOwnedByAnotherUser_ThrowsNotFoundException()
    {
        var template = CreateTemplate(_ownerId);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetByIdAsync(template.Id, _otherUserId));
    }

    [Fact]
    public async Task CreateAsync_TrimsNameAndOptionsAndSavesOwnedByCaller()
    {
        var request = new CreateAnswerTemplateRequest
        {
            Name = " Katılım Düzeyi ",
            Options = new List<CreateAnswerOptionRequest>
            {
                new() { Text = " Katılıyorum ", Order = 1 },
                new() { Text = " Katılmıyorum ", Order = 2 },
            }
        };

        var result = await _sut.CreateAsync(request, _ownerId);

        Assert.Equal("Katılım Düzeyi", result.Name);
        Assert.Equal("Katılıyorum", result.Options[0].Text);
        Assert.True(result.IsMine);
        _repository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenSystemDefaultAndCallerNotAdmin_ThrowsForbiddenAccessException()
    {
        var template = CreateTemplate(null);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        await Assert.ThrowsAsync<ForbiddenAccessException>(
            () => _sut.UpdateAsync(template.Id, new UpdateAnswerTemplateRequest { Name = "x" }, _otherUserId, isAdmin: false));
    }

    [Fact]
    public async Task UpdateAsync_WhenOptionIdDoesNotBelongToTemplate_ThrowsBadRequestException()
    {
        var opt1 = Guid.NewGuid();
        var opt2 = Guid.NewGuid();
        var template = CreateTemplate(_ownerId, "Ad", (opt1, "A", 1), (opt2, "B", 2));
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        var request = new UpdateAnswerTemplateRequest
        {
            Name = "Ad",
            Options = new List<UpdateAnswerOptionRequest>
            {
                new() { Id = opt1, Text = "A", Order = 1 },
                new() { Id = Guid.NewGuid(), Text = "Sahte", Order = 2 },
            }
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.UpdateAsync(template.Id, request, _ownerId, isAdmin: false));
        _repository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_WhenRemovingOptionAlreadyUsedInResponse_ThrowsConflictException()
    {
        var usedOptionId = Guid.NewGuid();
        var template = CreateTemplate(_ownerId, "Ad", (usedOptionId, "Cevaplanmış Şık", 1));
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _responseRepository.Setup(r => r.GetUsedOptionIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new HashSet<Guid> { usedOptionId });

        var request = new UpdateAnswerTemplateRequest
        {
            Name = "Ad",
            Options = new List<UpdateAnswerOptionRequest>
            {
                new() { Id = null, Text = "Yeni Şık", Order = 1 },
            }
        };

        await Assert.ThrowsAsync<ConflictException>(() => _sut.UpdateAsync(template.Id, request, _ownerId, isAdmin: false));
        Assert.Contains(template.Options, o => o.Id == usedOptionId);
        _repository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_WhenEditingTextOfOptionAlreadyUsedInResponse_ThrowsConflictException()
    {
        var usedOptionId = Guid.NewGuid();
        var otherOptionId = Guid.NewGuid();
        var template = CreateTemplate(_ownerId, "Ad", (usedOptionId, "Evet", 1), (otherOptionId, "Hayır", 2));
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _responseRepository.Setup(r => r.GetUsedOptionIdsAsync(It.IsAny<IEnumerable<Guid>>()))
            .ReturnsAsync(new HashSet<Guid> { usedOptionId });

        var request = new UpdateAnswerTemplateRequest
        {
            Name = "Ad",
            Options = new List<UpdateAnswerOptionRequest>
            {
                new() { Id = usedOptionId, Text = "Değiştirilmiş", Order = 1 },
                new() { Id = otherOptionId, Text = "Hayır", Order = 2 },
            }
        };

        await Assert.ThrowsAsync<ConflictException>(() => _sut.UpdateAsync(template.Id, request, _ownerId, isAdmin: false));
        _repository.Verify(r => r.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task UpdateAsync_RemovesMissingOptionsUpdatesExistingAndAddsNewOnes()
    {
        var keptOptionId = Guid.NewGuid();
        var removedOptionId = Guid.NewGuid();
        var template = CreateTemplate(_ownerId, "Eski Ad", (keptOptionId, "Eski Metin", 1), (removedOptionId, "Silinecek", 2));
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);

        var request = new UpdateAnswerTemplateRequest
        {
            Name = "Yeni Ad",
            Options = new List<UpdateAnswerOptionRequest>
            {
                new() { Id = keptOptionId, Text = "Güncellenmiş Metin", Order = 1 },
                new() { Id = null, Text = "Yeni Şık", Order = 2 },
            }
        };

        var result = await _sut.UpdateAsync(template.Id, request, _ownerId, isAdmin: false);

        Assert.Equal("Yeni Ad", result.Name);
        Assert.DoesNotContain(template.Options, o => o.Id == removedOptionId);
        Assert.Contains(template.Options, o => o.Id == keptOptionId && o.Text == "Güncellenmiş Metin");
        _repository.Verify(r => r.AddOption(It.Is<AnswerOption>(o => o.Text == "Yeni Şık")), Times.Once);
        _repository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_WhenUsedInQuestion_ThrowsConflictException()
    {
        var template = CreateTemplate(_ownerId);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _repository.Setup(r => r.IsUsedInAnyQuestionAsync(template.Id)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.DeleteAsync(template.Id, _ownerId, isAdmin: false));
    }

    [Fact]
    public async Task SetIsDefaultAsync_WhenUnpublishingTemplateUsedByOtherUsers_ThrowsConflictException()
    {
        var template = CreateTemplate(null);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _repository.Setup(r => r.IsUsedInOtherUsersOrDefaultQuestionAsync(template.Id, _ownerId)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _sut.SetIsDefaultAsync(template.Id, false, _ownerId, isAdmin: true));
    }

    [Fact]
    public async Task SetIsDefaultAsync_WhenUnpublishingUnusedTemplate_SetsOwnerIdToCaller()
    {
        var template = CreateTemplate(null);
        _repository.Setup(r => r.GetByIdAsync(template.Id)).ReturnsAsync(template);
        _repository.Setup(r => r.IsUsedInOtherUsersOrDefaultQuestionAsync(template.Id, _ownerId)).ReturnsAsync(false);

        var result = await _sut.SetIsDefaultAsync(template.Id, false, _ownerId, isAdmin: true);

        Assert.False(result.IsDefault);
        Assert.Equal(_ownerId, template.OwnerId);
    }

    [Fact]
    public async Task CreateAsync_WhenStandardUserReachesQuota_ThrowsBadRequestExceptionButAdminIsExempt()
    {
        _repository.Setup(r => r.CountOwnedByUserAsync(_ownerId)).ReturnsAsync(AnswerTemplateService.MaxTemplatesPerUser);
        var request = new CreateAnswerTemplateRequest
        {
            Name = "Fazla Şablon",
            Options = new List<CreateAnswerOptionRequest>
            {
                new() { Text = "Evet", Order = 1 },
                new() { Text = "Hayır", Order = 2 },
            }
        };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateAsync(request, _ownerId, isAdmin: false));
        _repository.Verify(r => r.AddAsync(It.IsAny<AnswerTemplate>()), Times.Never);

        var adminResult = await _sut.CreateAsync(request, _ownerId, isAdmin: true);
        Assert.Equal("Fazla Şablon", adminResult.Name);
    }
}
