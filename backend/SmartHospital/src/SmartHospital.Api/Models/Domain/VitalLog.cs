namespace SmartHospital.Api.Models.Domain;

public class VitalLog
{
    public int Id { get; set; }
    public int? PatientId { get; set; }
    public string AmbulanceId { get; set; } = string.Empty;
    public float BPM { get; set; }
    public float SpO2 { get; set; }
    public float Temperature { get; set; }
    public float? Glucose { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Patient? Patient { get; set; }
}
