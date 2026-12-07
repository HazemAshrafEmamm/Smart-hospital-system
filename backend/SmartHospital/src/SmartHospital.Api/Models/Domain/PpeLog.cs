namespace SmartHospital.Api.Models.Domain;

public class PpeLog
{
    public int Id { get; set; }
    public bool MaskDetected { get; set; }
    public string AccessDecision { get; set; } = string.Empty; // Granted | Denied
    public string CameraLocation { get; set; } = string.Empty;
    public DateTime DetectedAt { get; set; } = DateTime.UtcNow;
}
