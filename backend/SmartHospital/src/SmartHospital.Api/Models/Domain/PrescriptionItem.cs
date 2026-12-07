using System.Text.Json.Serialization;

namespace SmartHospital.Api.Models.Domain;

public class PrescriptionItem
{
    public int Id { get; set; }
    public int PrescriptionId { get; set; }
    public int MedicationId { get; set; }
    public string Instructions { get; set; } = string.Empty;
    public bool IsDispensed { get; set; }

    [JsonIgnore]
    public Prescription Prescription { get; set; } = null!;
    
    public MedicationInventory Medication { get; set; } = null!;
}
