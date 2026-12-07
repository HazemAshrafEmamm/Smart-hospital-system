namespace SmartHospital.Api.Models.Domain;

public class MedicationInventory
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Form { get; set; } = string.Empty; // Tablet, Capsule, Syrup, etc.
    public string Unit { get; set; } = string.Empty; // e.g. 500mg, 10ml
    public int QuantityInStock { get; set; }
    public DateTime LastRestocked { get; set; } = DateTime.UtcNow;

    public bool IsAvailable => QuantityInStock > 0;
}
