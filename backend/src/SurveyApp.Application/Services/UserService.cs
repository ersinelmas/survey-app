using SurveyApp.Application.DTOs.Common;
using SurveyApp.Application.DTOs.Users;
using SurveyApp.Core.Interfaces;

namespace SurveyApp.Application.Services;

public class UserService
{
    private const int MaxSearchQueryLength = 254;
    private const int MaxSearchResults = 1;

    private readonly IUserRepository _userRepository;

    public UserService(IUserRepository userRepository)
    {
        _userRepository = userRepository;
    }

    public async Task<List<UserDto>> GetAllAsync()
    {
        var users = await _userRepository.GetAllAsync();
        return users.Select(u => new UserDto
        {
            Id = u.Id,
            Email = u.Email,
            IsAdmin = u.IsAdmin
        }).ToList();
    }

    public async Task<PagedResult<UserDto>> GetPagedAsync(int page, int pageSize)
    {
        var safePage = Math.Max(page, 1);
        var safePageSize = Math.Clamp(pageSize, 1, 100);
        var (items, totalCount) = await _userRepository.GetPagedAsync(safePage, safePageSize);

        return new PagedResult<UserDto>
        {
            Items = items.Select(u => new UserDto
            {
                Id = u.Id,
                Email = u.Email,
                IsAdmin = u.IsAdmin
            }).ToList(),
            TotalCount = totalCount,
            Page = safePage,
            PageSize = safePageSize
        };
    }

    public async Task<List<UserSearchDto>> SearchByEmailAsync(string? query)
    {
        if (string.IsNullOrWhiteSpace(query))
            return new List<UserSearchDto>();

        var trimmed = query.Trim();
        if (!IsPlausibleExactEmail(trimmed))
            return new List<UserSearchDto>();

        var users = await _userRepository.SearchByEmailAsync(trimmed, MaxSearchResults);
        return users.Select(u => new UserSearchDto
        {
            Id = u.Id,
            Email = u.Email
        }).ToList();
    }

    private static bool IsPlausibleExactEmail(string value)
    {
        if (value.Length > MaxSearchQueryLength || value.Any(char.IsWhiteSpace))
            return false;

        var atIndex = value.IndexOf('@');
        if (atIndex <= 0 || atIndex != value.LastIndexOf('@'))
            return false;

        var domain = value[(atIndex + 1)..];
        var dotIndex = domain.IndexOf('.');
        return dotIndex > 0 && dotIndex < domain.Length - 1;
    }
}
