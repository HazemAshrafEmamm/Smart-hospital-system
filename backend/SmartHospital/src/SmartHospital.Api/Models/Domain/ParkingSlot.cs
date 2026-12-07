namespace SmartHospital.Api.Models.Domain;

public class ParkingSlot
{
    public int Id { get; set; }
    public string SlotNumber { get; set; } = string.Empty;
    public bool IsOccupied { get; set; } = false;
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
}
