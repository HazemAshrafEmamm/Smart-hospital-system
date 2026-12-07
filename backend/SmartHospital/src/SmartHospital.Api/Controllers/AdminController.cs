using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartHospital.Api.Models.DTOs.Auth;
using SmartHospital.Api.Services;

namespace SmartHospital.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAuthService _authService;

    public AdminController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("users")]
    public async Task<IActionResult> CreateStaff([FromBody] CreateStaffRequest request)
    {
        var result = await _authService.CreateStaffAsync(request);
        if (result == null)
            return BadRequest(new { message = "Email already exists or invalid role" });

        return Ok(result);
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _authService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpPut("users/{id}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] CreateStaffRequest request)
    {
        var result = await _authService.UpdateUserAsync(id, request);
        if (!result)
            return NotFound(new { message = "User not found" });

        return Ok(new { message = "User updated" });
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeactivateUser(int id)
    {
        var result = await _authService.DeactivateUserAsync(id);
        if (!result)
            return NotFound(new { message = "User not found" });

        return Ok(new { message = "User deactivated" });
    }

    [HttpPut("users/{id}/activate")]
    public async Task<IActionResult> ActivateUser(int id)
    {
        var result = await _authService.ActivateUserAsync(id);
        if (!result)
            return NotFound(new { message = "User not found" });

        return Ok(new { message = "User activated" });
    }

    [HttpDelete("users/{id}/hard")]
    public async Task<IActionResult> HardDeleteUser(int id)
    {
        var (success, message) = await _authService.HardDeleteUserAsync(id);
        if (!success)
            return BadRequest(new { message });

        return Ok(new { message });
    }
}
