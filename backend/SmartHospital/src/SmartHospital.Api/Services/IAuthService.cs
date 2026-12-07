using SmartHospital.Api.Models.DTOs.Auth;

namespace SmartHospital.Api.Services;

public interface IAuthService
{
    Task<AuthResponse?> LoginAsync(LoginRequest request);
    Task<AuthResponse?> RegisterPatientAsync(RegisterRequest request);
    Task<UserProfileResponse?> GetProfileAsync(int userId);
    Task<UserProfileResponse?> CreateStaffAsync(CreateStaffRequest request);
    Task<List<UserProfileResponse>> GetAllUsersAsync();
    Task<bool> UpdateUserAsync(int id, CreateStaffRequest request);
    Task<bool> DeactivateUserAsync(int id);
    Task<bool> ActivateUserAsync(int id);
    Task<(bool Success, string Message)> HardDeleteUserAsync(int id);
}
