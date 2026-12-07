using Microsoft.EntityFrameworkCore;
using SmartHospital.Api.Data;
using SmartHospital.Api.Helpers;
using SmartHospital.Api.Models.Domain;
using SmartHospital.Api.Models.DTOs.Auth;

namespace SmartHospital.Api.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly JwtHelper _jwt;

    public AuthService(AppDbContext db, JwtHelper jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email && u.IsActive);
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return null;

        return new AuthResponse
        {
            Token = _jwt.GenerateToken(user),
            Role = user.Role,
            FullName = user.FullName,
            Email = user.Email,
            UserId = user.Id
        };
    }

    public async Task<AuthResponse?> RegisterPatientAsync(RegisterRequest request)
    {
        if (await _db.Users.AnyAsync(u => u.Email == request.Email))
            return null;

        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = "Patient",
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var patient = new Patient
        {
            UserId = user.Id,
            NationalId = request.NationalId,
            DateOfBirth = request.DateOfBirth,
            Gender = request.Gender,
            BloodType = request.BloodType,
            Phone = request.Phone,
            Address = request.Address
        };

        _db.Patients.Add(patient);
        await _db.SaveChangesAsync();

        return new AuthResponse
        {
            Token = _jwt.GenerateToken(user),
            Role = user.Role,
            FullName = user.FullName,
            Email = user.Email,
            UserId = user.Id
        };
    }

    public async Task<UserProfileResponse?> GetProfileAsync(int userId)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user == null) return null;

        return new UserProfileResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            CreatedAt = user.CreatedAt,
            IsActive = user.IsActive
        };
    }

    public async Task<UserProfileResponse?> CreateStaffAsync(CreateStaffRequest request)
    {
        if (await _db.Users.AnyAsync(u => u.Email == request.Email))
            return null;

        var allowedRoles = new[] { "Doctor", "Nurse", "Pharmacist" };
        if (!allowedRoles.Contains(request.Role))
            return null;

        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = request.Role,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // If Doctor, also create Doctor record
        if (request.Role == "Doctor" && !string.IsNullOrEmpty(request.Specialization))
        {
            var doctor = new Doctor
            {
                UserId = user.Id,
                Specialization = request.Specialization,
                LicenseNumber = request.LicenseNumber ?? $"DOC-{DateTime.UtcNow:yyyyMMdd}-{user.Id}"
            };
            _db.Doctors.Add(doctor);
            await _db.SaveChangesAsync();
        }

        return new UserProfileResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            CreatedAt = user.CreatedAt,
            IsActive = user.IsActive
        };
    }

    public async Task<List<UserProfileResponse>> GetAllUsersAsync()
    {
        var today = DateTime.UtcNow.Date;
        return await _db.Users.Select(u => new UserProfileResponse
        {
            Id = u.Id,
            FullName = u.FullName,
            Email = u.Email,
            Role = u.Role,
            CreatedAt = u.CreatedAt,
            IsActive = u.IsActive,
            IsPresent = u.AttendanceLogs.Any(a => a.CheckOut == null)
        }).ToListAsync();
    }

    public async Task<bool> UpdateUserAsync(int id, CreateStaffRequest request)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return false;

        user.FullName = request.FullName;
        user.Email = request.Email;
        if (!string.IsNullOrEmpty(request.Password))
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeactivateUserAsync(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return false;

        user.IsActive = false;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ActivateUserAsync(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return false;

        user.IsActive = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<(bool Success, string Message)> HardDeleteUserAsync(int id)
    {
        var user = await _db.Users.Include(u => u.Doctor)
                                  .Include(u => u.Patient)
                                  .FirstOrDefaultAsync(u => u.Id == id);
        
        if (user == null) return (false, "User not found.");

        if (user.Role == "Doctor" && user.Doctor != null)
        {
            var hasUpcoming = await _db.Appointments.AnyAsync(a => a.DoctorId == user.Doctor.Id && a.Status == "Scheduled" && a.ScheduledAt >= DateTime.UtcNow);
            if (hasUpcoming)
                return (false, "Cannot delete user. They have upcoming scheduled appointments.");

            var hasPast = await _db.Appointments.AnyAsync(a => a.DoctorId == user.Doctor.Id && a.ScheduledAt < DateTime.UtcNow);
            if (hasPast)
                return (false, "Cannot hard-delete this user because they have historical medical records (past appointments). Please use Deactivate instead.");
        }
        else if (user.Role == "Patient" && user.Patient != null)
        {
            var hasAppointments = await _db.Appointments.AnyAsync(a => a.PatientId == user.Patient.Id);
            if (hasAppointments)
                return (false, "Cannot hard-delete this user because they have medical records (appointments). Please use Deactivate instead.");
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return (true, "User deleted successfully.");
    }
}
