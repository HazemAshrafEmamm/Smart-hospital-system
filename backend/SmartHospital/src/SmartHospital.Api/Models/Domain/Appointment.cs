namespace SmartHospital.Api.Models.Domain;

public class Appointment
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public int DoctorId { get; set; }
    public DateTime ScheduledAt { get; set; }
    public string Type { get; set; } = "Outpatient"; // Outpatient | Inpatient
    public string Status { get; set; } = "Scheduled"; // Scheduled | InProgress | Completed | Cancelled
    public string? MeetingLink { get; set; }
    public string? Notes { get; set; }

    // Navigation
    public Patient Patient { get; set; } = null!;
    public Doctor Doctor { get; set; } = null!;
    public Prescription? Prescription { get; set; }
}
