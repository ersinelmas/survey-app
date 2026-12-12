using Moq;
using SurveyApp.Application.Services;
using SurveyApp.Core.Entities;
using SurveyApp.Core.Interfaces;
using Xunit;

namespace SurveyApp.Application.Tests.Services;

public class UserServiceTests
{
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly UserService _sut;

    public UserServiceTests()
    {
        _sut = new UserService(_userRepository.Object);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("gmail")]
    [InlineData("adm")]
    [InlineData("user@")]
    [InlineData("@example.com")]
    [InlineData("user@localhost")]
    [InlineData("user@domain.")]
    [InlineData("user@.domain.com")]
    [InlineData("user name@example.com")]
    public async Task SearchByEmailAsync_WhenQueryIsNotPlausibleExactEmail_ReturnsEmptyWithoutQueryingRepository(string? query)
    {
        var result = await _sut.SearchByEmailAsync(query);

        Assert.Empty(result);
        _userRepository.Verify(r => r.SearchByEmailAsync(It.IsAny<string>(), It.IsAny<int>()), Times.Never);
    }

    [Fact]
    public async Task SearchByEmailAsync_WhenQueryIsExactEmail_ReturnsSingleMatch()
    {
        var user = new User { Id = Guid.NewGuid(), Email = "alice@example.com" };
        _userRepository.Setup(r => r.SearchByEmailAsync("alice@example.com", 1))
            .ReturnsAsync(new List<User> { user });

        var result = await _sut.SearchByEmailAsync("  alice@example.com  ");

        Assert.Single(result);
        Assert.Equal("alice@example.com", result[0].Email);
        _userRepository.Verify(r => r.SearchByEmailAsync("alice@example.com", 1), Times.Once);
    }
}
