namespace SmartHospital.Api.Models.Domain;

public class AttendanceLog
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Method { get; set; } = "Fingerprint";
    public DateTime CheckIn { get; set; } = DateTime.UtcNow;
    public DateTime? CheckOut { get; set; }

    // Navigation
    public User User { get; set; } = null!;
}
