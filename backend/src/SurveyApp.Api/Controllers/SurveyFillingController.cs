using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SurveyApp.Api.Extensions;
using SurveyApp.Application.DTOs.SurveyFilling;
using SurveyApp.Application.Services;

namespace SurveyApp.Api.Controllers;

[ApiController]
[Route("api/my-surveys")]
[Authorize]
public class SurveyFillingController : ControllerBase
{
    private readonly SurveyFillingService _service;

    public SurveyFillingController(SurveyFillingService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyActiveSurveys()
    {
        var surveys = await _service.GetMyActiveSurveysAsync(User.GetUserId());
        return Ok(surveys);
    }

    [HttpGet("{surveyId}")]
    public async Task<IActionResult> GetSurveyToFill(Guid surveyId)
    {
        var survey = await _service.GetSurveyToFillAsync(User.GetUserId(), surveyId);
        return Ok(survey);
    }

    [HttpPost("{surveyId}/submit")]
    public async Task<IActionResult> Submit(Guid surveyId, SubmitSurveyRequest request)
    {
        await _service.SubmitAsync(User.GetUserId(), surveyId, request);
        return Ok(new { message = "Anket başarıyla gönderildi." });
    }
}
